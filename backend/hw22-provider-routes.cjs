'use strict';

/**
 * HW22 / ae92: Zero-dependency user-supplied Provider framework.
 * Replaces the 5 remaining hardcoded 501 placeholders in the unified mount:
 *   - POST /api/studio/web-search       -> provider: webSearch
 *   - POST /api/studio/enhance/submit   -> provider: enhanceEngine
 *   - GET  /api/studio/enhance/status   -> provider: enhanceEngine
 *   - GET  /api/studio/sfx              -> provider: sfxLibrary
 *   - POST /api/studio/anime/parse-test -> provider: animeParser
 *
 * Security guarantees:
 *   - GET /api/studio/providers/config NEVER echoes raw API keys (returns hasKey boolean only).
 *   - POST /api/studio/providers/config requires timingSafeEqual x-dsh-csrf-token (403).
 *   - SSRF protection blocks localhost/private IPs by default unless factory option
 *     allowLocalProviders: true is explicitly passed (used in sandbox mock tests).
 *   - When unconfigured, endpoints honestly return 503 { ok: false, code: 'feature-disabled',
 *     reason: 'provider-unconfigured', provider, missing }.
 *   - When configured, real HTTP/HTTPS forwarding differentiates:
 *       timeout   -> 504 { ok: false, code: 'provider-timeout' }
 *       non-2xx   -> 502 { ok: false, code: 'provider-http-error', upstreamStatus }
 *       bad JSON  -> 502 { ok: false, code: 'provider-bad-json' }
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const path = require('node:path');

const PROVIDER_DEFS = [
  { id: 'webSearch', label: '联网搜索 Provider', missing: '尚未配置用户自备 webSearch HTTP/HTTPS 端点' },
  { id: 'enhanceEngine', label: '视频超分/补帧引擎 Provider', missing: '尚未配置用户自备 enhanceEngine HTTP/HTTPS 端点' },
  { id: 'sfxLibrary', label: '真实音效库 Provider', missing: '尚未配置用户自备 sfxLibrary HTTP/HTTPS 端点' },
  { id: 'animeParser', label: '动漫源解析 Provider', missing: '尚未配置用户自备 animeParser HTTP/HTTPS 端点' },
];

const PROVIDER_IDS = PROVIDER_DEFS.map((d) => d.id);

const HW22_MUTATING_PATHS = [
  '/api/studio/providers/config',
  '/api/studio/providers/test',
  '/api/studio/providers/import',
  '/api/studio/web-search',
  '/api/studio/enhance/submit',
  '/api/studio/anime/parse-test',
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

function isPrivateHost(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (h === 'localhost' || h === '0.0.0.0' || h === '::1' || h.endsWith('.local')) return true;
  if (/^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^169\.254\./.test(h)) return true;
  const m172 = h.match(/^172\.(\d+)\./);
  if (m172 && Number(m172[1]) >= 16 && Number(m172[1]) <= 31) return true;
  return false;
}

function validateEndpointUrl(rawUrl, allowLocalProviders) {
  const s = String(rawUrl || '').trim();
  if (!s) return { ok: true, url: '' };
  let parsed;
  try {
    parsed = new URL(s);
  } catch {
    return { ok: false, error: 'invalid-url', message: 'endpoint 必须是合法的 http/https URL' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'protocol-not-allowed', message: '仅允许 http 或 https 协议' };
  }
  if (!allowLocalProviders && isPrivateHost(parsed.hostname)) {
    return { ok: false, error: 'ssrf-blocked', message: '默认禁止内网/本机地址（SSRF 防护）' };
  }
  return { ok: true, url: parsed.toString() };
}

function readStore(stateFile) {
  const providers = {};
  for (const d of PROVIDER_DEFS) {
    providers[d.id] = { endpoint: '', apiKey: '', timeoutMs: 5000, updatedAt: null };
  }
  if (!fs.existsSync(stateFile)) return { providers };
  try {
    const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    if (parsed && typeof parsed.providers === 'object' && parsed.providers) {
      for (const d of PROVIDER_DEFS) {
        if (parsed.providers[d.id] && typeof parsed.providers[d.id] === 'object') {
          providers[d.id] = Object.assign({}, providers[d.id], parsed.providers[d.id]);
        }
      }
    }
    return { providers };
  } catch {
    return { providers };
  }
}

function writeStoreAtomic(stateFile, store) {
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  const tmpFile = `${stateFile}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, stateFile);
}

function sanitizeProviderPublic(def, cfg) {
  const endpoint = String(cfg && cfg.endpoint || '');
  const hasKey = Boolean(cfg && cfg.apiKey);
  return {
    id: def.id,
    label: def.label,
    endpoint,
    hasKey,
    configured: Boolean(endpoint),
    timeoutMs: Number(cfg && cfg.timeoutMs) || 5000,
    updatedAt: cfg && cfg.updatedAt || null,
  };
}

function forwardToProvider(def, cfg, method, forwardPayload, queryStr) {
  return new Promise((resolve) => {
    let target;
    try {
      target = new URL(cfg.endpoint);
      if (queryStr && method === 'GET') {
        target.search = queryStr.startsWith('?') ? queryStr : `?${queryStr}`;
      }
    } catch {
      return resolve({ status: 502, body: { ok: false, code: 'provider-invalid-endpoint', provider: def.id } });
    }
    const client = target.protocol === 'https:' ? https : http;
    const payloadStr = method !== 'GET' ? JSON.stringify(forwardPayload || {}) : null;
    const headers = { Accept: 'application/json' };
    if (cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`;
    if (payloadStr !== null) {
      headers['Content-Type'] = 'application/json';
      headers['Content-Length'] = Buffer.byteLength(payloadStr);
    }

    const timeoutMs = Math.max(50, Math.min(60000, Number(cfg.timeoutMs) || 5000));
    let settled = false;
    function done(result) {
      if (settled) return;
      settled = true;
      resolve(result);
    }

    const req = client.request(target, { method, headers, timeout: timeoutMs }, (upRes) => {
      const chunks = [];
      upRes.on('data', (c) => chunks.push(c));
      upRes.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        const statusCode = upRes.statusCode || 502;
        if (statusCode < 200 || statusCode >= 300) {
          return done({
            status: 502,
            body: {
              ok: false,
              code: 'provider-http-error',
              provider: def.id,
              upstreamStatus: statusCode,
              error: `上游 provider 返回 HTTP ${statusCode}`,
            },
          });
        }
        let json;
        try {
          json = raw ? JSON.parse(raw) : {};
        } catch {
          return done({
            status: 502,
            body: {
              ok: false,
              code: 'provider-bad-json',
              provider: def.id,
              upstreamStatus: statusCode,
              error: '上游 provider 返回了无效 JSON',
            },
          });
        }
        return done({
          status: 200,
          body: {
            ok: true,
            provider: def.id,
            upstreamStatus: statusCode,
            data: json,
          },
        });
      });
    });

    req.on('timeout', () => {
      req.destroy(Object.assign(new Error('timeout'), { code: 'ETIMEDOUT' }));
    });
    req.on('error', (err) => {
      if (err && (err.code === 'ETIMEDOUT' || err.message === 'timeout')) {
        return done({
          status: 504,
          body: {
            ok: false,
            code: 'provider-timeout',
            provider: def.id,
            timeoutMs,
            error: `上游 provider 超时（>${timeoutMs}ms）`,
          },
        });
      }
      return done({
        status: 502,
        body: {
          ok: false,
          code: 'provider-network-error',
          provider: def.id,
          error: `上游 provider 连接失败：${err && err.code ? err.code : 'network-error'}`,
        },
      });
    });

    if (payloadStr !== null) req.write(payloadStr);
    req.end();
  });
}

function createHw22ProviderRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'data', 'hw22-providers.json');
  const allowLocalProviders = Boolean(options.allowLocalProviders);
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function'
    ? options.verifyCsrf
    : (req) => safeEqualString(req.headers['x-dsh-csrf-token'], csrfToken);

  function getDef(id) {
    return PROVIDER_DEFS.find((d) => d.id === id) || null;
  }

  async function dispatch(req, res, providerId, method, hasBody) {
    const def = getDef(providerId);
    const store = readStore(stateFile);
    const cfg = store.providers[providerId] || { endpoint: '', apiKey: '', timeoutMs: 5000 };
    if (!cfg.endpoint) {
      sendJson(res, 503, {
        ok: false,
        code: 'feature-disabled',
        reason: 'provider-unconfigured',
        provider: def.id,
        missing: def.missing,
        error: `${def.label} 未配置，请在 Provider 配置区填写自备 endpoint`,
      });
      return true;
    }
    let bodyObj = null;
    if (hasBody) {
      try { bodyObj = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
    }
    const urlObj = new URL(req.url || '/', 'http://127.0.0.1');
    const out = await forwardToProvider(def, cfg, method, bodyObj, urlObj.search);
    sendJson(res, out.status, out.body);
    return true;
  }

  async function handleRequest(req, res, pathname) {
    const method = String(req.method || 'GET').toUpperCase();

    if (method === 'GET' && pathname === '/api/studio/providers/config') {
      const store = readStore(stateFile);
      sendJson(res, 200, {
        ok: true,
        providers: PROVIDER_DEFS.map((d) => sanitizeProviderPublic(d, store.providers[d.id])),
      });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/providers/config') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const id = String(body && body.id || '').trim();
      const def = getDef(id);
      if (!def) {
        sendJson(res, 400, { ok: false, error: `invalid provider id, expected one of: ${PROVIDER_IDS.join(',')}` });
        return true;
      }
      const chk = validateEndpointUrl(body && body.endpoint, allowLocalProviders);
      if (!chk.ok) {
        sendJson(res, 400, { ok: false, code: chk.error, error: chk.message });
        return true;
      }
      const store = readStore(stateFile);
      const prev = store.providers[id] || { endpoint: '', apiKey: '', timeoutMs: 5000 };
      const timeoutMs = body && body.timeoutMs !== undefined
        ? Math.max(50, Math.min(60000, Math.floor(Number(body.timeoutMs) || 5000)))
        : (prev.timeoutMs || 5000);
      let nextKey = prev.apiKey || '';
      if (body && typeof body.apiKey === 'string') {
        nextKey = body.clearKey === true ? '' : (body.apiKey.trim() || prev.apiKey || '');
      } else if (body && body.clearKey === true) {
        nextKey = '';
      }
      store.providers[id] = {
        endpoint: chk.url,
        apiKey: nextKey,
        timeoutMs,
        updatedAt: new Date().toISOString(),
      };
      writeStoreAtomic(stateFile, store);
      sendJson(res, 200, {
        ok: true,
        provider: sanitizeProviderPublic(def, store.providers[id]),
        note: nextKey ? '已保存，不回显' : '已保存',
      });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/providers/test') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const id = String(body && body.id || '').trim();
      const def = getDef(id);
      if (!def) {
        sendJson(res, 400, { ok: false, error: `invalid provider id, expected one of: ${PROVIDER_IDS.join(',')}` });
        return true;
      }
      const store = readStore(stateFile);
      const cfg = store.providers[id] || { endpoint: '', apiKey: '', timeoutMs: 5000 };
      if (!cfg.endpoint) {
        sendJson(res, 503, {
          ok: false,
          code: 'feature-disabled',
          reason: 'provider-unconfigured',
          provider: def.id,
          missing: def.missing,
          error: `${def.label} 未配置，无法执行连接测试`,
        });
        return true;
      }
      const probe = await forwardToProvider(def, cfg, 'GET', null, '');
      sendJson(res, probe.status, Object.assign({ tested: true }, probe.body));
      return true;
    }

    if (method === 'GET' && pathname === '/api/studio/providers/export') {
      const store = readStore(stateFile);
      sendJson(res, 200, {
        ok: true,
        schemaVersion: '1.0.0',
        secretsExcluded: true,
        exportedAt: new Date().toISOString(),
        providers: PROVIDER_DEFS.map((d) => sanitizeProviderPublic(d, store.providers[d.id])),
      });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/providers/import') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const list = body && Array.isArray(body.providers) ? body.providers : null;
      if (!list || list.length === 0) {
        sendJson(res, 400, { ok: false, code: 'invalid-import-schema', error: '导入 JSON 必须包含非空 providers 数组' });
        return true;
      }
      const validated = [];
      for (const item of list) {
        if (!item || typeof item !== 'object') {
          sendJson(res, 400, { ok: false, code: 'invalid-import-item', error: 'providers 数组项必须为对象' });
          return true;
        }
        const id = String(item.id || '').trim();
        const def = getDef(id);
        if (!def) {
          sendJson(res, 400, { ok: false, code: 'invalid-provider-id', error: `不允许的 provider id: ${id}` });
          return true;
        }
        const chk = validateEndpointUrl(item.endpoint, allowLocalProviders);
        if (!chk.ok) {
          sendJson(res, 400, { ok: false, code: chk.error, error: chk.message });
          return true;
        }
        const rawTimeout = item.timeoutMs === undefined ? 5000 : Number(item.timeoutMs);
        if (!Number.isFinite(rawTimeout) || rawTimeout < 50 || rawTimeout > 60000) {
          sendJson(res, 400, { ok: false, code: 'invalid-timeout', error: 'timeoutMs 必须在 50~60000 之间' });
          return true;
        }
        validated.push({ id, endpoint: chk.url, timeoutMs: Math.floor(rawTimeout) });
      }
      const store = readStore(stateFile);
      const now = new Date().toISOString();
      for (const v of validated) {
        const prev = store.providers[v.id] || { endpoint: '', apiKey: '', timeoutMs: 5000 };
        store.providers[v.id] = {
          endpoint: v.endpoint,
          apiKey: prev.apiKey || '',
          timeoutMs: v.timeoutMs,
          updatedAt: now,
        };
      }
      writeStoreAtomic(stateFile, store);
      sendJson(res, 200, {
        ok: true,
        importedCount: validated.length,
        secretsExcluded: true,
        providers: PROVIDER_DEFS.map((d) => sanitizeProviderPublic(d, store.providers[d.id])),
      });
      return true;
    }

    // 5 previously hardcoded 501 endpoints now routed through user-supplied provider framework
    if (method === 'POST' && pathname === '/api/studio/web-search') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      return dispatch(req, res, 'webSearch', 'POST', true);
    }
    if (method === 'POST' && pathname === '/api/studio/enhance/submit') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      return dispatch(req, res, 'enhanceEngine', 'POST', true);
    }
    if (method === 'GET' && pathname === '/api/studio/enhance/status') {
      return dispatch(req, res, 'enhanceEngine', 'GET', false);
    }
    if (method === 'GET' && pathname === '/api/studio/sfx') {
      return dispatch(req, res, 'sfxLibrary', 'GET', false);
    }
    if (method === 'POST' && pathname === '/api/studio/anime/parse-test') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      return dispatch(req, res, 'animeParser', 'POST', true);
    }

    return false;
  }

  return {
    PROVIDER_IDS,
    MUTATING_PATHS: HW22_MUTATING_PATHS,
    stateFiles: { providerStateFile: stateFile },
    handleRequest,
  };
}

module.exports = {
  PROVIDER_DEFS,
  PROVIDER_IDS,
  HW22_MUTATING_PATHS,
  createHw22ProviderRoutes,
};
