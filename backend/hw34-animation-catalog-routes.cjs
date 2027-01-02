'use strict';

/**
 * HW34 (20270102-ae104): Categorized video animation showcase + motion highlights + full named catalog.
 * Hard guardrails:
 *   - Video-production only; FRP=0, aipj=0, 303 tools unchanged, zero credentials.
 *   - Every animation has unique id (AN-001..AN-018) and unique name.
 *   - Every animation includes all 4 motion fields: entrance, easing, durationMs, trigger.
 *   - Unknown category -> 400 fieldErrors; unknown animation -> 404; empty category returns honest [].
 *   - Mutating PATCH (favorite/pin/note) enforces timingSafeEqual x-dsh-csrf-token -> 403.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const DEMO_LABEL = '演示态 · 非真实成片';

const CATEGORY_DEFS = [
  { key: 'text', label: '文字动效' },
  { key: 'transition', label: '转场' },
  { key: 'camera', label: '运镜' },
  { key: 'particles', label: '粒子光效' },
  { key: 'social', label: '社交界面' },
  { key: 'scene3d', label: '3D 场景' },
  { key: 'experimental', label: '实验空分类' },
];
const VALID_CAT_KEYS = new Set(CATEGORY_DEFS.map((c) => c.key));

const ANIMATION_CATALOG = [
  { id: 'AN-001', name: '逐字打字机标题', category: 'text', scene: '开场标题/口播字幕', params: 'stepMs=45, cursorBlink=true', motion: { entrance: 'clip-reveal', easing: 'steps(12, end)', durationMs: 680, trigger: 'timeline-start' } },
  { id: 'AN-002', name: '弹性关键词放大', category: 'text', scene: '强调金句/数据点', params: 'scale=1.18, overshoot=1.08', motion: { entrance: 'scale-pop', easing: 'cubic-bezier(0.34,1.56,0.64,1)', durationMs: 420, trigger: 'beat-marker' } },
  { id: 'AN-003', name: '基线滑入副标题', category: 'text', scene: '章节说明/人名条', params: 'offsetY=24px, mask=overflow-hidden', motion: { entrance: 'slide-up-mask', easing: 'cubic-bezier(0.22,1,0.36,1)', durationMs: 500, trigger: 'cue-in' } },
  { id: 'AN-004', name: '线性划擦转场', category: 'transition', scene: '段落切换/前后对比', params: 'angle=0deg, feather=12px', motion: { entrance: 'wipe-left-right', easing: 'cubic-bezier(0.4,0,0.2,1)', durationMs: 460, trigger: 'cut-point' } },
  { id: 'AN-005', name: '柔焦叠化切镜', category: 'transition', scene: '叙事回忆/情绪过渡', params: 'opacity=0->1, blur=6->0px', motion: { entrance: 'cross-dissolve', easing: 'ease-in-out', durationMs: 620, trigger: 'scene-exit' } },
  { id: 'AN-006', name: '快门闪切卡点', category: 'transition', scene: '鼓点混剪/高能预告', params: 'holdFrames=2, flashAlpha=0.18', motion: { entrance: 'hard-cut-flash', easing: 'linear', durationMs: 180, trigger: 'audio-transient' } },
  { id: 'AN-007', name: '肯·伯恩斯慢推', category: 'camera', scene: '静态照片/文档特写', params: 'zoom=1.0->1.12, panX=+3%', motion: { entrance: 'dolly-push', easing: 'ease-out', durationMs: 2400, trigger: 'clip-active' } },
  { id: 'AN-008', name: '水平跟拍摇镜', category: 'camera', scene: '全景浏览/时间线展开', params: 'panX=-8%->+8%, stabilization=high', motion: { entrance: 'pan-horizontal', easing: 'cubic-bezier(0.25,0.1,0.25,1)', durationMs: 1800, trigger: 'keyframe-a-b' } },
  { id: 'AN-009', name: '焦段呼吸微拉', category: 'camera', scene: '主体聚焦/悬念停顿', params: 'zoom=1.08->1.0, fovDelta=4deg', motion: { entrance: 'pull-back', easing: 'cubic-bezier(0.16,1,0.3,1)', durationMs: 1200, trigger: 'marker-focus' } },
  { id: 'AN-010', name: '微尘浮游光斑', category: 'particles', scene: '氛围空镜/夜间片头', params: 'count=48, radius=1-3px, drift=slow', motion: { entrance: 'fade-drift', easing: 'ease-in-out', durationMs: 3200, trigger: 'ambient-loop' } },
  { id: 'AN-011', name: '扫光掠过边框', category: 'particles', scene: '卡片高亮/重点提示', params: 'bandWidth=28%, angle=22deg', motion: { entrance: 'sheen-sweep', easing: 'cubic-bezier(0.4,0,0.6,1)', durationMs: 750, trigger: 'highlight-cue' } },
  { id: 'AN-012', name: '星芒触发闪烁', category: 'particles', scene: '按钮提示/成就标注', params: 'rays=4, peakScale=1.25', motion: { entrance: 'sparkle-burst', easing: 'ease-out', durationMs: 380, trigger: 'call-to-action' } },
  { id: 'AN-013', name: '聊天气泡弹出', category: 'social', scene: '对话演绎/评论展示', params: 'origin=bottom-left, gap=8px', motion: { entrance: 'bubble-pop', easing: 'cubic-bezier(0.22,1,0.36,1)', durationMs: 320, trigger: 'message-in' } },
  { id: 'AN-014', name: '点赞数字滚动', category: 'social', scene: '数据增长/里程碑', params: 'from=0, to=target, tabularNums=true', motion: { entrance: 'counter-roll', easing: 'cubic-bezier(0.16,1,0.3,1)', durationMs: 900, trigger: 'reveal-in' } },
  { id: 'AN-015', name: '通知横幅下滑', category: 'social', scene: '快讯提醒/更新提示', params: 'offsetY=-40px->0, holdMs=1600', motion: { entrance: 'drop-banner', easing: 'cubic-bezier(0.34,1.2,0.64,1)', durationMs: 400, trigger: 'event-push' } },
  { id: 'AN-016', name: '抠图主体 Z 轴置入', category: 'scene3d', scene: '实景抠像/真3D合成', params: 'zDepth=-2.4m->0m, shadow=soft', motion: { entrance: 'z-fly-in', easing: 'cubic-bezier(0.19,1,0.22,1)', durationMs: 850, trigger: 'layer-mount' } },
  { id: 'AN-017', name: '视差轨道环绕', category: 'scene3d', scene: '空间产品/建筑展示', params: 'yaw=-18deg->+18deg, layers=3', motion: { entrance: 'orbit-parallax', easing: 'ease-in-out', durationMs: 2600, trigger: 'camera-rig' } },
  { id: 'AN-018', name: '景深虚实切换', category: 'scene3d', scene: '前后景叙事/焦点转移', params: 'aperture=f2.8, focusDist=1.2->4.5m', motion: { entrance: 'rack-focus', easing: 'cubic-bezier(0.4,0,0.2,1)', durationMs: 780, trigger: 'focus-cue' } },
];

function sendJson(res, status, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function readJsonBody(req, maxBytes = 64 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (c) => {
      total += c.length;
      if (total > maxBytes) {
        const err = new Error('payload-too-large');
        err.status = 413;
        reject(err);
        req.destroy();
        return;
      }
      chunks.push(c);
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

function readMeta(stateFile) {
  if (!stateFile || !fs.existsSync(stateFile)) return {};
  try {
    const p = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    return p && typeof p.meta === 'object' && p.meta ? p.meta : {};
  } catch { return {}; }
}

function writeMeta(stateFile, meta) {
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify({ meta }, null, 2), 'utf8');
}

function buildCategoryCounts() {
  const counts = {};
  for (const c of CATEGORY_DEFS) counts[c.key] = 0;
  for (const a of ANIMATION_CATALOG) counts[a.category] = (counts[a.category] || 0) + 1;
  return counts;
}

function enrichItem(a, metaMap) {
  const cat = CATEGORY_DEFS.find((c) => c.key === a.category);
  const m = metaMap[a.id] || {};
  return {
    id: a.id,
    name: a.name,
    category: a.category,
    categoryLabel: cat ? cat.label : a.category,
    scene: a.scene,
    params: a.params,
    motion: a.motion,
    previewMode: 'demo-fixture',
    demoLabel: DEMO_LABEL,
    favorite: Boolean(m.favorite),
    pinned: Boolean(m.pinned),
    note: typeof m.note === 'string' ? m.note : '',
  };
}

function createHw34AnimationCatalogRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'data', 'hw34-animation-meta.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : undefined;

  const MUTATING_PATHS = [];

  async function handleRequest(req, res, pathname) {
    if (!pathname.startsWith('/api/studio/hw34/')) return false;
    const method = String(req.method || 'GET').toUpperCase();

    // GET /api/studio/hw34/animations/export?format=json|md
    if (method === 'GET' && pathname === '/api/studio/hw34/animations/export') {
      const u = new URL(req.url || '/', 'http://127.0.0.1');
      const format = (u.searchParams.get('format') || 'json').trim().toLowerCase();
      if (format !== 'json' && format !== 'md') {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { format: 'format 仅支持 json 或 md' } }), true;
      }
      const meta = readMeta(stateFile);
      const items = ANIMATION_CATALOG.map((a) => enrichItem(a, meta));
      if (format === 'md') {
        const lines = [
          '# 动画全量命名清单（HW34）',
          '',
          `> ${DEMO_LABEL} · 共 ${items.length} 项`,
          '',
          '| 编号 | 命名 | 分类 | 入场 | 缓动 | 时长(ms) | 触发方式 |',
          '| --- | --- | --- | --- | --- | ---: | --- |',
        ];
        for (const it of items) {
          lines.push(`| ${it.id} | ${it.name} | ${it.categoryLabel} | ${it.motion.entrance} | ${it.motion.easing} | ${it.motion.durationMs} | ${it.motion.trigger} |`);
        }
        const md = lines.join('\n') + '\n';
        res.writeHead(200, { 'Content-Type': 'text/markdown; charset=utf-8', 'Cache-Control': 'no-store' });
        res.end(md);
        return true;
      }
      return sendJson(res, 200, {
        ok: true,
        format: 'json',
        count: items.length,
        demoLabel: DEMO_LABEL,
        sensitiveStripped: true,
        items,
      }), true;
    }

    // GET /api/studio/hw34/animations?category=&q=
    if (method === 'GET' && pathname === '/api/studio/hw34/animations') {
      const u = new URL(req.url || '/', 'http://127.0.0.1');
      const category = (u.searchParams.get('category') || '').trim();
      const q = (u.searchParams.get('q') || '').trim();
      if (category && !VALID_CAT_KEYS.has(category)) {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { category: `未知分类：${category}` } }), true;
      }
      const meta = readMeta(stateFile);
      let list = ANIMATION_CATALOG.map((a) => enrichItem(a, meta));
      if (category) list = list.filter((x) => x.category === category);
      if (q) {
        const ql = q.toLowerCase();
        list = list.filter((x) => x.id.toLowerCase().includes(ql) || x.name.toLowerCase().includes(ql) || x.scene.toLowerCase().includes(ql));
      }
      return sendJson(res, 200, {
        ok: true,
        count: ANIMATION_CATALOG.length,
        filteredCount: list.length,
        demoLabel: DEMO_LABEL,
        categories: CATEGORY_DEFS,
        categoryCounts: buildCategoryCounts(),
        items: list,
      }), true;
    }

    // GET / PATCH /api/studio/hw34/animations/:id
    const mId = pathname.match(/^\/api\/studio\/hw34\/animations\/([a-zA-Z0-9_-]+)$/);
    if (mId) {
      const id = mId[1];
      const found = ANIMATION_CATALOG.find((a) => a.id === id);
      if (method === 'GET') {
        if (!found) return sendJson(res, 404, { ok: false, error: 'animation-not-found', id }), true;
        return sendJson(res, 200, { ok: true, item: enrichItem(found, readMeta(stateFile)) }), true;
      }
      if (method === 'PATCH') {
        if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
        if (!found) return sendJson(res, 404, { ok: false, error: 'animation-not-found', id }), true;
        let b; try { b = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
        const fieldErrors = {};
        if (b.favorite !== undefined && typeof b.favorite !== 'boolean') fieldErrors.favorite = 'favorite 必须是布尔值';
        if (b.pinned !== undefined && typeof b.pinned !== 'boolean') fieldErrors.pinned = 'pinned 必须是布尔值';
        if (b.note !== undefined && typeof b.note !== 'string') fieldErrors.note = 'note 必须是字符串';
        if (Object.keys(fieldErrors).length > 0) return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors }), true;
        const meta = readMeta(stateFile);
        const cur = Object.assign({ favorite: false, pinned: false, note: '' }, meta[id] || {});
        if (typeof b.favorite === 'boolean') cur.favorite = b.favorite;
        if (typeof b.pinned === 'boolean') cur.pinned = b.pinned;
        if (typeof b.note === 'string') cur.note = b.note.slice(0, 200);
        meta[id] = cur;
        writeMeta(stateFile, meta);
        return sendJson(res, 200, { ok: true, item: enrichItem(found, meta) }), true;
      }
    }

    return sendJson(res, 404, { ok: false, code: 'not-found' }), true;
  }

  return {
    name: 'hw34',
    MUTATING_PATHS,
    count: ANIMATION_CATALOG.length,
    handleRequest,
  };
}

module.exports = {
  DEMO_LABEL,
  CATEGORY_DEFS,
  ANIMATION_CATALOG,
  createHw34AnimationCatalogRoutes,
};
