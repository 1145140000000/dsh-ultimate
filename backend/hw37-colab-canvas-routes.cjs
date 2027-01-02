'use strict';

/**
 * HW37 (20270102-ae107):
 *   1. Colab rendering progress visualization closed loop (monotonic stage/percent/elapsedMs/etaMs/tail,
 *      complete 100% or honest error state, JSON/MD export with sensitiveStripped: true).
 *   2. Canvas / render capabilities & presets CRUD + fixture render metadata consistency +
 *      honest 503 feature-disabled when no real render engine is configured.
 *
 * Hard guardrails:
 *   - Video-production only; zero credentials; never fabricates GPU models or real Colab sessions.
 *   - All mutating routes enforce timingSafeEqual x-dsh-csrf-token -> 403.
 *   - Invalid params -> 400 with fieldErrors; unknown id -> 404; disabled module -> 409;
 *     real render without engine -> 503 feature-disabled.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const COLAB_DEMO_BANNER = '演示 fixture · 非真实 Colab 会话';
const SENSITIVE_KEY_RE = /^(api[_-]?key|key|token|password|secret|cookie|credentialref)$/i;

const ALLOWED_CODECS = ['h264', 'h265', 'vp9', 'av1', 'prores'];
const ALLOWED_FPS = [24, 25, 30, 50, 60];
const ALLOWED_BACKENDS = ['canvas2d', 'webgl-preview', 'remote-queue'];

const CAPABILITIES = [
  { id: 'CAP-01', resolution: '1280x720', width: 1280, height: 720, aspectRatio: '16:9', fpsOptions: [24, 30, 60], codecs: ['h264', 'vp9'], renderBackend: 'canvas2d', available: true },
  { id: 'CAP-02', resolution: '1920x1080', width: 1920, height: 1080, aspectRatio: '16:9', fpsOptions: [24, 25, 30, 60], codecs: ['h264', 'h265', 'vp9'], renderBackend: 'canvas2d', available: true },
  { id: 'CAP-03', resolution: '1080x1920', width: 1080, height: 1920, aspectRatio: '9:16', fpsOptions: [24, 30, 60], codecs: ['h264', 'h265'], renderBackend: 'canvas2d', available: true },
  { id: 'CAP-04', resolution: '1080x1080', width: 1080, height: 1080, aspectRatio: '1:1', fpsOptions: [24, 30], codecs: ['h264', 'vp9'], renderBackend: 'canvas2d', available: true },
  { id: 'CAP-05', resolution: '2560x1440', width: 2560, height: 1440, aspectRatio: '16:9', fpsOptions: [30, 60], codecs: ['h265', 'av1'], renderBackend: 'webgl-preview', available: true },
  { id: 'CAP-06', resolution: '3840x2160', width: 3840, height: 2160, aspectRatio: '16:9', fpsOptions: [24, 30, 60], codecs: ['h265', 'prores'], renderBackend: 'remote-queue', available: false },
];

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
      try {
        resolve(JSON.parse(raw));
      } catch (_e) {
        reject(Object.assign(new Error('Invalid JSON body'), { status: 400 }));
      }
    });
    req.on('error', reject);
  });
}

function validatePreset(body, partial = false) {
  const errors = {};
  if (!partial || body.name !== undefined) {
    if (!body.name || String(body.name).trim().length < 2) errors.name = 'name length must be >= 2';
  }
  if (!partial || body.width !== undefined) {
    const w = Number(body.width);
    if (!Number.isInteger(w) || w < 320 || w > 7680) errors.width = 'width must be integer 320..7680';
  }
  if (!partial || body.height !== undefined) {
    const h = Number(body.height);
    if (!Number.isInteger(h) || h < 240 || h > 4320) errors.height = 'height must be integer 240..4320';
  }
  if (!partial || body.fps !== undefined) {
    const fps = Number(body.fps);
    if (!ALLOWED_FPS.includes(fps)) errors.fps = `fps must be one of ${ALLOWED_FPS.join(',')}`;
  }
  if (!partial || body.codec !== undefined) {
    const codec = String(body.codec || '').toLowerCase();
    if (!ALLOWED_CODECS.includes(codec)) errors.codec = `codec must be one of ${ALLOWED_CODECS.join(',')}`;
  }
  if (body.renderBackend !== undefined) {
    const rb = String(body.renderBackend);
    if (!ALLOWED_BACKENDS.includes(rb)) errors.renderBackend = `renderBackend must be one of ${ALLOWED_BACKENDS.join(',')}`;
  }
  return errors;
}

const PROGRESS_STEPS = [
  { stage: 'queued', percent: 0, elapsedMs: 0, etaMs: 12000, tail: '任务已入队（演示 fixture）' },
  { stage: 'preparing', percent: 25, elapsedMs: 3000, etaMs: 9000, tail: '检查素材与预设参数完成' },
  { stage: 'rendering', percent: 60, elapsedMs: 7200, etaMs: 4800, tail: '正在模拟渲染帧序列 60%' },
  { stage: 'encoding', percent: 85, elapsedMs: 10200, etaMs: 1800, tail: '正在模拟封装音视频轨道 85%' },
  { stage: 'done', percent: 100, elapsedMs: 12000, etaMs: 0, tail: '演示 fixture 完成 100%（非真实成片）' },
];

function createHw37ColabCanvasRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'hw37-colab-canvas.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : null;

  const defaultState = {
    colabEnabled: true,
    colabJobs: {
      'demo-colab-done': {
        jobId: 'demo-colab-done',
        title: '演示 fixture · 完成态',
        isDemoFixture: true,
        hasRealSession: false,
        gpuModel: null,
        honestyBanner: COLAB_DEMO_BANNER,
        simulateOutcome: 'complete',
        stepIndex: 4,
        status: 'completed',
        stage: 'done',
        percent: 100,
        elapsedMs: 12000,
        etaMs: 0,
        tail: PROGRESS_STEPS[4].tail,
      },
      'demo-colab-fail': {
        jobId: 'demo-colab-fail',
        title: '演示 fixture · 失败态',
        isDemoFixture: true,
        hasRealSession: false,
        gpuModel: null,
        honestyBanner: COLAB_DEMO_BANNER,
        simulateOutcome: 'fail',
        stepIndex: 2,
        status: 'error',
        stage: 'error',
        percent: 60,
        elapsedMs: 7200,
        etaMs: null,
        tail: '模拟中断：未连接真实 Colab 会话（诚实失败态）',
      },
    },
    presets: {
      'PRESET-01': {
        id: 'PRESET-01',
        name: '横屏 1080p 标准',
        width: 1920,
        height: 1080,
        fps: 30,
        codec: 'h264',
        renderBackend: 'canvas2d',
        safeAreaRatio: 0.9,
      },
      'PRESET-02': {
        id: 'PRESET-02',
        name: '竖屏短视频 1080x1920',
        width: 1080,
        height: 1920,
        fps: 30,
        codec: 'h264',
        renderBackend: 'canvas2d',
        safeAreaRatio: 0.85,
      },
    },
    renderHistory: [],
  };

  function loadState() {
    try {
      if (fs.existsSync(stateFile)) {
        const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
        if (parsed && parsed.colabJobs && parsed.presets) return parsed;
      }
    } catch (_e) { /* fallback */ }
    return JSON.parse(JSON.stringify(defaultState));
  }

  function saveState(st) {
    try {
      fs.mkdirSync(path.dirname(stateFile), { recursive: true });
      fs.writeFileSync(stateFile, JSON.stringify(stripSensitive(st), null, 2), 'utf8');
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
    '/api/studio/hw37/colab/enabled',
    '/api/studio/hw37/colab/jobs',
    '/api/studio/hw37/canvas/presets',
    '/api/studio/hw37/canvas/render',
  ];

  async function handleRequest(req, res, pathname) {
    if (!pathname.startsWith('/api/studio/hw37/')) return false;
    const method = (req.method || 'GET').toUpperCase();
    const u = new URL(req.url || pathname, 'http://localhost');
    const st = loadState();

    // --- Colab routes ---
    if (method === 'GET' && pathname === '/api/studio/hw37/colab/state') {
      sendJson(res, 200, {
        ok: true,
        enabled: Boolean(st.colabEnabled),
        hasRealSession: false,
        gpuModel: null,
        honestyBanner: COLAB_DEMO_BANNER,
        jobCount: Object.keys(st.colabJobs).length,
      });
      return true;
    }

    if (method === 'PATCH' && pathname === '/api/studio/hw37/colab/enabled') {
      if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let body;
      try { body = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      if (typeof body.enabled !== 'boolean') {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { enabled: 'must be boolean' } }), true;
      }
      st.colabEnabled = body.enabled;
      saveState(st);
      return sendJson(res, 200, { ok: true, enabled: st.colabEnabled }), true;
    }

    if (method === 'GET' && pathname === '/api/studio/hw37/colab/jobs') {
      const list = Object.values(st.colabJobs);
      return sendJson(res, 200, { ok: true, count: list.length, jobs: list }), true;
    }

    if (method === 'POST' && pathname === '/api/studio/hw37/colab/jobs') {
      if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      if (!st.colabEnabled) return sendJson(res, 409, { ok: false, error: 'module-disabled', message: 'Colab 进度模块已停用' }), true;
      let body;
      try { body = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      const fieldErrors = {};
      const title = String(body.title || '演示 fixture 任务').trim();
      const simulateOutcome = body.simulateOutcome === 'fail' ? 'fail' : (body.simulateOutcome === 'complete' || body.simulateOutcome === undefined ? 'complete' : null);
      if (!simulateOutcome) fieldErrors.simulateOutcome = 'must be complete or fail';
      if (Object.keys(fieldErrors).length > 0) {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors }), true;
      }
      const jobId = body.jobId ? String(body.jobId).trim() : `colab-${crypto.randomBytes(3).toString('hex')}`;
      const init = PROGRESS_STEPS[0];
      const job = {
        jobId,
        title,
        isDemoFixture: true,
        hasRealSession: false,
        gpuModel: null,
        honestyBanner: COLAB_DEMO_BANNER,
        simulateOutcome,
        stepIndex: 0,
        status: 'running',
        stage: init.stage,
        percent: init.percent,
        elapsedMs: init.elapsedMs,
        etaMs: init.etaMs,
        tail: init.tail,
      };
      st.colabJobs[jobId] = job;
      saveState(st);
      return sendJson(res, 200, { ok: true, job }), true;
    }

    const mJobExp = pathname.match(/^\/api\/studio\/hw37\/colab\/jobs\/([a-zA-Z0-9_-]+)\/export$/);
    if (method === 'GET' && mJobExp) {
      const job = st.colabJobs[mJobExp[1]];
      if (!job) return sendJson(res, 404, { ok: false, error: 'colab-job-not-found', jobId: mJobExp[1] }), true;
      const fmt = (u.searchParams.get('format') || 'json').toLowerCase();
      if (fmt !== 'json' && fmt !== 'md') {
        return sendJson(res, 400, { ok: false, error: 'invalid-format', fieldErrors: { format: 'must be json or md' } }), true;
      }
      if (fmt === 'json') {
        return sendJson(res, 200, { ok: true, format: 'json', sensitiveStripped: true, data: job }), true;
      }
      const md = [
        `# Colab 渲染进度导出 · ${job.jobId}`,
        '',
        `- 诚实声明：${job.honestyBanner}`,
        `- GPU 型号：未连接（null）`,
        `- 阶段：${job.stage}`,
        `- 进度：${job.percent}%`,
        `- 已耗时：${job.elapsedMs}ms`,
        `- 预计剩余：${job.etaMs === null ? 'null' : job.etaMs + 'ms'}`,
        `- 状态尾注：${job.tail}`,
      ].join('\n');
      res.writeHead(200, {
        'Content-Type': 'text/markdown; charset=utf-8',
        'X-Sensitive-Stripped': 'true',
        'Cache-Control': 'no-store',
      });
      res.end(md);
      return true;
    }

    const mJobPoll = pathname.match(/^\/api\/studio\/hw37\/colab\/jobs\/([a-zA-Z0-9_-]+)\/poll$/);
    if (method === 'POST' && mJobPoll) {
      if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      if (!st.colabEnabled) return sendJson(res, 409, { ok: false, error: 'module-disabled' }), true;
      const job = st.colabJobs[mJobPoll[1]];
      if (!job) return sendJson(res, 404, { ok: false, error: 'colab-job-not-found', jobId: mJobPoll[1] }), true;
      if (job.status === 'running') {
        const nextIdx = Math.min(PROGRESS_STEPS.length - 1, Number(job.stepIndex || 0) + 1);
        job.stepIndex = nextIdx;
        if (job.simulateOutcome === 'fail' && nextIdx >= 2) {
          job.status = 'error';
          job.stage = 'error';
          job.percent = Math.max(job.percent, PROGRESS_STEPS[2].percent);
          job.elapsedMs = Math.max(job.elapsedMs, PROGRESS_STEPS[2].elapsedMs);
          job.etaMs = null;
          job.tail = '模拟中断：未连接真实 Colab 会话（诚实失败态）';
        } else {
          const step = PROGRESS_STEPS[nextIdx];
          job.stage = step.stage;
          job.percent = Math.max(job.percent, step.percent);
          job.elapsedMs = Math.max(job.elapsedMs, step.elapsedMs);
          job.etaMs = step.etaMs;
          job.tail = step.tail;
          if (job.percent >= 100) job.status = 'completed';
        }
        st.colabJobs[job.jobId] = job;
        saveState(st);
      }
      return sendJson(res, 200, { ok: true, job }), true;
    }

    const mJobGet = pathname.match(/^\/api\/studio\/hw37\/colab\/jobs\/([a-zA-Z0-9_-]+)$/);
    if (method === 'GET' && mJobGet) {
      const job = st.colabJobs[mJobGet[1]];
      if (!job) return sendJson(res, 404, { ok: false, error: 'colab-job-not-found', jobId: mJobGet[1] }), true;
      return sendJson(res, 200, { ok: true, job }), true;
    }

    // --- Canvas & presets routes ---
    if (method === 'GET' && pathname === '/api/studio/hw37/canvas/capabilities') {
      return sendJson(res, 200, { ok: true, count: CAPABILITIES.length, capabilities: CAPABILITIES }), true;
    }

    if (method === 'GET' && pathname === '/api/studio/hw37/canvas/presets') {
      const list = Object.values(st.presets);
      return sendJson(res, 200, { ok: true, count: list.length, presets: list }), true;
    }

    if (method === 'POST' && pathname === '/api/studio/hw37/canvas/presets') {
      if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let body;
      try { body = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      const fieldErrors = validatePreset(body, false);
      if (Object.keys(fieldErrors).length > 0) {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors }), true;
      }
      const id = `PRESET-${String(Object.keys(st.presets).length + 1).padStart(2, '0')}-${crypto.randomBytes(2).toString('hex')}`;
      const preset = stripSensitive({
        id,
        name: String(body.name).trim(),
        width: Number(body.width),
        height: Number(body.height),
        fps: Number(body.fps),
        codec: String(body.codec).toLowerCase(),
        renderBackend: body.renderBackend ? String(body.renderBackend) : 'canvas2d',
        safeAreaRatio: typeof body.safeAreaRatio === 'number' ? body.safeAreaRatio : 0.9,
      });
      st.presets[id] = preset;
      saveState(st);
      return sendJson(res, 200, { ok: true, preset }), true;
    }

    const mPre = pathname.match(/^\/api\/studio\/hw37\/canvas\/presets\/([a-zA-Z0-9_-]+)$/);
    if (mPre) {
      const pid = mPre[1];
      if (method === 'GET') {
        if (!st.presets[pid]) return sendJson(res, 404, { ok: false, error: 'preset-not-found', id: pid }), true;
        return sendJson(res, 200, { ok: true, preset: st.presets[pid] }), true;
      }
      if (method === 'PATCH') {
        if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
        if (!st.presets[pid]) return sendJson(res, 404, { ok: false, error: 'preset-not-found', id: pid }), true;
        let body;
        try { body = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
        const fieldErrors = validatePreset(body, true);
        if (Object.keys(fieldErrors).length > 0) {
          return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors }), true;
        }
        const cur = st.presets[pid];
        const next = stripSensitive(Object.assign({}, cur, {
          name: body.name !== undefined ? String(body.name).trim() : cur.name,
          width: body.width !== undefined ? Number(body.width) : cur.width,
          height: body.height !== undefined ? Number(body.height) : cur.height,
          fps: body.fps !== undefined ? Number(body.fps) : cur.fps,
          codec: body.codec !== undefined ? String(body.codec).toLowerCase() : cur.codec,
          renderBackend: body.renderBackend !== undefined ? String(body.renderBackend) : cur.renderBackend,
        }));
        st.presets[pid] = next;
        saveState(st);
        return sendJson(res, 200, { ok: true, preset: next }), true;
      }
      if (method === 'DELETE') {
        if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
        if (!st.presets[pid]) return sendJson(res, 404, { ok: false, error: 'preset-not-found', id: pid }), true;
        delete st.presets[pid];
        saveState(st);
        return sendJson(res, 200, { ok: true, deletedId: pid }), true;
      }
    }

    if (method === 'POST' && pathname === '/api/studio/hw37/canvas/render') {
      if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let body;
      try { body = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      const mode = body.mode === 'real' ? 'real' : 'fixture';
      if (mode === 'real') {
        return sendJson(res, 503, { ok: false, code: 'feature-disabled', message: '无真实渲染引擎，拒绝假装出片' }), true;
      }
      const fieldErrors = validatePreset(Object.assign({ name: 'fixture-render' }, body), false);
      const durationSec = Number(body.durationSec ?? 5);
      if (!Number.isFinite(durationSec) || durationSec <= 0 || durationSec > 3600) {
        fieldErrors.durationSec = 'durationSec must be in (0, 3600]';
      }
      if (Object.keys(fieldErrors).length > 0) {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors }), true;
      }
      const width = Number(body.width);
      const height = Number(body.height);
      const fps = Number(body.fps);
      const frameCount = Math.round(fps * durationSec);
      const result = {
        renderId: `RND-${crypto.randomBytes(3).toString('hex')}`,
        isDemoFixture: true,
        honestyBanner: '演示 fixture 渲染元数据 · 非真实成片文件',
        params: { width, height, fps, codec: String(body.codec).toLowerCase(), durationSec },
        outputMeta: { width, height, fps, durationSec, frameCount, fileWritten: false },
      };
      return sendJson(res, 200, { ok: true, result }), true;
    }

    return sendJson(res, 404, { ok: false, error: 'hw37-route-not-found', pathname }), true;
  }

  return {
    name: 'hw37-colab-canvas',
    mutatingPaths,
    handleRequest,
  };
}

module.exports = {
  createHw37ColabCanvasRoutes,
  CAPABILITIES,
};
