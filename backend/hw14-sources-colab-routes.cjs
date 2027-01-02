'use strict';

/**
 * Standalone HW14 backend route module for dsh-creative-orchestrator:
 *   1. Colab configuration, safe token-ref handling & real connection probe:
 *      - GET  /api/studio/hw14/colab/config
 *      - POST /api/studio/hw14/colab/config
 *      - POST /api/studio/hw14/colab/test-connection
 *   2. User-provided Audio / Anime source repository install (drag/link/local), zero built-in piracy sources:
 *      - GET  /api/studio/hw14/sources
 *      - POST /api/studio/hw14/sources/install
 *      - POST /api/studio/hw14/sources/remove
 *      - POST /api/studio/hw14/sources/test
 *   3. Short-video parse script self-selection & params persistence:
 *      - GET  /api/studio/hw14/short-video/scripts
 *      - POST /api/studio/hw14/short-video/scripts
 *      - POST /api/studio/hw14/short-video/parse-test
 */

const crypto = require('node:crypto');
const fs = require('node:fs');
const http = require('node:http');
const https = require('node:https');
const net = require('node:net');
const path = require('node:path');

const HW14_MUTATING_PATHS = [
  '/api/studio/hw14/colab/config',
  '/api/studio/hw14/colab/test-connection',
  '/api/studio/hw14/sources/install',
  '/api/studio/hw14/sources/remove',
  '/api/studio/hw14/sources/test',
  '/api/studio/hw14/short-video/scripts',
  '/api/studio/hw14/short-video/parse-test',
];

const FORBIDDEN_SECRET_KEYS = ['token', 'secret', 'apiKey', 'api_key', 'password', 'privateKey', 'private_key', 'accessToken', 'authToken'];
const ALLOWED_EXTS = new Set(['.json', '.js', '.yml', '.yaml']);
const MAX_SOURCE_BYTES = 256 * 1024;

// Built-in safe script metadata templates only (no executable code, no external piracy URLs)
const SAFE_SCRIPT_TEMPLATES = [
  {
    id: 'tpl-meta-timeline-v1',
    name: '时间轴元信息提取模板',
    description: '仅登记短视频时长/帧率/分段参数字段，不含内置抓源逻辑',
    defaultParams: { format: 'json', includeSubtitles: false, maxDurationSec: 300 },
  },
  {
    id: 'tpl-storyboard-keyframe-v1',
    name: '分镜关键帧索引模板',
    description: '按采样间隔记录用户自备解析器的关键帧元数据参数',
    defaultParams: { sampleIntervalMs: 1000, maxFrames: 120, dedupeThreshold: 0.12 },
  },
  {
    id: 'tpl-audio-beat-meta-v1',
    name: '音频节拍元信息模板',
    description: '配合自备工具输出 BPM / RMS 采样元信息结构',
    defaultParams: { windowMs: 250, minBpm: 60, maxBpm: 200 },
  },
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

function readJsonBody(req, maxBytes = 320 * 1024) {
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

function isPrivateIp(host) {
  const h = String(host || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (h === 'localhost' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  if (h === '::1' || h === '::' || h.startsWith('fc') || h.startsWith('fd') || h.startsWith('fe80:')) return true;
  const ipv = net.isIP(h);
  if (ipv === 4) {
    const parts = h.split('.').map(Number);
    if (parts[0] === 127 || parts[0] === 10 || parts[0] === 0) return true;
    if (parts[0] === 169 && parts[1] === 254) return true;
    if (parts[0] === 192 && parts[1] === 168) return true;
    if (parts[0] === 172 && parts[1] >= 16 && parts[1] <= 31) return true;
  }
  return false;
}

function validateSafeExternalUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return { ok: false, error: 'url-empty', message: 'URL 不能为空' };
  let parsed;
  try {
    parsed = new URL(s);
  } catch {
    return { ok: false, error: 'url-invalid', message: 'URL 格式非法' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: 'scheme-forbidden', message: `禁止的协议：${parsed.protocol}（仅允许 http/https）` };
  }
  if (isPrivateIp(parsed.hostname)) {
    return { ok: false, error: 'ssrf-blocked', message: `禁止访问内网或本地地址：${parsed.hostname}` };
  }
  return { ok: true, url: parsed.toString() };
}

function probeHttpUrl(urlStr, timeoutMs = 2500) {
  return new Promise((resolve) => {
    let parsed;
    try {
      parsed = new URL(urlStr);
    } catch {
      return resolve({ reachable: false, httpStatus: null, error: 'invalid-url' });
    }
    const client = parsed.protocol === 'https:' ? https : http;
    let settled = false;
    const done = (val) => {
      if (settled) return;
      settled = true;
      resolve(val);
    };
    const req = client.request(parsed, { method: 'HEAD', timeout: timeoutMs }, (res) => {
      res.resume();
      done({ reachable: res.statusCode >= 200 && res.statusCode < 500, httpStatus: res.statusCode, error: null });
    });
    req.on('timeout', () => {
      req.destroy();
      done({ reachable: false, httpStatus: null, error: 'timeout' });
    });
    req.on('error', (err) => {
      done({ reachable: false, httpStatus: null, error: err && err.code ? err.code : (err && err.message || 'network-error') });
    });
    req.end();
  });
}

function defaultStore() {
  return {
    colab: {
      endpointUrl: '',
      runtimeProfile: 't4-standard',
      tunnelMode: 'manual-url',
      tokenRefLabel: '',
      updatedAt: null,
    },
    sources: [],
    shortVideo: {
      selectedScriptId: SAFE_SCRIPT_TEMPLATES[0].id,
      params: Object.assign({}, SAFE_SCRIPT_TEMPLATES[0].defaultParams),
      updatedAt: null,
    },
  };
}

function readStore(stateFile) {
  if (!fs.existsSync(stateFile)) return defaultStore();
  try {
    const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    const def = defaultStore();
    return {
      colab: Object.assign({}, def.colab, parsed.colab || {}),
      sources: Array.isArray(parsed.sources) ? parsed.sources : [],
      shortVideo: Object.assign({}, def.shortVideo, parsed.shortVideo || {}),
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

function sha256Hex(str) {
  return crypto.createHash('sha256').update(String(str || ''), 'utf8').digest('hex');
}

function createHw14SourcesColabRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'data', 'hw14-sources-colab.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function'
    ? options.verifyCsrf
    : (req) => safeEqualString(req.headers['x-dsh-csrf-token'], csrfToken);

  async function handleRequest(req, res, pathname) {
    const method = String(req.method || 'GET').toUpperCase();

    // --- 1. Colab config & test connection ---
    if (method === 'GET' && pathname === '/api/studio/hw14/colab/config') {
      const store = readStore(stateFile);
      sendJson(res, 200, {
        ok: true,
        config: {
          endpointUrl: store.colab.endpointUrl,
          runtimeProfile: store.colab.runtimeProfile,
          tunnelMode: store.colab.tunnelMode,
          tokenRefLabel: store.colab.tokenRefLabel,
          configured: Boolean(store.colab.endpointUrl),
          updatedAt: store.colab.updatedAt,
        },
        progressPercent: null,
      });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/hw14/colab/config') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      // Reject plaintext secrets
      for (const k of FORBIDDEN_SECRET_KEYS) {
        if (body && body[k] !== undefined && String(body[k]).trim() !== '') {
          sendJson(res, 400, {
            ok: false,
            error: 'plaintext-secret-forbidden',
            message: `禁止明文提交或落盘凭证字段 ${k}，请仅填写脱敏引用名 tokenRefLabel`,
          });
          return true;
        }
      }
      const endpointRaw = String(body && body.endpointUrl || '').trim();
      if (endpointRaw) {
        const chk = validateSafeExternalUrl(endpointRaw);
        if (!chk.ok) {
          sendJson(res, 400, { ok: false, error: chk.error, message: chk.message });
          return true;
        }
      }
      const store = readStore(stateFile);
      store.colab = {
        endpointUrl: endpointRaw,
        runtimeProfile: String(body && body.runtimeProfile || 't4-standard').trim().slice(0, 48),
        tunnelMode: String(body && body.tunnelMode || 'manual-url').trim().slice(0, 48),
        tokenRefLabel: String(body && body.tokenRefLabel || '').trim().slice(0, 64),
        updatedAt: new Date().toISOString(),
      };
      writeStoreAtomic(stateFile, store);
      sendJson(res, 200, {
        ok: true,
        config: {
          endpointUrl: store.colab.endpointUrl,
          runtimeProfile: store.colab.runtimeProfile,
          tunnelMode: store.colab.tunnelMode,
          tokenRefLabel: store.colab.tokenRefLabel,
          configured: Boolean(store.colab.endpointUrl),
          updatedAt: store.colab.updatedAt,
        },
        progressPercent: null,
      });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/hw14/colab/test-connection') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      const store = readStore(stateFile);
      if (!store.colab.endpointUrl) {
        sendJson(res, 400, {
          ok: false,
          error: 'unconfigured',
          connected: false,
          progressPercent: null,
          message: '尚未配置 Colab endpointUrl，请先保存配置后再测试连接',
        });
        return true;
      }
      const chk = validateSafeExternalUrl(store.colab.endpointUrl);
      if (!chk.ok) {
        sendJson(res, 400, { ok: false, error: chk.error, connected: false, progressPercent: null, message: chk.message });
        return true;
      }
      const probe = await probeHttpUrl(chk.url, 2500);
      sendJson(res, probe.reachable ? 200 : 502, {
        ok: probe.reachable,
        connected: probe.reachable,
        httpStatus: probe.httpStatus,
        error: probe.error,
        progressPercent: null,
        message: probe.reachable
          ? `真实探测可达（HTTP ${probe.httpStatus}）；当前未返回真实渲染进度，progressPercent 保持 null`
          : `真实探测失败：${probe.error || 'unreachable'}`,
        testedAt: new Date().toISOString(),
      });
      return true;
    }

    // --- 2. Audio / Anime sources (zero built-in piracy sources) ---
    if (method === 'GET' && pathname === '/api/studio/hw14/sources') {
      const store = readStore(stateFile);
      sendJson(res, 200, {
        ok: true,
        builtInSourcesCount: 0,
        items: store.sources,
      });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/hw14/sources/install') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const kind = String(body && body.kind || '').trim();
      const mode = String(body && body.mode || '').trim();
      const name = String(body && body.name || '').trim().slice(0, 80);
      if (kind !== 'audio' && kind !== 'anime') {
        sendJson(res, 400, { ok: false, error: 'invalid-kind', message: 'kind 仅允许 audio 或 anime' });
        return true;
      }
      if (mode !== 'drag' && mode !== 'link' && mode !== 'local') {
        sendJson(res, 400, { ok: false, error: 'invalid-mode', message: 'mode 仅允许 drag、link 或 local' });
        return true;
      }
      if (!name) {
        sendJson(res, 400, { ok: false, error: 'name-required', message: '源名称 name 不能为空' });
        return true;
      }

      let sourceRef = '';
      let sha256 = '';
      let byteSize = 0;

      if (mode === 'link') {
        const chk = validateSafeExternalUrl(body && body.url);
        if (!chk.ok) {
          sendJson(res, 400, { ok: false, error: chk.error, message: chk.message });
          return true;
        }
        sourceRef = chk.url;
        byteSize = Buffer.byteLength(sourceRef, 'utf8');
        sha256 = sha256Hex(sourceRef);
      } else {
        const fileName = String(body && body.fileName || body && body.localPath || '').trim();
        if (!fileName) {
          sendJson(res, 400, { ok: false, error: 'file-required', message: `${mode} 模式必须提供 fileName 或 localPath` });
          return true;
        }
        const ext = path.extname(fileName).toLowerCase();
        if (!ALLOWED_EXTS.has(ext)) {
          sendJson(res, 400, { ok: false, error: 'extension-forbidden', message: `仅允许登记 .json/.js/.yml/.yaml 元数据，拒绝：${ext || '(无扩展名)'}` });
          return true;
        }
        const contentSample = body && body.content !== undefined ? String(body.content) : fileName;
        byteSize = Buffer.byteLength(contentSample, 'utf8');
        if (byteSize > MAX_SOURCE_BYTES) {
          sendJson(res, 400, { ok: false, error: 'file-too-large', message: `超过元数据大小上限（${MAX_SOURCE_BYTES} B）` });
          return true;
        }
        // Strictly hash/store metadata only — NEVER eval or execute
        sourceRef = fileName;
        sha256 = sha256Hex(contentSample);
      }

      const item = {
        id: `src-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        kind,
        mode,
        name,
        sourceRef,
        byteSize,
        sha256,
        executed: false,
        installedAt: new Date().toISOString(),
      };
      const store = readStore(stateFile);
      store.sources.unshift(item);
      if (store.sources.length > 50) store.sources = store.sources.slice(0, 50);
      writeStoreAtomic(stateFile, store);
      sendJson(res, 200, { ok: true, builtInSourcesCount: 0, item, total: store.sources.length });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/hw14/sources/remove') {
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
      const store = readStore(stateFile);
      const before = store.sources.length;
      store.sources = store.sources.filter((s) => s.id !== id);
      writeStoreAtomic(stateFile, store);
      sendJson(res, 200, { ok: true, removed: before - store.sources.length, builtInSourcesCount: 0, items: store.sources });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/hw14/sources/test') {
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
      const store = readStore(stateFile);
      const item = store.sources.find((s) => s.id === id);
      if (!item) {
        sendJson(res, 404, { ok: false, error: 'source-not-found', message: '未找到指定已安装源' });
        return true;
      }
      if (item.mode === 'link') {
        const chk = validateSafeExternalUrl(item.sourceRef);
        if (!chk.ok) {
          sendJson(res, 400, { ok: false, error: chk.error, reachable: false, message: chk.message });
          return true;
        }
        const probe = await probeHttpUrl(chk.url, 2500);
        sendJson(res, probe.reachable ? 200 : 502, {
          ok: probe.reachable,
          id: item.id,
          mode: item.mode,
          reachable: probe.reachable,
          httpStatus: probe.httpStatus,
          error: probe.error,
          episodes: [],
          tracks: [],
          message: probe.reachable ? `网络可达（HTTP ${probe.httpStatus}），未抓取或编造任何剧集/曲目` : `测源失败：${probe.error || 'unreachable'}`,
        });
        return true;
      }
      sendJson(res, 200, {
        ok: true,
        id: item.id,
        mode: item.mode,
        reachable: null,
        status: 'metadata-only',
        executed: false,
        episodes: [],
        tracks: [],
        message: 'drag/local 源仅校验元数据与 SHA-256，绝不执行用户脚本',
      });
      return true;
    }

    // --- 3. Short-video parse script self-selection ---
    if (method === 'GET' && pathname === '/api/studio/hw14/short-video/scripts') {
      const store = readStore(stateFile);
      sendJson(res, 200, {
        ok: true,
        templates: SAFE_SCRIPT_TEMPLATES,
        selectedScriptId: store.shortVideo.selectedScriptId,
        params: store.shortVideo.params,
        updatedAt: store.shortVideo.updatedAt,
      });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/hw14/short-video/scripts') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const selectedId = String(body && body.selectedScriptId || '').trim();
      const tpl = SAFE_SCRIPT_TEMPLATES.find((t) => t.id === selectedId);
      if (!tpl) {
        sendJson(res, 400, {
          ok: false,
          error: 'invalid-script-id',
          supportedIds: SAFE_SCRIPT_TEMPLATES.map((t) => t.id),
          message: `未知脚本模板：${selectedId || '(空)'}`,
        });
        return true;
      }
      const params = body && body.params && typeof body.params === 'object' && !Array.isArray(body.params)
        ? body.params
        : tpl.defaultParams;
      const store = readStore(stateFile);
      store.shortVideo = {
        selectedScriptId: tpl.id,
        params,
        updatedAt: new Date().toISOString(),
      };
      writeStoreAtomic(stateFile, store);
      sendJson(res, 200, {
        ok: true,
        selectedScriptId: store.shortVideo.selectedScriptId,
        params: store.shortVideo.params,
        updatedAt: store.shortVideo.updatedAt,
      });
      return true;
    }

    if (method === 'POST' && pathname === '/api/studio/hw14/short-video/parse-test') {
      if (!verifyCsrf(req)) {
        sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
        return true;
      }
      let body;
      try { body = await readJsonBody(req); } catch (e) {
        sendJson(res, e.statusCode || 400, { ok: false, error: e.message });
        return true;
      }
      const chk = validateSafeExternalUrl(body && body.targetUrl);
      if (!chk.ok) {
        sendJson(res, 400, { ok: false, error: chk.error, result: null, message: chk.message });
        return true;
      }
      let parsedUrl;
      try { parsedUrl = new URL(chk.url); } catch { parsedUrl = null; }
      const host = parsedUrl ? parsedUrl.hostname.toLowerCase() : '';
      let platformHint = 'generic';
      if (host.includes('douyin')) platformHint = 'douyin';
      else if (host.includes('tiktok')) platformHint = 'tiktok';
      else if (host.includes('bilibili') || host.includes('b23.tv')) platformHint = 'bilibili';
      else if (host.includes('kuaishou')) platformHint = 'kuaishou';
      else if (host.includes('xiaohongshu') || host.includes('xhslink')) platformHint = 'xiaohongshu';
      else if (host.includes('youtube') || host.includes('youtu.be')) platformHint = 'youtube';
      const segs = parsedUrl ? parsedUrl.pathname.split('/').filter(Boolean) : [];
      const shareKey = segs.length > 0 ? segs[segs.length - 1].slice(0, 64) : (parsedUrl && parsedUrl.search ? parsedUrl.search.slice(1, 65) : null);
      const scriptId = body && body.scriptId ? String(body.scriptId).trim().slice(0, 64) : null;
      const params = body && body.params && typeof body.params === 'object' ? body.params : {};
      const store = readStore(stateFile);
      const rec = {
        targetUrl: chk.url,
        host,
        platformHint,
        shareKey,
        scriptId,
        params,
        directUrl: null,
        directUrlStatus: 'external-extractor-unavailable',
        testedAt: new Date().toISOString(),
      };
      store.shortVideoParseHistory = (Array.isArray(store.shortVideoParseHistory) ? store.shortVideoParseHistory : []).concat(rec).slice(-50);
      writeStoreAtomic(stateFile, store);
      sendJson(res, 200, Object.assign({
        ok: true,
        mode: 'local-meta-only',
        result: rec,
        note: '已完成本地 URL 合法性、平台线索、shareKey 与脚本参数回显；因无外部直链抓取器，directUrl 诚实为 null',
      }, rec));
      return true;
    }

    return false;
  }

  return {
    MUTATING_PATHS: HW14_MUTATING_PATHS,
    handleRequest,
  };
}

module.exports = {
  HW14_MUTATING_PATHS,
  SAFE_SCRIPT_TEMPLATES,
  createHw14SourcesColabRoutes,
  validateSafeExternalUrl,
};
