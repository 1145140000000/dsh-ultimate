'use strict';

/**
 * HW33 (20270102-ae103): Auxiliary feature flags + Video tool 3-tier exposure control.
 * Hard guardrails:
 *   - Only video-production flags/categories; FRP=0, aipj=0, 303 tools unchanged.
 *   - All mutating routes enforce timingSafeEqual x-dsh-csrf-token -> 403.
 *   - Invalid flag/tool -> 404, invalid value/tier -> 400 with fieldErrors.
 *   - Cross-module flag enforcement returns honest 503 feature-disabled when OFF.
 *   - Tool exposure API reports quantified token estimate delta (totalTokens vs exposedTokens vs savedTokens).
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const FLAG_DEFS = [
  { key: 'enhanceUpscale', label: '视频超分补帧（HW32）', prefix: '/api/studio/hw32/enhance/' },
  { key: 'sfxPreview', label: '音效扩展试听（HW32）', prefix: '/api/studio/hw32/sfx/' },
  { key: 'musicParser', label: '音乐解析（HW31）', prefix: '/api/studio/hw31/music/' },
  { key: 'shortVideoParser', label: '短视频解析（HW31）', prefix: '/api/studio/hw31/shortvideo/' },
  { key: 'animeKazumi', label: '动漫 Kazumi 规则（HW30）', prefix: '/api/studio/kazumi/' },
  { key: 'colabRemoteRender', label: 'Colab 远程渲染引导（HW29）', prefix: '/api/studio/guided/colab/' },
];

const VALID_TIERS = ['basic', 'intermediate', 'advanced'];

const TOOL_CATALOG = [
  { id: 'storyboard_outline', name: '分镜大纲规划', tier: 'basic', estTokens: 120 },
  { id: 'timeline_cut', name: '时间轴剪辑指令', tier: 'basic', estTokens: 110 },
  { id: 'subtitle_align', name: '字幕对齐与校时', tier: 'basic', estTokens: 130 },
  { id: 'audio_mix_basic', name: '基础音量与淡入淡出', tier: 'basic', estTokens: 100 },
  { id: 'kazumi_rule_parse', name: 'Kazumi 动漫规则解析', tier: 'intermediate', estTokens: 180 },
  { id: 'music_source_parse', name: '音乐音源三段解析', tier: 'intermediate', estTokens: 175 },
  { id: 'shortvideo_meta_parse', name: '短视频元数据提取', tier: 'intermediate', estTokens: 165 },
  { id: 'sfx_library_browse', name: '音效库分类浏览', tier: 'intermediate', estTokens: 160 },
  { id: 'enhance_upscale_2x4x', name: '视频 2x/4x 超分任务', tier: 'advanced', estTokens: 260 },
  { id: 'frame_interp_60fps', name: '视频 30/60fps 补帧', tier: 'advanced', estTokens: 250 },
  { id: 'colab_remote_render', name: 'Colab 远端渲染调度', tier: 'advanced', estTokens: 280 },
  { id: 'ssh_render_dispatch', name: 'SSH 远程渲染节点探测', tier: 'advanced', estTokens: 240 },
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

function defaultState() {
  const flags = {};
  for (const f of FLAG_DEFS) flags[f.key] = true;
  const tools = {};
  for (const t of TOOL_CATALOG) tools[t.id] = true;
  return { flags, tools };
}

function readState(stateFile) {
  const def = defaultState();
  if (!stateFile || !fs.existsSync(stateFile)) return def;
  try {
    const p = JSON.parse(fs.readFileSync(stateFile, 'utf8'));
    if (p && typeof p.flags === 'object' && p.flags) {
      for (const f of FLAG_DEFS) {
        if (typeof p.flags[f.key] === 'boolean') def.flags[f.key] = p.flags[f.key];
      }
    }
    if (p && typeof p.tools === 'object' && p.tools) {
      for (const t of TOOL_CATALOG) {
        if (typeof p.tools[t.id] === 'boolean') def.tools[t.id] = p.tools[t.id];
      }
    }
  } catch {}
  return def;
}

function writeState(stateFile, st) {
  fs.mkdirSync(path.dirname(stateFile), { recursive: true });
  fs.writeFileSync(stateFile, JSON.stringify({ flags: st.flags, tools: st.tools }, null, 2), 'utf8');
}

function buildToolSummary(st, filterTier, q) {
  const tierStats = {
    basic: { total: 0, enabled: 0, totalTokens: 0, exposedTokens: 0 },
    intermediate: { total: 0, enabled: 0, totalTokens: 0, exposedTokens: 0 },
    advanced: { total: 0, enabled: 0, totalTokens: 0, exposedTokens: 0 },
  };
  let totalTokens = 0;
  let exposedTokens = 0;
  const allItems = [];
  const exposedTools = [];

  for (const t of TOOL_CATALOG) {
    const enabled = Boolean(st.tools[t.id]);
    tierStats[t.tier].total += 1;
    tierStats[t.tier].totalTokens += t.estTokens;
    totalTokens += t.estTokens;
    if (enabled) {
      tierStats[t.tier].enabled += 1;
      tierStats[t.tier].exposedTokens += t.estTokens;
      exposedTokens += t.estTokens;
      exposedTools.push(Object.assign({}, t, { enabled: true }));
    }
    allItems.push(Object.assign({}, t, { enabled }));
  }

  let items = allItems;
  if (filterTier && VALID_TIERS.includes(filterTier)) {
    items = items.filter((x) => x.tier === filterTier);
  }
  if (q) {
    const ql = String(q).toLowerCase();
    items = items.filter((x) => x.id.toLowerCase().includes(ql) || x.name.toLowerCase().includes(ql));
  }

  return {
    totalTools: TOOL_CATALOG.length,
    exposedCount: exposedTools.length,
    disabledCount: TOOL_CATALOG.length - exposedTools.length,
    totalTokens,
    exposedTokens,
    savedTokens: totalTokens - exposedTokens,
    tierStats,
    items,
    exposedTools,
  };
}

function createHw33FlagsToolsRoutes(options = {}) {
  const stateFile = options.stateFile || path.join(process.cwd(), 'data', 'hw33-flags-tools.json');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : undefined;

  const MUTATING_PATHS = [
    '/api/studio/hw33/flags',
  ];

  function enforceFlag(req, res, pathname) {
    const st = readState(stateFile);
    for (const f of FLAG_DEFS) {
      if (st.flags[f.key] === false && pathname.startsWith(f.prefix)) {
        sendJson(res, 503, {
          ok: false,
          code: 'feature-disabled',
          flag: f.key,
          error: `辅助页开关 ${f.key} 已关闭，对应路由已诚实拦截`,
        });
        return true;
      }
    }
    return false;
  }

  async function handleRequest(req, res, pathname) {
    if (!pathname.startsWith('/api/studio/hw33/')) return false;
    const method = String(req.method || 'GET').toUpperCase();

    // GET /api/studio/hw33/flags
    if (method === 'GET' && pathname === '/api/studio/hw33/flags') {
      const st = readState(stateFile);
      return sendJson(res, 200, {
        ok: true,
        flags: st.flags,
        defs: FLAG_DEFS.map((f) => ({ key: f.key, label: f.label, enabled: Boolean(st.flags[f.key]) })),
      }), true;
    }

    // PATCH /api/studio/hw33/flags/:flagKey
    const mFlag = pathname.match(/^\/api\/studio\/hw33\/flags\/([a-zA-Z0-9_-]+)$/);
    if (mFlag && method === 'PATCH') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      const flagKey = mFlag[1];
      if (!FLAG_DEFS.some((f) => f.key === flagKey)) {
        return sendJson(res, 404, { ok: false, error: 'unknown-flag', flag: flagKey }), true;
      }
      let b; try { b = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      if (typeof b.enabled !== 'boolean') {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { enabled: 'enabled 必须是布尔值' } }), true;
      }
      const st = readState(stateFile);
      st.flags[flagKey] = b.enabled;
      writeState(stateFile, st);
      return sendJson(res, 200, { ok: true, flag: flagKey, enabled: b.enabled, flags: st.flags }), true;
    }

    // GET /api/studio/hw33/tools?tier=&q=
    if (method === 'GET' && pathname === '/api/studio/hw33/tools') {
      const u = new URL(req.url || '/', 'http://127.0.0.1');
      const tier = (u.searchParams.get('tier') || '').trim();
      const q = (u.searchParams.get('q') || '').trim();
      if (tier && !VALID_TIERS.includes(tier)) {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { tier: '层级必须是 basic / intermediate / advanced' } }), true;
      }
      const st = readState(stateFile);
      return sendJson(res, 200, Object.assign({ ok: true }, buildToolSummary(st, tier, q))), true;
    }

    // PATCH /api/studio/hw33/tools/tier/:tier
    const mTier = pathname.match(/^\/api\/studio\/hw33\/tools\/tier\/([a-zA-Z0-9_-]+)$/);
    if (mTier && method === 'PATCH') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      const tier = mTier[1];
      if (!VALID_TIERS.includes(tier)) {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { tier: '层级必须是 basic / intermediate / advanced' } }), true;
      }
      let b; try { b = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      if (typeof b.enabled !== 'boolean') {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { enabled: 'enabled 必须是布尔值' } }), true;
      }
      const st = readState(stateFile);
      for (const t of TOOL_CATALOG) {
        if (t.tier === tier) st.tools[t.id] = b.enabled;
      }
      writeState(stateFile, st);
      return sendJson(res, 200, Object.assign({ ok: true, tier, enabled: b.enabled }, buildToolSummary(st, '', ''))), true;
    }

    // PATCH /api/studio/hw33/tools/:id
    const mTool = pathname.match(/^\/api\/studio\/hw33\/tools\/([a-zA-Z0-9_-]+)$/);
    if (mTool && method === 'PATCH') {
      if (!timingSafeCsrfCheck(req, csrfToken, verifyCsrf)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      const toolId = mTool[1];
      if (!TOOL_CATALOG.some((t) => t.id === toolId)) {
        return sendJson(res, 404, { ok: false, error: 'unknown-tool', toolId }), true;
      }
      let b; try { b = await readJsonBody(req); } catch (e) { return sendJson(res, e.status || 400, { ok: false, error: e.message }), true; }
      if (typeof b.enabled !== 'boolean') {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { enabled: 'enabled 必须是布尔值' } }), true;
      }
      const st = readState(stateFile);
      st.tools[toolId] = b.enabled;
      writeState(stateFile, st);
      return sendJson(res, 200, Object.assign({ ok: true, toolId, enabled: b.enabled }, buildToolSummary(st, '', ''))), true;
    }

    return sendJson(res, 404, { ok: false, code: 'not-found' }), true;
  }

  return {
    name: 'hw33',
    MUTATING_PATHS,
    enforceFlag,
    handleRequest,
  };
}

module.exports = {
  FLAG_DEFS,
  TOOL_CATALOG,
  VALID_TIERS,
  createHw33FlagsToolsRoutes,
};
