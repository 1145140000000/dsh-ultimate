'use strict';

/**
 * HW30 (20270102-ae100): Kazumi official-format rule framework + 3-stage anime parse tester.
 * Hard guardrails:
 *   - builtInSourcesCount === 0 (zero built-in anime sources or rules).
 *   - All mutating routes (POST/PATCH/DELETE) enforce timingSafeEqual x-dsh-csrf-token -> 403.
 *   - Sensitive headers/fields (Authorization, Cookie, token, apiKey, password, secret)
 *     are redacted on storage (hasSecret + maskedHint only), NEVER echoed, and stripped on export.
 *   - Honest parse test outcomes:
 *       * unreachable / network error -> 502 (with reason + durationMs)
 *       * timeout -> 504 (with reason + durationMs)
 *       * missing fields / no match / empty episodes -> 422 (with reason + durationMs)
 */

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const https = require('node:https');
const crypto = require('node:crypto');

const BUILT_IN_SOURCES_COUNT = 0;
const SENSITIVE_KEY_RE = /^(authorization|cookie|set-cookie|token|apikey|api_key|password|secret|x-api-key|x-auth-token)$/i;

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 256 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > maxBytes) {
        const err = new Error('payload-too-large');
        err.status = 413;
        reject(err);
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
        const err = new Error('invalid-json');
        err.status = 400;
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

function timingSafeCsrfCheck(req, expectedToken, verifyCsrf) {
  if (typeof verifyCsrf === 'function') {
    try { return Boolean(verifyCsrf(req)); } catch { return false; }
  }
  const provided = String(req.headers['x-dsh-csrf-token'] || '');
  if (!expectedToken || !provided) return false;
  const a = Buffer.from(provided, 'utf8');
  const b = Buffer.from(String(expectedToken), 'utf8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

function maskSecret(val) {
  if (typeof val !== 'string' || !val.trim()) return { hasSecret: false, maskedHint: '' };
  const s = val.trim();
  return { hasSecret: true, maskedHint: s.length >= 4 ? `****${s.slice(-2)}` : '****' };
}

function isValidHttpUrl(str) {
  try {
    const u = new URL(String(str || '').trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function sanitizeHeaders(rawHeaders) {
  const safeHeaders = {};
  const redactedKeys = [];
  let hasSecret = false;
  let maskedHint = '';

  if (rawHeaders && typeof rawHeaders === 'object' && !Array.isArray(rawHeaders)) {
    for (const [k, v] of Object.entries(rawHeaders)) {
      const key = String(k || '').trim();
      if (!key) continue;
      if (SENSITIVE_KEY_RE.test(key)) {
        redactedKeys.push(key);
        const m = maskSecret(String(v || ''));
        if (m.hasSecret) {
          hasSecret = true;
          maskedHint = m.maskedHint;
        }
      } else {
        safeHeaders[key] = String(v || '').slice(0, 200);
      }
    }
  }
  return { safeHeaders, redactedKeys, hasSecret, maskedHint };
}

function validateRuleInput(body) {
  const fieldErrors = {};
  const b = body && typeof body === 'object' ? body : {};

  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const baseURL = typeof b.baseURL === 'string' ? b.baseURL.trim() : '';
  const searchURL = typeof b.searchURL === 'string' ? b.searchURL.trim() : '';
  const version = typeof b.version === 'string' && b.version.trim() ? b.version.trim() : '1.0';
  const sourceNote = typeof b.sourceNote === 'string' ? b.sourceNote.trim() : 'user-supplied';
  const enabled = b.enabled === undefined ? true : Boolean(b.enabled);
  const timeoutMsRaw = b.timeoutMs === undefined ? 2500 : Number(b.timeoutMs);

  if (!name) fieldErrors.name = '规则名称不能为空';
  if (!baseURL) fieldErrors.baseURL = 'baseURL 不能为空';
  else if (!isValidHttpUrl(baseURL)) fieldErrors.baseURL = 'baseURL 必须是有效的 http:// 或 https:// URL';

  if (!searchURL) fieldErrors.searchURL = 'searchURL 不能为空';
  else if (!searchURL.includes('@keyword') && !isValidHttpUrl(searchURL)) {
    fieldErrors.searchURL = 'searchURL 须包含 @keyword 占位符或为有效 URL';
  }

  if (!Number.isFinite(timeoutMsRaw) || timeoutMsRaw < 100 || timeoutMsRaw > 15000) {
    fieldErrors.timeoutMs = 'timeoutMs 必须在 100–15000 毫秒之间';
  }

  const rawSel = b.selectors && typeof b.selectors === 'object' ? b.selectors : {};
  const selectors = {
    searchList: typeof rawSel.searchList === 'string' ? rawSel.searchList.trim() : '',
    searchTitle: typeof rawSel.searchTitle === 'string' ? rawSel.searchTitle.trim() : '',
    searchUrl: typeof rawSel.searchUrl === 'string' ? rawSel.searchUrl.trim() : '',
    detailTitle: typeof rawSel.detailTitle === 'string' ? rawSel.detailTitle.trim() : '',
    episodeList: typeof rawSel.episodeList === 'string' ? rawSel.episodeList.trim() : '',
    episodeName: typeof rawSel.episodeName === 'string' ? rawSel.episodeName.trim() : '',
    episodeUrl: typeof rawSel.episodeUrl === 'string' ? rawSel.episodeUrl.trim() : '',
  };

  if (!selectors.searchTitle) fieldErrors['selectors.searchTitle'] = '缺少 selectors.searchTitle';
  if (!selectors.searchUrl) fieldErrors['selectors.searchUrl'] = '缺少 selectors.searchUrl';
  if (!selectors.episodeName) fieldErrors['selectors.episodeName'] = '缺少 selectors.episodeName';
  if (!selectors.episodeUrl) fieldErrors['selectors.episodeUrl'] = '缺少 selectors.episodeUrl';

  const { safeHeaders, redactedKeys, hasSecret: hdrSecret, maskedHint: hdrHint } = sanitizeHeaders(b.headers);
  let hasSecret = hdrSecret;
  let maskedHint = hdrHint;
  for (const sk of ['token', 'apiKey', 'password', 'secret', 'cookie']) {
    if (typeof b[sk] === 'string' && b[sk].trim()) {
      redactedKeys.push(sk);
      const m = maskSecret(b[sk]);
      if (m.hasSecret) {
        hasSecret = true;
        maskedHint = m.maskedHint;
      }
    }
  }

  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };

  const id = typeof b.id === 'string' && /^[a-zA-Z0-9_-]{2,64}$/.test(b.id.trim())
    ? b.id.trim()
    : `kz-${crypto.randomBytes(4).toString('hex')}`;

  return {
    ok: true,
    rule: {
      id,
      name,
      version,
      sourceNote,
      baseURL,
      searchURL,
      enabled,
      timeoutMs: Math.round(timeoutMsRaw),
      selectors,
      headers: safeHeaders,
      hasSecret,
      maskedHint,
      redactedFields: [...new Set(redactedKeys)],
      updatedAt: new Date().toISOString(),
    },
  };
}

function toPublicRule(r) {
  return {
    id: r.id,
    name: r.name,
    version: r.version,
    sourceNote: r.sourceNote,
    baseURL: r.baseURL,
    searchURL: r.searchURL,
    enabled: Boolean(r.enabled),
    timeoutMs: r.timeoutMs,
    selectors: r.selectors,
    headers: r.headers || {},
    hasSecret: Boolean(r.hasSecret),
    maskedHint: r.hasSecret ? String(r.maskedHint || '****') : '',
    redactedFields: Array.isArray(r.redactedFields) ? r.redactedFields : [],
    updatedAt: r.updatedAt,
  };
}

function toExportRule(r) {
  return {
    format: 'kazumi-rule-v1',
    id: r.id,
    name: r.name,
    version: r.version,
    sourceNote: r.sourceNote,
    baseURL: r.baseURL,
    searchURL: r.searchURL,
    timeoutMs: r.timeoutMs,
    selectors: r.selectors,
    headers: r.headers || {},
    sensitiveStripped: true,
  };
}

function readState(stateFile) {
  if (!stateFile || !fs.existsSync(stateFile)) {
    return { builtInSourcesCount: BUILT_IN_SOURCES_COUNT, rules: [] };
  }
  try {
    const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    if (parsed && Array.isArray(parsed.rules)) {
      return { builtInSourcesCount: BUILT_IN_SOURCES_COUNT, rules: parsed.rules };
    }
  } catch {}
  return { builtInSourcesCount: BUILT_IN_SOURCES_COUNT, rules: [] };
}

function writeState(stateFile, st) {
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify({
    builtInSourcesCount: BUILT_IN_SOURCES_COUNT,
    rules: st.rules,
  }, null, 2), 'utf8');
}

function httpGetText(urlStr, timeoutMs, headers = {}) {
  return new Promise((resolve) => {
    const started = Date.now();
    let u;
    try {
      u = new URL(urlStr);
    } catch {
      return resolve({ ok: false, kind: 'unreachable', httpStatus: 502, reason: 'invalid-target-url', durationMs: Date.now() - started });
    }
    const client = u.protocol === 'https:' ? https : http;
    let settled = false;
    const done = (resObj) => {
      if (settled) return;
      settled = true;
      resolve(Object.assign(resObj, { durationMs: Date.now() - started }));
    };

    const req = client.request(u, { method: 'GET', timeout: timeoutMs, headers }, (res) => {
      const chunks = [];
      let bytes = 0;
      res.on('data', (c) => {
        bytes += c.length;
        if (bytes <= 512 * 1024) chunks.push(c);
      });
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8');
        done({ ok: true, statusCode: res.statusCode || 0, contentType: String(res.headers['content-type'] || ''), body: text });
      });
    });

    req.on('timeout', () => {
      req.destroy();
      done({ ok: false, kind: 'timeout', httpStatus: 504, reason: `request-timeout-${timeoutMs}ms` });
    });
    req.on('error', (err) => {
      const code = err && err.code ? err.code : 'NETWORK_ERROR';
      done({ ok: false, kind: 'unreachable', httpStatus: 502, reason: `network-error:${code}` });
    });
    req.end();
  });
}

function extractByDotPath(obj, dotPath) {
  if (!obj || typeof obj !== 'object' || !dotPath) return undefined;
  const parts = String(dotPath).split('.');
  let cur = obj;
  for (const p of parts) {
    if (cur == null || typeof cur !== 'object') return undefined;
    cur = cur[p];
  }
  return cur;
}

function extractAttrFromHtml(html, clsOrTag, attr) {
  const safe = String(clsOrTag || '').trim();
  if (!safe) return [];
  const results = [];
  if (safe.startsWith('.')) {
    const cls = safe.slice(1).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`<([a-z0-9]+)[^>]*class="[^"]*\\b${cls}\\b[^"]*"[^>]*>([\\s\\S]*?)<\\/\\1>`, 'gi');
    let m;
    while ((m = re.exec(html)) !== null) {
      if (attr) {
        const tagOpen = m[0].slice(0, m[0].indexOf('>') + 1);
        const am = new RegExp(`${attr}="([^"]*)"`, 'i').exec(tagOpen);
        if (am) results.push(am[1].trim());
      } else {
        results.push(m[2].replace(/<[^>]+>/g, '').trim());
      }
    }
  } else {
    const tag = safe.replace(/[^a-z0-9]/gi, '');
    if (!tag) return [];
    const re = new RegExp(`<${tag}([^>]*)>([\\s\\S]*?)<\\/${tag}>`, 'gi');
    let m;
    while ((m = re.exec(html)) !== null) {
      if (attr) {
        const am = new RegExp(`${attr}="([^"]*)"`, 'i').exec(m[1]);
        if (am) results.push(am[1].trim());
      } else {
        results.push(m[2].replace(/<[^>]+>/g, '').trim());
      }
    }
  }
  return results;
}

function resolveTargetUrl(baseURL, candidate) {
  const raw = String(candidate || '').trim();
  if (!raw) return '';
  if (isValidHttpUrl(raw)) return raw;
  try {
    return new URL(raw, baseURL).toString();
  } catch {
    return '';
  }
}

function createHw30KazumiRulesRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'data', 'hw30-kazumi-rules.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : undefined;

  const MUTATING_PATHS = [
    '/api/studio/kazumi/rules/import',
    '/api/studio/kazumi/test-parse',
  ];

  async function handleRequest(req, res, pathname) {
    if (!pathname.startsWith('/api/studio/kazumi/')) return false;
    const method = String(req.method || 'GET').toUpperCase();

    // GET /api/studio/kazumi/rules
    if (method === 'GET' && pathname === '/api/studio/kazumi/rules') {
      const st = readState(stateFile);
      sendJson(res, 200, {
        ok: true,
        builtInSourcesCount: BUILT_IN_SOURCES_COUNT,
        rules: st.rules.map(toPublicRule),
      });
      return true;
    }

    // GET /api/studio/kazumi/rules/export (all sanitized)
    if (method === 'GET' && pathname === '/api/studio/kazumi/rules/export') {
      const st = readState(stateFile);
      sendJson(res, 200, {
        ok: true,
        builtInSourcesCount: BUILT_IN_SOURCES_COUNT,
        sensitiveStripped: true,
        rules: st.rules.map(toExportRule),
      });
      return true;
    }

    // POST /api/studio/kazumi/rules/import
    if (method === 'POST' && pathname === '/api/studio/kazumi/rules/import') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (err) {
        sendJson(res, err.status || 400, { ok: false, error: err.message });
        return true;
      }
      const v = validateRuleInput(body);
      if (!v.ok) {
        sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: v.fieldErrors });
        return true;
      }
      const st = readState(stateFile);
      const idx = st.rules.findIndex((r) => r.id === v.rule.id);
      if (idx >= 0) st.rules[idx] = v.rule;
      else st.rules.push(v.rule);
      writeState(stateFile, st);
      sendJson(res, 200, {
        ok: true,
        builtInSourcesCount: BUILT_IN_SOURCES_COUNT,
        rule: toPublicRule(v.rule),
      });
      return true;
    }

    // Single-rule export/PATCH/DELETE: /api/studio/kazumi/rules/:id(/export)?
    const mRule = pathname.match(/^\/api\/studio\/kazumi\/rules\/([a-zA-Z0-9_-]+)(\/export)?$/);
    if (mRule) {
      const ruleId = mRule[1];
      const isExport = Boolean(mRule[2]);

      if (method === 'GET' && isExport) {
        const st = readState(stateFile);
        const found = st.rules.find((r) => r.id === ruleId);
        if (!found) {
          sendJson(res, 404, { ok: false, error: 'rule-not-found' });
          return true;
        }
        sendJson(res, 200, { ok: true, rule: toExportRule(found) });
        return true;
      }

      if (!isExport && (method === 'PATCH' || method === 'DELETE')) {
        if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) {
          sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
          return true;
        }
        const st = readState(stateFile);
        const idx = st.rules.findIndex((r) => r.id === ruleId);
        if (idx < 0) {
          sendJson(res, 404, { ok: false, error: 'rule-not-found' });
          return true;
        }
        if (method === 'DELETE') {
          st.rules.splice(idx, 1);
          writeState(stateFile, st);
          sendJson(res, 200, { ok: true, deletedId: ruleId, remaining: st.rules.length });
          return true;
        }
        // PATCH toggle enabled
        let body;
        try { body = await readJsonBody(req); } catch (err) {
          sendJson(res, err.status || 400, { ok: false, error: err.message });
          return true;
        }
        if (body.enabled !== undefined && typeof body.enabled !== 'boolean') {
          sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { enabled: 'enabled 必须是布尔值' } });
          return true;
        }
        if (typeof body.enabled === 'boolean') st.rules[idx].enabled = body.enabled;
        if (typeof body.name === 'string' && body.name.trim()) st.rules[idx].name = body.name.trim();
        st.rules[idx].updatedAt = new Date().toISOString();
        writeState(stateFile, st);
        sendJson(res, 200, { ok: true, rule: toPublicRule(st.rules[idx]) });
        return true;
      }
    }

    // POST /api/studio/kazumi/test-parse (3-stage: search -> detail -> episodes)
    if (method === 'POST' && pathname === '/api/studio/kazumi/test-parse') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (err) {
        sendJson(res, err.status || 400, { ok: false, error: err.message });
        return true;
      }
      const fieldErrors = {};
      const ruleId = typeof body.ruleId === 'string' ? body.ruleId.trim() : '';
      const keyword = typeof body.keyword === 'string' ? body.keyword.trim() : '';
      if (!ruleId) fieldErrors.ruleId = '请选择已导入的规则';
      if (!keyword) fieldErrors.keyword = '请输入测试关键词';
      if (Object.keys(fieldErrors).length > 0) {
        sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors });
        return true;
      }

      const st = readState(stateFile);
      const rule = st.rules.find((r) => r.id === ruleId);
      if (!rule) {
        sendJson(res, 404, { ok: false, error: 'rule-not-found' });
        return true;
      }
      if (!rule.enabled) {
        sendJson(res, 409, { ok: false, code: 'rule-disabled', error: '该规则当前已停用' });
        return true;
      }

      const startedAll = Date.now();
      const timeoutMs = Number.isFinite(Number(body.timeoutMs))
        ? Math.min(Math.max(Number(body.timeoutMs), 50), 15000)
        : (rule.timeoutMs || 2500);

      // Stage 1: Search
      const searchTarget = rule.searchURL.includes('@keyword')
        ? resolveTargetUrl(rule.baseURL, rule.searchURL.replace(/@keyword/g, encodeURIComponent(keyword)))
        : resolveTargetUrl(rule.baseURL, rule.searchURL);

      const sRes = await httpGetText(searchTarget, timeoutMs, rule.headers || {});
      if (!sRes.ok) {
        sendJson(res, sRes.httpStatus, {
          ok: false,
          stage: 'search',
          reason: sRes.reason,
          durationMs: Date.now() - startedAll,
        });
        return true;
      }

      let searchItems = [];
      if (sRes.contentType.includes('json') || sRes.body.trim().startsWith('{') || sRes.body.trim().startsWith('[')) {
        try {
          const parsed = JSON.parse(sRes.body);
          const arr = Array.isArray(parsed) ? parsed : (extractByDotPath(parsed, rule.selectors.searchList) || parsed.items || []);
          if (Array.isArray(arr)) {
            searchItems = arr.map((it) => ({
              title: String(it[rule.selectors.searchTitle] || '').trim(),
              url: resolveTargetUrl(rule.baseURL, it[rule.selectors.searchUrl]),
            })).filter((it) => it.title && it.url);
          }
        } catch {}
      } else {
        const titles = extractAttrFromHtml(sRes.body, rule.selectors.searchTitle, '');
        const urls = extractAttrFromHtml(sRes.body, rule.selectors.searchUrl, 'href');
        const len = Math.min(titles.length, urls.length);
        for (let i = 0; i < len; i++) {
          const u = resolveTargetUrl(rule.baseURL, urls[i]);
          if (titles[i] && u) searchItems.push({ title: titles[i], url: u });
        }
      }

      if (searchItems.length === 0) {
        sendJson(res, 422, {
          ok: false,
          stage: 'search',
          reason: 'no-search-match',
          durationMs: Date.now() - startedAll,
        });
        return true;
      }

      // Stage 2: Detail
      const detailTarget = searchItems[0].url;
      const dRes = await httpGetText(detailTarget, timeoutMs, rule.headers || {});
      if (!dRes.ok) {
        sendJson(res, dRes.httpStatus, {
          ok: false,
          stage: 'detail',
          reason: dRes.reason,
          durationMs: Date.now() - startedAll,
        });
        return true;
      }

      let detailTitle = '';
      let episodes = [];
      if (dRes.contentType.includes('json') || dRes.body.trim().startsWith('{')) {
        try {
          const parsed = JSON.parse(dRes.body);
          detailTitle = String(parsed[rule.selectors.detailTitle] || parsed.title || searchItems[0].title).trim();
          const epArr = extractByDotPath(parsed, rule.selectors.episodeList) || parsed.episodes || [];
          if (Array.isArray(epArr)) {
            episodes = epArr.map((ep) => ({
              name: String(ep[rule.selectors.episodeName] || '').trim(),
              url: resolveTargetUrl(rule.baseURL, ep[rule.selectors.episodeUrl]),
            })).filter((ep) => ep.name && ep.url);
          }
        } catch {}
      } else {
        const dt = extractAttrFromHtml(dRes.body, rule.selectors.detailTitle, '');
        detailTitle = dt[0] || searchItems[0].title;
        const epNames = extractAttrFromHtml(dRes.body, rule.selectors.episodeName, '');
        const epUrls = extractAttrFromHtml(dRes.body, rule.selectors.episodeUrl, 'href');
        const len = Math.min(epNames.length, epUrls.length);
        for (let i = 0; i < len; i++) {
          const u = resolveTargetUrl(rule.baseURL, epUrls[i]);
          if (epNames[i] && u) episodes.push({ name: epNames[i], url: u });
        }
      }

      // Stage 3: Episode validation
      if (episodes.length === 0) {
        sendJson(res, 422, {
          ok: false,
          stage: 'episodes',
          reason: 'missing-episodes',
          detailTitle,
          durationMs: Date.now() - startedAll,
        });
        return true;
      }

      sendJson(res, 200, {
        ok: true,
        builtInSourcesCount: BUILT_IN_SOURCES_COUNT,
        ruleId: rule.id,
        keyword,
        durationMs: Date.now() - startedAll,
        stages: {
          search: { count: searchItems.length, items: searchItems.slice(0, 5), durationMs: sRes.durationMs },
          detail: { title: detailTitle, url: detailTarget, durationMs: dRes.durationMs },
          episodes: { count: episodes.length, items: episodes.slice(0, 20) },
        },
      });
      return true;
    }

    sendJson(res, 404, { ok: false, code: 'not-found' });
    return true;
  }

  return {
    name: 'hw30',
    MUTATING_PATHS,
    builtInSourcesCount: BUILT_IN_SOURCES_COUNT,
    handleRequest,
  };
}

module.exports = {
  BUILT_IN_SOURCES_COUNT,
  createHw30KazumiRulesRoutes,
  validateRuleInput,
  sanitizeHeaders,
};
