'use strict';

/**
 * HW38 (20270102-ae108):
 *   1. AI interface simulation variants (structural layout simulation only, zero brand logos/SVGs).
 *   2. High-fidelity UI pattern registry CRUD + element validation + JSON/MD export (sensitiveStripped: true).
 *
 * Hard guardrails:
 *   - Video-production UI simulation only; zero credentials; zero trademark assets.
 *   - All thinking/streaming/toolcard replies are clearly flagged demo fixtures ("演示 fixture · 非真实模型回复").
 *   - Mutating routes enforce timingSafeEqual x-dsh-csrf-token -> 403.
 *   - Invalid params / missing layout elements -> 400 with fieldErrors; unknown id -> 404.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DEMO_BANNER = '演示 fixture · 非真实模型回复';
const REQUIRED_ELEMENTS = ['header', 'bubble', 'composer', 'thinking', 'toolcard'];
const SENSITIVE_KEY_RE = /^(api[_-]?key|key|token|password|secret|cookie|credentialref)$/i;

const VARIANTS = [
  {
    id: 'VAR-01',
    key: 'classic-side',
    name: '经典即时通讯双栏结构（QQ 风格结构仿真）',
    alignment: 'split-left-right',
    hasSidebar: true,
    composerDock: 'bottom-tall',
    elements: [...REQUIRED_ELEMENTS],
    isDemoFixture: true,
    honestyBanner: DEMO_BANNER,
    demoPreview: {
      thinking: '正在解析分镜脚本结构（演示 fixture）…',
      streamingText: '已为您整理 3 个镜头切点与字幕安全区参数（演示 fixture · 非真实模型回复）。',
      toolCard: { name: 'storyboard.preview', status: 'demo-fixture' },
    },
  },
  {
    id: 'VAR-02',
    key: 'compact-bubble',
    name: '紧凑移动气泡结构（微信风格结构仿真）',
    alignment: 'compact-bubbles',
    hasSidebar: false,
    composerDock: 'bottom-compact',
    elements: [...REQUIRED_ELEMENTS],
    isDemoFixture: true,
    honestyBanner: DEMO_BANNER,
    demoPreview: {
      thinking: '正在整理音频情绪段标签（演示 fixture）…',
      streamingText: '第 2 段能量升高，建议在 2000ms 处卡拍硬切（演示 fixture · 非真实模型回复）。',
      toolCard: { name: 'audio.align-cuts', status: 'demo-fixture' },
    },
  },
  {
    id: 'VAR-03',
    key: 'ai-workspace',
    name: '通用 AI 助手工作台结构',
    alignment: 'full-width-stream',
    hasSidebar: true,
    composerDock: 'floating-centered',
    elements: [...REQUIRED_ELEMENTS],
    isDemoFixture: true,
    honestyBanner: DEMO_BANNER,
    demoPreview: {
      thinking: '正在校对 12/6 原则门禁清单（演示 fixture）…',
      streamingText: '当前为演示 fixture 输出，未调用外部大模型（非真实模型回复）。',
      toolCard: { name: 'principles.gate-check', status: 'demo-fixture' },
    },
  },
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

function validatePattern(body, partial = false) {
  const errors = {};
  if (!partial || body.name !== undefined) {
    if (!body.name || String(body.name).trim().length < 2) {
      errors.name = 'name length must be >= 2';
    }
  }
  if (!partial || body.elements !== undefined) {
    const els = Array.isArray(body.elements) ? body.elements.map((e) => String(e).trim()) : [];
    const missing = REQUIRED_ELEMENTS.filter((reqEl) => !els.includes(reqEl));
    if (missing.length > 0) {
      errors.elements = `missing required elements: ${missing.join(',')}`;
    }
  }
  return errors;
}

function createHw38UiSimPatternsRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'hw38-ui-sim-patterns.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : null;

  const defaultState = {
    activeVariantId: 'VAR-01',
    patterns: {
      'PAT-01': {
        id: 'PAT-01',
        name: '标准双栏 AI 仿真模式',
        scene: '视频脚本协作与多轮审校',
        elements: [...REQUIRED_ELEMENTS],
        brandAssetsUsed: false,
      },
      'PAT-02': {
        id: 'PAT-02',
        name: '紧凑移动对话仿真模式',
        scene: '窄屏 ≤480px 字幕与音频卡点预览',
        elements: [...REQUIRED_ELEMENTS],
        brandAssetsUsed: false,
      },
    },
  };

  function loadState() {
    try {
      if (fs.existsSync(stateFile)) {
        const parsed = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
        if (parsed && parsed.patterns && parsed.activeVariantId) return parsed;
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
    '/api/studio/hw38/variants/active',
    '/api/studio/hw38/patterns',
  ];

  async function handleRequest(req, res, pathname) {
    if (!pathname.startsWith('/api/studio/hw38/')) return false;
    const method = (req.method || 'GET').toUpperCase();
    const u = new URL(req.url || pathname, 'http://localhost');
    const st = loadState();

    // Variants
    if (method === 'GET' && pathname === '/api/studio/hw38/variants') {
      return sendJson(res, 200, {
        ok: true,
        count: VARIANTS.length,
        activeVariantId: st.activeVariantId,
        honestyBanner: DEMO_BANNER,
        brandAssetsUsed: false,
        variants: VARIANTS,
      }), true;
    }

    if (method === 'PATCH' && pathname === '/api/studio/hw38/variants/active') {
      if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let body;
      try { body = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      const vid = String(body.variantId || '').trim();
      if (!vid) {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { variantId: 'required' } }), true;
      }
      const found = VARIANTS.find((v) => v.id === vid || v.key === vid);
      if (!found) {
        return sendJson(res, 404, { ok: false, error: 'variant-not-found', variantId: vid }), true;
      }
      st.activeVariantId = found.id;
      saveState(st);
      return sendJson(res, 200, { ok: true, activeVariantId: found.id, variant: found }), true;
    }

    const mVar = pathname.match(/^\/api\/studio\/hw38\/variants\/([a-zA-Z0-9_-]+)$/);
    if (method === 'GET' && mVar) {
      const found = VARIANTS.find((v) => v.id === mVar[1] || v.key === mVar[1]);
      if (!found) return sendJson(res, 404, { ok: false, error: 'variant-not-found', id: mVar[1] }), true;
      return sendJson(res, 200, { ok: true, variant: found }), true;
    }

    // Patterns export (before :id)
    if (method === 'GET' && pathname === '/api/studio/hw38/patterns/export') {
      const fmt = (u.searchParams.get('format') || 'json').toLowerCase();
      if (fmt !== 'json' && fmt !== 'md') {
        return sendJson(res, 400, { ok: false, error: 'invalid-format', fieldErrors: { format: 'must be json or md' } }), true;
      }
      const list = Object.values(st.patterns);
      if (fmt === 'json') {
        return sendJson(res, 200, { ok: true, format: 'json', sensitiveStripped: true, count: list.length, patterns: list }), true;
      }
      const lines = [
        '# 高仿真 UI 模式库导出（HW38 · 仅结构仿真）',
        '',
        `- 总数：${list.length}`,
        '- 品牌商标素材：未使用（brandAssetsUsed: false）',
        '',
        ...list.map((p) => `- **${p.id}** ${p.name}（要素：${(p.elements || []).join(', ')}）`),
      ];
      res.writeHead(200, {
        'Content-Type': 'text/markdown; charset=utf-8',
        'X-Sensitive-Stripped': 'true',
        'Cache-Control': 'no-store',
      });
      res.end(lines.join('\n'));
      return true;
    }

    // Patterns list / create
    if (method === 'GET' && pathname === '/api/studio/hw38/patterns') {
      const list = Object.values(st.patterns);
      return sendJson(res, 200, { ok: true, count: list.length, requiredElements: REQUIRED_ELEMENTS, patterns: list }), true;
    }

    if (method === 'POST' && pathname === '/api/studio/hw38/patterns') {
      if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      let body;
      try { body = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      const fieldErrors = validatePattern(body, false);
      if (Object.keys(fieldErrors).length > 0) {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors }), true;
      }
      const id = `PAT-${String(Object.keys(st.patterns).length + 1).padStart(2, '0')}-${crypto.randomBytes(2).toString('hex')}`;
      const pat = stripSensitive({
        id,
        name: String(body.name).trim(),
        scene: body.scene ? String(body.scene).trim() : '通用视频制作 UI 结构仿真',
        elements: [...new Set(body.elements.map((e) => String(e).trim()))],
        brandAssetsUsed: false,
      });
      st.patterns[id] = pat;
      saveState(st);
      return sendJson(res, 200, { ok: true, pattern: pat }), true;
    }

    const mPat = pathname.match(/^\/api\/studio\/hw38\/patterns\/([a-zA-Z0-9_-]+)$/);
    if (mPat) {
      const pid = mPat[1];
      if (method === 'GET') {
        if (!st.patterns[pid]) return sendJson(res, 404, { ok: false, error: 'pattern-not-found', id: pid }), true;
        return sendJson(res, 200, { ok: true, pattern: st.patterns[pid] }), true;
      }
      if (method === 'PATCH') {
        if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
        if (!st.patterns[pid]) return sendJson(res, 404, { ok: false, error: 'pattern-not-found', id: pid }), true;
        let body;
        try { body = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
        const fieldErrors = validatePattern(body, true);
        if (Object.keys(fieldErrors).length > 0) {
          return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors }), true;
        }
        const cur = st.patterns[pid];
        const next = stripSensitive(Object.assign({}, cur, {
          name: body.name !== undefined ? String(body.name).trim() : cur.name,
          scene: body.scene !== undefined ? String(body.scene).trim() : cur.scene,
          elements: body.elements !== undefined ? [...new Set(body.elements.map((e) => String(e).trim()))] : cur.elements,
          brandAssetsUsed: false,
        }));
        st.patterns[pid] = next;
        saveState(st);
        return sendJson(res, 200, { ok: true, pattern: next }), true;
      }
      if (method === 'DELETE') {
        if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
        if (!st.patterns[pid]) return sendJson(res, 404, { ok: false, error: 'pattern-not-found', id: pid }), true;
        delete st.patterns[pid];
        saveState(st);
        return sendJson(res, 200, { ok: true, deletedId: pid }), true;
      }
    }

    return sendJson(res, 404, { ok: false, error: 'hw38-route-not-found', pathname }), true;
  }

  return {
    name: 'hw38-ui-sim-patterns',
    mutatingPaths,
    handleRequest,
  };
}

module.exports = {
  createHw38UiSimPatternsRoutes,
  VARIANTS,
  REQUIRED_ELEMENTS,
};
