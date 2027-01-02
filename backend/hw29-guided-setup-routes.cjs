'use strict';

/**
 * HW29 / ae99: Guided setup routes for Colab, SSH Remote Render, and Audio Sources (network/link/local).
 *
 * Security invariants:
 *   - All mutating routes (POST) enforce timingSafeEqual `x-dsh-csrf-token` (missing/wrong -> 403).
 *   - Secrets (token/password/keyHint) are NEVER returned in GET/POST responses or logs.
 *     Only `hasSecret` (boolean) and `maskedHint` (e.g. "****" or "") are exposed.
 *   - Validation failures return 400 with field-level `fieldErrors`.
 *   - Unconfigured `test` requests honestly return 503 (`feature-disabled`).
 *   - Unreachable/timeout `test` requests honestly return 502/504 with `durationMs` and reason.
 */

const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const path = require('node:path');
const crypto = require('node:crypto');

const KINDS = ['colab', 'ssh', 'audio'];
const AUDIO_MODES = ['network', 'link', 'local'];
const MAX_BODY_BYTES = 64 * 1024;

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('payload-too-large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (chunks.length === 0) return resolve({});
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8')));
      } catch {
        reject(Object.assign(new Error('invalid-json'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function timingSafeCsrfCheck(req, expectedToken, customVerify) {
  if (typeof customVerify === 'function') return Boolean(customVerify(req));
  if (!expectedToken) return false;
  const provided = String(req.headers['x-dsh-csrf-token'] || '');
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(String(expectedToken), 'utf8');
  if (a.length !== b.length || a.length === 0) return false;
  return crypto.timingSafeEqual(a, b);
}

function isValidHttpUrl(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  try {
    const u = new URL(raw.trim());
    return (u.protocol === 'http:' || u.protocol === 'https:') && Boolean(u.hostname);
  } catch {
    return false;
  }
}

function isValidHost(raw) {
  if (typeof raw !== 'string' || !raw.trim()) return false;
  const s = raw.trim();
  if (/\s|\/|\\|:/.test(s) && !net.isIPv6(s)) return false;
  return net.isIP(s) > 0 || /^[a-zA-Z0-9.-]{1,253}$/.test(s);
}

function maskSecret(val) {
  if (typeof val !== 'string' || !val.trim()) return { hasSecret: false, maskedHint: '' };
  const s = val.trim();
  return { hasSecret: true, maskedHint: s.length >= 4 ? `****${s.slice(-2)}` : '****' };
}

function validateGuidedPayload(kind, body) {
  const fieldErrors = {};
  const b = body && typeof body === 'object' ? body : {};

  if (kind === 'colab') {
    const endpoint = typeof b.endpoint === 'string' ? b.endpoint.trim() : '';
    if (!endpoint) fieldErrors.endpoint = 'Colab 端点 URL 不能为空';
    else if (!isValidHttpUrl(endpoint)) fieldErrors.endpoint = '必须是有效的 http:// 或 https:// URL';
    const timeoutMs = b.timeoutMs !== undefined ? Number(b.timeoutMs) : 2500;
    if (!Number.isFinite(timeoutMs) || timeoutMs < 100 || timeoutMs > 30000) {
      fieldErrors.timeoutMs = 'timeoutMs 必须在 100–30000 毫秒之间';
    }
    if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };
    const secretVal = typeof b.token === 'string' ? b.token : '';
    return {
      ok: true,
      normalized: {
        configured: true,
        endpoint,
        timeoutMs: Math.round(timeoutMs),
        secretStored: secretVal.trim() ? crypto.createHash('sha256').update(secretVal.trim()).digest('hex').slice(0, 12) : null,
        ...maskSecret(secretVal),
        updatedAt: new Date().toISOString(),
      },
    };
  }

  if (kind === 'ssh') {
    const host = typeof b.host === 'string' ? b.host.trim() : '';
    if (!host) fieldErrors.host = 'SSH 主机地址不能为空';
    else if (!isValidHost(host)) fieldErrors.host = '主机名或 IP 格式非法';
    const portNum = Number(b.port);
    if (!Number.isInteger(portNum) || portNum < 1 || portNum > 65535) {
      fieldErrors.port = 'SSH 端口必须是 1–65535 之间的整数';
    }
    const username = typeof b.username === 'string' ? b.username.trim() : '';
    if (!username) fieldErrors.username = 'SSH 用户名不能为空';
    const timeoutMs = b.timeoutMs !== undefined ? Number(b.timeoutMs) : 2000;
    if (!Number.isFinite(timeoutMs) || timeoutMs < 100 || timeoutMs > 30000) {
      fieldErrors.timeoutMs = 'timeoutMs 必须在 100–30000 毫秒之间';
    }
    if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };
    const secretVal = typeof b.password === 'string' && b.password.trim()
      ? b.password
      : (typeof b.keyHint === 'string' ? b.keyHint : '');
    return {
      ok: true,
      normalized: {
        configured: true,
        host,
        port: portNum,
        username,
        timeoutMs: Math.round(timeoutMs),
        secretStored: secretVal.trim() ? crypto.createHash('sha256').update(secretVal.trim()).digest('hex').slice(0, 12) : null,
        ...maskSecret(secretVal),
        updatedAt: new Date().toISOString(),
      },
    };
  }

  if (kind === 'audio') {
    const mode = typeof b.mode === 'string' ? b.mode.trim() : '';
    if (!AUDIO_MODES.includes(mode)) {
      fieldErrors.mode = '音源模式必须是 network、link 或 local';
    }
    const endpoint = typeof b.endpoint === 'string' ? b.endpoint.trim() : '';
    const localPath = typeof b.localPath === 'string' ? b.localPath.trim() : '';
    if (mode === 'network' || mode === 'link') {
      if (!endpoint) fieldErrors.endpoint = `${mode} 模式必须填写有效 URL`;
      else if (!isValidHttpUrl(endpoint)) fieldErrors.endpoint = '必须是有效的 http:// 或 https:// URL';
    } else if (mode === 'local') {
      if (!localPath) fieldErrors.localPath = 'local 模式必须填写本地路径';
      else if (localPath.includes('\0') || localPath.includes('..')) fieldErrors.localPath = '本地路径包含非法穿越字符';
    }
    const timeoutMs = b.timeoutMs !== undefined ? Number(b.timeoutMs) : 2500;
    if (!Number.isFinite(timeoutMs) || timeoutMs < 100 || timeoutMs > 30000) {
      fieldErrors.timeoutMs = 'timeoutMs 必须在 100–30000 毫秒之间';
    }
    if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };
    const secretVal = typeof b.token === 'string' ? b.token : '';
    return {
      ok: true,
      normalized: {
        configured: true,
        mode,
        endpoint: (mode === 'network' || mode === 'link') ? endpoint : '',
        localPath: mode === 'local' ? localPath : '',
        timeoutMs: Math.round(timeoutMs),
        secretStored: secretVal.trim() ? crypto.createHash('sha256').update(secretVal.trim()).digest('hex').slice(0, 12) : null,
        ...maskSecret(secretVal),
        updatedAt: new Date().toISOString(),
      },
    };
  }

  return { ok: false, fieldErrors: { kind: '未知引导类型' } };
}

function defaultState() {
  return {
    colab: { configured: false, endpoint: '', timeoutMs: 2500, hasSecret: false, maskedHint: '', updatedAt: null },
    ssh: { configured: false, host: '', port: 22, username: '', timeoutMs: 2000, hasSecret: false, maskedHint: '', updatedAt: null },
    audio: { configured: false, mode: 'network', endpoint: '', localPath: '', timeoutMs: 2500, hasSecret: false, maskedHint: '', updatedAt: null },
  };
}

function toPublicView(kind, item) {
  const base = defaultState()[kind];
  const merged = Object.assign({}, base, item || {});
  return {
    kind,
    configured: Boolean(merged.configured),
    hasSecret: Boolean(merged.hasSecret),
    maskedHint: merged.hasSecret ? String(merged.maskedHint || '****') : '',
    timeoutMs: merged.timeoutMs || base.timeoutMs,
    updatedAt: merged.updatedAt || null,
    ...(kind === 'colab' ? { endpoint: merged.endpoint || '' } : {}),
    ...(kind === 'ssh' ? { host: merged.host || '', port: merged.port || 22, username: merged.username || '' } : {}),
    ...(kind === 'audio' ? { mode: merged.mode || 'network', endpoint: merged.endpoint || '', localPath: merged.localPath || '' } : {}),
  };
}

function probeHttp(urlStr, timeoutMs) {
  const t0 = Date.now();
  return new Promise((resolve) => {
    let settled = false;
    const finish = (res) => {
      if (settled) return;
      settled = true;
      resolve(Object.assign({ durationMs: Date.now() - t0 }, res));
    };
    let u;
    try { u = new URL(urlStr); } catch {
      return finish({ ok: false, status: 400, reason: 'invalid-url' });
    }
    const client = u.protocol === 'https:' ? https : http;
    const req = client.request(u, { method: 'HEAD', timeout: timeoutMs }, (res) => {
      res.resume();
      finish({ ok: res.statusCode < 500, status: res.statusCode < 500 ? 200 : 502, remoteStatus: res.statusCode, reason: res.statusCode < 500 ? 'reachable' : 'remote-5xx' });
    });
    req.on('timeout', () => {
      req.destroy();
      finish({ ok: false, status: 504, reason: 'timeout' });
    });
    req.on('error', (err) => {
      const code = err && err.code ? err.code : 'network-error';
      const isTimeout = code === 'ETIMEDOUT';
      finish({ ok: false, status: isTimeout ? 504 : 502, reason: isTimeout ? 'timeout' : `unreachable:${code}` });
    });
    req.end();
  });
}

function probeTcp(host, port, timeoutMs) {
  const t0 = Date.now();
  return new Promise((resolve) => {
    let settled = false;
    const socket = net.createConnection({ host, port });
    const finish = (res) => {
      if (settled) return;
      settled = true;
      try { socket.destroy(); } catch {}
      resolve(Object.assign({ durationMs: Date.now() - t0 }, res));
    };
    socket.setTimeout(timeoutMs);
    socket.on('connect', () => finish({ ok: true, status: 200, reason: 'tcp-connected' }));
    socket.on('timeout', () => finish({ ok: false, status: 504, reason: 'timeout' }));
    socket.on('error', (err) => {
      const code = err && err.code ? err.code : 'tcp-error';
      finish({ ok: false, status: code === 'ETIMEDOUT' ? 504 : 502, reason: `unreachable:${code}` });
    });
  });
}

function createHw29GuidedSetupRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'data', 'hw29-guided-setup.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = options.verifyCsrf;

  function loadState() {
    try {
      if (fs.existsSync(stateFile)) {
        const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
        return Object.assign(defaultState(), parsed || {});
      }
    } catch {}
    return defaultState();
  }

  function saveState(state) {
    fs.mkdirSync(path.dirname(stateFile), { recursive: true });
    const tmp = `${stateFile}.tmp.${process.pid}`;
    fs.writeFileSync(tmp, JSON.stringify(state, null, 2), 'utf8');
    fs.renameSync(tmp, stateFile);
  }

  const routesMeta = [
    { method: 'GET', path: '/api/studio/guided/config' },
    ...KINDS.flatMap((k) => [
      { method: 'GET', path: `/api/studio/guided/${k}/config` },
      { method: 'POST', path: `/api/studio/guided/${k}/config` },
      { method: 'POST', path: `/api/studio/guided/${k}/test` },
    ]),
  ];

  async function handleRequest(req, res, pathname) {
    if (!pathname.startsWith('/api/studio/guided/')) return false;

    if (req.method === 'GET' && pathname === '/api/studio/guided/config') {
      const st = loadState();
      sendJson(res, 200, {
        ok: true,
        items: {
          colab: toPublicView('colab', st.colab),
          ssh: toPublicView('ssh', st.ssh),
          audio: toPublicView('audio', st.audio),
        },
      });
      return true;
    }

    const m = pathname.match(/^\/api\/studio\/guided\/(colab|ssh|audio)\/(config|test)$/);
    if (!m) return false;
    const kind = m[1];
    const action = m[2];

    if (req.method === 'GET' && action === 'config') {
      const st = loadState();
      sendJson(res, 200, { ok: true, config: toPublicView(kind, st[kind]) });
      return true;
    }

    if (req.method === 'POST' && action === 'config') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (err) {
        sendJson(res, err.status || 400, { ok: false, error: err.message });
        return true;
      }
      const v = validateGuidedPayload(kind, body);
      if (!v.ok) {
        sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: v.fieldErrors });
        return true;
      }
      const st = loadState();
      st[kind] = v.normalized;
      saveState(st);
      sendJson(res, 200, { ok: true, config: toPublicView(kind, st[kind]) });
      return true;
    }

    if (req.method === 'POST' && action === 'test') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body = {};
      try { body = await readJsonBody(req); } catch (err) {
        sendJson(res, err.status || 400, { ok: false, error: err.message });
        return true;
      }
      const st = loadState();
      let target = st[kind];
      // If caller supplies override fields, validate them strictly
      if (body && Object.keys(body).length > 0 && !body.useSaved) {
        const v = validateGuidedPayload(kind, body);
        if (!v.ok) {
          sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: v.fieldErrors });
          return true;
        }
        target = v.normalized;
      }
      if (!target || !target.configured) {
        sendJson(res, 503, {
          ok: false,
          code: 'feature-disabled',
          reason: 'not-configured',
          kind,
          missing: '待用户填写配置',
          durationMs: 0,
        });
        return true;
      }

      const timeoutMs = Number(target.timeoutMs) || 2000;
      let probe;
      if (kind === 'colab') {
        probe = await probeHttp(target.endpoint, timeoutMs);
      } else if (kind === 'ssh') {
        probe = await probeTcp(target.host, Number(target.port), timeoutMs);
      } else if (target.mode === 'local') {
        const t0 = Date.now();
        const exists = Boolean(target.localPath && fs.existsSync(target.localPath));
        probe = {
          ok: exists,
          status: exists ? 200 : 502,
          reason: exists ? 'local-path-readable' : 'local-path-not-found',
          durationMs: Date.now() - t0,
        };
      } else {
        probe = await probeHttp(target.endpoint, timeoutMs);
      }

      sendJson(res, probe.status, {
        ok: probe.ok,
        kind,
        reason: probe.reason,
        durationMs: probe.durationMs,
        ...(probe.remoteStatus ? { remoteStatus: probe.remoteStatus } : {}),
      });
      return true;
    }

    return false;
  }

  return {
    name: 'hw29',
    stateFile,
    routesMeta,
    handleRequest,
  };
}

module.exports = {
  createHw29GuidedSetupRoutes,
  validateGuidedPayload,
  toPublicView,
};
