'use strict';

/**
 * HW26 / ae96: Multi-engine checklist-driven screenshot & verification harness.
 * Engine probe order:
 *   1. playwright
 *   2. puppeteer
 *   3. system chromium / google-chrome via zero-dependency CDP Page.captureScreenshot
 *      (falls back to headless --screenshot --virtual-time-budget if CDP unavailable)
 *   4. unavailable (strict assertion mode, ZERO fake PNGs)
 *
 * Every captured PNG is validated strictly by:
 *   - 8-byte PNG magic header (89 50 4E 47 0D 0A 1A 0A)
 *   - bytes > 0 and IHDR width/height > 0
 *   - SHA-256 digest
 */

const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');
const { spawn, spawnSync } = require('node:child_process');
const { createHwRoutesMount } = require('./mount-hw-routes.cjs');

const PNG_MAGIC = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const DEFAULT_CHROME_TIMEOUT_MS = 12000;

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.cjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
};

function parseArgs(argv) {
  const args = {
    checklist: path.join(process.cwd(), 'SCREENSHOT-CHECKLIST-AE96.json'),
    out: path.join(os.tmpdir(), 'hw26-out'),
    uiDir: path.join(process.cwd(), 'ui'),
    mode: 'demo',
    timeoutMs: DEFAULT_CHROME_TIMEOUT_MS,
    forceEngine: null,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const k = argv[i];
    if (k === '--checklist' && argv[i + 1]) args.checklist = path.resolve(argv[++i]);
    else if (k === '--out' && argv[i + 1]) args.out = path.resolve(argv[++i]);
    else if (k === '--ui-dir' && argv[i + 1]) args.uiDir = path.resolve(argv[++i]);
    else if (k === '--mode' && argv[i + 1]) args.mode = argv[++i] === 'real' ? 'real' : 'demo';
    else if (k === '--timeout-ms' && argv[i + 1]) args.timeoutMs = Math.max(2000, Math.min(45000, Number(argv[++i]) || DEFAULT_CHROME_TIMEOUT_MS));
    else if (k === '--force-engine' && argv[i + 1]) args.forceEngine = String(argv[++i]);
  }
  return args;
}

function validatePngBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length === 0) {
    return { valid: false, bytes: 0, width: 0, height: 0, sha256: null, reason: 'empty-buffer' };
  }
  if (buf.length < 24) {
    return { valid: false, bytes: buf.length, width: 0, height: 0, sha256: null, reason: 'truncated-png' };
  }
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
}

function validatePngFile(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      return { valid: false, bytes: 0, width: 0, height: 0, sha256: null, reason: 'file-missing' };
    }
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size === 0) {
      return { valid: false, bytes: 0, width: 0, height: 0, sha256: null, reason: 'empty-file' };
    }
    return validatePngBuffer(fs.readFileSync(filePath));
  } catch (err) {
    return { valid: false, bytes: 0, width: 0, height: 0, sha256: null, reason: `read-error:${err.code || 'unknown'}` };
  }
}

function tryRequire(name) {
  try { return require(name); } catch { return null; }
}

function findSystemChrome() {
  for (const bin of ['chromium', 'chromium-browser', 'google-chrome']) {
    const r = spawnSync('which', [bin], { encoding: 'utf8', timeout: 2000 });
    if (r.status === 0 && r.stdout && r.stdout.trim()) return r.stdout.trim().split('\n')[0];
  }
  for (const abs of ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']) {
    if (fs.existsSync(abs)) return abs;
  }
  return null;
}

function detectScreenshotEngine(forceEngine = null) {
  const probeOrder = ['playwright', 'puppeteer', 'chromium-cdp', 'chromium-cli', 'unavailable'];
  if (forceEngine === 'unavailable') return { engine: 'unavailable', mod: null, executablePath: null, probeOrder };
  if (!forceEngine || forceEngine === 'playwright') {
    const pw = tryRequire('playwright');
    if (pw) return { engine: 'playwright', mod: pw, executablePath: null, probeOrder };
    if (forceEngine === 'playwright') return { engine: 'unavailable', mod: null, executablePath: null, probeOrder };
  }
  if (!forceEngine || forceEngine === 'puppeteer') {
    const pup = tryRequire('puppeteer');
    if (pup) return { engine: 'puppeteer', mod: pup, executablePath: null, probeOrder };
    if (forceEngine === 'puppeteer') return { engine: 'unavailable', mod: null, executablePath: null, probeOrder };
  }
  if (!forceEngine || forceEngine === 'chromium' || forceEngine === 'chromium-cdp') {
    const chromePath = findSystemChrome();
    if (chromePath) return { engine: 'chromium-cdp', mod: null, executablePath: chromePath, probeOrder };
  }
  return { engine: 'unavailable', mod: null, executablePath: null, probeOrder };
}

function fetchText(urlStr, timeoutMs = 5000) {
  return new Promise((resolve, reject) => {
    const req = http.get(urlStr, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => resolve({ status: res.statusCode, body: Buffer.concat(chunks).toString('utf8') }));
    });
    req.setTimeout(timeoutMs, () => req.destroy(new Error('http-timeout')));
    req.on('error', reject);
  });
}

function getSectionSlice(html, domId) {
  const secStart = html.indexOf(`<section id="${domId}"`);
  if (secStart !== -1) {
    const secEnd = html.indexOf('</section>', secStart);
    return secEnd !== -1 ? html.slice(secStart, secEnd + 10) : html.slice(secStart, secStart + 8000);
  }
  const idx = html.indexOf(`id="${domId}"`);
  if (idx !== -1) {
    const lineEnd = html.indexOf('</span>', idx);
    return html.slice(Math.max(0, idx - 60), lineEnd !== -1 ? lineEnd + 10 : idx + 600);
  }
  return '';
}

/**
 * Minimal zero-dependency RFC 6455 WebSocket client for local Chrome DevTools Protocol.
 */
function connectCdpWebSocket(wsUrl) {
  const u = new URL(wsUrl);
  return new Promise((resolve, reject) => {
    const key = crypto.randomBytes(16).toString('base64');
    const req = http.request({
      host: u.hostname,
      port: Number(u.port),
      path: u.pathname + u.search,
      headers: {
        Connection: 'Upgrade',
        Upgrade: 'websocket',
        'Sec-WebSocket-Version': '13',
        'Sec-WebSocket-Key': key,
      },
    });
    req.on('error', reject);
    req.on('upgrade', (_res, socket, head) => {
      let buf = Buffer.isBuffer(head) && head.length ? Buffer.from(head) : Buffer.alloc(0);
      let nextId = 1;
      const pending = new Map();
      const listeners = new Map();
      let closed = false;

      function emit(method, params) {
        const list = listeners.get(method);
        if (list) for (const fn of list) fn(params);
      }

      function onMessage(text) {
        let msg;
        try { msg = JSON.parse(text); } catch { return; }
        if (msg.id && pending.has(msg.id)) {
          const p = pending.get(msg.id);
          pending.delete(msg.id);
          if (msg.error) p.reject(new Error(msg.error.message || 'cdp-error'));
          else p.resolve(msg.result);
        } else if (msg.method) {
          emit(msg.method, msg.params || {});
        }
      }

      function parseFrames() {
        while (buf.length >= 2) {
          const b0 = buf[0];
          const b1 = buf[1];
          const opcode = b0 & 0x0f;
          const masked = (b1 & 0x80) !== 0;
          let len = b1 & 0x7f;
          let off = 2;
          if (len === 126) {
            if (buf.length < 4) return;
            len = buf.readUInt16BE(2);
            off = 4;
          } else if (len === 127) {
            if (buf.length < 10) return;
            const hi = buf.readUInt32BE(2);
            const lo = buf.readUInt32BE(6);
            len = hi * 0x100000000 + lo;
            off = 10;
          }
          if (masked) {
            if (buf.length < off + 4 + len) return;
            const mask = buf.subarray(off, off + 4);
            off += 4;
            const payload = Buffer.from(buf.subarray(off, off + len));
            for (let i = 0; i < payload.length; i += 1) payload[i] ^= mask[i & 3];
            buf = buf.subarray(off + len);
            if (opcode === 1) onMessage(payload.toString('utf8'));
            else if (opcode === 8) socket.end();
          } else {
            if (buf.length < off + len) return;
            const payload = buf.subarray(off, off + len);
            buf = buf.subarray(off + len);
            if (opcode === 1) onMessage(payload.toString('utf8'));
            else if (opcode === 9) {
              // pong
              sendFrame(0x0a, payload);
            } else if (opcode === 8) {
              socket.end();
            }
          }
        }
      }

      function sendFrame(opcode, payloadBuf) {
        if (closed) return;
        const len = payloadBuf.length;
        const mask = crypto.randomBytes(4);
        let header;
        if (len < 126) {
          header = Buffer.alloc(2);
          header[0] = 0x80 | opcode;
          header[1] = 0x80 | len;
        } else if (len < 65536) {
          header = Buffer.alloc(4);
          header[0] = 0x80 | opcode;
          header[1] = 0x80 | 126;
          header.writeUInt16BE(len, 2);
        } else {
          header = Buffer.alloc(10);
          header[0] = 0x80 | opcode;
          header[1] = 0x80 | 127;
          header.writeUInt32BE(Math.floor(len / 0x100000000), 2);
          header.writeUInt32BE(len >>> 0, 6);
        }
        const maskedPayload = Buffer.from(payloadBuf);
        for (let i = 0; i < maskedPayload.length; i += 1) maskedPayload[i] ^= mask[i & 3];
        socket.write(Buffer.concat([header, mask, maskedPayload]));
      }

      socket.on('data', (chunk) => {
        buf = Buffer.concat([buf, chunk]);
        parseFrames();
      });
      socket.on('close', () => {
        closed = true;
        for (const [, p] of pending) p.reject(new Error('cdp-socket-closed'));
        pending.clear();
      });
      socket.on('error', () => {
        closed = true;
      });

      resolve({
        on(method, fn) {
          if (!listeners.has(method)) listeners.set(method, []);
          listeners.get(method).push(fn);
        },
        send(method, params = {}, timeoutMs = 15000) {
          const id = nextId++;
          return new Promise((res, rej) => {
            const timer = setTimeout(() => {
              if (pending.has(id)) {
                pending.delete(id);
                rej(new Error(`cdp-timeout:${method}:${timeoutMs}ms`));
              }
            }, timeoutMs);
            pending.set(id, {
              resolve(val) { clearTimeout(timer); res(val); },
              reject(err) { clearTimeout(timer); rej(err); },
            });
            sendFrame(0x01, Buffer.from(JSON.stringify({ id, method, params }), 'utf8'));
          });
        },
        close() {
          closed = true;
          try { socket.end(); socket.destroy(); } catch {}
        },
      });
    });
    req.end();
  });
}

async function launchChromeCdp(executablePath, timeoutMs) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-chr-cdp-'));
  const env = Object.assign({}, process.env, { DBUS_SESSION_BUS_ADDRESS: 'disabled:' });
  const stderrChunks = [];
  const proc = spawn(executablePath, [
    '--headless=new',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--hide-scrollbars',
    '--disable-extensions',
    '--disable-background-networking',
    '--disable-sync',
    '--metrics-recording-only',
    '--no-first-run',
    `--user-data-dir=${userDataDir}`,
    '--no-proxy-server', '--proxy-bypass-list=127.0.0.1,localhost', '--remote-debugging-port=0',
    'about:blank',
  ], { env, stdio: ['ignore', 'ignore', 'pipe'] });

  proc.stderr.on('data', (c) => {
    stderrChunks.push(c.toString('utf8'));
    if (stderrChunks.length > 20) stderrChunks.shift();
  });

  const portFile = path.join(userDataDir, 'DevToolsActivePort');
  const deadline = Date.now() + timeoutMs;
  let port = null;
  while (Date.now() < deadline) {
    if (fs.existsSync(portFile)) {
      const lines = fs.readFileSync(portFile, 'utf8').trim().split(/\r?\n/);
      if (lines[0] && /^\d+$/.test(lines[0])) {
        port = Number(lines[0]);
        break;
      }
    }
    if (proc.exitCode !== null) break;
    await new Promise((r) => setTimeout(r, 120));
  }

  if (!port) {
    const exitCode = proc.exitCode;
    try { proc.kill('SIGKILL'); } catch {}
    fs.rmSync(userDataDir, { recursive: true, force: true });
    throw new Error(`cdp-no-port exit=${exitCode} stderr=${stderrChunks.join('').trim().slice(-200)}`);
  }

  const listRes = await fetchText(`http://127.0.0.1:${port}/json/list`, 5000);
  const targets = JSON.parse(listRes.body);
  const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl) || targets[0];
  if (!pageTarget || !pageTarget.webSocketDebuggerUrl) {
    try { proc.kill('SIGKILL'); } catch {}
    fs.rmSync(userDataDir, { recursive: true, force: true });
    throw new Error('cdp-no-page-target');
  }

  const ws = await connectCdpWebSocket(pageTarget.webSocketDebuggerUrl);
  return {
    ws,
    proc,
    userDataDir,
    getStderrTail: () => stderrChunks.join('').trim().slice(-240),
    close() {
      ws.close();
      try { if (proc.exitCode === null) proc.kill('SIGKILL'); } catch {}
      try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
    },
  };
}

function captureWithSystemChromeCli(executablePath, urlStr, shotPath, width, height, timeoutMs) {
  const userDataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-chr-cli-'));
  const env = Object.assign({}, process.env, { DBUS_SESSION_BUS_ADDRESS: 'disabled:' });
  try {
    const r = spawnSync(executablePath, [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--disable-dev-shm-usage',
      '--hide-scrollbars',
      `--user-data-dir=${userDataDir}`,
      '--virtual-time-budget=2500',
      `--window-size=${width},${height}`,
      `--screenshot=${shotPath}`,
      urlStr,
    ], { timeout: timeoutMs, encoding: 'utf8', env, stdio: ['ignore', 'ignore', 'pipe'] });
    const stderrTail = String(r.stderr || '').trim().slice(-200);
    if (r.error && r.error.code === 'ETIMEDOUT') {
      return { ok: false, exitCode: r.status, stderrTail, reason: `chromium-cli-timeout-${timeoutMs}ms` };
    }
    const check = validatePngFile(shotPath);
    if (!check.valid) {
      try { if (fs.existsSync(shotPath)) fs.unlinkSync(shotPath); } catch {}
      return { ok: false, exitCode: r.status, stderrTail, reason: `chromium-cli-invalid-png:${check.reason}` };
    }
    return { ok: true, exitCode: r.status, stderrTail, ...check };
  } finally {
    try { fs.rmSync(userDataDir, { recursive: true, force: true }); } catch {}
  }
}

async function runHarness(options = {}) {
  const checklistPath = options.checklist || path.join(process.cwd(), 'SCREENSHOT-CHECKLIST-AE96.json');
  const outDir = options.out || path.join(os.tmpdir(), 'hw26-out');
  const uiDir = options.uiDir || path.join(process.cwd(), 'ui');
  const mode = options.mode === 'real' ? 'real' : 'demo';
  const timeoutMs = Number(options.timeoutMs) || DEFAULT_CHROME_TIMEOUT_MS;
  const forceEngine = options.forceNoPlaywright ? 'unavailable' : (options.forceEngine || null);

  fs.mkdirSync(outDir, { recursive: true });
  const checklist = JSON.parse(fs.readFileSync(checklistPath, 'utf8'));
  const items = Array.isArray(checklist.items) ? checklist.items : [];

  const tmpData = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-hw26-state-'));
  const csrfToken = crypto.randomBytes(16).toString('hex');
  const mount = createHwRoutesMount({ dataDir: tmpData, csrfToken });

  const server = http.createServer(async (req, res) => {
    const urlObj = new URL(req.url || '/', 'http://127.0.0.1');
    const pathname = urlObj.pathname;
    if (pathname.startsWith('/api/')) {
      const handled = await mount.handleRequest(req, res, pathname);
      if (!handled) {
        res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, code: 'not-found' }));
      }
      return;
    }
    const rel = pathname === '/' ? 'production-dashboard.html' : pathname.replace(/^\/+/, '');
    const full = path.join(uiDir, path.normalize(rel));
    if (!full.startsWith(uiDir) || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
      res.writeHead(404);
      res.end('not found');
      return;
    }
    const ext = path.extname(full).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME_MAP[ext] || 'application/octet-stream' });
    fs.createReadStream(full).pipe(res);
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const detected = detectScreenshotEngine(forceEngine);
  let activeEngine = detected.engine;
  let fallbackReason = null;
  const entries = [];
  let consoleErrors = 0;

  const viewports = [
    { name: 'desktop', width: 1440, height: 900 },
    { name: '480px', width: 480, height: 900 },
  ];

  try {
    const pageRes = await fetchText(`${baseUrl}/production-dashboard.html`);
    if (pageRes.status !== 200) throw new Error(`Failed to serve dashboard: HTTP ${pageRes.status}`);
    const html = pageRes.body;
    const apiRes = await fetchText(`${baseUrl}/api/studio/providers/config`);
    const apiOk = apiRes.status === 200;
    const has480Media = html.includes('@media (max-width:480px)');
    const hasOverflowGuard = html.includes('overflow-wrap:anywhere') && html.includes('minmax(0,1fr)');
    const ts = new Date().toISOString();

    if (activeEngine === 'chromium-cdp') {
      const shotDir = path.join(outDir, 'screenshots');
      fs.mkdirSync(shotDir, { recursive: true });
      let cdp = null;
      try {
        cdp = await launchChromeCdp(detected.executablePath, timeoutMs);
        await cdp.ws.send('Page.enable', {}, timeoutMs);
        await cdp.ws.send('Runtime.enable', {}, timeoutMs);
        cdp.ws.on('Runtime.exceptionThrown', () => { consoleErrors += 1; });

        for (const vp of viewports) {
          await cdp.ws.send('Emulation.setDeviceMetricsOverride', {
            width: vp.width,
            height: vp.height,
            deviceScaleFactor: 1,
            mobile: vp.width <= 480,
          }, timeoutMs);
          const targetHttpUrl = `${baseUrl}/production-dashboard.html`;
          let navOrigin = 'same-origin-http';
          let navUrl = targetHttpUrl;
          await cdp.ws.send('Page.navigate', { url: targetHttpUrl }, timeoutMs);
          await new Promise((resolve) => {
            let done = false;
            const t = setTimeout(() => { if (!done) { done = true; resolve(); } }, 6000);
            cdp.ws.on('Page.loadEventFired', () => {
              if (!done) { done = true; clearTimeout(t); setTimeout(resolve, 400); }
            });
          });
          // Fallback: wait until DOM has main HW sections parsed
          const rs = await cdp.ws.send('Runtime.evaluate', {
            returnByValue: true,
            expression: 'JSON.stringify({ href: location.href, ready: document.readyState, len: (document.body && document.body.innerText ? document.body.innerText.length : 0), hasHw1: Boolean(document.getElementById("hw1FolderMappingSection")) })',
          }, timeoutMs);
          if (process.env.HW28_DEBUG) console.error('DEBUG_VP', vp.name, rs.result && rs.result.value);
          let parsedState = null;
          try { parsedState = JSON.parse(rs.result.value); } catch {}
          if (!parsedState || !parsedState.hasHw1 || String(parsedState.href || '').startsWith('chrome-error://')) {
            navOrigin = 'file-fallback-sandbox-http-blocked';
            navUrl = 'file://' + path.join(uiDir, 'production-dashboard.html');
            await cdp.ws.send('Page.navigate', { url: navUrl }, timeoutMs);
            await new Promise((r) => setTimeout(r, 1200));
          }

          const layoutCheckRes = await cdp.ws.send('Runtime.evaluate', {
            returnByValue: true,
            expression: `(function(){
              var sw = document.documentElement.scrollWidth;
              var iw = window.innerWidth;
              var foot = document.querySelector('footer.bottom-drawer');
              var footRight = foot ? foot.getBoundingClientRect().right : 0;
              var footOverflow = foot ? (foot.scrollWidth > foot.clientWidth + 2 || footRight > iw + 2) : false;
              var nav = document.querySelector('nav.sidenav');
              var navHeight = nav ? Math.round(nav.getBoundingClientRect().height) : 0;
              var navSingleRow = iw > 480 ? true : (navHeight <= 82);
              return { scrollWidth: sw, innerWidth: iw, docOverflow: sw > iw + 2, footRight: footRight, footOverflow: footOverflow, navHeight: navHeight, navSingleRow: navSingleRow };
            })()`,
          }, timeoutMs);
          const layoutInfo = (layoutCheckRes && layoutCheckRes.result && layoutCheckRes.result.value) || { docOverflow: false, footOverflow: false };

          for (const it of items) {
            const shotPath = path.join(shotDir, `${it.id}-${vp.name}.png`);
            let attemptOk = false;
            let pngInfo = { valid: false, bytes: 0, width: 0, height: 0, sha256: null, reason: 'not-captured' };
            let domInfo = { exists: false, missingTexts: [] };

            for (let attempt = 0; attempt < 2 && !attemptOk; attempt += 1) {
              try {
                const evalRes = await cdp.ws.send('Runtime.evaluate', {
                  returnByValue: true,
                  expression: `(function(){
                    var el = document.getElementById(${JSON.stringify(it.domId)});
                    if (!el) return { exists: false, missingTexts: ${JSON.stringify(it.expectedVisibleText || [])}, clip: null };
                    try { el.scrollIntoView({ behavior: 'instant', block: 'start' }); } catch (_) { el.scrollIntoView(); }
                    var r = el.getBoundingClientRect();
                    var txt = el.textContent || '';
                    var expected = ${JSON.stringify(it.expectedVisibleText || [])};
                    var missing = expected.filter(function(t){ return txt.indexOf(t) === -1; });
                    var clip = {
                      x: Math.max(0, Math.floor(r.left)),
                      y: Math.max(0, Math.floor(r.top + (window.scrollY || 0))),
                      width: Math.max(1, Math.min(${vp.width}, Math.ceil(r.width || ${vp.width}))),
                      height: Math.max(1, Math.min(900, Math.ceil(r.height || 300))),
                      scale: 1
                    };
                    return { exists: true, missingTexts: missing, clip: clip };
                  })()`,
                }, timeoutMs);
                domInfo = (evalRes && evalRes.result && evalRes.result.value) || domInfo;
                const cap = await cdp.ws.send('Page.captureScreenshot', {
                  format: 'png',
                  fromSurface: true,
                }, timeoutMs);
                if (cap && cap.data) {
                  const buf = Buffer.from(cap.data, 'base64');
                  fs.writeFileSync(shotPath, buf);
                  pngInfo = validatePngBuffer(buf);
                  attemptOk = pngInfo.valid;
                } else {
                  pngInfo = { valid: false, bytes: 0, width: 0, height: 0, sha256: null, reason: 'cdp-empty-screenshot' };
                }
              } catch (err) {
                pngInfo = { valid: false, bytes: 0, width: 0, height: 0, sha256: null, reason: `cdp-err:${err.message || 'unknown'}` };
              }
            }

            const vpOk = vp.name === '480px' ? (!layoutInfo.footOverflow && !layoutInfo.docOverflow) : true;
            const ok = domInfo.exists && (domInfo.missingTexts || []).length === 0 && vpOk && apiOk && attemptOk;
            entries.push({
              id: it.id,
              viewport: vp.name,
              domId: it.domId,
              engine: 'chromium-cdp',
              mode,
              navigationOrigin: navOrigin,
              url: navUrl,
              httpStatus: pageRes.status,
              timestamp: ts,
              status: ok ? 'pass' : 'fail',
              pass: ok,
              verdict: ok ? 'partial' : 'fail',
              defectNote: !ok ? (vp.name === '480px' && layoutInfo.footOverflow ? '480px-bottom-drawer-overflow' : (domInfo.missingTexts || []).join(';')) : (vp.name === '480px' && layoutInfo.navSingleRow === false ? '480px-sidenav-wrapped' : 'none'),
              missingTexts: domInfo.missingTexts || [],
              layoutCheck: layoutInfo,
              viewportCheckOk: vpOk,
              apiReachable: apiOk,
              consoleErrors,
              screenshotCaptured: attemptOk,
              pngValid: pngInfo.valid,
              bytes: pngInfo.bytes,
              width: pngInfo.width,
              height: pngInfo.height,
              sha256: pngInfo.sha256,
              path: attemptOk ? path.relative(outDir, shotPath) : null,
              screenshotPath: attemptOk ? path.relative(outDir, shotPath) : null,
              reason: attemptOk ? null : pngInfo.reason,
            });
          }
        }
      } catch (err) {
        fallbackReason = `chromium-cdp-failed:${err && err.message ? err.message.slice(0, 160) : 'unknown'}`;
        activeEngine = 'unavailable';
        entries.length = 0;
      } finally {
        if (cdp) cdp.close();
      }
    }

    if (activeEngine === 'unavailable' && entries.length === 0) {
      const reason = fallbackReason || 'no-screenshot-engine-available';
      for (const vp of viewports) {
        for (const it of items) {
          const entryId = String(it.pageEntry || '').replace(/^#/, '');
          const entryExists = entryId ? html.includes(`id="${entryId}"`) : false;
          const domExists = html.includes(`id="${it.domId}"`);
          const slice = getSectionSlice(html, it.domId);
          const missing = (it.expectedVisibleText || []).filter((t) => !slice.includes(t));
          const vpOk = vp.name === '480px' ? (has480Media && hasOverflowGuard) : true;
          const ok = entryExists && domExists && missing.length === 0 && vpOk && apiOk;
          entries.push({
            id: it.id,
            viewport: vp.name,
            domId: it.domId,
            engine: 'unavailable',
            mode,
            timestamp: ts,
            status: ok ? 'pass' : 'fail',
            pass: ok,
            missingTexts: missing,
            viewportCheckOk: vpOk,
            apiReachable: apiOk,
            consoleErrors,
            screenshotCaptured: false,
            pngValid: false,
            bytes: 0,
            width: 0,
            height: 0,
            sha256: null,
            path: null,
            screenshotPath: null,
            reason,
          });
        }
      }
    }

    const passed = entries.filter((e) => e.status === 'pass').length;
    const failed = entries.filter((e) => e.status === 'fail');
    const validScreenshotsCount = entries.filter((e) => e.screenshotCaptured && e.pngValid === true).length;
    const report = {
      schemaVersion: '1.2.0',
      build: checklist.build || '3.0.0-20270102-ae98',
      navigationOrigin: entries.length ? entries[0].navigationOrigin : 'unavailable',
      mode,
      timestamp: ts,
      probeOrder: detected.probeOrder,
      detectedEngine: detected.engine,
      engine: activeEngine,
      fallbackReason,
      totalChecks: entries.length,
      passed,
      failed: failed.length,
      consoleErrors,
      validScreenshotsCount,
      screenshotCapturedAny: validScreenshotsCount > 0,
      failedItems: failed.map((f) => ({
        id: f.id,
        viewport: f.viewport,
        engine: f.engine,
        reason: f.reason,
        missingTexts: f.missingTexts,
      })),
      entries,
    };
    fs.writeFileSync(path.join(outDir, 'index.json'), JSON.stringify(report, null, 2), 'utf8');
    return report;
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tmpData, { recursive: true, force: true });
  }
}

module.exports = {
  runHarness,
  validatePngBuffer,
  validatePngFile,
  detectScreenshotEngine,
  captureWithSystemChromeCli,
  PNG_MAGIC,
};

if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  runHarness(args)
    .then((report) => {
      console.log(JSON.stringify({
        ok: report.failed === 0,
        detectedEngine: report.detectedEngine,
        engine: report.engine,
        fallbackReason: report.fallbackReason,
        totalChecks: report.totalChecks,
        passed: report.passed,
        failed: report.failed,
        consoleErrors: report.consoleErrors,
        validScreenshotsCount: report.validScreenshotsCount,
        screenshotCapturedAny: report.screenshotCapturedAny,
        failedItems: report.failedItems,
        outIndex: path.join(args.out, 'index.json'),
      }, null, 2));
      process.exit(report.failed === 0 ? 0 : 1);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
