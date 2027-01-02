'use strict';

/**
 * HW32 (20270102-ae102): Video Upscale/Frame-Interpolation framework + SFX extension preview framework.
 * Hard guardrails:
 *   - builtInEnginesCount === 0, builtInSfxLibrariesCount === 0.
 *   - All mutating routes enforce timingSafeEqual x-dsh-csrf-token -> 403.
 *   - Secret redaction on storage, readback (hasSecret/maskedHint), and export (sensitiveStripped: true).
 *   - Real generated local PCM WAV for SFX preview.
 *   - Honest status codes: 400 fieldErrors, 403 csrf, 409 disabled, 422 missing metadata, 502 unreachable, 503 feature-disabled, 504 timeout.
 */

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const https = require('node:https');
const crypto = require('node:crypto');

const BUILT_IN_ENGINES_COUNT = 0;
const BUILT_IN_SFX_LIBRARIES_COUNT = 0;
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
      try { resolve(JSON.parse(raw)); } catch {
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

function sanitizeSecrets(body) {
  const b = body && typeof body === 'object' ? body : {};
  const safeHeaders = {};
  const redactedFields = [];
  let hasSecret = false;
  let maskedHint = '';
  if (b.headers && typeof b.headers === 'object' && !Array.isArray(b.headers)) {
    for (const [k, v] of Object.entries(b.headers)) {
      const key = String(k || '').trim();
      if (!key) continue;
      if (SENSITIVE_KEY_RE.test(key)) {
        redactedFields.push(key);
        const m = maskSecret(String(v || ''));
        if (m.hasSecret) { hasSecret = true; maskedHint = m.maskedHint; }
      } else {
        safeHeaders[key] = String(v || '').slice(0, 200);
      }
    }
  }
  for (const sk of ['token', 'apiKey', 'password', 'secret', 'cookie']) {
    if (typeof b[sk] === 'string' && b[sk].trim()) {
      redactedFields.push(sk);
      const m = maskSecret(b[sk]);
      if (m.hasSecret) { hasSecret = true; maskedHint = m.maskedHint; }
    }
  }
  return { safeHeaders, redactedFields: [...new Set(redactedFields)], hasSecret, maskedHint };
}

function generateTestSfxWavBuffer(durationSec = 0.8, sampleRate = 8000) {
  const numSamples = Math.max(1, Math.floor(durationSec * sampleRate));
  const dataBytes = numSamples * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16);
  buf.writeUInt16LE(1, 20);
  buf.writeUInt16LE(1, 22);
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const env = Math.max(0, 1 - t / durationSec);
    const sample = Math.sin(2 * Math.PI * 660 * t) * env;
    buf.writeInt16LE(Math.round(sample * 9000), 44 + i * 2);
  }
  return buf;
}

function httpJsonRequest(urlStr, method, payloadObj, timeoutMs, headers = {}) {
  return new Promise((resolve) => {
    const started = Date.now();
    let u;
    try { u = new URL(urlStr); } catch {
      return resolve({ ok: false, httpStatus: 400, reason: 'invalid-url', durationMs: Date.now() - started });
    }
    const client = u.protocol === 'https:' ? https : http;
    const data = payloadObj !== undefined ? JSON.stringify(payloadObj) : null;
    const reqHdrs = Object.assign({}, headers);
    if (data !== null) {
      reqHdrs['Content-Type'] = 'application/json';
      reqHdrs['Content-Length'] = Buffer.byteLength(data);
    }
    let settled = false;
    const done = (obj) => {
      if (settled) return;
      settled = true;
      resolve(Object.assign(obj, { durationMs: Date.now() - started }));
    };
    const req = client.request(u, { method, timeout: timeoutMs, headers: reqHdrs }, (res) => {
      const chunks = [];
      let bytes = 0;
      res.on('data', (c) => {
        bytes += c.length;
        if (bytes <= 512 * 1024) chunks.push(c);
      });
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try { json = JSON.parse(raw); } catch {}
        done({ ok: true, statusCode: res.statusCode || 0, raw, json });
      });
    });
    req.on('timeout', () => {
      req.destroy();
      done({ ok: false, httpStatus: 504, reason: `request-timeout-${timeoutMs}ms` });
    });
    req.on('error', (err) => {
      done({ ok: false, httpStatus: 502, reason: `network-error:${err && err.code ? err.code : 'UNKNOWN'}` });
    });
    if (data !== null) req.write(data);
    req.end();
  });
}

function readState(stateFile) {
  if (!stateFile || !fs.existsSync(stateFile)) {
    return { builtInEnginesCount: BUILT_IN_ENGINES_COUNT, builtInSfxLibrariesCount: BUILT_IN_SFX_LIBRARIES_COUNT, engines: [], sfxLibraries: [] };
  }
  try {
    const p = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    return {
      builtInEnginesCount: BUILT_IN_ENGINES_COUNT,
      builtInSfxLibrariesCount: BUILT_IN_SFX_LIBRARIES_COUNT,
      engines: Array.isArray(p.engines) ? p.engines : [],
      sfxLibraries: Array.isArray(p.sfxLibraries) ? p.sfxLibraries : [],
    };
  } catch {
    return { builtInEnginesCount: BUILT_IN_ENGINES_COUNT, builtInSfxLibrariesCount: BUILT_IN_SFX_LIBRARIES_COUNT, engines: [], sfxLibraries: [] };
  }
}

function writeState(stateFile, st) {
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify({
    builtInEnginesCount: BUILT_IN_ENGINES_COUNT,
    builtInSfxLibrariesCount: BUILT_IN_SFX_LIBRARIES_COUNT,
    engines: st.engines,
    sfxLibraries: st.sfxLibraries,
  }, null, 2), 'utf8');
}

function toPublic(it) {
  const c = Object.assign({}, it);
  c.hasSecret = Boolean(it.hasSecret);
  c.maskedHint = it.hasSecret ? String(it.maskedHint || '****') : '';
  return c;
}

function toExport(it, format) {
  const c = toPublic(it);
  delete c.hasSecret;
  delete c.maskedHint;
  delete c.redactedFields;
  c.format = format;
  c.sensitiveStripped = true;
  return c;
}

function resolveUrl(baseURL, p) {
  if (isValidHttpUrl(p)) return p;
  try { return new URL(String(p || ''), baseURL).toString(); } catch { return ''; }
}

function createHw32EnhanceSfxRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'data', 'hw32-enhance-sfx.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : undefined;
  const cachedWav = generateTestSfxWavBuffer(0.8, 8000);

  const MUTATING_PATHS = [
    '/api/studio/hw32/enhance/engines/import',
    '/api/studio/hw32/enhance/jobs',
    '/api/studio/hw32/sfx/libraries/import',
    '/api/studio/hw32/sfx/test-browse',
  ];

  async function handleRequest(req, res, pathname) {
    if (!pathname.startsWith('/api/studio/hw32/')) return false;
    const method = String(req.method || 'GET').toUpperCase();

    // Real generated test WAV for SFX preview
    if (method === 'GET' && pathname === '/api/studio/hw32/sfx/test-sfx.wav') {
      res.writeHead(200, {
        'Content-Type': 'audio/wav',
        'Content-Length': cachedWav.length,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-store',
      });
      res.end(cachedWav);
      return true;
    }

    // --- Enhance Engines CRUD ---
    if (method === 'GET' && pathname === '/api/studio/hw32/enhance/engines') {
      const st = readState(stateFile);
      return sendJson(res, 200, { ok: true, builtInEnginesCount: BUILT_IN_ENGINES_COUNT, engines: st.engines.map(toPublic) }), true;
    }
    if (method === 'GET' && pathname === '/api/studio/hw32/enhance/engines/export') {
      const st = readState(stateFile);
      return sendJson(res, 200, { ok: true, builtInEnginesCount: BUILT_IN_ENGINES_COUNT, sensitiveStripped: true, engines: st.engines.map((x) => toExport(x, 'enhance-engine-v1')) }), true;
    }
    if (method === 'POST' && pathname === '/api/studio/hw32/enhance/engines/import') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let b; try { b = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      const fieldErrors = {};
      const name = typeof b.name === 'string' ? b.name.trim() : '';
      const baseURL = typeof b.baseURL === 'string' ? b.baseURL.trim() : '';
      const timeoutMsRaw = b.timeoutMs === undefined ? 2500 : Number(b.timeoutMs);
      if (!name) fieldErrors.name = '引擎名称不能为空';
      if (!baseURL || !isValidHttpUrl(baseURL)) fieldErrors.baseURL = 'baseURL 必须是有效的 http:// 或 https:// URL';
      if (!Number.isFinite(timeoutMsRaw) || timeoutMsRaw < 50 || timeoutMsRaw > 15000) fieldErrors.timeoutMs = 'timeoutMs 必须在 50–15000 毫秒之间';
      if (Object.keys(fieldErrors).length > 0) return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors }), true;
      const sec = sanitizeSecrets(b);
      const id = typeof b.id === 'string' && /^[a-zA-Z0-9_-]{2,64}$/.test(b.id.trim()) ? b.id.trim() : `en-${crypto.randomBytes(4).toString('hex')}`;
      const item = {
        id, name, version: String(b.version || '1.0'), baseURL,
        submitPath: String(b.submitPath || '/enhance/submit'),
        enabled: b.enabled === undefined ? true : Boolean(b.enabled),
        timeoutMs: Math.round(timeoutMsRaw),
        headers: sec.safeHeaders, hasSecret: sec.hasSecret, maskedHint: sec.maskedHint, redactedFields: sec.redactedFields,
        updatedAt: new Date().toISOString(),
      };
      const st = readState(stateFile);
      const idx = st.engines.findIndex((x) => x.id === id);
      if (idx >= 0) st.engines[idx] = item; else st.engines.push(item);
      writeState(stateFile, st);
      return sendJson(res, 200, { ok: true, builtInEnginesCount: BUILT_IN_ENGINES_COUNT, engine: toPublic(item) }), true;
    }
    const mEng = pathname.match(/^\/api\/studio\/hw32\/enhance\/engines\/([a-zA-Z0-9_-]+)$/);
    if (mEng && (method === 'PATCH' || method === 'DELETE')) {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      const st = readState(stateFile);
      const idx = st.engines.findIndex((x) => x.id === mEng[1]);
      if (idx < 0) return sendJson(res, 404, { ok: false, error: 'engine-not-found' }), true;
      if (method === 'DELETE') {
        st.engines.splice(idx, 1);
        writeState(stateFile, st);
        return sendJson(res, 200, { ok: true, deletedId: mEng[1], remaining: st.engines.length }), true;
      }
      let b; try { b = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      if (typeof b.enabled === 'boolean') st.engines[idx].enabled = b.enabled;
      st.engines[idx].updatedAt = new Date().toISOString();
      writeState(stateFile, st);
      return sendJson(res, 200, { ok: true, engine: toPublic(st.engines[idx]) }), true;
    }

    // --- Enhance 3-stage job test (submit -> poll -> result metadata) ---
    if (method === 'POST' && pathname === '/api/studio/hw32/enhance/jobs') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let b; try { b = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      const fieldErrors = {};
      const scale = String(b.scale || '2x');
      const fps = String(b.fps || '60fps');
      if (!['2x', '4x'].includes(scale)) fieldErrors.scale = '倍率仅支持 2x 或 4x';
      if (!['30fps', '60fps'].includes(fps)) fieldErrors.fps = '补帧档位仅支持 30fps 或 60fps';
      if (Object.keys(fieldErrors).length > 0) return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors }), true;

      const st = readState(stateFile);
      const engineId = typeof b.engineId === 'string' ? b.engineId.trim() : '';
      const eng = engineId ? st.engines.find((x) => x.id === engineId) : st.engines[0];
      if (!eng) {
        return sendJson(res, 503, { ok: false, code: 'feature-disabled', error: '未配置用户自备超分补帧引擎（builtInEnginesCount=0）' }), true;
      }
      if (!eng.enabled) return sendJson(res, 409, { ok: false, code: 'engine-disabled', error: '该引擎当前已停用' }), true;

      const started = Date.now();
      const timeoutMs = Number.isFinite(Number(b.timeoutMs)) ? Math.min(Math.max(Number(b.timeoutMs), 50), 15000) : (eng.timeoutMs || 2500);

      // Stage 1: Submit
      const subRes = await httpJsonRequest(resolveUrl(eng.baseURL, eng.submitPath), 'POST', { scale, fps }, timeoutMs, eng.headers || {});
      if (!subRes.ok) return sendJson(res, subRes.httpStatus, { ok: false, stage: 'submit', reason: subRes.reason, durationMs: Date.now() - started }), true;
      if (!subRes.json || !subRes.json.jobId || !subRes.json.statusUrl) {
        return sendJson(res, 422, { ok: false, stage: 'submit', reason: 'missing-job-fields', durationMs: Date.now() - started }), true;
      }

      // Stage 2: Poll status
      const pollRes = await httpJsonRequest(resolveUrl(eng.baseURL, subRes.json.statusUrl), 'GET', undefined, timeoutMs, eng.headers || {});
      if (!pollRes.ok) return sendJson(res, pollRes.httpStatus, { ok: false, stage: 'poll', reason: pollRes.reason, durationMs: Date.now() - started }), true;
      if (!pollRes.json || !pollRes.json.resultUrl) {
        return sendJson(res, 422, { ok: false, stage: 'poll', reason: 'missing-result-url', durationMs: Date.now() - started }), true;
      }

      // Stage 3: Result metadata
      const metaRes = await httpJsonRequest(resolveUrl(eng.baseURL, pollRes.json.resultUrl), 'GET', undefined, timeoutMs, eng.headers || {});
      if (!metaRes.ok) return sendJson(res, metaRes.httpStatus, { ok: false, stage: 'result', reason: metaRes.reason, durationMs: Date.now() - started }), true;
      const m = metaRes.json;
      if (!m || !m.resolution || typeof m.frameCount !== 'number' || typeof m.durationSec !== 'number') {
        return sendJson(res, 422, { ok: false, stage: 'result', reason: 'missing-result-metadata', durationMs: Date.now() - started }), true;
      }

      return sendJson(res, 200, {
        ok: true,
        builtInEnginesCount: BUILT_IN_ENGINES_COUNT,
        engineId: eng.id,
        durationMs: Date.now() - started,
        stages: {
          submit: { jobId: subRes.json.jobId, scale, fps },
          poll: { status: pollRes.json.status || 'done', progress: Number(pollRes.json.progress ?? 100) },
          result: { resolution: String(m.resolution), frameCount: m.frameCount, durationSec: m.durationSec },
        },
      }), true;
    }

    // --- SFX Libraries CRUD ---
    if (method === 'GET' && pathname === '/api/studio/hw32/sfx/libraries') {
      const st = readState(stateFile);
      return sendJson(res, 200, { ok: true, builtInSfxLibrariesCount: BUILT_IN_SFX_LIBRARIES_COUNT, libraries: st.sfxLibraries.map(toPublic) }), true;
    }
    if (method === 'GET' && pathname === '/api/studio/hw32/sfx/libraries/export') {
      const st = readState(stateFile);
      return sendJson(res, 200, { ok: true, builtInSfxLibrariesCount: BUILT_IN_SFX_LIBRARIES_COUNT, sensitiveStripped: true, libraries: st.sfxLibraries.map((x) => toExport(x, 'sfx-library-v1')) }), true;
    }
    if (method === 'POST' && pathname === '/api/studio/hw32/sfx/libraries/import') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let b; try { b = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      const fieldErrors = {};
      const name = typeof b.name === 'string' ? b.name.trim() : '';
      const baseURL = typeof b.baseURL === 'string' ? b.baseURL.trim() : '';
      const timeoutMsRaw = b.timeoutMs === undefined ? 2500 : Number(b.timeoutMs);
      if (!name) fieldErrors.name = '音效库名称不能为空';
      if (!baseURL || !isValidHttpUrl(baseURL)) fieldErrors.baseURL = 'baseURL 必须是有效的 http:// 或 https:// URL';
      if (!Number.isFinite(timeoutMsRaw) || timeoutMsRaw < 50 || timeoutMsRaw > 15000) fieldErrors.timeoutMs = 'timeoutMs 必须在 50–15000 毫秒之间';
      if (Object.keys(fieldErrors).length > 0) return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors }), true;
      const sec = sanitizeSecrets(b);
      const id = typeof b.id === 'string' && /^[a-zA-Z0-9_-]{2,64}$/.test(b.id.trim()) ? b.id.trim() : `sfx-${crypto.randomBytes(4).toString('hex')}`;
      const item = {
        id, name, version: String(b.version || '1.0'), baseURL,
        categoriesPath: String(b.categoriesPath || '/sfx/categories'),
        enabled: b.enabled === undefined ? true : Boolean(b.enabled),
        timeoutMs: Math.round(timeoutMsRaw),
        headers: sec.safeHeaders, hasSecret: sec.hasSecret, maskedHint: sec.maskedHint, redactedFields: sec.redactedFields,
        updatedAt: new Date().toISOString(),
      };
      const st = readState(stateFile);
      const idx = st.sfxLibraries.findIndex((x) => x.id === id);
      if (idx >= 0) st.sfxLibraries[idx] = item; else st.sfxLibraries.push(item);
      writeState(stateFile, st);
      return sendJson(res, 200, { ok: true, builtInSfxLibrariesCount: BUILT_IN_SFX_LIBRARIES_COUNT, library: toPublic(item) }), true;
    }
    const mSfx = pathname.match(/^\/api\/studio\/hw32\/sfx\/libraries\/([a-zA-Z0-9_-]+)$/);
    if (mSfx && (method === 'PATCH' || method === 'DELETE')) {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      const st = readState(stateFile);
      const idx = st.sfxLibraries.findIndex((x) => x.id === mSfx[1]);
      if (idx < 0) return sendJson(res, 404, { ok: false, error: 'library-not-found' }), true;
      if (method === 'DELETE') {
        st.sfxLibraries.splice(idx, 1);
        writeState(stateFile, st);
        return sendJson(res, 200, { ok: true, deletedId: mSfx[1], remaining: st.sfxLibraries.length }), true;
      }
      let b; try { b = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      if (typeof b.enabled === 'boolean') st.sfxLibraries[idx].enabled = b.enabled;
      st.sfxLibraries[idx].updatedAt = new Date().toISOString();
      writeState(stateFile, st);
      return sendJson(res, 200, { ok: true, library: toPublic(st.sfxLibraries[idx]) }), true;
    }

    // --- SFX 3-stage browse test (categories -> list -> previewUrl) ---
    if (method === 'POST' && pathname === '/api/studio/hw32/sfx/test-browse') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let b; try { b = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      const libraryId = typeof b.libraryId === 'string' ? b.libraryId.trim() : '';
      if (!libraryId) return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { libraryId: '请选择已导入音效库' } }), true;
      const st = readState(stateFile);
      const lib = st.sfxLibraries.find((x) => x.id === libraryId);
      if (!lib) return sendJson(res, 404, { ok: false, error: 'library-not-found' }), true;
      if (!lib.enabled) return sendJson(res, 409, { ok: false, code: 'library-disabled', error: '该音效库已停用' }), true;

      const started = Date.now();
      const timeoutMs = Number.isFinite(Number(b.timeoutMs)) ? Math.min(Math.max(Number(b.timeoutMs), 50), 15000) : (lib.timeoutMs || 2500);

      // Stage 1: Categories
      const cRes = await httpJsonRequest(resolveUrl(lib.baseURL, lib.categoriesPath), 'GET', undefined, timeoutMs, lib.headers || {});
      if (!cRes.ok) return sendJson(res, cRes.httpStatus, { ok: false, stage: 'categories', reason: cRes.reason, durationMs: Date.now() - started }), true;
      const cats = cRes.json && Array.isArray(cRes.json.categories) ? cRes.json.categories : [];
      if (cats.length === 0 || !cats[0].listUrl) return sendJson(res, 422, { ok: false, stage: 'categories', reason: 'missing-categories', durationMs: Date.now() - started }), true;

      // Stage 2: List
      const lRes = await httpJsonRequest(resolveUrl(lib.baseURL, cats[0].listUrl), 'GET', undefined, timeoutMs, lib.headers || {});
      if (!lRes.ok) return sendJson(res, lRes.httpStatus, { ok: false, stage: 'list', reason: lRes.reason, durationMs: Date.now() - started }), true;
      const items = lRes.json && Array.isArray(lRes.json.items) ? lRes.json.items : [];
      if (items.length === 0 || !items[0].previewUrl) return sendJson(res, 422, { ok: false, stage: 'preview', reason: 'missing-preview-url', durationMs: Date.now() - started }), true;

      return sendJson(res, 200, {
        ok: true,
        builtInSfxLibrariesCount: BUILT_IN_SFX_LIBRARIES_COUNT,
        durationMs: Date.now() - started,
        stages: {
          categories: { count: cats.length, first: cats[0].name || 'default' },
          list: { count: items.length, firstTitle: items[0].title || 'sfx' },
          preview: { previewUrl: resolveUrl(lib.baseURL, items[0].previewUrl) },
        },
      }), true;
    }

    return sendJson(res, 404, { ok: false, code: 'not-found' }), true;
  }

  return {
    name: 'hw32',
    MUTATING_PATHS,
    builtInEnginesCount: BUILT_IN_ENGINES_COUNT,
    builtInSfxLibrariesCount: BUILT_IN_SFX_LIBRARIES_COUNT,
    handleRequest,
  };
}

module.exports = {
  BUILT_IN_ENGINES_COUNT,
  BUILT_IN_SFX_LIBRARIES_COUNT,
  createHw32EnhanceSfxRoutes,
  generateTestSfxWavBuffer,
};
