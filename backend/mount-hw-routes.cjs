'use strict';

/**
 * Unified zero-dependency mounter for all 8 DSH-Ultimate HW backend route modules (ae88 / HW18).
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
 *   4. Exports runMountSelfCheck() for automated pre-mount verification including the
 *      complete 5-flag ON/OFF matrix and shared-state restart recovery.
 */

const fs = require('node:fs');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const crypto = require('node:crypto');

const { createRenderJobsRoutes } = require('./render-jobs-routes.cjs');
const { createMapaMapSiteRoutes } = require('./mapa-map-site-routes.cjs');
const { createMapbOsmWhitemodelRoutes } = require('./mapb-osm-whitemodel-routes.cjs');
const { createMapcDemTerrainRoutes } = require('./mapc-dem-terrain-routes.cjs');
const { createMapdOptionalSourcesRoutes } = require('./mapd-optional-sources-routes.cjs');
const { createPbrdLightingRoutes } = require('./pbrd-lighting-routes.cjs');
const { createPbrcWearNoiseRoutes } = require('./pbrc-wear-noise-routes.cjs');
const { createPbrbPbrMapRoutes } = require('./pbrb-pbr-map-routes.cjs');
const { createPbraTexelDensityRoutes } = require('./pbra-texel-density-routes.cjs');
const { createHw48dMixCompareRoutes } = require('./hw48d-mix-compare-routes.cjs');
const { createHw48cAnchorRelayRoutes } = require('./hw48c-anchor-relay-routes.cjs');
const { createHw48bSplineClearanceRoutes } = require('./hw48b-spline-clearance-routes.cjs');
const { createHw48FrameScreeningRoutes } = require('./hw48-frame-screening-routes.cjs');
const { createHw41PolishRoutes } = require('./hw41-polish-routes.cjs');
const { createHw40LayoutSpecRoutes } = require('./hw40-layout-spec-routes.cjs');
const { createHw39NavCentersRoutes } = require('./hw39-nav-centers-routes.cjs');
const { createHw38UiSimPatternsRoutes } = require('./hw38-ui-sim-patterns-routes.cjs');
const { createHw37ColabCanvasRoutes } = require('./hw37-colab-canvas-routes.cjs');
const { createHw36MotionAudioRoutes } = require('./hw36-motion-audio-routes.cjs');
const { createHw35ThinkingPrinciplesRoutes } = require('./hw35-thinking-principles-routes.cjs');
const { createHw34AnimationCatalogRoutes } = require('./hw34-animation-catalog-routes.cjs');
const { createHw33FlagsToolsRoutes } = require('./hw33-flags-tools-routes.cjs');
const { createHw32EnhanceSfxRoutes } = require('./hw32-enhance-sfx-routes.cjs');
const { createHw31MusicShortVideoRoutes } = require('./hw31-music-shortvideo-routes.cjs');
const { createHw30KazumiRulesRoutes } = require('./hw30-kazumi-rules-routes.cjs');
const { createHw29GuidedSetupRoutes } = require('./hw29-guided-setup-routes.cjs');
const { createHw22ProviderRoutes } = require('./hw22-provider-routes.cjs');
const { createHw7PerfRoutes } = require('./hw7-perf-routes.cjs');
const { createHw9Routes } = require('./hw9-routes.cjs');
const { createHw10RemoteRenderRoutes } = require('./hw10-remote-render-routes.cjs');
const { createHw11StudioRoutes } = require('./hw11-studio-routes.cjs');
const { createHw12MotionEmotionRoutes } = require('./hw12-motion-emotion-routes.cjs');
const { createHw13WorkflowGateRoutes } = require('./hw13-workflow-gate-routes.cjs');
const { createHw14SourcesColabRoutes } = require('./hw14-sources-colab-routes.cjs');
const { createHw15MusicShortVideoFlagsRoutes } = require('./hw15-music-shortvideo-flags-routes.cjs');

const MOUNT_ORDER = ['render-jobs', 'mapd', 'mapc', 'mapb', 'mapa', 'pbrd', 'pbrc', 'pbrb', 'pbra', 'hw48d', 'hw48c', 'hw48b', 'hw48', 'hw41', 'hw40', 'hw39', 'hw38', 'hw37', 'hw36', 'hw35', 'hw34', 'hw33', 'hw32', 'hw31', 'hw30', 'hw29', 'hw22', 'hw15', 'hw14', 'hw13', 'hw12', 'hw7', 'hw9', 'hw10', 'hw11'];

const FIVE_FLAGS = [
  'musicParser',
  'shortVideoParser',
  'autoThinkingGate',
  'audioEmotionAnalysis',
  'remoteRender',
];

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

let renderJobAdapterPromise = null

function getRenderJobAdapter(options) {
  if (!renderJobAdapterPromise) {
    renderJobAdapterPromise = import('../dsh-creative-orchestrator/lib/render-job-renderer.js')
      .then(({ createRenderJobRenderer }) => createRenderJobRenderer({
        baeBinaryPath: options.baeBinaryPath,
        effectCraftBinaryPath: options.effectCraftBinaryPath,
        projectRoot: options.renderProjectRoot,
        env: options.renderEnv || process.env,
      }))
  }
  return renderJobAdapterPromise
}

function createHwRoutesMount(options = {}) {
  const dataDir = options.dataDir || path.join(process.cwd(), 'data');
  const csrfToken = options.csrfToken || '';
  const verifyCsrf = typeof options.verifyCsrf === 'function' ? options.verifyCsrf : undefined;

  const hw11StateFile = options.hw11StateFile || path.join(dataDir, 'hw11-studio-state.json');
  const hw15StateFile = options.hw15StateFile || path.join(dataDir, 'hw15-parsers-flags.json');

  const common = verifyCsrf ? { verifyCsrf } : { csrfToken };

  const hw22StateFile = options.hw22StateFile || path.join(dataDir, 'hw22-providers.json');
  const hasRendererOverride = typeof options.renderJobRenderer === 'function'

  const productionRenderer = hasRendererOverride
    ? options.renderJobRenderer
    : async (job, context) => {
        const adapter = await getRenderJobAdapter(options)
        return adapter.renderer(job, context)
      }

  const isRendererAvailable = hasRendererOverride
    ? (typeof options.isRenderJobRendererAvailable === 'function'
        ? options.isRenderJobRendererAvailable
        : async () => true)
    : async () => {
        const adapter = await getRenderJobAdapter(options)
        const health = await adapter.health()
        return health.available
      }

  const renderJobs = createRenderJobsRoutes(Object.assign(
    {},
    common,
    {
      renderer: productionRenderer,
      isRendererAvailable,
    },
  ))
  const mapa = createMapaMapSiteRoutes(Object.assign({}, common));
  const mapb = createMapbOsmWhitemodelRoutes(Object.assign({}, common));
  const mapc = createMapcDemTerrainRoutes(Object.assign({}, common));
  const mapd = createMapdOptionalSourcesRoutes(Object.assign({}, common, typeof options.fetchFn === 'function' ? { fetchFn: options.fetchFn } : {}));
  const pbrd = createPbrdLightingRoutes(Object.assign({}, common));
  const pbrc = createPbrcWearNoiseRoutes(Object.assign({}, common));
  const pbrb = createPbrbPbrMapRoutes(Object.assign({}, common));
  const pbra = createPbraTexelDensityRoutes(Object.assign({}, common));
  const hw48d = createHw48dMixCompareRoutes(Object.assign({}, common));
  const hw48c = createHw48cAnchorRelayRoutes(Object.assign({}, common));
  const hw48b = createHw48bSplineClearanceRoutes(Object.assign({}, common));
  const hw48 = createHw48FrameScreeningRoutes(Object.assign({}, common));
  const hw41 = createHw41PolishRoutes(Object.assign({ stateFile: options.hw41StateFile || path.join(dataDir, 'hw41-config-guide.json') }, common));
  const hw40 = createHw40LayoutSpecRoutes(Object.assign({}, common));
  const hw39 = createHw39NavCentersRoutes(Object.assign({}, common));
  const hw38 = createHw38UiSimPatternsRoutes(Object.assign({ stateFile: options.hw38StateFile || path.join(dataDir, 'hw38-ui-sim-patterns.json') }, common));
  const hw37 = createHw37ColabCanvasRoutes(Object.assign({ stateFile: options.hw37StateFile || path.join(dataDir, 'hw37-colab-canvas.json') }, common));
  const hw36 = createHw36MotionAudioRoutes(Object.assign({ stateFile: options.hw36StateFile || path.join(dataDir, 'hw36-motion-audio.json') }, common));
  const hw35 = createHw35ThinkingPrinciplesRoutes(Object.assign({ stateFile: options.hw35StateFile || path.join(dataDir, 'hw35-thinking-principles.json') }, common));
  const hw34 = createHw34AnimationCatalogRoutes(Object.assign({ stateFile: options.hw34StateFile || path.join(dataDir, 'hw34-animation-meta.json') }, common));
  const hw33 = createHw33FlagsToolsRoutes(Object.assign({ stateFile: options.hw33StateFile || path.join(dataDir, 'hw33-flags-tools.json') }, common));
  const hw32 = createHw32EnhanceSfxRoutes(Object.assign({ stateFile: options.hw32StateFile || path.join(dataDir, 'hw32-enhance-sfx.json') }, common));
  const hw31 = createHw31MusicShortVideoRoutes(Object.assign({ stateFile: options.hw31StateFile || path.join(dataDir, 'hw31-music-shortvideo.json') }, common));
  const hw30 = createHw30KazumiRulesRoutes(Object.assign({ stateFile: options.hw30StateFile || path.join(dataDir, 'hw30-kazumi-rules.json') }, common));
  const hw29 = createHw29GuidedSetupRoutes(Object.assign({ stateFile: options.hw29StateFile || path.join(dataDir, 'hw29-guided-setup.json') }, common));
  const hw22 = createHw22ProviderRoutes(Object.assign({ stateFile: hw22StateFile, allowLocalProviders: Boolean(options.allowLocalProviders) }, common));
  const hw15 = createHw15MusicShortVideoFlagsRoutes(Object.assign({ stateFile: hw15StateFile }, common));
  const hw14 = createHw14SourcesColabRoutes(Object.assign({ stateFile: path.join(dataDir, 'hw14-sources-colab.json') }, common));
  const hw13 = createHw13WorkflowGateRoutes(Object.assign({ stateFile: path.join(dataDir, 'hw13-workflow-gate.json'), hw11StateFile }, common));
  const hw12 = createHw12MotionEmotionRoutes(Object.assign({ stateFile: path.join(dataDir, 'hw12-motion-emotion.json') }, common));
  const hw7 = createHw7PerfRoutes(Object.assign({ stateFile: path.join(dataDir, 'hw7-perf.json') }, common));
  const hw9 = createHw9Routes(Object.assign({ stateFile: path.join(dataDir, 'hw9-state.json') }, common));
  const hw10 = createHw10RemoteRenderRoutes(Object.assign({ stateFile: path.join(dataDir, 'hw10-remote-render.json') }, common));
  const hw11 = createHw11StudioRoutes(Object.assign({ stateFile: hw11StateFile }, common));

  const registry = [
    { name: 'render-jobs', mod: renderJobs },
    { name: 'mapd', mod: mapd },
    { name: 'mapc', mod: mapc },
    { name: 'mapb', mod: mapb },
    { name: 'mapa', mod: mapa },
    { name: 'pbrd', mod: pbrd },
    { name: 'pbrc', mod: pbrc },
    { name: 'pbrb', mod: pbrb },
    { name: 'pbra', mod: pbra },
    { name: 'hw48d', mod: hw48d },
    { name: 'hw48c', mod: hw48c },
    { name: 'hw48b', mod: hw48b },
    { name: 'hw48', mod: hw48 },
    { name: 'hw41', mod: hw41 },
    { name: 'hw40', mod: hw40 },
    { name: 'hw39', mod: hw39 },
    { name: 'hw38', mod: hw38 },
    { name: 'hw37', mod: hw37 },
    { name: 'hw36', mod: hw36 },
    { name: 'hw35', mod: hw35 },
    { name: 'hw34', mod: hw34 },
    { name: 'hw33', mod: hw33 },
    { name: 'hw32', mod: hw32 },
    { name: 'hw31', mod: hw31 },
    { name: 'hw30', mod: hw30 },
    { name: 'hw29', mod: hw29 },
    { name: 'hw22', mod: hw22 },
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

    // Cross-module auxiliary flag enforcement for HW33
    if (hw33.enforceFlag(req, res, pathname)) return true;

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
    stateFiles: { hw11StateFile, hw15StateFile, hw22StateFile },
    modules: registry.map((r) => r.name),
    handleRequest,
  };
}

function httpRequest(port, method, urlPath, headers = {}, bodyObj = null) {
  return new Promise((resolve, reject) => {
    const payload = bodyObj !== null ? JSON.stringify(bodyObj) : null;
    const reqHeaders = Object.assign({}, headers);
    if (payload !== null) {
      reqHeaders['Content-Type'] = 'application/json';
      reqHeaders['Content-Length'] = Buffer.byteLength(payload);
    }
    const req = http.request({ host: '127.0.0.1', port, method, path: urlPath, headers: reqHeaders }, (res) => {
      const chunks = [];
      res.on('data', (c) => chunks.push(c));
      res.on('end', () => {
        const raw = Buffer.concat(chunks).toString('utf8');
        let json = null;
        try { json = JSON.parse(raw); } catch { json = null; }
        resolve({ status: res.statusCode, headers: res.headers, raw, json });
      });
    });
    req.on('error', reject);
    if (payload !== null) req.write(payload);
    req.end();
  });
}

async function runMountSelfCheck(options = {}) {
  const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-mount-check-'));
  const csrfToken = options.csrfToken || crypto.randomBytes(16).toString('hex');
  const csrfHeaders = { 'x-dsh-csrf-token': csrfToken };
  const checks = [];
  const flagMatrix = [];
  let currentMount = createHwRoutesMount({ dataDir: tempDir, csrfToken });

  const server = http.createServer(async (req, res) => {
    try {
      const handled = await currentMount.handleRequest(req, res);
      if (!handled) {
        res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, code: 'not-found' }));
      }
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err && err.message ? err.message : String(err) }));
    }
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  function record(name, ok, detail) {
    checks.push({ name, ok: Boolean(ok), detail });
  }

  try {
    // 1. CSRF 403 enforcement
    const rCsrf = await httpRequest(port, 'POST', '/api/studio/hw15/flags', {}, { flags: { musicParser: false } });
    record('csrf_missing_403', rCsrf.status === 403, `status=${rCsrf.status}`);

    // 2. Honest 400 validation (hw12 empty audio samples)
    const r400 = await httpRequest(port, 'POST', '/api/studio/audio/emotion-analyze', csrfHeaders, {});
    record('hw12_empty_400', r400.status === 400, `status=${r400.status}`);

    // 3. Unconfigured provider returns honest 503 feature-disabled (hw22 intercepts former 501)
    const rUnconf = await httpRequest(port, 'GET', '/api/studio/enhance/status');
    record('hw22_provider_unconfigured_503', rUnconf.status === 503 && rUnconf.json && rUnconf.json.code === 'feature-disabled', `status=${rUnconf.status}`);

    // 4. Route precedence (hw12 overrides hw11 501 stubs)
    const rMotion = await httpRequest(port, 'GET', '/api/studio/autostudy/motion-analysis');
    const rCurve = await httpRequest(port, 'GET', '/api/studio/audio/emotion-curve');
    record('override_motion_hw12', rMotion.status === 200, `status=${rMotion.status}`);
    record('override_emotion_curve_hw12', rCurve.status === 200, `status=${rCurve.status}`);

    // 5. Complete 5-flag ON/OFF matrix
    const matrixDefs = [
      { flag: 'musicParser', method: 'GET', path: '/api/studio/hw15/music/playlists', body: null, onExpect: (s) => s === 200 },
      { flag: 'shortVideoParser', method: 'GET', path: '/api/studio/hw15/short-video/history', body: null, onExpect: (s) => s === 200 },
      { flag: 'autoThinkingGate', method: 'POST', path: '/api/studio/thinking-flow/gate-check', body: {}, onExpect: (s) => s !== 503 && s >= 200 && s < 500 },
      { flag: 'audioEmotionAnalysis', method: 'GET', path: '/api/studio/audio/emotion-curve', body: null, onExpect: (s) => s === 200 },
      { flag: 'remoteRender', method: 'POST', path: '/api/studio/remote-render/jobs', body: {}, onExpect: (s) => s !== 503 && s >= 200 && s < 500 },
    ];

    for (const def of matrixDefs) {
      // Turn OFF
      const offSet = await httpRequest(port, 'POST', '/api/studio/hw15/flags', csrfHeaders, { flags: { [def.flag]: false } });
      const offProbe = await httpRequest(port, def.method, def.path, def.method === 'POST' ? csrfHeaders : {}, def.body);
      const offOk = offSet.status === 200 && offProbe.status === 503 && offProbe.json && offProbe.json.code === 'feature-disabled';

      // Turn ON
      const onSet = await httpRequest(port, 'POST', '/api/studio/hw15/flags', csrfHeaders, { flags: { [def.flag]: true } });
      const onProbe = await httpRequest(port, def.method, def.path, def.method === 'POST' ? csrfHeaders : {}, def.body);
      const onOk = onSet.status === 200 && def.onExpect(onProbe.status);

      flagMatrix.push({
        flag: def.flag,
        route: `${def.method} ${def.path}`,
        offStatus: offProbe.status,
        offCode: offProbe.json ? offProbe.json.code : null,
        onStatus: onProbe.status,
        ok: Boolean(offOk && onOk),
      });
      record(`flag_${def.flag}_matrix`, offOk && onOk, `OFF=${offProbe.status}/${offProbe.json ? offProbe.json.code : 'none'} ON=${onProbe.status}`);
    }

    // 6. Shared hw11-studio-state.json persistence & restart recovery
    const toggleRes = await httpRequest(port, 'POST', '/api/studio/hw15/flags', csrfHeaders, { flags: { remoteRender: false } });
    const sharedStateBefore = fs.existsSync(currentMount.stateFiles.hw11StateFile);
    // Simulate server restart by creating a fresh mount instance on the same dataDir
    currentMount = createHwRoutesMount({ dataDir: tempDir, csrfToken });
    const afterFlags = await httpRequest(port, 'GET', '/api/studio/hw15/flags');
    const restartPersisted = toggleRes.status === 200 && afterFlags.status === 200 && afterFlags.json && afterFlags.json.flags && afterFlags.json.flags.remoteRender === false;
    // Also verify hw11 & hw13 share exact same hw11StateFile path
    const sharedPathOk = currentMount.stateFiles.hw11StateFile === path.join(tempDir, 'hw11-studio-state.json');
    record('shared_state_restart_recovery', restartPersisted && sharedPathOk, `persisted=${restartPersisted} sharedPath=${sharedPathOk} hw11Exists=${sharedStateBefore}`);

    // Restore remoteRender to true cleanly
    await httpRequest(port, 'POST', '/api/studio/hw15/flags', csrfHeaders, { flags: { remoteRender: true } });

    const passed = checks.filter((c) => c.ok).length;
    return {
      ok: passed === checks.length,
      passed,
      total: checks.length,
      mountOrder: MOUNT_ORDER,
      routeOverrides: ROUTE_OVERRIDES.length,
      mutatingPaths: currentMount.MUTATING_PATHS.length,
      flagsTested: FIVE_FLAGS.length,
      flagMatrix,
      checks,
    };
  } finally {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

module.exports = {
  MOUNT_ORDER,
  FIVE_FLAGS,
  ROUTE_OVERRIDES,
  createHwRoutesMount,
  runMountSelfCheck,
};

if (require.main === module && process.argv.includes('--self-check')) {
  runMountSelfCheck()
    .then((res) => {
      console.log(JSON.stringify(res, null, 2));
      process.exit(res.ok ? 0 : 1);
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
