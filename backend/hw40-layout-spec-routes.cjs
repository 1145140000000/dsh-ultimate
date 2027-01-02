'use strict';

/**
 * HW40 (20270102-ae110):
 *   Apple-minimal layout design-spec, 3-group task navigation metadata,
 *   unified CSS token table, and layout self-check summary.
 *
 * Hard guardrails:
 *   - Video-production only; FRP=0, aipj=0, 303 tools unchanged, zero credentials.
 *   - Mutating routes enforce timingSafeEqual x-dsh-csrf-token -> 403.
 */

const crypto = require('node:crypto');

const NAV_GROUPS = [
  {
    id: 'create',
    label: '创作',
    items: [
      { view: 'dashboard', label: '首页总览', frequencyRank: 1 },
      { view: 'projects', label: '视频项目', frequencyRank: 2 },
      { view: 'tasks', label: '任务中心', frequencyRank: 3 },
      { view: 'audio', label: '音频工作站', frequencyRank: 4 },
      { view: 'workflows', label: '导演与工作流', frequencyRank: 5 },
      { view: 'theme', label: '画风与无障碍', frequencyRank: 6 },
      { view: 'presets', label: '动效预设展厅', frequencyRank: 7 },
    ],
  },
  {
    id: 'media-parse',
    label: '素材解析',
    items: [
      { view: 'parser-center', label: '解析中心', frequencyRank: 1, aggregates: ['MusicFree', 'Kazumi', '短视频解析', '超分补帧', '音效试听'] },
    ],
  },
  {
    id: 'system',
    label: '系统配置',
    items: [
      { view: 'config-center', label: '配置中心', frequencyRank: 1, aggregates: ['五类配置引导', 'HW22 Provider', 'HW33 功能开关', 'HW33 工具三级分类'] },
      { view: 'monitor', label: '生产监控', frequencyRank: 2 },
    ],
  },
];

const CSS_TOKENS = {
  '--dsh-bg': '#F5F5F7',
  '--dsh-surface': '#FFFFFF',
  '--dsh-surface-subtle': '#FAFAFC',
  '--dsh-border': '#E5E5EA',
  '--dsh-text': '#181818',
  '--dsh-text-muted': '#6A6A6A',
  '--dsh-accent': '#0071E3',
  '--dsh-space-1': '4px',
  '--dsh-space-2': '8px',
  '--dsh-space-3': '12px',
  '--dsh-space-4': '16px',
  '--dsh-space-6': '24px',
  '--dsh-space-8': '32px',
  '--dsh-radius-sm': '8px',
  '--dsh-radius-md': '12px',
  '--dsh-radius-lg': '16px',
  '--dsh-radius-xl': '24px',
  '--dsh-radius-pill': '40px',
  '--dsh-font-sans': '"Geist", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  '--dsh-font-mono': '"Geist Mono", ui-monospace, monospace',
};

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(payload));
}

function createHw40LayoutSpecRoutes(options = {}) {
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : null;
  let compactMode = false;

  function checkCsrf(req) {
    if (verifyCsrf) return Boolean(verifyCsrf(req));
    const provided = String(req.headers['x-dsh-csrf-token'] || '');
    if (!csrfToken || !provided) return false;
    const a = Buffer.from(provided);
    const b = Buffer.from(csrfToken);
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  }

  const mutatingPaths = ['/api/studio/hw40/layout/density'];

  async function handleRequest(req, res, pathname) {
    if (!pathname.startsWith('/api/studio/hw40/')) return false;
    const method = (req.method || 'GET').toUpperCase();

    if (method === 'GET' && pathname === '/api/studio/hw40/layout') {
      return sendJson(res, 200, {
        ok: true,
        build: '3.0.0-20270102-ae110',
        brand: 'DSH FilmWorks',
        designSpec: {
          neutralRatio: '90/10',
          whitespaceMultiplier: 1.5,
          zeroGradients: true,
          zeroNestedCards: true,
          iconBox: '24x24',
          iconStroke: '1.5px',
          gridBasePx: 4,
        },
        navGroupCount: NAV_GROUPS.length,
        navGroups: NAV_GROUPS,
        tokens: CSS_TOKENS,
        tokenCount: Object.keys(CSS_TOKENS).length,
        compactMode,
      }), true;
    }

    if (method === 'PATCH' && pathname === '/api/studio/hw40/layout/density') {
      if (!checkCsrf(req)) return sendJson(res, 403, { ok: false, error: 'csrf-invalid' }), true;
      const chunks = [];
      for await (const c of req) chunks.push(c);
      let body = {};
      try { body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'); } catch (_e) {
        return sendJson(res, 400, { ok: false, error: 'invalid-json' }), true;
      }
      if (typeof body.compact !== 'boolean') {
        return sendJson(res, 400, { ok: false, error: 'validation-failed', fieldErrors: { compact: 'must be boolean' } }), true;
      }
      compactMode = body.compact;
      return sendJson(res, 200, { ok: true, compactMode }), true;
    }

    return sendJson(res, 404, { ok: false, error: 'hw40-route-not-found', pathname }), true;
  }

  return {
    name: 'hw40-layout-spec',
    mutatingPaths,
    handleRequest,
  };
}

module.exports = {
  createHw40LayoutSpecRoutes,
  NAV_GROUPS,
  CSS_TOKENS,
};
