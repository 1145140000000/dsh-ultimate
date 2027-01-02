'use strict';

/**
 * Standalone HW7 real backend route module for dsh-creative-orchestrator.
 * Designed for direct integration into lib/webui-server.js (GPT merge step).
 *
 * Mount example inside lib/webui-server.js:
 *   const { createHw7PerfRoutes } = require('../backend/hw7-perf-routes.cjs');
 *   const hw7Routes = createHw7PerfRoutes({ stateFile, csrfToken });
 *   // Add '/api/studio/perf/lazy-load' to MUTATING_PATHS
 *   // In request handler:
 *   if (await hw7Routes.handleRequest(req, res, pathname)) return;
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

const HW7_MUTATING_PATHS = ['/api/studio/perf/lazy-load'];

const CHANNEL_ENV_SPECS = [
  { id: 'openai', label: 'OpenAI', envKeys: ['OPENAI_API_KEY', 'OPENAI_BASE_URL'] },
  { id: 'anthropic', label: 'Anthropic', envKeys: ['ANTHROPIC_API_KEY'] },
  { id: 'gemini', label: 'Gemini', envKeys: ['GEMINI_API_KEY', 'GOOGLE_API_KEY'] },
  { id: 'deepseek', label: 'DeepSeek', envKeys: ['DEEPSEEK_API_KEY'] },
  { id: 'ollama', label: 'Ollama (local)', envKeys: ['OLLAMA_HOST', 'OLLAMA_BASE_URL'] },
];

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

function readStateWithTiming(stateFile) {
  const t0 = process.hrtime.bigint();
  let exists = false;
  let parsed = {};
  if (fs.existsSync(stateFile)) {
    exists = true;
    const raw = fs.readFileSync(stateFile, 'utf8');
    parsed = JSON.parse(raw);
  }
  const elapsedMs = Number(process.hrtime.bigint() - t0) / 1e6;
  return {
    exists,
    lazyLoad: Boolean(parsed.lazyLoad),
    decisionLayerCleaned: parsed.decisionLayerCleaned !== undefined ? Boolean(parsed.decisionLayerCleaned) : false,
    updatedAt: parsed.updatedAt ? String(parsed.updatedAt) : null,
    configLoadMs: Number(elapsedMs.toFixed(3)),
  };
}

function writeStateAtomic(stateFile, nextState) {
  const dir = path.dirname(stateFile);
  fs.mkdirSync(dir, { recursive: true });
  const tmpFile = `${stateFile}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(nextState, null, 2), 'utf8');
  fs.renameSync(tmpFile, stateFile);
}

function inspectChannels(env, configFiles) {
  const sourceEnv = env || process.env;
  const channels = CHANNEL_ENV_SPECS.map((spec) => {
    const matchedKeys = spec.envKeys.filter((k) => Boolean(sourceEnv[k] && String(sourceEnv[k]).trim()));
    return {
      id: spec.id,
      label: spec.label,
      configured: matchedKeys.length > 0,
      configuredKeyCount: matchedKeys.length,
      // Never return raw secret values or env contents
    };
  });
  const configuredCount = channels.filter((c) => c.configured).length;
  const existingConfigFiles = (Array.isArray(configFiles) ? configFiles : [])
    .filter((f) => {
      try { return fs.existsSync(f); } catch { return false; }
    })
    .map((f) => path.basename(f));

  return {
    ok: true,
    configuredCount,
    totalKnownChannels: channels.length,
    channels,
    fallbackEnabled: configuredCount > 1,
    hotMountStatus: 'static-config-check',
    configFilesDetected: existingConfigFiles,
    checkedAt: new Date().toISOString(),
  };
}

function createHw7PerfRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'data', 'hw7-perf-state.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function'
    ? options.verifyCsrf
    : (req) => safeEqualString(req.headers['x-dsh-csrf-token'], csrfToken);
  const env = options.env || process.env;
  const configFiles = options.configFiles || [stateFile];

  async function handleRequest(req, res, pathname) {
    const method = String(req.method || 'GET').toUpperCase();

    if (method === 'GET' && pathname === '/api/studio/perf/config-status') {
      try {
        const s = readStateWithTiming(stateFile);
        sendJson(res, 200, {
          ok: true,
          lazyLoad: s.lazyLoad,
          configLoadMs: s.configLoadMs,
          decisionLayerCleaned: s.decisionLayerCleaned,
          stateFileExists: s.exists,
          updatedAt: s.updatedAt,
        });
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err && err.message ? err.message : 'config-read-failed' });
      }
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/perf/lazy-load') {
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
      if (!body || typeof body.lazyLoad !== 'boolean') {
        sendJson(res, 400, { ok: false, error: 'lazyLoad must be a boolean' });
        return true;
      }
      try {
        const prev = readStateWithTiming(stateFile);
        const updatedAt = new Date().toISOString();
        const next = {
          lazyLoad: body.lazyLoad,
          decisionLayerCleaned: prev.decisionLayerCleaned,
          updatedAt,
        };
        writeStateAtomic(stateFile, next);
        sendJson(res, 200, {
          ok: true,
          lazyLoad: next.lazyLoad,
          updatedAt,
        });
      } catch (err) {
        sendJson(res, 500, { ok: false, error: err && err.message ? err.message : 'state-write-failed' });
      }
      return true;
    }

    if (method === 'GET' && pathname === '/api/studio/models/channel-status') {
      sendJson(res, 200, inspectChannels(env, configFiles));
      return true;
    }

    return false;
  }

  return {
    MUTATING_PATHS: HW7_MUTATING_PATHS,
    handleRequest,
  };
}

module.exports = {
  HW7_MUTATING_PATHS,
  createHw7PerfRoutes,
  inspectChannels,
  readStateWithTiming,
};
