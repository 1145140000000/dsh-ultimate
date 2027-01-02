/**
 * DSH Ultimate 3.0.0 — Unified WebUI Server (ae98 / HW28)
 *
 * Mount order (single shared instance via createRequire — NEVER instantiate twice):
 *   hw22 -> hw15 -> hw14 -> hw13 -> hw12 -> hw7 -> hw9 -> hw10 -> hw11
 *   NOTE: hw13 & hw11 share `hw11-studio-state.json` inside `dataDir`.
 *
 * Same-origin dynamic evidence closure:
 *   GET /index.json              -> dynamically validates/scans <evidenceDir> and returns real PNG
 *                                   bytes, SHA256, pngValid, verdict, defectNote, generatedAt.
 *                                   Honest 404 when missing, honest 500 when index.json is corrupt.
 *   GET /screenshots/<file>.png  -> strict traversal-guarded PNG stream from <evidenceDir>/screenshots/
 *
 * Security invariants:
 *   - Timing-safe CSRF verification delegated to backend/mount-hw-routes.cjs
 *   - Zero apiKey / token / secret / credentialRef echo or logging
 */

import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '..');

const { createHwRoutesMount } = require(path.join(REPO_ROOT, 'backend', 'mount-hw-routes.cjs'));

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const BUILD_TAG = '3.0.0-20270102-ae101';

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.cjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function safeResolve(baseDir, relPath) {
  const cleanRel = String(relPath || '').replace(/^\/+/, '');
  if (!cleanRel || cleanRel.includes('\0')) return null;
  const resolved = path.resolve(baseDir, cleanRel);
  const normBase = path.resolve(baseDir) + path.sep;
  if (resolved !== path.resolve(baseDir) && !resolved.startsWith(normBase)) return null;
  return resolved;
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function validatePngOnDisk(filePath) {
  try {
    if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
      return { valid: false, bytes: 0, width: 0, height: 0, sha256: null, reason: 'file-missing' };
    }
    const buf = fs.readFileSync(filePath);
    if (buf.length < 24) return { valid: false, bytes: buf.length, width: 0, height: 0, sha256: null, reason: 'truncated-png' };
    if (!buf.subarray(0, 8).equals(PNG_MAGIC)) {
      return { valid: false, bytes: buf.length, width: 0, height: 0, sha256: null, reason: 'invalid-png-magic' };
    }
    const width = buf.readUInt32BE(16);
    const height = buf.readUInt32BE(20);
    if (width <= 0 || height <= 0) {
      return { valid: false, bytes: buf.length, width, height, sha256: null, reason: 'invalid-png-dimensions' };
    }
    const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    return { valid: true, bytes: buf.length, width, height, sha256, reason: null };
  } catch (err) {
    return { valid: false, bytes: 0, width: 0, height: 0, sha256: null, reason: `read-error:${err.code || 'unknown'}` };
  }
}

export function buildEvidenceIndex(evidenceDir, build = BUILD_TAG) {
  const generatedAt = new Date().toISOString();
  if (!evidenceDir || !fs.existsSync(evidenceDir)) {
    return {
      status: 404,
      payload: {
        ok: false,
        code: 'evidence-dir-missing',
        build,
        generatedAt,
        validScreenshotsCount: 0,
        entries: [],
        message: '证据目录不存在（诚实空态）',
      },
    };
  }

  const idxPath = path.join(evidenceDir, 'index.json');
  const shotDir = path.join(evidenceDir, 'screenshots');

  // Case 1: index.json exists — parse strictly and re-verify every referenced PNG on disk
  if (fs.existsSync(idxPath)) {
    let raw;
    try {
      raw = JSON.parse(fs.readFileSync(idxPath, 'utf8'));
    } catch {
      return {
        status: 500,
        payload: {
          ok: false,
          code: 'evidence-index-corrupt',
          build,
          generatedAt,
          validScreenshotsCount: 0,
          entries: [],
          message: 'index.json 解析失败（文件损坏）',
        },
      };
    }
    if (!raw || !Array.isArray(raw.entries)) {
      return {
        status: 500,
        payload: {
          ok: false,
          code: 'evidence-index-corrupt',
          build,
          generatedAt,
          validScreenshotsCount: 0,
          entries: [],
          message: 'index.json 缺少 entries 数组',
        },
      };
    }

    const entries = raw.entries.map((e) => {
      const relPath = e && (e.path || e.screenshotPath) ? String(e.path || e.screenshotPath) : null;
      const absPath = relPath ? safeResolve(evidenceDir, relPath) : null;
      const pngCheck = absPath ? validatePngOnDisk(absPath) : { valid: false, bytes: 0, width: 0, height: 0, sha256: null, reason: 'path-missing' };
      const corruptOrMismatch = relPath && !pngCheck.valid;
      return {
        id: String(e.id || ''),
        viewport: String(e.viewport || ''),
        domId: String(e.domId || ''),
        engine: String(e.engine || raw.engine || 'unavailable'),
        mode: e.mode === 'real' ? 'real' : 'demo',
        url: e.url ? String(e.url) : null,
        httpStatus: typeof e.httpStatus === 'number' ? e.httpStatus : null,
        consoleErrors: typeof e.consoleErrors === 'number' ? e.consoleErrors : 0,
        layoutCheck: e.layoutCheck || null,
        pass: corruptOrMismatch ? false : (e.pass === true || e.status === 'pass'),
        status: corruptOrMismatch ? 'fail' : (e.pass === true || e.status === 'pass' ? 'pass' : 'fail'),
        verdict: corruptOrMismatch ? 'corrupt' : String(e.verdict || 'partial'),
        defectNote: corruptOrMismatch ? `png-${pngCheck.reason}` : String(e.defectNote || 'none'),
        screenshotCaptured: pngCheck.valid,
        pngValid: pngCheck.valid,
        bytes: pngCheck.bytes,
        width: pngCheck.width,
        height: pngCheck.height,
        sha256: pngCheck.sha256,
        path: pngCheck.valid ? relPath : null,
        reason: pngCheck.valid ? null : pngCheck.reason,
        timestamp: e.timestamp || generatedAt,
      };
    });

    const validScreenshotsCount = entries.filter((x) => x.pngValid).length;
    const corruptCount = entries.filter((x) => x.verdict === 'corrupt').length;
    return {
      status: 200,
      payload: {
        ok: true,
        schemaVersion: '1.3.0',
        source: 'index-json-verified',
        build: raw.build || build,
        engine: raw.engine || 'unavailable',
        mode: raw.mode === 'real' ? 'real' : 'demo',
        navigationOrigin: raw.navigationOrigin || null,
        generatedAt,
        totalChecks: entries.length,
        validScreenshotsCount,
        corruptCount,
        screenshotCapturedAny: validScreenshotsCount > 0,
        entries,
      },
    };
  }

  // Case 2: No index.json yet — dynamically scan screenshots/*.png if present
  if (!fs.existsSync(shotDir) || !fs.statSync(shotDir).isDirectory()) {
    return {
      status: 404,
      payload: {
        ok: false,
        code: 'evidence-not-found',
        build,
        generatedAt,
        validScreenshotsCount: 0,
        entries: [],
        message: '尚未生成 index.json 或 screenshots/ 目录',
      },
    };
  }

  const pngFiles = fs.readdirSync(shotDir).filter((f) => f.toLowerCase().endsWith('.png')).sort();
  if (pngFiles.length === 0) {
    return {
      status: 404,
      payload: {
        ok: false,
        code: 'evidence-empty',
        build,
        generatedAt,
        validScreenshotsCount: 0,
        entries: [],
        message: 'screenshots/ 目录为空（诚实空态）',
      },
    };
  }

  const entries = pngFiles.map((fn) => {
    const m = fn.match(/^(.+)-(desktop|480px)\.png$/i);
    const id = m ? m[1] : fn.replace(/\.png$/i, '');
    const viewport = m ? m[2].toLowerCase() : 'unknown';
    const relPath = `screenshots/${fn}`;
    const pngCheck = validatePngOnDisk(path.join(shotDir, fn));
    return {
      id,
      viewport,
      domId: '',
      engine: 'disk-scan',
      mode: 'demo',
      pass: pngCheck.valid,
      status: pngCheck.valid ? 'pass' : 'fail',
      verdict: pngCheck.valid ? 'partial' : 'corrupt',
      defectNote: pngCheck.valid ? 'scanned-without-index-json' : `png-${pngCheck.reason}`,
      screenshotCaptured: pngCheck.valid,
      pngValid: pngCheck.valid,
      bytes: pngCheck.bytes,
      width: pngCheck.width,
      height: pngCheck.height,
      sha256: pngCheck.sha256,
      path: pngCheck.valid ? relPath : null,
      reason: pngCheck.valid ? null : pngCheck.reason,
      timestamp: generatedAt,
    };
  });

  const validScreenshotsCount = entries.filter((x) => x.pngValid).length;
  return {
    status: 200,
    payload: {
      ok: true,
      schemaVersion: '1.3.0',
      source: 'dynamic-disk-scan',
      build,
      engine: 'disk-scan',
      mode: 'demo',
      generatedAt,
      totalChecks: entries.length,
      validScreenshotsCount,
      corruptCount: entries.length - validScreenshotsCount,
      screenshotCapturedAny: validScreenshotsCount > 0,
      entries,
    },
  };
}

export function createWebuiServer(options = {}) {
  const uiDir = path.resolve(options.uiDir || path.join(REPO_ROOT, 'ui'));
  const dataDir = path.resolve(options.dataDir || process.env.DSH_STATE_DIR || path.join(REPO_ROOT, '.dsh-state'));
  const evidenceDir = path.resolve(options.evidenceDir || process.env.DSH_EVIDENCE_DIR || path.join(REPO_ROOT, 'hw28-screenshots'));
  const csrfToken = options.csrfToken || process.env.DSH_CSRF_TOKEN || crypto.randomBytes(24).toString('hex');

  fs.mkdirSync(dataDir, { recursive: true });

  // Single shared HW route mount instance (prevents hw11-studio-state.json split-brain)
  const hwMount = createHwRoutesMount({ dataDir, csrfToken });

  const server = http.createServer(async (req, res) => {
    try {
      const urlObj = new URL(req.url || '/', 'http://127.0.0.1');
      const pathname = decodeURIComponent(urlObj.pathname);

      if (req.method === 'GET' && pathname === '/api/health') {
        const evCheck = buildEvidenceIndex(evidenceDir);
        return sendJson(res, 200, {
          ok: true,
          build: BUILD_TAG,
          mountOrder: ['hw31', 'hw30', 'hw29', 'hw22', 'hw15', 'hw14', 'hw13', 'hw12', 'hw7', 'hw9', 'hw10', 'hw11'],
          sharedStateFiles: ['hw11-studio-state.json'],
          evidenceAvailable: evCheck.status === 200,
          validScreenshotsCount: evCheck.payload.validScreenshotsCount || 0,
        });
      }

      if (pathname.startsWith('/api/')) {
        const handled = await hwMount.handleRequest(req, res, pathname);
        if (!handled) sendJson(res, 404, { ok: false, code: 'not-found', path: pathname });
        return;
      }

      // Dynamic same-origin /index.json
      if (req.method === 'GET' && pathname === '/index.json') {
        const result = buildEvidenceIndex(evidenceDir);
        return sendJson(res, result.status, result.payload);
      }

      if (req.method === 'GET' && pathname.startsWith('/screenshots/')) {
        const shotFile = safeResolve(path.join(evidenceDir, 'screenshots'), pathname.slice('/screenshots/'.length));
        if (!shotFile || !shotFile.endsWith('.png') || !fs.existsSync(shotFile) || !fs.statSync(shotFile).isFile()) {
          return sendJson(res, 404, { ok: false, code: 'screenshot-not-found' });
        }
        res.writeHead(200, { 'Content-Type': 'image/png', 'Cache-Control': 'no-store' });
        fs.createReadStream(shotFile).pipe(res);
        return;
      }

      // Static UI files
      const rel = pathname === '/' ? 'production-dashboard.html' : pathname.slice(1);
      const target = safeResolve(uiDir, rel);
      if (!target || !fs.existsSync(target) || !fs.statSync(target).isFile()) {
        res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
        res.end('Not Found');
        return;
      }
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, {
        'Content-Type': MIME_MAP[ext] || 'application/octet-stream',
        'Cache-Control': ext === '.html' ? 'no-store' : 'public, max-age=60',
      });
      fs.createReadStream(target).pipe(res);
    } catch (err) {
      sendJson(res, 500, { ok: false, code: 'internal-error', message: String(err && err.message || 'error').slice(0, 120) });
    }
  });

  return { server, hwMount, dataDir, evidenceDir, uiDir };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === __filename;
if (isMain) {
  const port = Number(process.env.PORT || 8787);
  const host = process.env.HOST || '127.0.0.1';
  const { server } = createWebuiServer();
  server.listen(port, host, () => {
    console.log(JSON.stringify({ ok: true, build: BUILD_TAG, url: `http://${host}:${port}` }));
  });
}
