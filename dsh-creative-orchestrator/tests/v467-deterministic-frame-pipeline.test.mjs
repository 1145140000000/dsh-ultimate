import test from 'node:test';
import assert from 'node:assert/strict';

import {
  FRAME_PIPELINE_VERSION,
  frameToTime,
  timeToFrame,
  seededUnit,
  createFrameClock,
  sampleTrack,
  defineScene,
  stableStringify,
  hashManifest,
  analyzePixels,
  classifyFrame,
  planRerenders,
  inspectFrameSequence,
  validateRenderPlan,
  parseVersion,
  compareVersions,
  detectVersionConflicts,
  assertPinned,
  upgradeChecklist,
  evaluateLicense,
  attributionNotice
} from '../lib/deterministic-frame-pipeline.js';

test('FRAME_PIPELINE_VERSION 与 frameToTime/timeToFrame 往返及非法参数校验', () => {
  assert.equal(FRAME_PIPELINE_VERSION, '3.0.144');
  assert.equal(frameToTime(0, 30), 0);
  assert.equal(frameToTime(60, 30), 2);
  assert.equal(timeToFrame(frameToTime(45, 24), 24), 45);

  assert.throws(() => frameToTime(-1, 30), RangeError);
  assert.throws(() => frameToTime(1.5, 30), TypeError);
  assert.throws(() => frameToTime(10, 0), RangeError);
  assert.throws(() => timeToFrame(-0.1, 30), RangeError);
  assert.throws(() => timeToFrame(1, -24), RangeError);
});

test('seededUnit 确定性、范围 [0,1) 与字符串/数字 seed 支持', () => {
  const a1 = seededUnit('scene-seed', 12, 0);
  const a2 = seededUnit('scene-seed', 12, 0);
  const b = seededUnit('scene-seed', 13, 0);
  const c = seededUnit('scene-seed', 12, 1);
  const d = seededUnit(42, 12, 0);

  assert.equal(a1, a2);
  assert.ok(a1 >= 0 && a1 < 1);
  assert.ok(d >= 0 && d < 1);
  assert.notEqual(a1, b);
  assert.notEqual(a1, c);
});

test('createFrameClock stateAt 纯函数、边界钳制、single-frame progress 与 frameRange', () => {
  const clock = createFrameClock({ fps: 30, totalFrames: 60, seed: 7 });
  assert.equal(clock.durationSec, 2);

  const s0 = clock.stateAt(0);
  assert.deepEqual(s0, {
    frame: 0,
    timeSec: 0,
    progress: 0,
    isFirst: true,
    isLast: false,
    seed: 7
  });

  const sClampedLow = clock.stateAt(-10);
  assert.equal(sClampedLow.frame, 0);
  assert.equal(sClampedLow.isFirst, true);

  const sClampedHigh = clock.stateAt(999);
  assert.equal(sClampedHigh.frame, 59);
  assert.equal(sClampedHigh.progress, 1);
  assert.equal(sClampedHigh.isLast, true);

  const singleClock = createFrameClock({ fps: 24, totalFrames: 1 });
  assert.equal(singleClock.stateAt(0).progress, 1);

  assert.deepEqual(clock.frameRange(-2, 2), [0, 1, 2]);
  assert.deepEqual(clock.frameRange(58, 100), [58, 59]);
  assert.deepEqual(clock.frameRange(10, 5), []);
});

test('sampleTrack 支持三种 easing、端点钳制、乱序输入且不修改入参', () => {
  const keyframes = [
    { frame: 10, value: 100 },
    { frame: 0, value: 0 }
  ];
  const snapshot = JSON.stringify(keyframes);

  assert.equal(sampleTrack(keyframes, -5, 'linear'), 0);
  assert.equal(sampleTrack(keyframes, 20, 'linear'), 100);
  assert.equal(sampleTrack(keyframes, 5, 'linear'), 50);
  assert.equal(sampleTrack(keyframes, 5, 'step'), 0);
  assert.equal(sampleTrack(keyframes, 10, 'step'), 100);

  // smoothstep at t=0.25 => 0.25^2 * (3 - 0.5) = 0.0625 * 2.5 = 0.15625 => 15.625
  assert.equal(sampleTrack(keyframes, 2.5, 'smoothstep'), 15.625);

  assert.equal(JSON.stringify(keyframes), snapshot);
  assert.throws(() => sampleTrack([], 0), RangeError);
  assert.throws(() => sampleTrack(keyframes, 5, 'cubic'), RangeError);
});

test('defineScene 默认值与冻结语义', () => {
  const scene = defineScene({ id: 'hero-shot', fps: 30, totalFrames: 90 });
  assert.equal(scene.kind, 'dsh-scene');
  assert.equal(scene.version, 1);
  assert.equal(scene.seed, 1);
  assert.equal(scene.renderer, 'webgl');
  assert.deepEqual(scene.versions, {});
  assert.deepEqual(scene.tracks, []);
  assert.equal(Object.isFrozen(scene), true);
  assert.equal(Object.isFrozen(scene.versions), true);
  assert.equal(Object.isFrozen(scene.tracks), true);

  assert.throws(() => defineScene({ id: '  ', fps: 30, totalFrames: 10 }), TypeError);
});

test('stableStringify 与 hashManifest 键序无关且输出 8 位小写十六进制', () => {
  const a = { b: 2, a: 1, nested: { z: true, y: [3, 1, { d: 4, c: 3 }] } };
  const b = { nested: { y: [3, 1, { c: 3, d: 4 }], z: true }, a: 1, b: 2 };

  assert.equal(stableStringify(a), stableStringify(b));
  const h1 = hashManifest(a);
  const h2 = hashManifest(b);
  assert.equal(h1, h2);
  assert.match(h1, /^[0-9a-f]{8}$/);
});

test('analyzePixels 检测纯色空帧、渐变非空帧与全透明帧', () => {
  // 2x2 纯色灰（不透明）=> variance = 0 => isBlank=true, isTransparent=false
  const solid = new Uint8ClampedArray([
    128, 128, 128, 255,
    128, 128, 128, 255,
    128, 128, 128, 255,
    128, 128, 128, 255
  ]);
  const solidRes = analyzePixels(solid, 2, 2);
  assert.equal(solidRes.variance, 0);
  assert.equal(solidRes.isBlank, true);
  assert.equal(solidRes.isTransparent, false);
  assert.equal(solidRes.alphaCoverage, 1);

  // 2x2 渐变非空帧
  const gradient = [
    0, 0, 0, 255,
    80, 80, 80, 255,
    160, 160, 160, 255,
    255, 255, 255, 255
  ];
  const gradRes = analyzePixels(gradient, 2, 2);
  assert.ok(gradRes.variance > 1);
  assert.equal(gradRes.isBlank, false);
  assert.equal(gradRes.isTransparent, false);

  // 2x2 全透明帧（alpha <= 8）
  const transparent = [
    10, 20, 30, 0,
    40, 50, 60, 4,
    70, 80, 90, 8,
    100, 110, 120, 0
  ];
  const transRes = analyzePixels(transparent, 2, 2);
  assert.equal(transRes.alphaCoverage, 0);
  assert.equal(transRes.isTransparent, true);

  assert.throws(() => analyzePixels([0, 0, 0, 255], 2, 2), RangeError);
});

test('classifyFrame 五种状态及 contextLost 优先级', () => {
  const solid = [10, 10, 10, 255, 10, 10, 10, 255];
  const trans = [10, 10, 10, 0, 10, 10, 10, 0];
  const okPixels = [0, 0, 0, 255, 255, 255, 255, 255];

  const cLost = classifyFrame({ frame: 0, pixels: okPixels, width: 2, height: 1, contextLost: true });
  assert.equal(cLost.status, 'context-lost');
  assert.equal(cLost.needsRerender, true);

  const cUnchecked = classifyFrame({ frame: 1 });
  assert.equal(cUnchecked.status, 'unchecked');
  assert.equal(cUnchecked.needsRerender, false);

  const cTrans = classifyFrame({ frame: 2, pixels: trans, width: 2, height: 1 });
  assert.equal(cTrans.status, 'transparent');
  assert.equal(cTrans.needsRerender, true);

  const cBlank = classifyFrame({ frame: 3, pixels: solid, width: 2, height: 1 });
  assert.equal(cBlank.status, 'blank');
  assert.equal(cBlank.needsRerender, true);

  const cOk = classifyFrame({ frame: 4, pixels: okPixels, width: 2, height: 1 });
  assert.equal(cOk.status, 'ok');
  assert.equal(cOk.needsRerender, false);
});

test('planRerenders 去重升序与重试上限 + inspectFrameSequence 汇总', () => {
  const items = [
    classifyFrame({ frame: 5, contextLost: true }),
    classifyFrame({ frame: 2, pixels: [0, 0, 0, 255, 0, 0, 0, 255], width: 2, height: 1 }),
    classifyFrame({ frame: 5, contextLost: true }),
    classifyFrame({ frame: 3, pixels: [0, 0, 0, 0, 0, 0, 0, 0], width: 2, height: 1 }),
    classifyFrame({ frame: 1, pixels: [0, 0, 0, 255, 255, 255, 255, 255], width: 2, height: 1 }),
    classifyFrame({ frame: 4 })
  ];

  const plan = planRerenders(items, { maxRetries: 2, attempts: { 2: 2, 3: 1 } });
  assert.deepEqual(
    plan.map((p) => ({ frame: p.frame, attempt: p.attempt })),
    [
      { frame: 3, attempt: 2 },
      { frame: 5, attempt: 1 }
    ]
  );

  const summary = inspectFrameSequence(items);
  assert.equal(summary.total, 6);
  assert.equal(summary.ok, 1);
  assert.equal(summary.blank, 1);
  assert.equal(summary.transparent, 1);
  assert.equal(summary.contextLost, 2);
  assert.equal(summary.unchecked, 1);
  assert.deepEqual(summary.rerenderFrames, [2, 3, 5]);
});

test('validateRenderPlan SwiftShader 并发警告与 contexts>8 / 非法并发错误', () => {
  const sw = validateRenderPlan({ renderer: 'SwiftShader WebGL', concurrency: 4 });
  assert.equal(sw.ok, true);
  assert.equal(sw.warnings.length, 1);
  assert.match(sw.warnings[0], /SwiftShader/i);

  const overCtx = validateRenderPlan({ renderer: 'webgl', concurrency: 2, contexts: 9 });
  assert.equal(overCtx.ok, false);
  assert.ok(overCtx.errors.length > 0);

  const badConc = validateRenderPlan({ renderer: 'webgl', concurrency: 0 });
  assert.equal(badConc.ok, false);
  assert.ok(badConc.errors.length > 0);
});

test('parseVersion 与 compareVersions (r128 < r180, r180 == 0.180.0)', () => {
  assert.deepEqual(parseVersion('r180'), {
    raw: 'r180',
    major: 0,
    minor: 180,
    patch: 0,
    revision: 180
  });
  assert.deepEqual(parseVersion('0.180.0'), {
    raw: '0.180.0',
    major: 0,
    minor: 180,
    patch: 0,
    revision: 180
  });
  assert.deepEqual(parseVersion('v1.2.3'), {
    raw: 'v1.2.3',
    major: 1,
    minor: 2,
    patch: 3,
    revision: null
  });

  assert.equal(compareVersions('r128', 'r180'), -1);
  assert.equal(compareVersions('r180', '0.180.0'), 0);
  assert.equal(compareVersions('180', 'r180'), 0);
  assert.throws(() => parseVersion('invalid-ver'), TypeError);
});

test('detectVersionConflicts 与 assertPinned', () => {
  const noConflict = detectVersionConflicts([
    { name: 'three', version: 'r180', source: 'core' },
    { name: 'three', version: '0.180.0', source: 'addons' }
  ]);
  assert.deepEqual(noConflict, []);

  const conflicts = detectVersionConflicts([
    { name: 'three', version: 'r128', source: 'legacy-plugin' },
    { name: 'three', version: 'r180', source: 'renderer' }
  ]);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].name, 'three');
  assert.deepEqual(conflicts[0].versions, ['r128', 'r180']);
  assert.deepEqual(conflicts[0].sources, ['legacy-plugin', 'renderer']);

  const pinOk = assertPinned({ three: 'r180' }, { three: '0.180.0' });
  assert.equal(pinOk.ok, true);
  assert.deepEqual(pinOk.mismatches, []);

  const pinFail = assertPinned({ three: 'r180', gsap: '3.12.5' }, { three: 'r128' });
  assert.equal(pinFail.ok, false);
  assert.deepEqual(pinFail.mismatches, [
    { name: 'three', expected: 'r180', actual: 'r128' },
    { name: 'gsap', expected: '3.12.5', actual: null }
  ]);
});

test('upgradeChecklist 覆盖不少于 6 项且处理同版本/降级场景', () => {
  const list = upgradeChecklist('three', 'r128', 'r180');
  assert.ok(list.length >= 6);
  const joined = list.join('\n');
  assert.match(joined, /outputColorSpace/);
  assert.match(joined, /光照/);
  assert.match(joined, /jsm|addons/);
  assert.match(joined, /API/);
  assert.match(joined, /黄金帧/);

  const downgradeList = upgradeChecklist('three', 'r180', 'r128');
  assert.ok(downgradeList.length >= 6);
  assert.match(downgradeList[0], /降级/);
});

test('evaluateLicense 与 attributionNotice 合规判定及声明保留', () => {
  const mit = evaluateLicense('MIT License');
  assert.equal(mit.license, 'MIT');
  assert.equal(mit.allowed, true);
  assert.equal(mit.evaluateOnly, false);
  assert.equal(mit.attributionRequired, true);

  const bsd0 = evaluateLicense('0BSD');
  assert.equal(bsd0.allowed, true);

  const gpl = evaluateLicense('GPL-3.0');
  assert.equal(gpl.allowed, false);
  assert.equal(gpl.evaluateOnly, true);

  const unknown = evaluateLicense('');
  assert.equal(unknown.allowed, false);
  assert.equal(unknown.evaluateOnly, true);

  assert.equal(attributionNotice([]), '');
  const notice = attributionNotice([
    { name: 'three', license: 'MIT License', copyright: 'Copyright 2010-2025 three.js authors' },
    { name: 'tiny-util', license: '0BSD' },
    { name: 'restricted-lib', license: 'AGPL-3.0' }
  ]);
  const lines = notice.split('\n');
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^three — MIT/);
  assert.match(lines[0], /three\.js authors/);
  assert.match(lines[1], /^tiny-util — 0BSD$/);
  assert.match(lines[2], /evaluate-only, not vendored/);
});
