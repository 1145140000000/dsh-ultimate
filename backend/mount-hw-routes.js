'use strict';

/**
 * Unified zero-dependency mounter for all 8 DSH-Ultimate HW backend route modules (ae87 / HW17).
 * Exact mount precedence:
 *   hw15 -> hw14 -> hw13 -> hw12 -> hw7 -> hw9 -> hw10 -> hw11
 *
 * Cross-module alignment enforced here:
 *   1. hw13 shares the exact same hw11-studio-state.json as hw11 (hw11StateFile).
 *   2. hw12 intentionally supersedes hw11's 501 stubs for:
 *        - GET /api/studio/autostudy/motion-analysis
 *        - GET /api/studio/audio/emotion-curve
 *   3. hw15 feature flags (autoThinkingGate, audioEmotionAnalysis, remoteRender) are enforced
 *      across hw13 / hw12 / hw10 routes when explicitly disabled in hw15-parsers-flags.json.
 */

const fs = require('node:fs');
const path = require('node:path');

const { createMapaMapSiteRoutes } = require('./mapa-map-site-routes.js');
const { createMapbOsmWhitemodelRoutes } = require('./mapb-osm-whitemodel-routes.js');
const { createMapcDemTerrainRoutes } = require('./mapc-dem-terrain-routes.js');
const { createMapdOptionalSourcesRoutes } = require('./mapd-optional-sources-routes.js');
const { createHw7PerfRoutes } = require('./hw7-perf-routes.js');
const { createHw9Routes } = require('./hw9-routes.js');
const { createHw10RemoteRenderRoutes } = require('./hw10-remote-render-routes.js');
const { createHw11StudioRoutes } = require('./hw11-studio-routes.js');
const { createHw12MotionEmotionRoutes } = require('./hw12-motion-emotion-routes.js');
const { createHw13WorkflowGateRoutes } = require('./hw13-workflow-gate-routes.js');
const { createHw14SourcesColabRoutes } = require('./hw14-sources-colab-routes.js');
const { createHw15MusicShortVideoFlagsRoutes } = require('./hw15-music-shortvideo-flags-routes.js');

const MOUNT_ORDER = ['mapd', 'mapc', 'mapb', 'mapa', 'hw15', 'hw14', 'hw13', 'hw12', 'hw7', 'hw9', 'hw10', 'hw11'];

const ROUTE_OVERRIDES = [
  {
    method: 'GET',
    pathname: '/api/studio/autostudy/motion-analysis',
    winner: 'hw12',
    shadowed: 'hw11',
    reason: 'HW12 real motion analysis supersedes HW11 501 stub',
  },
  {
    method: 'GET',
    pathname: '/api/studio/audio/emotion-curve',
    winner: 'hw12',
    shadowed: 'hw11',
    reason: 'HW12 real audio emotion curve supersedes HW11 501 stub',
  },
];

function readHw15Flags(flagsFile) {
  if (!flagsFile || !fs.existsSync(flagsFile)) return {};
  try {
    const parsed = JSON.parse(fs.readFileSync(flagsFile, 'utf8'));
    return parsed && typeof parsed.flags === 'object' && parsed.flags ? parsed.flags : {};
  } catch {
    return {};
  }
}

function sendDisabled(res, feature) {
  const body = JSON.stringify({
    ok: false,
    code: 'feature-disabled',
    feature,
    error: `功能开关 ${feature} 已停用，统一挂载器已真实拦截该请求`,
  });
  res.writeHead(503, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
  });
  res.end(body);
}

function createHwRoutesMount(options = {}) {
  const dataDir = options.dataDir || path.join(process.cwd(), 'data');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : undefined;

  const hw11StateFile = options.hw11StateFile || path.join(dataDir, 'hw11-studio-state.json');
  const hw15StateFile = options.hw15StateFile || path.join(dataDir, 'hw15-parsers-flags.json');

  const common = verifyCsrf ? { verifyCsrf } : { csrfToken };

  const hw15 = createHw15MusicShortVideoFlagsRoutes(Object.assign({ stateFile: hw15StateFile }, common));
  const hw14 = createHw14SourcesColabRoutes(Object.assign({ stateFile: path.join(dataDir, 'hw14-sources-colab.json') }, common));
  const hw13 = createHw13WorkflowGateRoutes(Object.assign({ stateFile: path.join(dataDir, 'hw13-workflow-gate.json'), hw11StateFile }, common));
  const hw12 = createHw12MotionEmotionRoutes(Object.assign({ stateFile: path.join(dataDir, 'hw12-motion-emotion.json') }, common));
  const mapa = createMapaMapSiteRoutes(Object.assign({}, common));
  const mapb = createMapbOsmWhitemodelRoutes(Object.assign({}, common));
  const mapc = createMapcDemTerrainRoutes(Object.assign({}, common));
  const mapd = createMapdOptionalSourcesRoutes(Object.assign({}, common, typeof options.fetchFn === 'function' ? { fetchFn: options.fetchFn } : {}));
  const hw7 = createHw7PerfRoutes(Object.assign({ stateFile: path.join(dataDir, 'hw7-perf.json') }, common));
  const hw9 = createHw9Routes(Object.assign({ stateFile: path.join(dataDir, 'hw9-state.json') }, common));
  const hw10 = createHw10RemoteRenderRoutes(Object.assign({ stateFile: path.join(dataDir, 'hw10-remote-render.json') }, common));
  const hw11 = createHw11StudioRoutes(Object.assign({ stateFile: hw11StateFile }, common));

  const registry = [
    { name: 'mapd', mod: mapd },
    { name: 'mapc', mod: mapc },
    { name: 'mapb', mod: mapb },
    { name: 'mapa', mod: mapa },
    { name: 'hw15', mod: hw15 },
    { name: 'hw14', mod: hw14 },
    { name: 'hw13', mod: hw13 },
    { name: 'hw12', mod: hw12 },
    { name: 'hw7', mod: hw7 },
    { name: 'hw9', mod: hw9 },
    { name: 'hw10', mod: hw10 },
    { name: 'hw11', mod: hw11 },
  ];

  const mutatingSet = new Set();
  for (const entry of registry) {
    if (entry.mod && Array.isArray(entry.mod.MUTATING_PATHS)) {
      for (const p of entry.mod.MUTATING_PATHS) mutatingSet.add(p);
    }
  }

  async function handleRequest(req, res, pathnameOverride) {
    const method = String(req.method || 'GET').toUpperCase();
    const pathname = pathnameOverride || new URL(req.url || '/', 'http://127.0.0.1').pathname;

    // Cross-module flag enforcement for flags defined in hw15
    const flags = readHw15Flags(hw15StateFile);
    if (flags.autoThinkingGate === false && method === 'POST' && pathname === '/api/studio/thinking-flow/gate-check') {
      sendDisabled(res, 'autoThinkingGate');
      return true;
    }
    if (flags.audioEmotionAnalysis === false && (pathname === '/api/studio/audio/emotion-analyze' || pathname === '/api/studio/audio/emotion-curve')) {
      sendDisabled(res, 'audioEmotionAnalysis');
      return true;
    }
    if (flags.remoteRender === false && method === 'POST' && pathname.startsWith('/api/studio/remote-render/')) {
      sendDisabled(res, 'remoteRender');
      return true;
    }

    for (const entry of registry) {
      const handled = await entry.mod.handleRequest(req, res, pathname);
      if (handled) return true;
    }
    return false;
  }

  return {
    MOUNT_ORDER,
    ROUTE_OVERRIDES,
    MUTATING_PATHS: Array.from(mutatingSet),
    stateFiles: { hw11StateFile, hw15StateFile },
    modules: registry.map((r) => r.name),
    handleRequest,
  };
}

module.exports = {
  MOUNT_ORDER,
  ROUTE_OVERRIDES,
  createHwRoutesMount,
};
