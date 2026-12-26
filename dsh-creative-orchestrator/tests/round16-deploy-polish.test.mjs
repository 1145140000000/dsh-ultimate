import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

import { runStudioDoctor } from '../lib/studio-doctor.js';
import { auditVideoFileFrames, PIXEL_AUDIT_ERRORS } from '../lib/frame-pixel-audit.js';
import { runPreflightQualityPipeline } from '../lib/quality-pipeline.js';

function createFakeInstalledLayout({ rootVersion = null, orchVersion = '3.0.0-phase55', svgVersion = '3.0.0-phase55' } = {}) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r16-layout-'));
  const localRoot = path.join(base, 'node_modules', '@local');
  const orchDir = path.join(localRoot, 'dsh-creative-orchestrator');
  const svgDir = path.join(localRoot, 'dsh-svg-motion');
  const atomDir = path.join(localRoot, 'dsh-atomstudy', 'src');
  fs.mkdirSync(orchDir, { recursive: true });
  fs.mkdirSync(svgDir, { recursive: true });
  fs.mkdirSync(atomDir, { recursive: true });

  if (rootVersion !== null) {
    fs.writeFileSync(path.join(localRoot, 'VERSION'), `${rootVersion}\n`, 'utf8');
  }
  fs.writeFileSync(path.join(orchDir, 'package.json'), JSON.stringify({ name: '@local/dsh-creative-orchestrator', version: orchVersion }), 'utf8');
  fs.writeFileSync(path.join(svgDir, 'package.json'), JSON.stringify({ name: '@local/dsh-svg-motion', version: svgVersion }), 'utf8');

  for (const rel of [
    'quality-gate.js',
    'distill.js',
    'chat-ui-presets.js',
    'ae-workflow-catalog.js',
    'semantic-motion-mapper.js',
  ]) {
    fs.writeFileSync(path.join(svgDir, rel), '// stub\n', 'utf8');
  }
  fs.writeFileSync(path.join(atomDir, 'moodreel-distill.js'), '// stub\n', 'utf8');

  return { base, localRoot, orchDir };
}

test('R16-1: creative_studio_doctor handles installed-package layout without root VERSION and flags conflicts', async () => {
  const installed = createFakeInstalledLayout({ rootVersion: null });
  const conflict = createFakeInstalledLayout({ rootVersion: '9.9.9-conflict' });
  try {
    const docInstalled = await runStudioDoctor({
      pipelineMode: 'guided',
      repoRoot: installed.localRoot,
      packageRoot: installed.orchDir,
    });
    assert.equal(docInstalled.versionInfo.deploymentLayout, 'installed-package');
    assert.equal(docInstalled.versionInfo.rootVersion, null);
    assert.equal(docInstalled.versionInfo.orchestratorVersion, '3.0.0-phase55');
    assert.equal(docInstalled.versionInfo.aligned, true);
    assert.equal(docInstalled.allSiblingsPresent, true);

    const docConflict = await runStudioDoctor({
      pipelineMode: 'guided',
      repoRoot: conflict.localRoot,
      packageRoot: conflict.orchDir,
    });
    assert.equal(docConflict.versionInfo.deploymentLayout, 'monorepo');
    assert.equal(docConflict.versionInfo.rootVersion, '9.9.9-conflict');
    assert.equal(docConflict.versionInfo.aligned, false);
    assert.equal(docConflict.ok, false);
  } finally {
    fs.rmSync(installed.base, { recursive: true, force: true });
    fs.rmSync(conflict.base, { recursive: true, force: true });
  }
});

test('R16-2: auditVideoFileFrames detects near-static low-motion segment via nearStaticIntervals / LOW_MOTION_RUN', (t) => {
  let hasFfmpeg = false;
  try {
    execFileSync('ffmpeg', ['-version'], { stdio: 'ignore', timeout: 3000 });
    hasFfmpeg = true;
  } catch {}
  if (!hasFfmpeg) {
    t.skip('ffmpeg not available in environment');
    return;
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-r16-lowmotion-'));
  try {
    const outMp4 = path.join(tmpDir, 'near_static_prism.mp4');
    // 0-3s active motion testsrc, 3-9s static colorbars with subtle noise (very low motion, non-black)
    execFileSync('ffmpeg', [
      '-v', 'error',
      '-f', 'lavfi', '-i', 'testsrc=duration=3:size=128x72:rate=10',
      '-f', 'lavfi', '-i', 'smptebars=duration=6:size=128x72:rate=10,noise=alls=1:allf=t',
      '-filter_complex', '[0:v][1:v]concat=n=2:v=1:a=0[v]',
      '-map', '[v]',
      '-c:v', 'libx264',
      '-preset', 'ultrafast',
      '-pix_fmt', 'yuv420p',
      '-y', outMp4,
    ], { timeout: 30000 });

    const audit = auditVideoFileFrames(outMp4, {
      intervalSec: 0.5,
      maxFrames: 18,
      nearStaticMeanAbsDiff: 2.0,
      minNearStaticRunFrames: 3,
    });
    assert.equal(audit.ok, false);
    assert.ok(Array.isArray(audit.nearStaticIntervals) && audit.nearStaticIntervals.length >= 1,
      `expected nearStaticIntervals >= 1, got ${JSON.stringify(audit.nearStaticIntervals)}`);
    assert.ok(
      audit.issues.some((x) => x.code === PIXEL_AUDIT_ERRORS.LOW_MOTION_RUN),
      `expected LOW_MOTION_RUN issue, got ${JSON.stringify(audit.issues)}`,
    );
    assert.ok(audit.metrics.nearStaticIntervalCount >= 1);
    assert.ok(audit.metrics.maxNearStaticRunFrames >= 3);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('R16-3: runPreflightQualityPipeline({}) fails closed with MISSING_PROJECT_INPUT in guided/strict modes', () => {
  const emptyGuided = runPreflightQualityPipeline({});
  assert.equal(emptyGuided.ok, false);
  assert.equal(emptyGuided.checks.projectInput?.code, 'MISSING_PROJECT_INPUT');
  assert.ok(emptyGuided.errors.some((e) => e.includes('MISSING_PROJECT_INPUT')));

  const emptyStrict = runPreflightQualityPipeline({
    project: {},
    pipelineMode: 'studio',
  });
  assert.equal(emptyStrict.ok, true, 'studio mode without strict/production profile should warn, not fail');
  assert.ok(emptyStrict.warnings.some((w) => w.includes('MISSING_PROJECT_INPUT')));
});

import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __r16Dir = path.dirname(fileURLToPath(import.meta.url));
const __r16RepoRoot = path.resolve(__r16Dir, '../..');

function makeMockEl(id = '') {
  const classes = new Set();
  const listeners = new Map();
  return {
    id,
    value: '',
    textContent: '',
    innerHTML: '',
    checked: false,
    disabled: false,
    dataset: {},
    style: { setProperty() {}, display: '' },
    classList: {
      add: (c) => classes.add(c),
      remove: (c) => classes.delete(c),
      toggle: (c, force) => {
        if (force === undefined) {
          if (classes.has(c)) { classes.delete(c); return false; }
          classes.add(c); return true;
        }
        if (force) classes.add(c); else classes.delete(c);
        return Boolean(force);
      },
      contains: (c) => classes.has(c),
    },
    addEventListener: (ev, fn) => {
      if (!listeners.has(ev)) listeners.set(ev, []);
      listeners.get(ev).push(fn);
    },
    querySelector: () => null,
    querySelectorAll: () => [],
    appendChild() {},
    append() {},
    setAttribute() {},
    getAttribute: () => null,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }),
    play: async () => {},
    pause() {},
    src: '',
  };
}

test('R16-4: production-dashboard.html handles full, empty, null payloads and tab switches with zero errorBoundary', async () => {
  const htmlPath = path.join(__r16RepoRoot, 'ui', 'production-dashboard.html');
  const html = fs.readFileSync(htmlPath, 'utf8');
  const scripts = [...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map((m) => m[1]);
  assert.ok(scripts.length >= 1, 'expected inline script blocks in production-dashboard.html');

  const els = new Map();
  const getEl = (id) => {
    if (!els.has(id)) els.set(id, makeMockEl(id));
    return els.get(id);
  };
  const viewIds = ['overview', 'projects', 'tasks', 'audio', 'workflows', 'diagnostics', 'plugins', 'presets'];
  for (const v of viewIds) getEl(`view-${v}`);

  const docMock = {
    getElementById: getEl,
    querySelector: () => makeMockEl('q'),
    querySelectorAll: (sel) => sel === '.view' ? viewIds.map((v) => getEl(`view-${v}`)) : [],
    createElement: (tag) => makeMockEl(tag),
    addEventListener() {},
    documentElement: { requestFullscreen: async () => {} },
    fullscreenElement: null,
  };

  let bridgeMode = 'full';
  const makeBridge = () => ({
    getProductionBoard: async () => bridgeMode === 'full'
      ? { counts: { total: 2, running: 1, awaitingApproval: 0 }, tasks: [{ id: 't1', title: 'Task 1', status: 'running', progress: { percent: 50 } }] }
      : (bridgeMode === 'null' ? null : {}),
    listProjects: async () => bridgeMode === 'full'
      ? { projects: [{ id: 'p1', title: 'Demo Project', status: 'draft', revision: 1, assetCount: 3 }] }
      : (bridgeMode === 'null' ? null : {}),
    listRenderJobs: async () => bridgeMode === 'full'
      ? { jobs: [{ id: 'j1', status: 'running', rendererId: 'chromium-webgl', progress: { completedFrames: 10, totalFrames: 60 } }] }
      : (bridgeMode === 'null' ? null : {}),
    getPlugins: async () => bridgeMode === 'full' ? { plugins: [{ pluginId: 'dsh-creative-orchestrator', version: '3.0.0-phase55', role: 'core', toolIds: ['a'] }] } : {},
    getWorkflows: async () => bridgeMode === 'full' ? { workflows: [{ name: 'WF1', category: 'video', description: 'desc', stepCount: 3 }] } : {},
    getAudioProjects: async () => bridgeMode === 'full' ? { projects: [{ title: 'Track 1', sampleRate: 48000, trackCount: 2, durationSec: 12 }] } : {},
    getDiagnostics: async () => bridgeMode === 'full' ? { binaries: { ffmpeg: { available: true, version: '6.1' } } } : null,
    getDoctor: async () => bridgeMode === 'full' ? { checks: [{ id: 'ffmpeg', available: true, version: '6.1' }], readyEngines: { 'chromium-webgl': true } } : null,
    getHarnessTasks: async () => bridgeMode === 'full' ? { tasks: [{ id: 'h1' }] } : null,
    getHealth: async () => bridgeMode === 'full' ? { ok: true, port: 3200, nodeVersion: 'v22', memoryRssMb: 120, uptimeSec: 5 } : null,
    req: async () => ({ ok: true, renders: [], cliRuns: [], mediaRoots: [], activeRuns: [], historyProjects: [], rules: [] }),
    get: async () => ({ ok: true, steps: [], subfolders: [], files: [], commands: [], logs: [] }),
    post: async () => ({ ok: true }),
  });

  const ctx = vm.createContext({
    console,
    setTimeout: () => 0,
    clearTimeout: () => {},
    setInterval: () => 0,
    clearInterval: () => {},
    requestAnimationFrame: () => 0,
    cancelAnimationFrame: () => {},
    performance: { now: () => 0 },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    navigator: { clipboard: { writeText: async () => {} } },
    location: { origin: 'http://127.0.0.1:3200', protocol: 'http:' },
    fetch: async () => ({ ok: true, json: async () => (bridgeMode === 'null' ? null : {}) }),
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} },
    document: docMock,
    EventSource: undefined,
    createThemeEngine: () => ({
      getState: () => ({ themeId: 'default', animationsEnabled: true, reducedMotion: false, a11y: { animationsEnabled: true } }),
      setTheme() {},
      updatePreferences() {},
      subscribe() { return () => {}; },
      apply() {},
    }),
    THEME_PRESETS: [],
    applyAccessibilityClasses() {},
    applyMotionVars() {},
    resolveNachonekoAssetUrl: (x) => x,
    renderNachonekoFallbackSvg: () => '',
    themeEngine: {
      getState: () => ({ themeId: 'default', animationsEnabled: true, reducedMotion: false, a11y: { animationsEnabled: true } }),
      setTheme() {},
      updatePreferences() {},
    },
    renderAssistant() {},
    applyCharacterAssets() {},
    setHeroVideoSource() {},
    renderVideoPresetGallery() {},
    syncThemeVideos() {},
    getActiveHeroRel: () => '',
    nachoAsset: (x) => x,
    renderNachonekoSvg: () => '',
    triggerPawFeedback() {},
    VIDEO_PRESETS: [],
    HERO_PRESET_KEY: 'hero',
    AVATAR_PRESET_KEY: 'avatar',
    CUSTOM_CHAR_KEY: 'char',
  });
  ctx.window = ctx;
  ctx.window.addEventListener = () => {};
  ctx.window.DSHDashboardBridge = makeBridge();

  // Extract main runtime script (contains renderAll & refresh) and strip any leading module import lines if any
  const mainScript = scripts.find((s) => s.includes('function renderAll()') && s.includes('async function refresh()'));
  assert.ok(mainScript, 'main dashboard script not found');
  const stateInit = `const state = { board: null, projects: [], jobs: [], renders: [], cliRuns: [], plugins: [], workflows: [], audio: [], diagnostics: null, doctor: null, harnessTasks: [], health: null, projPage: 1, selectedTask: null, eventCursor: 0, eventHasMore: false, toastTimer: null };
const $ = (id) => document.getElementById(id);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtTime = (v) => String(v ?? '');
const emptyCard = (m) => '<div class="empty">' + esc(m) + '</div>';`;
  const startSwitch = mainScript.indexOf('function switchView(');
  const endRefresh = mainScript.indexOf("document.addEventListener('click', e => {");
  assert.ok(startSwitch >= 0 && endRefresh > startSwitch, 'could not locate switchView..refresh block');
  const slice = stateInit + '\n' + mainScript.slice(startSwitch, endRefresh);
  assert.doesNotThrow(() => {
    vm.runInContext(slice, ctx, { filename: 'production-dashboard-inline.js' });
  });

  for (const mode of ['full', 'empty', 'null']) {
    bridgeMode = mode;
    await ctx.refresh();
    assert.equal(
      getEl('errorBoundary').classList.contains('show'),
      false,
      `errorBoundary shown under mode=${mode}: ${getEl('errorMsg').textContent}`,
    );
  }
  for (const tab of viewIds) {
    assert.doesNotThrow(() => ctx.switchView(tab), `switchView(${tab}) threw`);
  }
});

test('R16-5: preset-showcase.html runs continuous live animations by default and stays byte-synced with mirror', () => {
  const p1 = fs.readFileSync(path.join(__r16RepoRoot, 'ui', 'preset-showcase.html'));
  const p2 = fs.readFileSync(path.join(__r16RepoRoot, 'dsh-creative-orchestrator', 'ui', 'preset-showcase.html'));
  assert.equal(Buffer.compare(p1, p2), 0, 'preset-showcase.html mirror mismatch');

  const d1 = fs.readFileSync(path.join(__r16RepoRoot, 'ui', 'production-dashboard.html'));
  const d2 = fs.readFileSync(path.join(__r16RepoRoot, 'dsh-creative-orchestrator', 'ui', 'production-dashboard.html'));
  assert.equal(Buffer.compare(d1, d2), 0, 'production-dashboard.html mirror mismatch');

  const text = p1.toString('utf8');
  for (const marker of [
    'prefers-reduced-motion: reduce',
    'beat-playhead',
    'r19Playhead',
    'r19BeamSweep',
    'r19PortalZoom',
    'r19FilmRoll',
    'r19MosaicScatter',
    'r19WhipPan',
    'tx-needle',
    'tx-film-track',
    'stage-demo',
    'sd-3d-stack',
    'sd-bento',
    'sd-chat',
    'think-shimmer',
    'r19ContourReveal',
    'r19DrawPath',
    'r19ShapeMorph',
  ]) {
    assert.ok(text.includes(marker), `preset-showcase.html missing live animation marker: ${marker}`);
  }
});
