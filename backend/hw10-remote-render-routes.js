'use strict';

/**
 * Standalone HW10 real backend route module for dsh-creative-orchestrator.
 * Provides:
 *   - GET  /api/studio/remote-render/config       (non-sensitive config only, zero secret echo)
 *   - POST /api/studio/remote-render/config       (CSRF, rejects plaintext password/privateKey, atomic persist)
 *   - POST /api/studio/remote-render/probe        (real TCP probe, honest null hardware when offline/unauth)
 *   - POST /api/studio/remote-render/jobs         (CSRF, honest 503 offline when remote host unreachable)
 *   - GET  /api/studio/remote-render/jobs         (persisted job state machine list)
 *   - GET  /api/studio/remote-render/jobs/:id     (single persisted job details, logs & artifactStatus)
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const net = require('node:net');
const path = require('node:path');

const HW10_MUTATING_PATHS = [
  '/api/studio/remote-render/config',
  '/api/studio/remote-render/probe',
  '/api/studio/remote-render/jobs',
];

const FORBIDDEN_SECRET_KEYS = ['password', 'privateKey', 'private_key', 'passphrase', 'sshPassword'];
const VALID_JOB_STATES = new Set(['queued', 'uploading', 'rendering', 'fetching', 'done', 'failed', 'offline']);
const ALLOWED_ENGINES = new Set(['Three.js', 'Blender+MCP', 'Unreal', 'Canvas', 'ffmpeg']);

function safeEqualString(a, b) {
  const bufA = Buffer.from(String(a || ''), 'utf8');
  const bufB = Buffer.from(String(b || ''), 'utf8');
  if (bufA.length !== bufB.length || bufA.length === 0) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function sendJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(Object.assign(new Error('Payload too large'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(Object.assign(new Error('Invalid JSON body'), { statusCode: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function readStore(stateFile) {
  if (!fs.existsSync(stateFile)) {
    return { config: null, jobs: [] };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    return {
      config: parsed && parsed.config ? parsed.config : null,
      jobs: Array.isArray(parsed && parsed.jobs) ? parsed.jobs : [],
    };
  } catch {
    return { config: null, jobs: [] };
  }
}

function writeStoreAtomic(stateFile, store) {
  const dir = path.dirname(stateFile);
  fs.mkdirSync(dir, { recursive: true });
  const tmpFile = `${stateFile}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, stateFile);
}

function sanitizeConfigOut(cfg) {
  if (!cfg) {
    return { configured: false, host: '', port: 22, user: '', keyPath: '', authRef: '', hasKeyRef: false, updatedAt: null };
  }
  return {
    configured: Boolean(cfg.host && cfg.user),
    host: String(cfg.host || ''),
    port: Number(cfg.port || 22),
    user: String(cfg.user || ''),
    keyPath: String(cfg.keyPath || ''),
    authRef: String(cfg.authRef || ''),
    hasKeyRef: Boolean(cfg.keyPath || cfg.authRef),
    updatedAt: cfg.updatedAt ? String(cfg.updatedAt) : null,
  };
}

function probeTcp(host, port, timeoutMs = 1200) {
  return new Promise((resolve) => {
    let settled = false;
    const done = (result) => {
      if (settled) return;
      settled = true;
      try { socket.destroy(); } catch {}
      resolve(result);
    };
    const t0 = Date.now();
    const socket = net.createConnection({ host, port });
    socket.setTimeout(timeoutMs);
    socket.on('connect', () => done({ reachable: true, rttMs: Date.now() - t0, reason: null }));
    socket.on('timeout', () => done({ reachable: false, rttMs: null, reason: `tcp-timeout-${timeoutMs}ms` }));
    socket.on('error', (err) => done({ reachable: false, rttMs: null, reason: err && err.code ? err.code : String(err && err.message || 'tcp-error') }));
  });
}

function createHw10RemoteRenderRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'data', 'hw10-remote-render.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function'
    ? options.verifyCsrf
    : (req) => safeEqualString(req.headers['x-dsh-csrf-token'], csrfToken);
  const probeTimeoutMs = Number(options.probeTimeoutMs || 1000);

  async function handleRequest(req, res, pathname) {
    const method = String(req.method || 'GET').toUpperCase();

    if (method === 'GET' && pathname === '/api/studio/remote-render/config') {
      const store = readStore(stateFile);
      sendJson(res, 200, { ok: true, config: sanitizeConfigOut(store.config) });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/remote-render/config') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        sendJson(res, err && err.statusCode ? err.statusCode : 400, { ok: false, error: err && err.message ? err.message : 'invalid-json' });
        return true;
      }
      for (const k of FORBIDDEN_SECRET_KEYS) {
        if (body && Object.prototype.hasOwnProperty.call(body, k) && body[k]) {
          sendJson(res, 400, { ok: false, error: `plaintext-credential-forbidden:${k}`, message: '严禁提交或明文保存密码/私钥原文，请仅使用密钥路径或引用 ID。' });
          return true;
        }
      }
      const host = String(body && body.host || '').trim();
      const user = String(body && body.user || '').trim();
      const port = Number(body && body.port !== undefined ? body.port : 22);
      const keyPath = String(body && body.keyPath || '').trim();
      const authRef = String(body && body.authRef || '').trim();

      if (!host) {
        sendJson(res, 400, { ok: false, error: 'host is required' });
        return true;
      }
      if (!user) {
        sendJson(res, 400, { ok: false, error: 'user is required' });
        return true;
      }
      if (!Number.isInteger(port) || port < 1 || port > 65535) {
        sendJson(res, 400, { ok: false, error: 'port must be an integer between 1 and 65535' });
        return true;
      }

      const store = readStore(stateFile);
      store.config = {
        host,
        port,
        user,
        keyPath,
        authRef,
        updatedAt: new Date().toISOString(),
      };
      writeStoreAtomic(stateFile, store);
      sendJson(res, 200, { ok: true, config: sanitizeConfigOut(store.config) });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/remote-render/probe') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      const store = readStore(stateFile);
      if (!store.config || !store.config.host) {
        sendJson(res, 400, {
          ok: false,
          reachable: false,
          reason: 'remote-config-missing',
          hardware: { cpu: null, gpu: null, ffmpeg: null, blender: null },
        });
        return true;
      }
      const tcp = await probeTcp(store.config.host, Number(store.config.port || 22), probeTimeoutMs);
      const reason = !tcp.reachable
        ? `remote-unreachable:${tcp.reason}`
        : (!store.config.keyPath && !store.config.authRef ? 'ssh-auth-ref-missing' : 'ssh-exec-probe-not-configured');
      sendJson(res, 200, {
        ok: false,
        reachable: tcp.reachable,
        rttMs: tcp.rttMs,
        reason,
        // Never fabricate CPU/GPU/ffmpeg/blender specs
        hardware: { cpu: null, gpu: null, ffmpeg: null, blender: null },
        checkedAt: new Date().toISOString(),
      });
      return true;
    }

    if (method === 'GET' && pathname === '/api/studio/remote-render/jobs') {
      const store = readStore(stateFile);
      sendJson(res, 200, { ok: true, jobs: store.jobs });
      return true;
    }

    if (method === 'GET' && pathname.startsWith('/api/studio/remote-render/jobs/')) {
      const id = pathname.slice('/api/studio/remote-render/jobs/'.length);
      const store = readStore(stateFile);
      const job = store.jobs.find((j) => j.id === id);
      if (!job) {
        sendJson(res, 404, { ok: false, error: 'job-not-found' });
        return true;
      }
      sendJson(res, 200, { ok: true, job });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/remote-render/jobs') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try {
        body = await readJsonBody(req);
      } catch (err) {
        sendJson(res, err && err.statusCode ? err.statusCode : 400, { ok: false, error: err && err.message ? err.message : 'invalid-json' });
        return true;
      }
      const project = String(body && body.project || '').trim();
      const engine = String(body && body.engine || 'Blender+MCP').trim();
      const spec = String(body && body.spec || '1080p60').trim();
      if (!project) {
        sendJson(res, 400, { ok: false, error: 'project is required' });
        return true;
      }
      if (!ALLOWED_ENGINES.has(engine)) {
        sendJson(res, 400, { ok: false, error: 'unsupported engine' });
        return true;
      }

      const store = readStore(stateFile);
      if (!store.config || !store.config.host) {
        sendJson(res, 503, {
          ok: false,
          status: 'offline',
          reason: 'remote-host-unconfigured',
          progress: null,
          artifactStatus: 'none',
        });
        return true;
      }

      const tcp = await probeTcp(store.config.host, Number(store.config.port || 22), probeTimeoutMs);
      if (!tcp.reachable) {
        const offlineJob = {
          id: `rr-${Date.now()}`,
          project,
          engine,
          spec,
          status: 'offline',
          progress: null,
          artifactStatus: 'none',
          logs: [`[${new Date().toISOString()}] 远端 ${store.config.host}:${store.config.port} 离线（${tcp.reason}），未启动伪造进度`],
          createdAt: new Date().toISOString(),
        };
        store.jobs.unshift(offlineJob);
        writeStoreAtomic(stateFile, store);
        sendJson(res, 503, {
          ok: false,
          status: 'offline',
          reason: tcp.reason,
          job: offlineJob,
        });
        return true;
      }

      const job = {
        id: `rr-${Date.now()}`,
        project,
        engine,
        spec,
        status: 'queued',
        progress: null,
        artifactStatus: 'pending',
        logs: [`[${new Date().toISOString()}] 任务已入队（queued），等待 SSH 渲染执行器调度`],
        createdAt: new Date().toISOString(),
      };
      store.jobs.unshift(job);
      writeStoreAtomic(stateFile, store);
      sendJson(res, 200, { ok: true, job });
      return true;
    }

    return false;
  }

  return {
    MUTATING_PATHS: HW10_MUTATING_PATHS,
    VALID_JOB_STATES,
    handleRequest,
  };
}

module.exports = {
  HW10_MUTATING_PATHS,
  VALID_JOB_STATES,
  createHw10RemoteRenderRoutes,
  sanitizeConfigOut,
};
