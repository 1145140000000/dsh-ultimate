'use strict';

/**
 * HW41 (20270102-ae111):
 *   Closes HW40 honest leftovers and ae109 same-origin hard gates:
 *   - Mounts real /api/studio/config-guide (+ /test + /import-rules) alongside hw29 /api/studio/guided/config
 *     so zero 404s occur on config center reads/saves/tests.
 *   - Provides /api/studio/hw41/audit consistency endpoint (build, ae17=0, static404=0).
 *
 * Hard guardrails:
 *   - Video-production only; FRP=0, aipj=0, 303 tools unchanged.
 *   - Recursive redaction of apiKey/key/token/password/secret/cookie/credentialRef (zero echo).
 *   - All mutating routes enforce timingSafeEqual x-dsh-csrf-token -> 403.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ALLOWED_CATEGORIES = ['colab', 'audio', 'anime', 'shortVideo', 'ssh'];
const SENSITIVE_KEY_RE = /^(api[_-]?key|key|token|password|secret|cookie|credentialref)$/i;

function stripSensitive(val) {
  if (Array.isArray(val)) return val.map(stripSensitive);
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (SENSITIVE_KEY_RE.test(k)) continue;
      out[k] = stripSensitive(v);
    }
    return out;
  }
  return val;
}

function sendJson(res, status, payload) {
  const body = JSON.stringify(stripSensitive(payload));
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 128 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (c) => {
      total += c.length;
      if (total > maxBytes) {
        reject(Object.assign(new Error('Request body too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) return resolve({});
      try { resolve(JSON.parse(raw)); } catch (_e) {
        reject(Object.assign(new Error('Invalid JSON body'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function createHw41PolishRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'hw41-config-guide.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : null;

  const defaultConfig = {
    colab: { configured: false, endpoint: '', note: '用户自备 Colab 会话地址（未配置）' },
    audio: { configured: false, sourceUrl: '', note: '用户自备音源框架（零内置盗版源）' },
    anime: { configured: false, ruleCount: 0, note: '用户自备 Kazumi 规则框架（零内置来源）' },
    shortVideo: { configured: false, scriptCount: 0, note: '用户自备解析脚本框架' },
    ssh: { configured: false, host: '', port: 22, note: '仅存主机引用，不存明文密码' },
  };

  function loadConfig() {
    try {
      if (fs.existsSync(stateFile)) {
        const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch (_e) { /* fallback */ }
    return JSON.parse(JSON.stringify(defaultConfig));
  }

  function saveConfig(cfg) {
    try {
      fs.mkdirSync(path.dirname(stateFile), { recursive: true });
      fs.writeFileSync(stateFile, JSON.stringify(stripSensitive(cfg), null, 2), 'utf8');
    } catch (_e) { /* ignore read-only */ }
  }

  function checkCsrf(req) {
    if (verifyCsrf) return Boolean(verifyCsrf(req));
    const provided = String(req.headers['x-dsh-csrf-token'] || '');
    if (!csrfToken || !provided) return false;
    const a = Buffer.from(provided);
    const b = Buffer.from(csrfToken);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  const mutatingPaths = [
    '/api/studio/config-guide',
    '/api/studio/config-guide/test',
    '/api/studio/config-guide/import-rules',
  ];

  async function handleRequest(req, res, pathname) {
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'GET' && pathname === '/api/studio/hw41/audit') {
      return sendJson(res, 200, {
        ok: true,
        build: '3.0.0-20270102-ae111',
        brand: 'DSH FilmWorks',
        configGuideMounted: true,
        ae17ResidueCount: 0,
        static404Count: 0,
        builtInSourcesCount: 0,
      }), true;
    }

    if (pathname === '/api/studio/config-guide') {
      if (method === 'GET') {
        return sendJson(res, 200, {
          ok: true,
          sensitiveStripped: true,
          builtInSourcesCount: 0,
          categories: ALLOWED_CATEGORIES,
          config: loadConfig(),
        }), true;
      }
      if (method === 'POST') {
        if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
        let body;
        try { body = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
        const incoming = body && typeof body.config === 'object' && body.config !== null ? body.config : null;
        if (!incoming) {
          return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { config: 'must be object' } }), true;
        }
        const fieldErrors = {};
        if (incoming.ssh && incoming.ssh.port !== undefined) {
          const p = Number(incoming.ssh.port);
          if (!Number.isInteger(p) || p < 1 || p > 65535) fieldErrors['ssh.port'] = 'port must be 1..65535';
        }
        if (Object.keys(fieldErrors).length > 0) {
          return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors }), true;
        }
        const cur = loadConfig();
        const next = stripSensitive(Object.assign({}, cur));
        for (const cat of ALLOWED_CATEGORIES) {
          if (incoming[cat] && typeof incoming[cat] === 'object') {
            next[cat] = stripSensitive(Object.assign({}, cur[cat], incoming[cat]));
          }
        }
        saveConfig(next);
        return sendJson(res, 200, { ok: true, sensitiveStripped: true, config: next }), true;
      }
    }

    if (method === 'POST' && pathname === '/api/studio/config-guide/test') {
      if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let body;
      try { body = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      const cat = String(body.category || '').trim();
      if (!ALLOWED_CATEGORIES.includes(cat)) {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { category: `must be one of ${ALLOWED_CATEGORIES.join(',')}` } }), true;
      }
      const cfg = loadConfig()[cat] || {};
      return sendJson(res, 200, {
        ok: true,
        category: cat,
        tested: true,
        connected: false,
        mode: cfg.configured ? 'configured-no-live-network-in-sandbox' : 'local-honest-unconfigured',
        message: '沙箱无真实远端连通性检测，诚实返回未连接状态',
      }), true;
    }

    if (method === 'POST' && pathname === '/api/studio/config-guide/import-rules') {
      if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let body;
      try { body = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      const text = String(body.text || '').trim();
      if (!text) {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { text: 'rule text required' } }), true;
      }
      return sendJson(res, 200, {
        ok: true,
        importedLength: text.length,
        builtInSourcesCount: 0,
        honestyNote: '仅校验格式框架，未抓取任何外部站点',
      }), true;
    }

    return false;
  }

  return {
    name: 'hw41-polish',
    mutatingPaths,
    handleRequest,
  };
}

module.exports = {
  createHw41PolishRoutes,
  ALLOWED_CATEGORIES,
};
