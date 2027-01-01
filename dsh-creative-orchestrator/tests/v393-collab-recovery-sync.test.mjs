import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  sanitizeCollabParam,
  mergeOperationLogs,
  buildAutosavePlan,
  selectRecoveryPoint,
  evaluateMultiTrackSync,
} from '../lib/collab-recovery-sync.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ORCH_ROOT = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(ORCH_ROOT, '..')
const sha = (obj) => 'sha256:' + crypto.createHash('sha256').update(JSON.stringify(obj), 'utf8').digest('hex')

test('v3.0.93 header notice, offline safety & param sanitization', () => {
  const src = fs.readFileSync(path.join(ORCH_ROOT, 'lib/collab-recovery-sync.js'), 'utf8')
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.doesNotMatch(src, /\bfetch\s*\(/)
  assert.doesNotMatch(src, /child_process/)
  assert.doesNotMatch(src, /https?:\/\//)
  assert.equal(sanitizeCollabParam('a<b>;javascript:c\0'), 'abc')
})

test('v3.0.93 collaboration deterministic merge, conflict double-preserve, tombstone & hash', () => {
  const ops = [
    { id: 'op2', actor: 'bob', lamport: 2, path: 'title', value: 'Cut B' },
    { id: 'op1', actor: 'alice', lamport: 2, path: 'title', value: 'Cut A' },
    { id: 'op3', actor: 'alice', lamport: 1, path: 'temp', value: 123 },
    { id: 'op4', actor: 'bob', lamport: 3, path: 'temp', value: null, tombstone: true },
  ]
  const res = mergeOperationLogs(ops)
  assert.deepEqual(res.orderedOps.map((o) => o.id), ['op3', 'op1', 'op2', 'op4'])
  assert.equal(res.hasConflicts, true)
  assert.deepEqual(res.conflicts, ['title'])
  assert.equal(res.state.title.conflict, true)
  assert.equal(res.state.title.versions.length, 2)
  assert.equal(res.state.temp.tombstone, true)
  assert.match(res.resultHash, /^sha256:[0-9a-f]{64}$/)
})

test('v3.0.93 autosave plan & recovery snapshot integrity selection', () => {
  const plan = buildAutosavePlan({ intervalSec: 20, keepCount: 4, unsavedChanges: true })
  assert.equal(plan.writesExecuted, false)
  assert.equal(plan.unsavedChanges, true)
  assert.match(plan.promptMessage, /未保存/)

  const goodData = { step: 3 }
  const olderData = { step: 1 }
  const sel = selectRecoveryPoint([
    { id: 'bad-incomplete', complete: false, data: goodData, hash: sha(goodData), createdAt: '2026-12-29T12:00:00Z' },
    { id: 'bad-hash', complete: true, data: goodData, hash: 'sha256:' + '0'.repeat(64), createdAt: '2026-12-29T11:00:00Z' },
    { id: 'good-older', complete: true, data: olderData, hash: sha(olderData), createdAt: '2026-12-29T08:00:00Z' },
    { id: 'good-latest', complete: true, data: goodData, hash: sha(goodData), createdAt: '2026-12-29T10:00:00Z' },
  ])
  assert.equal(sel.selected.id, 'good-latest')
  assert.equal(sel.skipped.length, 2)
  assert.ok(sel.skipped.some((s) => s.id === 'bad-incomplete' && /incomplete/i.test(s.reason)))
  assert.ok(sel.skipped.some((s) => s.id === 'bad-hash' && /mismatch/i.test(s.reason)))
})

test('v3.0.93 multi-track audio sync drift, lip-sync tolerance, resample & not_evaluated', () => {
  const missing = evaluateMultiTrackSync([{ id: 't1', offsetMs: 10 }], { durationSec: 60 })
  assert.equal(missing.status, 'not_evaluated')

  const ok = evaluateMultiTrackSync([
    { id: 'voice', offsetMs: 5, driftPpm: 20, sampleRate: 48000 }, // 5 + 1.2 = 6.2ms
    { id: 'bgm', offsetMs: -10, driftPpm: 50, sampleRate: 44100 }, // -10 + 3 = -7ms, needs resample
  ], { durationSec: 60, targetSampleRate: 48000, lipSyncToleranceMs: 40 })
  assert.equal(ok.status, 'evaluated')
  assert.equal(ok.ok, true)
  assert.equal(ok.resamplePlan.length, 1)
  assert.equal(ok.resamplePlan[0].trackId, 'bgm')

  const fail = evaluateMultiTrackSync([
    { id: 'drift-heavy', offsetMs: 35, driftPpm: 200, sampleRate: 48000 }, // 35 + 12 = 47ms > 40ms
  ], { durationSec: 60, targetSampleRate: 48000, lipSyncToleranceMs: 40 })
  assert.equal(fail.status, 'evaluated')
  assert.equal(fail.ok, false)
  assert.ok(fail.violations.some((v) => /47ms/.test(v)))
})

test('v3.0.93 dashboard panel, solid CSS slice (no gradients), mirrors, script placement & mock-DOM smoke', () => {
  // GPT r15: template/CSS/script assertions migrated to the ae16 split
  // files; production decodeTemplate extracted and run for real.
  // Adaptation (merge-time): sync fs + existing ORCH_ROOT/REPO_ROOT
  // instead of GPT's async readFile/testDir scaffolding.
  const mirroredFiles = [
    'production-dashboard.html',
    'dsh-panel-index.js',
    'dsh-panel-shard-0.js',
    'dsh-styles-core.css',
    'dsh-core.js',
  ];

  const mirrorContents = new Map();

  for (const file of mirroredFiles) {
    const pluginContent = fs.readFileSync(path.join(ORCH_ROOT, 'ui', file), 'utf8');
    const rootContent = fs.readFileSync(path.join(REPO_ROOT, 'ui', file), 'utf8');

    assert.equal(
      pluginContent,
      rootContent,
      `root/ui and plugin/ui mirror mismatch: ${file}`,
    );

    mirrorContents.set(file, pluginContent);
  }

  const dashboard = mirrorContents.get('production-dashboard.html');
  const panelIndex = mirrorContents.get('dsh-panel-index.js');
  const panelShard0 = mirrorContents.get('dsh-panel-shard-0.js');
  const stylesCore = mirrorContents.get('dsh-styles-core.css');
  const coreJs = mirrorContents.get('dsh-core.js');

  // The dashboard must not rely on remote CDN resources.
  assert.doesNotMatch(
    dashboard,
    /https?:\/\/(?:cdn\.|cdnjs\.|unpkg\.com|[^/\s]+\.jsdelivr\.net)/i,
    'dashboard must not introduce CDN dependencies',
  );

  // The panel index remains the catalog entry point.
  // The target panel body itself must exist in the registered shard.
  assert.match(
    panelIndex,
    /__DSH_PANEL_INDEX__/,
    'panel index must expose the runtime panel index entry point',
  );

  assert.ok(
    panelIndex.length > 0,
    'panel index must not be empty',
  );

  assert.equal(
    (panelShard0.match(/"collabRecoverySyncPanel"\s*:/g) || []).length,
    1,
    'panel shard 0 must register exactly one collabRecoverySyncPanel payload',
  );

  // Extract and compile the actual production decodeTemplate implementation.
  // Do not maintain a second decoder implementation in this test.
  const decoderMatch = dashboard.match(
    /function decodeTemplate\(pid,\s*enc,\s*dictMap\)\s*\{[\s\S]*?return s\.replace\(\s*\/~\(~\|P\)\/g[\s\S]*?\);\s*\}/,
  );

  assert.ok(
    decoderMatch,
    'production dashboard must expose the expected decodeTemplate implementation',
  );

  const decodeTemplate = vm.runInNewContext(
    `(${decoderMatch[0]})`,
    Object.create(null),
    { timeout: 1000 },
  );

  assert.equal(
    typeof decodeTemplate,
    'function',
    'extracted production decodeTemplate must compile as a function',
  );

  // Extract the exact shard registration payload and dictionary from shard 0.
  // The production shard format is:
  // window.__dshRegisterPanelShard &&
  //   window.__dshRegisterPanelShard(0, dictionary, payload)
  const shardRegistrationMatch = panelShard0.match(
    /window\.__dshRegisterPanelShard\s*&&\s*window\.__dshRegisterPanelShard\(\s*0\s*,\s*(\{[\s\S]*?\})\s*,\s*(\{[\s\S]*\})\s*\)\s*;?\s*$/,
  );

  assert.ok(
    shardRegistrationMatch,
    'panel shard 0 must retain the expected registration wrapper and payload format',
  );

  const shardDictionary = vm.runInNewContext(
    `(${shardRegistrationMatch[1]})`,
    Object.create(null),
    { timeout: 1000 },
  );

  const shardPayload = vm.runInNewContext(
    `(${shardRegistrationMatch[2]})`,
    Object.create(null),
    { timeout: 1000 },
  );

  assert.ok(
    shardDictionary && typeof shardDictionary === 'object',
    'panel shard dictionary must be an object',
  );

  assert.ok(
    shardPayload && typeof shardPayload === 'object',
    'panel shard payload must be an object',
  );

  const encodedPanel = shardPayload.collabRecoverySyncPanel;

  assert.equal(
    typeof encodedPanel,
    'string',
    'collabRecoverySyncPanel must have an encoded template payload in shard 0',
  );

  // Decode with the exact production implementation and actual shard dictionary.
  const decodedPanel = decodeTemplate(
    'collabRecoverySyncPanel',
    encodedPanel,
    shardDictionary,
  );

  assert.equal(
    typeof decodedPanel,
    'string',
    'production decoder must return a string for collabRecoverySyncPanel',
  );

  assert.ok(
    decodedPanel.length > 0,
    'decoded collaboration recovery panel must not be empty',
  );

  // Both IDs must exist exactly once in the decoded template.
  assert.equal(
    (decodedPanel.match(/\bid=["']collabRecoverySyncPanel["']/g) || []).length,
    1,
    'decoded panel must contain exactly one collabRecoverySyncPanel ID',
  );

  assert.equal(
    (decodedPanel.match(/\bid=["']crsCardGrid["']/g) || []).length,
    1,
    'decoded panel must contain exactly one crsCardGrid ID',
  );

  // The card grid must belong to the same decoded panel template.
  assert.ok(
    decodedPanel.indexOf('id="collabRecoverySyncPanel"') <
      decodedPanel.indexOf('id="crsCardGrid"'),
    'crsCardGrid must be nested after the collaboration panel root',
  );

  assert.match(
    decodedPanel,
    /<details\b[^>]*id="collabRecoverySyncPanel"/,
    'decoded collaboration panel must have a details root',
  );

  assert.match(
    decodedPanel,
    /<div\b[^>]*id="crsCardGrid"/,
    'decoded CRS card grid must be a div element',
  );

  // Cross-check the actual dictionary substitutions used by this payload.
  // These assertions catch a wrong dictionary/shard pairing.
  assert.equal(shardDictionary.g, 'class="');
  assert.equal(shardDictionary.D, 'Card');
  assert.equal(shardDictionary.y, 'Grid');

  assert.match(
    decodedPanel,
    /class="panel glass"/,
    'decoded panel must restore the panel class',
  );

  assert.match(
    decodedPanel,
    /id="crsCardGrid"/,
    'decoded panel must restore the CRS grid ID from dictionary references',
  );

  // CSS checks now target the real stylesheet and the real CRS rule segment.
  // The old v3.0.93 comment marker no longer exists after ae16 extraction.
  const easingEndMarker = '/* v3.0.92 easing-proxy-search */';
  const crsGridStart = stylesCore.indexOf('.dsh-crs-grid');
  // Adaptation (merge-time): the easing marker also occurs earlier in
  // the stylesheet; the CRS segment boundary is the first occurrence
  // after the CRS grid rule.
  const easingEnd = stylesCore.indexOf(easingEndMarker, crsGridStart);

  assert.notEqual(
    crsGridStart,
    -1,
    'core stylesheet must contain the CRS grid rule',
  );

  assert.notEqual(
    easingEnd,
    -1,
    'core stylesheet must retain the easing-proxy-search boundary marker',
  );

  assert.ok(
    crsGridStart < easingEnd,
    'CRS styles must precede the easing-proxy-search boundary',
  );

  const crsCssSegment = stylesCore.slice(crsGridStart, easingEnd);

  assert.match(
    crsCssSegment,
    /\.dsh-crs-grid\s*\{/,
    'CRS CSS segment must define the card grid',
  );

  assert.match(
    crsCssSegment,
    /\.dsh-crs-card\s*\{/,
    'CRS CSS segment must define the card style',
  );

  assert.match(
    crsCssSegment,
    /#collabRecoverySyncPanel\s*\*/,
    'CRS CSS segment must retain reduced-motion handling for the panel',
  );

  assert.doesNotMatch(
    crsCssSegment,
    /(?:^|[;{])\s*(?:background(?:-image)?|mask-image)\s*:[^;}]*\b(?:linear|radial|conic)-gradient\s*\(/i,
    'CRS CSS segment must not introduce gradient backgrounds or masks',
  );

  // The implementation marker moved from an inline dashboard script
  // into the external dsh-core.js bundle.
  const collaborationScriptMarker =
    '// v3.0.93 Collaboration Merge / Crash Recovery / Multi-Track Sync';

  assert.equal(
    coreJs.split(collaborationScriptMarker).length - 1,
    1,
    'dsh-core.js must contain exactly one collaboration/recovery implementation marker',
  );

  const collaborationScriptOffset = coreJs.indexOf(collaborationScriptMarker);
  const collaborationScriptSection = coreJs.slice(collaborationScriptOffset);

  assert.match(
    collaborationScriptSection,
    /collabRecoverySyncPanel|crsCardGrid/,
    'collaboration/recovery implementation section must reference its panel or grid',
  );

  assert.doesNotMatch(
    collaborationScriptSection,
    /<\/body\s*>/i,
    'external core implementation must not embed dashboard body markup',
  );

  // GPT r16-1: fitScript order assertion replaced — cross-file offset
  // comparison lost meaning after the split; assert each real duty.
  assert.match(
    dashboard,
    /const\s+fitScript\s*=\s*'<script>\(function\(\)\{/,
    'dashboard must retain the inline fitScript definition',
  );

  assert.match(
    dashboard,
    /html\.replace\(\s*['"]<\/body>['"]\s*,\s*fitScript\s*\+\s*['"]<\/body>['"]\s*\)/,
    'dashboard must inject fitScript immediately before the closing body tag',
  );

  assert.match(
    dashboard,
    /<script\b(?=[^>]*\bsrc=["'][^"']*\/?dsh-core\.js\?v=[^"']+["'])(?=[^>]*\bdefer\b)[^>]*>/i,
    'dashboard must load the versioned dsh-core.js bundle with defer',
  );

  // Execute the real Core module #13 through its production __dshRun wrapper.
  // This exercises the module boundary and registration path, not a copied IIFE.
  const module13Marker = '/* --- Core module #13 (2152 B) --- */';
  const module14Marker = '/* --- Core module #14';

  const module13Offset = coreJs.indexOf(module13Marker);
  const module14Offset = coreJs.indexOf(
    module14Marker,
    module13Offset === -1 ? 0 : module13Offset + module13Marker.length,
  );

  assert.notEqual(
    module13Offset,
    -1,
    'dsh-core.js must contain Core module #13',
  );

  assert.notEqual(
    module14Offset,
    -1,
    'dsh-core.js must contain the following Core module #14 boundary',
  );

  assert.ok(
    module13Offset < module14Offset,
    'Core module #13 must precede Core module #14',
  );

  const module13SourceStart = coreJs.indexOf(
    '__dshRun(13, function () {',
    module13Offset,
  );

  assert.notEqual(
    module13SourceStart,
    -1,
    'Core module #13 must use the expected __dshRun wrapper',
  );

  const module13Source = coreJs
    .slice(module13SourceStart, module14Offset)
    .trim();

  assert.match(
    module13Source,
    /^__dshRun\(13,\s*function\s*\(\)\s*\{/,
    'extracted source must begin with the real Core module #13 wrapper',
  );

  assert.match(
    module13Source,
    /\}\);\s*$/,
    'extracted Core module #13 must include its complete wrapper closing boundary',
  );

  assert.match(
    module13Source,
    /window\.__dshRenderCollabRecoverySync\s*=\s*renderCollabRecoverySync/,
    'Core module #13 must register the collaboration recovery renderer',
  );

  assert.doesNotMatch(
    module13Source,
    /<\/body\s*>/i,
    'Core module #13 must not contain dashboard body markup',
  );

  const gridEl = {
    id: 'crsCardGrid',
    tagName: 'div',
    className: '',
    textContent: '',
    children: [],
    firstChild: null,

    appendChild(child) {
      this.children.push(child);
      this.firstChild = this.children[0] || null;
      return child;
    },

    removeChild(child) {
      const index = this.children.indexOf(child);

      if (index === -1) {
        throw new Error('mock DOM: child not found');
      }

      this.children.splice(index, 1);
      this.firstChild = this.children[0] || null;
      return child;
    },
  };

  const makeChild = (tagName = 'div') => ({
    tagName,
    className: '',
    textContent: '',
    children: [],
    firstChild: null,

    appendChild(child) {
      this.children.push(child);
      this.firstChild = this.children[0] || null;
      return child;
    },

    removeChild(child) {
      const index = this.children.indexOf(child);

      if (index === -1) {
        throw new Error('mock DOM: child not found');
      }

      this.children.splice(index, 1);
      this.firstChild = this.children[0] || null;
      return child;
    },
  });

  const win = {};
  const scheduledCallbacks = [];

  const documentMock = {
    getElementById(id) {
      return id === 'crsCardGrid' ? gridEl : null;
    },

    createElement(tagName) {
      return makeChild(tagName);
    },
  };

  const moduleContext = vm.createContext({
    window: win,
    document: documentMock,

    setTimeout(callback, delay) {
      assert.equal(
        typeof callback,
        'function',
        'module timer callback must be a function',
      );

      scheduledCallbacks.push({ callback, delay });
      return scheduledCallbacks.length;
    },

    __dshRun(index, factory) {
      assert.equal(
        index,
        13,
        'smoke test must execute only Core module #13',
      );

      assert.equal(
        typeof factory,
        'function',
        'Core module #13 wrapper must provide a factory',
      );

      factory();
    },
  });

  vm.runInContext(
    module13Source,
    moduleContext,
    {
      timeout: 1000,
      filename: 'dsh-core-module-13-smoke.js',
    },
  );

  assert.equal(
    typeof win.__dshRenderCollabRecoverySync,
    'function',
    'Core module #13 must register its public renderer',
  );

  assert.equal(
    scheduledCallbacks.length,
    1,
    'Core module #13 must schedule its initial render exactly once',
  );

  assert.equal(
    scheduledCallbacks[0].delay,
    520,
    'Core module #13 initial render delay must remain 520ms',
  );

  // Invoke the registered renderer directly so the smoke test does not
  // depend on wall-clock timers or asynchronous test scheduling.
  win.__dshRenderCollabRecoverySync();

  assert.equal(
    gridEl.children.length,
    3,
    'collaboration recovery renderer must produce exactly three cards',
  );

  const renderedCards = gridEl.children;

  assert.deepEqual(
    renderedCards.map((card) => card.className),
    [
      'dsh-crs-card',
      'dsh-crs-card',
      'dsh-crs-card',
    ],
    'all three rendered items must use the CRS card class',
  );

  assert.deepEqual(
    renderedCards.map((card) => card.children.length),
    [3, 3, 3],
    'each CRS card must contain title, metadata, and status badge nodes',
  );

  assert.deepEqual(
    renderedCards.map((card) => card.children[0].textContent),
    [
      '协作冲突合并（Lamport）',
      '崩溃恢复 / 自动保存计划',
      '多轨音频同步对齐',
    ],
    'renderer must preserve all three expected card titles',
  );

  assert.deepEqual(
    renderedCards.map((card) => card.children[2].textContent),
    [
      'conflict: preserve-both',
      'plan-only',
      'not_evaluated',
    ],
    'renderer must preserve the expected status badges',
  );

  assert.deepEqual(
    renderedCards.map((card) => card.children[2].className),
    [
      'dsh-crs-badge dsh-crs-ok',
      'dsh-crs-badge dsh-crs-ok',
      'dsh-crs-badge dsh-crs-warn',
    ],
    'renderer must preserve success and warning status classes',
  );

  // Re-rendering must replace existing cards rather than append duplicates.
  win.__dshRenderCollabRecoverySync();

  assert.equal(
    gridEl.children.length,
    3,
    're-render must replace the existing three cards without duplication',
  );

  assert.deepEqual(
    gridEl.children.map((card) => card.children[0].textContent),
    [
      '协作冲突合并（Lamport）',
      '崩溃恢复 / 自动保存计划',
      '多轨音频同步对齐',
    ],
    're-render must preserve the expected card order and content',
  );
})
