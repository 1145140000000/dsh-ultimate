'use strict';

/**
 * Standalone HW15 backend route module for dsh-creative-orchestrator:
 *   1. Feature flags with real backend enforcement & restart persistence:
 *      - GET  /api/studio/hw15/flags
 *      - POST /api/studio/hw15/flags
 *   2. Music parser (MusicFree/LX-style, zero built-in piracy sources, zero fake playback):
 *      - POST /api/studio/hw15/music/search
 *      - POST /api/studio/hw15/music/test-source
 *      - GET  /api/studio/hw15/music/playlists
 *   3. Short-video share-link element analyzer (persisted reusable history, zero fake directUrl):
 *      - POST /api/studio/hw15/short-video/analyze
 *      - GET  /api/studio/hw15/short-video/history
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const path = require('node:path');

const HW15_MUTATING_PATHS = [
  '/api/studio/hw15/flags',
  '/api/studio/hw15/music/search',
  '/api/studio/hw15/music/test-source',
  '/api/studio/hw15/short-video/analyze',
];

const FLAG_KEYS = [
  'musicParser',
  'shortVideoParser',
  'autoThinkingGate',
  'audioEmotionAnalysis',
  'remoteRender',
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

function readJsonBody(req, maxBytes = 128 * 1024) {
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

function isPrivateHost(host) {
  const h = String(host || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (h === '::1' || h === '::' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80:')) return true;
  if (net.isIP(h) === 4) {
    const p = h.split('.').map(Number);
    if (p[0] === 127 || p[0] === 10 || p[0] === 0) return true;
    if (p[0] === 169 && p[1] === 254) return true;
    if (p[0] === 192 && p[1] === 168) return true;
    if (p[0] === 172 && p[1] >= 16 && p[1] <= 31) return true;
  }
  return false;
}

function validateSafeUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return { ok: false, error: 'url-empty', message: 'URL 不能为空' };
  let parsed;
  try {
    parsed = new URL(s);
  } catch {
    return { ok: false, error: 'url-invalid', message: 'URL 格式非法' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'scheme-forbidden', message: `禁止的协议：${parsed.protocol}` };
  }
  if (isPrivateHost(parsed.hostname)) {
    return { ok: false, error: 'ssrf-blocked', message: `禁止访问内网或本地地址：${parsed.hostname}` };
  }
  return { ok: true, parsed, url: parsed.toString() };
}

function extractUrlFromText(text) {
  const s = String(text || '').trim();
  const match = s.match(/(?:https?|file|ftp|javascript|data):\/\/[^\s"'<>]+|javascript:[^\s"'<>]+/i);
  return match ? match[0] : s;
}

function probeHttpUrl(urlStr, timeoutMs = 2500) {
  return new Promise((resolve) => {
    let parsed;
    try { parsed = new URL(urlStr); } catch {
      return resolve({ reachable: false, httpStatus: null, error: 'invalid-url' });
    }
    const client = parsed.protocol === 'https:' ? https : http;
    let settled = false;
    const done = (v) => { if (!settled) { settled = true; resolve(v); } };
    const req = client.request(parsed, { method: 'HEAD', timeout: timeoutMs }, (res) => {
      res.resume();
      done({ reachable: res.statusCode >= 200 && res.statusCode < 500, httpStatus: res.statusCode, error: null });
    });
    req.on('timeout', () => { req.destroy(); done({ reachable: false, httpStatus: null, error: 'timeout' }); });
    req.on('error', (err) => {
      done({ reachable: false, httpStatus: null, error: err && err.code ? err.code : (err && err.message || 'network-error') });
    });
    req.end();
  });
}

function defaultFlags() {
  return {
    musicParser: true,
    shortVideoParser: true,
    autoThinkingGate: true,
    audioEmotionAnalysis: true,
    remoteRender: true,
  };
}

function defaultStore() {
  return {
    flags: defaultFlags(),
    flagsUpdatedAt: null,
    playlists: [],
    shortVideoHistory: [],
  };
}

function readStore(stateFile) {
  if (!fs.existsSync(stateFile)) return defaultStore();
  try {
    const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    const def = defaultStore();
    return {
      flags: Object.assign({}, def.flags, parsed.flags || {}),
      flagsUpdatedAt: parsed.flagsUpdatedAt || null,
      playlists: Array.isArray(parsed.playlists) ? parsed.playlists : [],
      shortVideoHistory: Array.isArray(parsed.shortVideoHistory) ? parsed.shortVideoHistory : [],
    };
  } catch {
    return defaultStore();
  }
}

function writeStoreAtomic(stateFile, store) {
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  const tmpFile = `${stateFile}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, stateFile);
}

function detectPlatformHint(hostname) {
  const h = String(hostname || '').toLowerCase();
  if (h.includes('douyin') || h.includes('iesdouyin')) return 'douyin';
  if (h.includes('tiktok')) return 'tiktok';
  if (h.includes('bilibili') || h.includes('b23.tv')) return 'bilibili';
  if (h.includes('kuaishou') || h.includes('gifshow')) return 'kuaishou';
  if (h.includes('xiaohongshu') || h.includes('xhslink')) return 'xiaohongshu';
  if (h.includes('youtube') || h.includes('youtu.be')) return 'youtube';
  return 'generic';
}

function createHw15MusicShortVideoFlagsRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'data', 'hw15-parsers-flags.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function'
    ? options.verifyCsrf
    : (req) => safeEqualString(req.headers['x-dsh-csrf-token'], csrfToken);

  function ensureFlagEnabled(res, store, key) {
    if (store.flags[key] === false) {
      sendJson(res, 503, {
        ok: false,
        code: 'feature-disabled',
        feature: key,
        error: `功能开关 ${key} 已停用，后端已真实拦截该请求`,
      });
      return false;
    }
    return true;
  }

  async function handleRequest(req, res, pathname) {
    const method = String(req.method || 'GET').toUpperCase();

    // --- 1. Feature Flags ---
    if (method === 'GET' && pathname === '/api/studio/hw15/flags') {
      const store = readStore(stateFile);
      sendJson(res, 200, { ok: true, flags: store.flags, updatedAt: store.flagsUpdatedAt });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/hw15/flags') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const store = readStore(stateFile);
      const incoming = body && typeof body.flags === 'object' && body.flags !== null ? body.flags : body;
      for (const k of FLAG_KEYS) {
        if (incoming && typeof incoming[k] === 'boolean') {
          store.flags[k] = incoming[k];
        }
      }
      store.flagsUpdatedAt = new Date().toISOString();
      writeStoreAtomic(stateFile, store);
      sendJson(res, 200, { ok: true, flags: store.flags, updatedAt: store.flagsUpdatedAt });
      return true;
    }

    // --- 2. Music Parser (flag-gated, zero built-in piracy sources, zero fake playback) ---
    if (method === 'GET' && pathname === '/api/studio/hw15/music/playlists') {
      const store = readStore(stateFile);
      if (!ensureFlagEnabled(res, store, 'musicParser')) return true;
      sendJson(res, 200, {
        ok: true,
        builtInSourcesCount: 0,
        playlists: store.playlists,
      });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/hw15/music/test-source') {
      const store = readStore(stateFile);
      if (!ensureFlagEnabled(res, store, 'musicParser')) return true;
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const chk = validateSafeUrl(body && body.url);
      if (!chk.ok) {
        sendJson(res, 400, { ok: false, error: chk.error, reachable: false, message: chk.message });
        return true;
      }
      const probe = await probeHttpUrl(chk.url, 2500);
      sendJson(res, probe.reachable ? 200 : 502, {
        ok: probe.reachable,
        reachable: probe.reachable,
        httpStatus: probe.httpStatus,
        error: probe.error,
        builtInSourcesCount: 0,
        message: probe.reachable ? `音源地址可达（HTTP ${probe.httpStatus}）` : `音源探测失败：${probe.error || 'unreachable'}`,
      });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/hw15/music/search') {
      const store = readStore(stateFile);
      if (!ensureFlagEnabled(res, store, 'musicParser')) return true;
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const sourceUrl = String(body && body.sourceUrl || '').trim();
      if (sourceUrl) {
        const chk = validateSafeUrl(sourceUrl);
        if (!chk.ok) {
          sendJson(res, 400, { ok: false, error: chk.error, tracks: [], message: chk.message });
          return true;
        }
      }
      const query = String(body && (body.query || body.keyword) || '').trim().toLowerCase();
      const playlists = Array.isArray(store.musicPlaylists) ? store.musicPlaylists : [];
      const tracks = [];
      for (const pl of playlists) {
        const listTracks = Array.isArray(pl && pl.tracks) ? pl.tracks : [];
        for (const tr of listTracks) {
          const hay = `${tr.title || ''} ${tr.artist || ''} ${pl.name || ''}`.toLowerCase();
          if (!query || hay.includes(query)) {
            tracks.push({
              title: tr.title || '未命名',
              artist: tr.artist || '',
              playlist: pl.name || '',
              sourceType: 'local-user-playlist',
              streamUrl: null,
            });
          }
        }
        if (listTracks.length === 0 && (!query || String(pl.name || '').toLowerCase().includes(query))) {
          tracks.push({
            title: pl.name || '未命名歌单',
            artist: '',
            playlist: pl.name || '',
            sourceType: 'local-user-playlist',
            streamUrl: null,
          });
        }
      }
      sendJson(res, 200, {
        ok: true,
        mode: 'local-store',
        builtInSourcesCount: 0,
        query,
        tracks,
        note: tracks.length > 0
          ? '已返回本地持久化用户歌单匹配元数据（绝不含盗版源或伪造音频流直链）'
          : '本地持久化用户歌单暂无匹配条目（builtInSourcesCount=0，严禁内置盗版源或假直链）',
      });
      return true;
    }

    // --- 3. Short-video share-link analyzer (flag-gated, persisted history, zero fake directUrl) ---
    if (method === 'GET' && pathname === '/api/studio/hw15/short-video/history') {
      const store = readStore(stateFile);
      if (!ensureFlagEnabled(res, store, 'shortVideoParser')) return true;
      sendJson(res, 200, { ok: true, items: store.shortVideoHistory });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/hw15/short-video/analyze') {
      const store = readStore(stateFile);
      if (!ensureFlagEnabled(res, store, 'shortVideoParser')) return true;
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const rawText = String(body && (body.shareText || body.url) || '').trim();
      const extracted = extractUrlFromText(rawText);
      const chk = validateSafeUrl(extracted);
      if (!chk.ok) {
        sendJson(res, 400, { ok: false, error: chk.error, message: chk.message });
        return true;
      }
      const segs = chk.parsed.pathname.split('/').filter(Boolean);
      const shareKey = segs.length > 0 ? segs[segs.length - 1].slice(0, 64) : (chk.parsed.searchParams.get('id') || '');
      const record = {
        id: `sv-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        sourceUrl: chk.url,
        host: chk.parsed.hostname,
        platformHint: detectPlatformHint(chk.parsed.hostname),
        shareKey,
        title: null,
        author: null,
        durationSec: null,
        directUrl: null,
        directUrlStatus: 'unavailable',
        note: '仅安全提取链接线索并落盘复用；未接入外部直链解析器，绝不伪造直链或时长',
        analyzedAt: new Date().toISOString(),
      };
      store.shortVideoHistory.unshift(record);
      if (store.shortVideoHistory.length > 50) store.shortVideoHistory = store.shortVideoHistory.slice(0, 50);
      writeStoreAtomic(stateFile, store);
      sendJson(res, 200, { ok: true, item: record, historyCount: store.shortVideoHistory.length });
      return true;
    }

    return false;
  }

  return {
    MUTATING_PATHS: HW15_MUTATING_PATHS,
    handleRequest,
  };
}

module.exports = {
  HW15_MUTATING_PATHS,
  FLAG_KEYS,
  createHw15MusicShortVideoFlagsRoutes,
  validateSafeUrl,
};
