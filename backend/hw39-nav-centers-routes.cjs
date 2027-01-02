'use strict';

/**
 * HW39 (20270102-ae109):
 *   First-level navigation centers metadata ("09 配置中心" & "10 解析中心")
 *   and home quick-entry cards so users can reach Config / MusicFree / Kazumi / ShortVideo
 *   in one click instead of scrolling deep inside "06 生产监控".
 *
 * Hard guardrails:
 *   - Video-production only; zero built-in pirated sources; zero credentials.
 *   - Mutating routes enforce timingSafeEqual x-dsh-csrf-token -> 403.
 */

const crypto = require('node:crypto');

const BRAND_TITLE = 'DSH FilmWorks';

const NAV_CENTERS = [
  {
    id: 'config-center',
    index: '09',
    label: '配置中心',
    viewId: 'view-config-center',
    items: [
      { id: 'CFG-01', label: 'Colab 配置引导', targetView: 'monitor', targetDomId: 'hw29ColabGuideSection' },
      { id: 'CFG-02', label: '音源配置引导', targetView: 'monitor', targetDomId: 'hw29AudioGuideSection' },
      { id: 'CFG-03', label: '动漫源规则（Kazumi）', targetView: 'monitor', targetDomId: 'hw30KazumiRulesSection' },
      { id: 'CFG-04', label: '短视频解析脚本', targetView: 'monitor', targetDomId: 'hw31ShortVideoSection' },
      { id: 'CFG-05', label: 'SSH 远程渲染引导', targetView: 'monitor', targetDomId: 'hw29SshGuideSection' },
      { id: 'CFG-06', label: '模块独立 Provider 配置 (HW22)', targetView: 'monitor', targetDomId: 'hw22ProviderConfigSection' },
      { id: 'CFG-07', label: '辅助页功能开关 (HW33)', targetView: 'monitor', targetDomId: 'hw33AuxFlagsSection' },
      { id: 'CFG-08', label: '工具三级分类暴露控制 (HW33)', targetView: 'monitor', targetDomId: 'hw33ToolTiersSection' },
    ],
  },
  {
    id: 'parser-center',
    index: '10',
    label: '解析中心',
    viewId: 'view-parser-center',
    items: [
      { id: 'PRS-01', label: '音乐解析（MusicFree / 洛雪式）', targetView: 'monitor', targetDomId: 'hw31MusicParserSection' },
      { id: 'PRS-02', label: 'Kazumi 动漫规则管理', targetView: 'monitor', targetDomId: 'hw30KazumiRulesSection' },
      { id: 'PRS-03', label: '动漫解析测试', targetView: 'monitor', targetDomId: 'hw30AnimeTestSection' },
      { id: 'PRS-04', label: '短视频解析与自选脚本', targetView: 'monitor', targetDomId: 'hw31ShortVideoSection' },
      { id: 'PRS-05', label: '视频超分补帧 (HW32)', targetView: 'monitor', targetDomId: 'hw32EnhanceSection' },
      { id: 'PRS-06', label: '音效扩展试听 (HW32)', targetView: 'monitor', targetDomId: 'hw32SfxSection' },
    ],
  },
];

const QUICK_ENTRIES = [
  { id: 'QE-01', label: '配置中心', targetView: 'config-center', targetDomId: 'view-config-center' },
  { id: 'QE-02', label: '音乐解析（MusicFree）', targetView: 'monitor', targetDomId: 'hw31MusicParserSection' },
  { id: 'QE-03', label: 'Kazumi 规则', targetView: 'monitor', targetDomId: 'hw30KazumiRulesSection' },
  { id: 'QE-04', label: '短视频解析', targetView: 'monitor', targetDomId: 'hw31ShortVideoSection' },
];

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function createHw39NavCentersRoutes(options = {}) {
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : null;
  let lastSelectedCenter = 'config-center';

  function checkCsrf(req) {
    if (verifyCsrf) return Boolean(verifyCsrf(req));
    const provided = String(req.headers['x-dsh-csrf-token'] || '');
    if (!csrfToken || !provided) return false;
    const a = Buffer.from(provided);
    const b = Buffer.from(csrfToken);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  const mutatingPaths = ['/api/studio/hw39/centers/select'];

  async function handleRequest(req, res, pathname) {
    if (!pathname.startsWith('/api/studio/hw39/')) return false;
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'GET' && pathname === '/api/studio/hw39/centers') {
      return sendJson(res, 200, {
        ok: true,
        brand: BRAND_TITLE,
        count: NAV_CENTERS.length,
        quickEntriesCount: QUICK_ENTRIES.length,
        lastSelectedCenter,
        centers: NAV_CENTERS,
        quickEntries: QUICK_ENTRIES,
        builtInSourcesCount: 0,
      }), true;
    }

    if (method === 'POST' && pathname === '/api/studio/hw39/centers/select') {
      if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      const chunks = [];
      for await (const c of req) chunks.push(c);
      let body = {};
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (_e) {
        return sendJson(res, 400, { ok: false, error: 'invalid-json' }), true;
      }
      const cid = String(body.centerId || '').trim();
      const found = NAV_CENTERS.find((c) => c.id === cid);
      if (!found) {
        return sendJson(res, 400, { ok: false, error: 'invalid-center', fieldErrors: { centerId: 'must be config-center or parser-center' } }), true;
      }
      lastSelectedCenter = found.id;
      return sendJson(res, 200, { ok: true, lastSelectedCenter }), true;
    }

    return sendJson(res, 404, { ok: false, error: 'hw39-route-not-found', pathname }), true;
  }

  return {
    name: 'hw39-nav-centers',
    mutatingPaths,
    handleRequest,
  };
}

module.exports = {
  createHw39NavCentersRoutes,
  NAV_CENTERS,
  QUICK_ENTRIES,
  BRAND_TITLE,
};
