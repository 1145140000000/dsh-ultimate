'use strict';

/**
 * Standalone HW9 real backend route module for dsh-creative-orchestrator.
 * Provides:
 *   - POST /api/studio/anime/rule-validate   (Kazumi-style user rule schema + SSRF check, zero built-in piracy sources)
 *   - POST /api/studio/anime/parse-test      (safe parse-test harness, never fabricates episode lists)
 *   - POST /api/studio/poster/spec-validate  (poster/cover layer/color/spec validator, rendered: false)
 *   - POST /api/studio/sim/validate-metrics  (physics/easing validation + real frameTimesMs jank metrics)
 */

const crypto = require('node:crypto');

const HW9_MUTATING_PATHS = [
  '/api/studio/anime/rule-validate',
  '/api/studio/anime/parse-test',
  '/api/studio/poster/spec-validate',
  '/api/studio/sim/validate-metrics',
];

const ALLOWED_ASPECTS = new Set(['16:9', '9:16', '1:1']);
const ALLOWED_FPS = new Set([30, 60, 120]);
const ALLOWED_EASINGS = new Set(['linear', 'ease-in', 'ease-out', 'ease-in-out', 'spring', 'cubic-bezier']);
const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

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

function isBlockedSsrfHost(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '');
  if (!h) return true;
  if (h === 'localhost' || h === '::1' || h === '0.0.0.0' || h.endsWith('.local') || h.endsWith('.internal')) return true;
  const ipv4 = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4) {
    const a = Number(ipv4[1]);
    const b = Number(ipv4[2]);
    if (a === 127 || a === 10 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 192 && b === 168) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
  }
  if (/^(fc|fd|fe80):/i.test(h)) return true;
  return false;
}

function validateExternalUrl(rawUrl) {
  const s = String(rawUrl || '').trim();
  if (!s) return { ok: false, error: 'URL is required' };
  let parsed;
  try {
    parsed = new URL(s);
  } catch {
    return { ok: false, error: 'Invalid URL syntax' };
  }
  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, error: `Blocked dangerous protocol: ${parsed.protocol}`, code: 'blocked-protocol' };
  }
  if (isBlockedSsrfHost(parsed.hostname)) {
    return { ok: false, error: `Blocked private/SSRF host: ${parsed.hostname}`, code: 'blocked-ssrf' };
  }
  return { ok: true, normalized: parsed.toString() };
}

function validateAnimeRule(rule) {
  if (!rule || typeof rule !== 'object' || Array.isArray(rule)) {
    return { ok: false, error: 'rule must be a JSON object' };
  }
  const name = String(rule.name || '').trim();
  if (!name) return { ok: false, error: 'rule.name is required' };
  const urlCheck = validateExternalUrl(rule.baseUrl);
  if (!urlCheck.ok) return urlCheck;

  const searchSelector = rule.searchSelector ? String(rule.searchSelector).trim() : '';
  const selectors = (rule.selectors && typeof rule.selectors === 'object' && !Array.isArray(rule.selectors))
    ? rule.selectors
    : null;
  if (!searchSelector && (!selectors || !selectors.item)) {
    return { ok: false, error: 'rule must include searchSelector or selectors.item' };
  }

  return {
    ok: true,
    normalizedRule: {
      name,
      version: String(rule.version || '1.0'),
      baseUrl: urlCheck.normalized,
      searchSelector: searchSelector || String(selectors.item),
      userSuppliedOnly: true,
    },
    builtInSourcesCount: 0,
  };
}

function validatePosterSpec(body) {
  const title = String(body.title || '').trim();
  if (!title) return { ok: false, error: 'title is required' };
  const subtitle = String(body.subtitle || '').trim();
  const aspect = String(body.aspect || '16:9').trim();
  if (!ALLOWED_ASPECTS.has(aspect)) {
    return { ok: false, error: 'aspect must be one of 16:9, 9:16, 1:1' };
  }
  const primaryColor = String(body.primaryColor || '#111113').trim();
  const secondaryColor = String(body.secondaryColor || '#93c5fd').trim();
  if (!HEX_COLOR_RE.test(primaryColor) || !HEX_COLOR_RE.test(secondaryColor)) {
    return { ok: false, error: 'primaryColor and secondaryColor must be #RRGGBB hex colors' };
  }
  const width = Number(body.width || (aspect === '9:16' ? 1080 : aspect === '1:1' ? 1080 : 1920));
  const height = Number(body.height || (aspect === '9:16' ? 1920 : aspect === '1:1' ? 1080 : 1080));
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 64 || height < 64 || width > 8192 || height > 8192) {
    return { ok: false, error: 'width and height must be between 64 and 8192' };
  }
  const rawLayers = Array.isArray(body.layers) ? body.layers : [];
  const layers = rawLayers.map((l, idx) => ({
    id: String((l && l.id) || `layer-${idx + 1}`),
    name: String((l && l.name) || `Layer ${idx + 1}`),
    visible: Boolean(l ? l.visible !== false : true),
    order: Number.isFinite(Number(l && l.order)) ? Number(l.order) : idx + 1,
  })).sort((a, b) => a.order - b.order);

  return {
    ok: true,
    spec: { title, subtitle, aspect, width, height, primaryColor, secondaryColor, layers },
    rendered: false,
    note: '无真实渲染引擎，仅规范化参数草案预览，不假装已生成成片',
  };
}

function computeSimMetrics(body) {
  const targetFps = Number(body.targetFps || 60);
  if (!ALLOWED_FPS.has(targetFps)) {
    return { ok: false, error: 'targetFps must be 30, 60, or 120' };
  }
  const easing = String(body.easing || 'ease-in-out').trim();
  if (!ALLOWED_EASINGS.has(easing)) {
    return { ok: false, error: 'Unsupported easing type' };
  }
  const stiffness = Number(body.stiffness !== undefined ? body.stiffness : 180);
  const damping = Number(body.damping !== undefined ? body.damping : 24);
  const mass = Number(body.mass !== undefined ? body.mass : 1);
  if (!Number.isFinite(stiffness) || stiffness <= 0 || !Number.isFinite(damping) || damping < 0 || !Number.isFinite(mass) || mass <= 0) {
    return { ok: false, error: 'stiffness (>0), damping (>=0), and mass (>0) must be valid numbers' };
  }
  if (!Array.isArray(body.frameTimesMs) || body.frameTimesMs.length === 0) {
    return { ok: false, error: 'frameTimesMs must be a non-empty array of real positive numbers' };
  }
  const samples = body.frameTimesMs.map((v) => Number(v));
  if (samples.some((v) => !Number.isFinite(v) || v <= 0)) {
    return { ok: false, error: 'All frameTimesMs entries must be finite numbers > 0' };
  }

  const budgetMs = 1000 / targetFps;
  const sum = samples.reduce((acc, v) => acc + v, 0);
  const avgFrameMs = sum / samples.length;
  const estimatedFps = avgFrameMs > 0 ? 1000 / avgFrameMs : 0;
  const sorted = samples.slice().sort((a, b) => a - b);
  const p95Idx = Math.min(sorted.length - 1, Math.ceil(sorted.length * 0.95) - 1);
  const p95FrameMs = sorted[p95Idx];
  const jankFrames = samples.filter((v) => v > budgetMs).length;
  const jankRatio = jankFrames / samples.length;

  return {
    ok: true,
    params: { targetFps, easing, stiffness, damping, mass, budgetMs: Number(budgetMs.toFixed(2)) },
    sampleCount: samples.length,
    metrics: {
      avgFrameMs: Number(avgFrameMs.toFixed(2)),
      estimatedFps: Number(estimatedFps.toFixed(2)),
      p95FrameMs: Number(p95FrameMs.toFixed(2)),
      jankFrames,
      jankRatio: Number(jankRatio.toFixed(4)),
    },
  };
}

function createHw9Routes(options = {}) {
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function'
    ? options.verifyCsrf
    : (req) => safeEqualString(req.headers['x-dsh-csrf-token'], csrfToken);

  async function handleRequest(req, res, pathname) {
    const method = String(req.method || 'GET').toUpperCase();
    if (method !== 'POST' || !HW9_MUTATING_PATHS.includes(pathname)) return false;

    if (!verifyCsrf(req)) {
      sendJson(res, 403, { ok: false, error: 'csrf-invalid' });
      return true;
    }

    let body;
    try {
      body = await readJsonBody(req);
    } catch (err) {
      sendJson(res, err && err.statusCode ? err.statusCode : 400, { ok: false, error: err && err.message ? err.message : 'invalid-json' });
      return true;
    }

    if (pathname === '/api/studio/anime/rule-validate') {
      const result = validateAnimeRule(body && body.rule ? body.rule : body);
      sendJson(res, result.ok ? 200 : 400, result);
      return true;
    }

    if (pathname === '/api/studio/anime/parse-test') {
      const ruleResult = validateAnimeRule(body && body.rule ? body.rule : body);
      if (!ruleResult.ok) {
        sendJson(res, 400, ruleResult);
        return true;
      }
      if (body && body.testUrl) {
        const targetCheck = validateExternalUrl(body.testUrl);
        if (!targetCheck.ok) {
          sendJson(res, 400, targetCheck);
          return true;
        }
      }
      sendJson(res, 501, {
        ok: false,
        reason: 'no-external-fetcher-configured',
        episodes: [],
        message: '规则通过安全校验（无内置盗版源），但后端未接入外部抓取执行器，绝不伪造剧集列表。',
      });
      return true;
    }

    if (pathname === '/api/studio/poster/spec-validate') {
      const result = validatePosterSpec(body || {});
      sendJson(res, result.ok ? 200 : 400, result);
      return true;
    }

    if (pathname === '/api/studio/sim/validate-metrics') {
      const result = computeSimMetrics(body || {});
      sendJson(res, result.ok ? 200 : 400, result);
      return true;
    }

    return false;
  }

  return {
    MUTATING_PATHS: HW9_MUTATING_PATHS,
    handleRequest,
  };
}

module.exports = {
  HW9_MUTATING_PATHS,
  createHw9Routes,
  validateExternalUrl,
  validateAnimeRule,
  validatePosterSpec,
  computeSimMetrics,
};
