'use strict';

/**
 * HW31 (20270102-ae101): MusicFree/LX-style music parser framework + Short-video parser & user script framework.
 * Hard guardrails:
 *   - builtInSourcesCount === 0, builtInScriptsCount === 0.
 *   - All mutating routes enforce timingSafeEqual x-dsh-csrf-token -> 403.
 *   - Sensitive headers/fields are redacted on storage, never echoed, and stripped on export.
 *   - Real generated local PCM WAV for audio preview testing.
 *   - Honest error status codes: 400 fieldErrors, 403 csrf, 409 disabled, 422 missing/mismatch, 502 unreachable, 504 timeout.
 */

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const https = require('node:https');
const crypto = require('node:crypto');

const BUILT_IN_SOURCES_COUNT = 0;
const BUILT_IN_SCRIPTS_COUNT = 0;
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

function sanitizeHeadersAndSecrets(body) {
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

function generateTestWavBuffer(durationSec = 1.0, sampleRate = 8000, freqHz = 440) {
  const numSamples = Math.max(1, Math.floor(durationSec * sampleRate));
  const dataBytes = numSamples * 2;
  const buf = Buffer.alloc(44 + dataBytes);
  buf.write('RIFF', 0);
  buf.writeUInt32LE(36 + dataBytes, 4);
  buf.write('WAVE', 8);
  buf.write('fmt ', 12);
  buf.writeUInt32LE(16, 16); // PCM
  buf.writeUInt16LE(1, 20);  // AudioFormat 1 = PCM
  buf.writeUInt16LE(1, 22);  // Mono
  buf.writeUInt32LE(sampleRate, 24);
  buf.writeUInt32LE(sampleRate * 2, 28);
  buf.writeUInt16LE(2, 32);
  buf.writeUInt16LE(16, 34);
  buf.write('data', 36);
  buf.writeUInt32LE(dataBytes, 40);
  for (let i = 0; i < numSamples; i++) {
    const sample = Math.sin((2 * Math.PI * freqHz * i) / sampleRate);
    buf.writeInt16LE(Math.round(sample * 8000), 44 + i * 2);
  }
  return buf;
}

function readState(stateFile) {
  if (!stateFile || !fs.existsSync(stateFile)) {
    return { builtInSourcesCount: BUILT_IN_SOURCES_COUNT, builtInScriptsCount: BUILT_IN_SCRIPTS_COUNT, musicSources: [], videoScripts: [] };
  }
  try {
    const p = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    return {
      builtInSourcesCount: BUILT_IN_SOURCES_COUNT,
      builtInScriptsCount: BUILT_IN_SCRIPTS_COUNT,
      musicSources: Array.isArray(p.musicSources) ? p.musicSources : [],
      videoScripts: Array.isArray(p.videoScripts) ? p.videoScripts : [],
    };
  } catch {
    return { builtInSourcesCount: BUILT_IN_SOURCES_COUNT, builtInScriptsCount: BUILT_IN_SCRIPTS_COUNT, musicSources: [], videoScripts: [] };
  }
}

function writeState(stateFile, st) {
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify({
    builtInSourcesCount: BUILT_IN_SOURCES_COUNT,
    builtInScriptsCount: BUILT_IN_SCRIPTS_COUNT,
    musicSources: st.musicSources,
    videoScripts: st.videoScripts,
  }, null, 2), 'utf8');
}

function httpGetFollowRedirects(urlStr, timeoutMs, headers = {}, maxRedirects = 5) {
  return new Promise((resolve) => {
    const started = Date.now();
    const redirectChain = [];

    function step(currentUrl, remaining) {
      let u;
      try { u = new URL(currentUrl); } catch {
        return resolve({ ok: false, httpStatus: 400, reason: 'invalid-url', redirectChain, durationMs: Date.now() - started });
      }
      const client = u.protocol === 'https:' ? https : http;
      let settled = false;
      const done = (obj) => {
        if (settled) return;
        settled = true;
        resolve(Object.assign(obj, { redirectChain, finalUrl: currentUrl, durationMs: Date.now() - started }));
      };

      const req = client.request(u, { method: 'GET', timeout: timeoutMs, headers }, (res) => {
        const sc = res.statusCode || 0;
        const loc = res.headers.location;
        if (sc >= 300 && sc < 400 && loc && remaining > 0) {
          res.resume();
          let nextUrl;
          try { nextUrl = new URL(loc, u).toString(); } catch {
            return done({ ok: false, httpStatus: 502, reason: 'invalid-redirect-location' });
          }
          redirectChain.push({ from: currentUrl, status: sc, to: nextUrl });
          return step(nextUrl, remaining - 1);
        }
        const chunks = [];
        let bytes = 0;
        res.on('data', (c) => {
          bytes += c.length;
          if (bytes <= 512 * 1024) chunks.push(c);
        });
        res.on('end', () => {
          done({
            ok: true,
            statusCode: sc,
            contentType: String(res.headers['content-type'] || ''),
            body: Buffer.concat(chunks).toString('utf8'),
          });
        });
      });
      req.on('timeout', () => {
        req.destroy();
        done({ ok: false, httpStatus: 504, reason: `request-timeout-${timeoutMs}ms` });
      });
      req.on('error', (err) => {
        done({ ok: false, httpStatus: 502, reason: `network-error:${err && err.code ? err.code : 'UNKNOWN'}` });
      });
      req.end();
    }

    step(urlStr, maxRedirects);
  });
}

function validateMusicSource(body) {
  const fieldErrors = {};
  const b = body && typeof body === 'object' ? body : {};
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const baseURL = typeof b.baseURL === 'string' ? b.baseURL.trim() : '';
  const searchURL = typeof b.searchURL === 'string' ? b.searchURL.trim() : '';
  const version = typeof b.version === 'string' && b.version.trim() ? b.version.trim() : '1.0';
  const sourceNote = typeof b.sourceNote === 'string' ? b.sourceNote.trim() : 'user-supplied';
  const timeoutMsRaw = b.timeoutMs === undefined ? 2500 : Number(b.timeoutMs);

  if (!name) fieldErrors.name = '音源名称不能为空';
  if (!baseURL) fieldErrors.baseURL = 'baseURL 不能为空';
  else if (!isValidHttpUrl(baseURL)) fieldErrors.baseURL = 'baseURL 必须是有效的 http:// 或 https:// URL';
  if (!searchURL) fieldErrors.searchURL = 'searchURL 不能为空';
  if (!Number.isFinite(timeoutMsRaw) || timeoutMsRaw < 50 || timeoutMsRaw > 15000) {
    fieldErrors.timeoutMs = 'timeoutMs 必须在 50–15000 毫秒之间';
  }
  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };

  const sec = sanitizeHeadersAndSecrets(b);
  const id = typeof b.id === 'string' && /^[a-zA-Z0-9_-]{2,64}$/.test(b.id.trim())
    ? b.id.trim()
    : `ms-${crypto.randomBytes(4).toString('hex')}`;

  return {
    ok: true,
    item: {
      id, name, version, sourceNote, baseURL, searchURL,
      enabled: b.enabled === undefined ? true : Boolean(b.enabled),
      timeoutMs: Math.round(timeoutMsRaw),
      headers: sec.safeHeaders,
      hasSecret: sec.hasSecret,
      maskedHint: sec.maskedHint,
      redactedFields: sec.redactedFields,
      updatedAt: new Date().toISOString(),
    },
  };
}

function validateVideoScript(body) {
  const fieldErrors = {};
  const b = body && typeof body === 'object' ? body : {};
  const name = typeof b.name === 'string' ? b.name.trim() : '';
  const pattern = typeof b.pattern === 'string' ? b.pattern.trim() : '';
  const version = typeof b.version === 'string' && b.version.trim() ? b.version.trim() : '1.0';
  const sourceNote = typeof b.sourceNote === 'string' ? b.sourceNote.trim() : 'user-supplied';
  const parserEndpoint = typeof b.parserEndpoint === 'string' ? b.parserEndpoint.trim() : '';

  if (!name) fieldErrors.name = '脚本名称不能为空';
  if (!pattern) fieldErrors.pattern = '匹配 pattern 不能为空';
  if (parserEndpoint && !isValidHttpUrl(parserEndpoint)) {
    fieldErrors.parserEndpoint = 'parserEndpoint 必须是有效的 http:// 或 https:// URL';
  }
  if (Object.keys(fieldErrors).length > 0) return { ok: false, fieldErrors };

  const sec = sanitizeHeadersAndSecrets(b);
  const id = typeof b.id === 'string' && /^[a-zA-Z0-9_-]{2,64}$/.test(b.id.trim())
    ? b.id.trim()
    : `vs-${crypto.randomBytes(4).toString('hex')}`;

  return {
    ok: true,
    item: {
      id, name, version, sourceNote, pattern, parserEndpoint,
      enabled: b.enabled === undefined ? true : Boolean(b.enabled),
      headers: sec.safeHeaders,
      hasSecret: sec.hasSecret,
      maskedHint: sec.maskedHint,
      redactedFields: sec.redactedFields,
      updatedAt: new Date().toISOString(),
    },
  };
}

function toPublicItem(it) {
  const copy = Object.assign({}, it);
  copy.hasSecret = Boolean(it.hasSecret);
  copy.maskedHint = it.hasSecret ? String(it.maskedHint || '****') : '';
  return copy;
}

function toExportItem(it, format) {
  const copy = toPublicItem(it);
  delete copy.hasSecret;
  delete copy.maskedHint;
  delete copy.redactedFields;
  copy.format = format;
  copy.sensitiveStripped = true;
  return copy;
}

function resolveUrl(baseURL, candidate) {
  const raw = String(candidate || '').trim();
  if (!raw) return '';
  if (isValidHttpUrl(raw)) return raw;
  try { return new URL(raw, baseURL).toString(); } catch { return ''; }
}

function createHw31MusicShortVideoRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'data', 'hw31-music-shortvideo.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : undefined;
  const cachedWav = generateTestWavBuffer(1.0, 8000, 440);

  const MUTATING_PATHS = [
    '/api/studio/hw31/music/sources/import',
    '/api/studio/hw31/music/test-parse',
    '/api/studio/hw31/shortvideo/scripts/import',
    '/api/studio/hw31/shortvideo/parse',
  ];

  async function handleRequest(req, res, pathname) {
    if (!pathname.startsWith('/api/studio/hw31/')) return false;
    const method = String(req.method || 'GET').toUpperCase();

    // Local real WAV test audio
    if (method === 'GET' && pathname === '/api/studio/hw31/music/test-audio.wav') {
      res.writeHead(200, {
        'Content-Type': 'audio/wav',
        'Content-Length': cachedWav.length,
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-store',
      });
      res.end(cachedWav);
      return true;
    }

    // --- Music Sources CRUD ---
    if (method === 'GET' && pathname === '/api/studio/hw31/music/sources') {
      const st = readState(stateFile);
      sendJson(res, 200, { ok: true, builtInSourcesCount: BUILT_IN_SOURCES_COUNT, sources: st.musicSources.map(toPublicItem) });
      return true;
    }
    if (method === 'GET' && pathname === '/api/studio/hw31/music/sources/export') {
      const st = readState(stateFile);
      sendJson(res, 200, { ok: true, builtInSourcesCount: BUILT_IN_SOURCES_COUNT, sensitiveStripped: true, sources: st.musicSources.map((x) => toExportItem(x, 'music-source-v1')) });
      return true;
    }
    if (method === 'POST' && pathname === '/api/studio/hw31/music/sources/import') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let body;
      try { body = await readJsonBody(req); } catch (err) { return sendJson(res, err.status || 400, { ok: false, error: err.message }), true; }
      const v = validateMusicSource(body);
      if (!v.ok) return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: v.fieldErrors }), true;
      const st = readState(stateFile);
      const idx = st.musicSources.findIndex((x) => x.id === v.item.id);
      if (idx >= 0) st.musicSources[idx] = v.item;
      else st.musicSources.push(v.item);
      writeState(stateFile, st);
      sendJson(res, 200, { ok: true, builtInSourcesCount: BUILT_IN_SOURCES_COUNT, source: toPublicItem(v.item) });
      return true;
    }
    const mMusic = pathname.match(/^\/api\/studio\/hw31\/music\/sources\/([a-zA-Z0-9_-]+)$/);
    if (mMusic && (method === 'PATCH' || method === 'DELETE')) {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      const st = readState(stateFile);
      const idx = st.musicSources.findIndex((x) => x.id === mMusic[1]);
      if (idx < 0) return sendJson(res, 404, { ok: false, error: 'source-not-found' }), true;
      if (method === 'DELETE') {
        st.musicSources.splice(idx, 1);
        writeState(stateFile, st);
        return sendJson(res, 200, { ok: true, deletedId: mMusic[1], remaining: st.musicSources.length }), true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (err) { return sendJson(res, err.status || 400, { ok: false, error: err.message }), true; }
      if (body.enabled !== undefined && typeof body.enabled !== 'boolean') {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { enabled: 'enabled 必须是布尔值' } }), true;
      }
      if (typeof body.enabled === 'boolean') st.musicSources[idx].enabled = body.enabled;
      st.musicSources[idx].updatedAt = new Date().toISOString();
      writeState(stateFile, st);
      return sendJson(res, 200, { ok: true, source: toPublicItem(st.musicSources[idx]) }), true;
    }

    // --- Music 3-Stage Parse Test ---
    if (method === 'POST' && pathname === '/api/studio/hw31/music/test-parse') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let body;
      try { body = await readJsonBody(req); } catch (err) { return sendJson(res, err.status || 400, { ok: false, error: err.message }), true; }
      const fieldErrors = {};
      const sourceId = typeof body.sourceId === 'string' ? body.sourceId.trim() : '';
      const keyword = typeof body.keyword === 'string' ? body.keyword.trim() : '';
      if (!sourceId) fieldErrors.sourceId = '请选择已导入音源';
      if (!keyword) fieldErrors.keyword = '请输入搜索关键词';
      if (Object.keys(fieldErrors).length > 0) return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors }), true;

      const st = readState(stateFile);
      const src = st.musicSources.find((x) => x.id === sourceId);
      if (!src) return sendJson(res, 404, { ok: false, error: 'source-not-found' }), true;
      if (!src.enabled) return sendJson(res, 409, { ok: false, code: 'source-disabled', error: '该音源已停用' }), true;

      const started = Date.now();
      const timeoutMs = Number.isFinite(Number(body.timeoutMs)) ? Math.min(Math.max(Number(body.timeoutMs), 50), 15000) : (src.timeoutMs || 2500);
      const searchUrl = resolveUrl(src.baseURL, src.searchURL.replace(/@keyword/g, encodeURIComponent(keyword)));
      const sRes = await httpGetFollowRedirects(searchUrl, timeoutMs, src.headers || {});
      if (!sRes.ok) return sendJson(res, sRes.httpStatus, { ok: false, stage: 'search', reason: sRes.reason, durationMs: Date.now() - started }), true;

      let tracks = [];
      try {
        const parsed = JSON.parse(sRes.body);
        tracks = Array.isArray(parsed.tracks) ? parsed.tracks : (Array.isArray(parsed.items) ? parsed.items : []);
      } catch {}
      if (tracks.length === 0 || !tracks[0].detailUrl) {
        return sendJson(res, 422, { ok: false, stage: 'search', reason: 'no-track-match', durationMs: Date.now() - started }), true;
      }

      const dRes = await httpGetFollowRedirects(resolveUrl(src.baseURL, tracks[0].detailUrl), timeoutMs, src.headers || {});
      if (!dRes.ok) return sendJson(res, dRes.httpStatus, { ok: false, stage: 'detail', reason: dRes.reason, durationMs: Date.now() - started }), true;

      let detail = null;
      try { detail = JSON.parse(dRes.body); } catch {}
      if (!detail || !detail.title || !detail.playUrl) {
        return sendJson(res, 422, { ok: false, stage: 'playUrl', reason: 'missing-play-url', durationMs: Date.now() - started }), true;
      }

      sendJson(res, 200, {
        ok: true,
        builtInSourcesCount: BUILT_IN_SOURCES_COUNT,
        durationMs: Date.now() - started,
        stages: {
          search: { count: tracks.length, firstTitle: tracks[0].title || detail.title },
          detail: { title: detail.title, artist: detail.artist || '', durationSec: detail.durationSec || 0 },
          play: { playUrl: resolveUrl(src.baseURL, detail.playUrl) },
        },
      });
      return true;
    }

    // --- Short-Video Scripts CRUD ---
    if (method === 'GET' && pathname === '/api/studio/hw31/shortvideo/scripts') {
      const st = readState(stateFile);
      sendJson(res, 200, { ok: true, builtInScriptsCount: BUILT_IN_SCRIPTS_COUNT, scripts: st.videoScripts.map(toPublicItem) });
      return true;
    }
    if (method === 'GET' && pathname === '/api/studio/hw31/shortvideo/scripts/export') {
      const st = readState(stateFile);
      sendJson(res, 200, { ok: true, builtInScriptsCount: BUILT_IN_SCRIPTS_COUNT, sensitiveStripped: true, scripts: st.videoScripts.map((x) => toExportItem(x, 'shortvideo-script-v1')) });
      return true;
    }
    if (method === 'POST' && pathname === '/api/studio/hw31/shortvideo/scripts/import') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let body;
      try { body = await readJsonBody(req); } catch (err) { return sendJson(res, err.status || 400, { ok: false, error: err.message }), true; }
      const v = validateVideoScript(body);
      if (!v.ok) return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: v.fieldErrors }), true;
      const st = readState(stateFile);
      const idx = st.videoScripts.findIndex((x) => x.id === v.item.id);
      if (idx >= 0) st.videoScripts[idx] = v.item;
      else st.videoScripts.push(v.item);
      writeState(stateFile, st);
      sendJson(res, 200, { ok: true, builtInScriptsCount: BUILT_IN_SCRIPTS_COUNT, script: toPublicItem(v.item) });
      return true;
    }
    const mScript = pathname.match(/^\/api\/studio\/hw31\/shortvideo\/scripts\/([a-zA-Z0-9_-]+)$/);
    if (mScript && (method === 'PATCH' || method === 'DELETE')) {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      const st = readState(stateFile);
      const idx = st.videoScripts.findIndex((x) => x.id === mScript[1]);
      if (idx < 0) return sendJson(res, 404, { ok: false, error: 'script-not-found' }), true;
      if (method === 'DELETE') {
        st.videoScripts.splice(idx, 1);
        writeState(stateFile, st);
        return sendJson(res, 200, { ok: true, deletedId: mScript[1], remaining: st.videoScripts.length }), true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (err) { return sendJson(res, err.status || 400, { ok: false, error: err.message }), true; }
      if (body.enabled !== undefined && typeof body.enabled !== 'boolean') {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { enabled: 'enabled 必须是布尔值' } }), true;
      }
      if (typeof body.enabled === 'boolean') st.videoScripts[idx].enabled = body.enabled;
      st.videoScripts[idx].updatedAt = new Date().toISOString();
      writeState(stateFile, st);
      return sendJson(res, 200, { ok: true, script: toPublicItem(st.videoScripts[idx]) }), true;
    }

    // --- Short-Video Parse (direct / redirect chain / metadata) ---
    if (method === 'POST' && pathname === '/api/studio/hw31/shortvideo/parse') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let body;
      try { body = await readJsonBody(req); } catch (err) { return sendJson(res, err.status || 400, { ok: false, error: err.message }), true; }
      const rawUrl = typeof body.url === 'string' ? body.url.trim() : '';
      if (!rawUrl || !isValidHttpUrl(rawUrl)) {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { url: '请输入有效的 http:// 或 https:// 链接' } }), true;
      }
      const timeoutMs = Number.isFinite(Number(body.timeoutMs)) ? Math.min(Math.max(Number(body.timeoutMs), 50), 15000) : 2500;
      const r = await httpGetFollowRedirects(rawUrl, timeoutMs);
      if (!r.ok) {
        return sendJson(res, r.httpStatus, { ok: false, reason: r.reason, redirectChain: r.redirectChain, durationMs: r.durationMs }), true;
      }

      if (r.contentType.includes('json') || r.body.trim().startsWith('{')) {
        let meta = null;
        try { meta = JSON.parse(r.body); } catch {}
        if (!meta || !meta.title || !meta.directUrl) {
          return sendJson(res, 422, { ok: false, reason: 'missing-metadata', redirectChain: r.redirectChain, durationMs: r.durationMs }), true;
        }
        return sendJson(res, 200, {
          ok: true,
          kind: r.redirectChain.length > 0 ? 'redirect-metadata' : 'metadata',
          builtInScriptsCount: BUILT_IN_SCRIPTS_COUNT,
          finalUrl: r.finalUrl,
          redirectChain: r.redirectChain,
          durationMs: r.durationMs,
          metadata: {
            title: String(meta.title),
            durationSec: Number(meta.durationSec || 0),
            resolution: String(meta.resolution || ''),
            coverUrl: String(meta.coverUrl || ''),
            directUrl: resolveUrl(r.finalUrl, meta.directUrl),
          },
        }), true;
      }

      if (r.contentType.startsWith('video/') || /\.(mp4|webm|mov)(\?|$)/i.test(r.finalUrl)) {
        return sendJson(res, 200, {
          ok: true,
          kind: 'direct-media',
          builtInScriptsCount: BUILT_IN_SCRIPTS_COUNT,
          finalUrl: r.finalUrl,
          redirectChain: r.redirectChain,
          durationMs: r.durationMs,
          metadata: {
            title: path.basename(new URL(r.finalUrl).pathname) || 'direct-video',
            durationSec: 0,
            resolution: '',
            coverUrl: '',
            directUrl: r.finalUrl,
          },
        }), true;
      }

      return sendJson(res, 422, { ok: false, reason: 'unsupported-response', redirectChain: r.redirectChain, durationMs: r.durationMs }), true;
    }

    sendJson(res, 404, { ok: false, code: 'not-found' });
    return true;
  }

  return {
    name: 'hw31',
    MUTATING_PATHS,
    builtInSourcesCount: BUILT_IN_SOURCES_COUNT,
    builtInScriptsCount: BUILT_IN_SCRIPTS_COUNT,
    handleRequest,
  };
}

module.exports = {
  BUILT_IN_SOURCES_COUNT,
  BUILT_IN_SCRIPTS_COUNT,
  createHw31MusicShortVideoRoutes,
  generateTestWavBuffer,
};
