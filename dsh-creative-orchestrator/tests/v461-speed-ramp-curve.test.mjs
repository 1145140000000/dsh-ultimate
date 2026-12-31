// v461 / v3.0.138 速度曲线 speed ramp 测试
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  SPEED_RAMP_VERSION, INTERPOLATION_STRATEGIES, AUDIO_STRATEGIES, SHAPE_BANDS,
  frameRateFloor, classifyRate, sourceConsumption, solveTrimDuration,
  hitFrameErrorFrames, evaluateRateAt, validateSpeedRamp,
} from '../lib/speed-ramp-curve.js';

const has = (r, c) => r.issues.some((i) => i.code === c);
const near = (a, b) => Math.abs(a - b) < 1e-9;
const healthy = (extra = {}) => validateSpeedRamp({
  ramp: [{ at: 0, rate: 2 }, { at: 0.5, rate: 0.2 }, { at: 1.0, rate: 0.2 }, { at: 1.5, rate: 2 }],
  timelineFps: 24, sourceFps: 120, audioStrategy: 'mute+sfx', ...extra,
});

test('版本与策略常量', () => {
  assert.equal(SPEED_RAMP_VERSION, 'v3.0.138');
  assert.deepEqual(INTERPOLATION_STRATEGIES, ['optical-flow', 'frame-blend', 'frame-sampling']);
  assert.deepEqual(AUDIO_STRATEGIES, ['mute+sfx', 'mute+bgm', 'mute+sfx+bgm']);
  assert.equal(SHAPE_BANDS.inRampMinFrames, 6);
  assert.equal(SHAPE_BANDS.slowHoldMinFrames, 8);
  assert.equal(SHAPE_BANDS.slowHoldMaxFrames, 20);
});

test('帧率地板 60/120/240 → 40%/20%/10%', () => {
  assert.ok(near(frameRateFloor(24, 60), 0.4));
  assert.ok(near(frameRateFloor(24, 120), 0.2));
  assert.ok(near(frameRateFloor(24, 240), 0.1));
  assert.equal(frameRateFloor(24, 0), null);
  assert.equal(frameRateFloor(NaN, 60), null);
});

test('classifyRate 全形状带', () => {
  const cases = [[-1, 'reverse'], [0, 'freeze'], [0.1, 'below-slow'], [0.2, 'slow-dramatic'],
    [0.5, 'slow'], [1, 'normal'], [1.5, 'fast'], [3, 'fast-forward'], [6, 'fast-gap'],
    [12, 'whip'], [20, 'over-whip'], [NaN, 'invalid']];
  for (const [rate, kind] of cases) assert.equal(classifyRate(rate), kind, String(rate));
});

test('源消耗=段长×(起速+终速)/2 与反解 trim', () => {
  assert.equal(sourceConsumption(2, 1, 3), 4);
  assert.equal(solveTrimDuration(4, 1, 3), 2);
  assert.ok(near(sourceConsumption(solveTrimDuration(1.2, 2, 0.2), 2, 0.2), 1.2));
  assert.equal(solveTrimDuration(1, -1, 1), null);
  assert.equal(sourceConsumption(NaN, 1, 1), null);
});

test('命中帧误差', () => {
  assert.ok(near(hitFrameErrorFrames(1.0, 1.01, 100), 1));
  assert.equal(hitFrameErrorFrames(1, 1, 60), 0);
  assert.equal(hitFrameErrorFrames(1, 2, 0), null);
});

test('evaluateRateAt 线性/钳制/hold/非法', () => {
  const ramp = [{ at: 0, rate: 1 }, { at: 1, rate: 3 }];
  assert.equal(evaluateRateAt(ramp, 0.5), 2);
  assert.equal(evaluateRateAt(ramp, -5), 1);
  assert.equal(evaluateRateAt(ramp, 5), 3);
  assert.equal(evaluateRateAt([{ at: 0, rate: 1, ease: 'hold' }, { at: 1, rate: 3 }], 0.9), 1);
  assert.equal(evaluateRateAt([], 0), null);
  assert.equal(evaluateRateAt(null, 0), null);
});

test('健康 ramp ok 且 advisoryOnly/hardBlock', () => {
  const r = healthy();
  assert.equal(r.ok, true, JSON.stringify(r.issues));
  assert.equal(r.advisoryOnly, true);
  assert.equal(r.hardBlock, false);
  assert.equal(r.version, 'v3.0.138');
  assert.equal(r.segments.length, 3);
  assert.ok(near(r.totalSourceConsumedSec, 1.2));
  assert.ok(near(r.floor, 0.2));
});

test('低于地板须登记补帧策略', () => {
  const base = {
    ramp: [{ at: 0, rate: 1 }, { at: 0.5, rate: 0.2 }, { at: 1, rate: 0.2 }, { at: 1.5, rate: 1 }],
    timelineFps: 24, sourceFps: 60, audioStrategy: 'mute+sfx',
  };
  assert.ok(has(validateSpeedRamp(base), 'below-floor-no-interpolation'));
  const withStrategy = validateSpeedRamp({ ...base, interpolationStrategy: 'optical-flow' });
  assert.ok(has(withStrategy, 'below-floor-interpolation'));
  assert.ok(!has(withStrategy, 'below-floor-no-interpolation'));
});

test('入坡 <6 帧报警', () => {
  const r = validateSpeedRamp({
    ramp: [{ at: 0, rate: 2 }, { at: 0.1, rate: 0.2 }, { at: 0.6, rate: 0.2 }],
    sourceFps: 120, audioStrategy: 'mute+sfx',
  });
  assert.ok(has(r, 'in-ramp-too-short'));
});

test('慢段保持不在 8–20 帧报警', () => {
  const r = validateSpeedRamp({
    ramp: [{ at: 0, rate: 0.2 }, { at: 0.2, rate: 0.2 }],
    sourceFps: 120, audioStrategy: 'mute+sfx',
  });
  assert.ok(has(r, 'slow-hold-out-of-band'));
});

test('<0.15 不如定格', () => {
  const r = validateSpeedRamp({
    ramp: [{ at: 0, rate: 1 }, { at: 0.5, rate: 0.1 }, { at: 1, rate: 0.1 }],
    sourceFps: 240, audioStrategy: 'mute+bgm', interpolationStrategy: 'frame-blend',
  });
  assert.ok(has(r, 'below-slow-use-freeze'));
});

test('ramp 段音频策略必填', () => {
  const ramp = [{ at: 0, rate: 2 }, { at: 0.5, rate: 2 }];
  assert.ok(has(validateSpeedRamp({ ramp }), 'audio-strategy-required'));
  assert.ok(!has(validateSpeedRamp({ ramp, audioStrategy: 'mute+bgm' }), 'audio-strategy-required'));
});

test('甩镜 8–16× 持续 0.2–0.4s', () => {
  const ok = validateSpeedRamp({ ramp: [{ at: 0, rate: 12 }, { at: 0.3, rate: 12 }], audioStrategy: 'mute+sfx' });
  assert.ok(!has(ok, 'whip-duration-out-of-band'));
  const bad = validateSpeedRamp({ ramp: [{ at: 0, rate: 12 }, { at: 0.1, rate: 12 }], audioStrategy: 'mute+sfx' });
  assert.ok(has(bad, 'whip-duration-out-of-band'));
});

test('定格 0.33–0.8s 且禁定模糊帧', () => {
  const blurred = validateSpeedRamp({
    ramp: [{ at: 0, rate: 0 }, { at: 0.5, rate: 0 }],
    audioStrategy: 'mute+sfx', freezeFrameSharp: false,
  });
  assert.ok(has(blurred, 'freeze-blurred-frame'));
  assert.ok(!has(blurred, 'freeze-duration-out-of-band'));
  const short = validateSpeedRamp({ ramp: [{ at: 0, rate: 0 }, { at: 0.2, rate: 0 }], audioStrategy: 'mute+sfx' });
  assert.ok(has(short, 'freeze-duration-out-of-band'));
});

test('倒放 0.2–0.6s 且禁倒放说话', () => {
  const talking = validateSpeedRamp({
    ramp: [{ at: 0, rate: -1 }, { at: 0.4, rate: -1 }],
    audioStrategy: 'mute+sfx', hasDialogue: true,
  });
  assert.ok(has(talking, 'reverse-dialogue'));
  assert.ok(!has(talking, 'reverse-duration-out-of-band'));
  assert.ok(talking.totalSourceConsumedSec < 0);
  const long = validateSpeedRamp({ ramp: [{ at: 0, rate: -1 }, { at: 0.9, rate: -1 }], audioStrategy: 'mute+sfx' });
  assert.ok(has(long, 'reverse-duration-out-of-band'));
});

test('快进/甩镜带外速率报警', () => {
  const r = validateSpeedRamp({ ramp: [{ at: 0, rate: 6 }, { at: 0.5, rate: 6 }], audioStrategy: 'mute+sfx' });
  assert.ok(has(r, 'rate-out-of-band'));
});

test('最高速点对齐转场、下坡落点对齐 downbeat', () => {
  assert.ok(!has(healthy({ transitionAtSec: 0 }), 'peak-not-on-transition'));
  assert.ok(has(healthy({ transitionAtSec: 1.5 }), 'peak-not-on-transition'));
  assert.ok(!has(healthy({ downbeatAtSec: 0.5 }), 'landing-not-on-downbeat'));
  assert.ok(has(healthy({ downbeatAtSec: 0.9 }), 'landing-not-on-downbeat'));
  assert.ok(!has(healthy({ downbeatsSec: [0.1, 0.5, 1.2] }), 'landing-not-on-downbeat'));
});

test('命中帧误差 >1 帧报警', () => {
  assert.ok(!has(healthy({ targetSourceSec: 1.2 }), 'hit-frame-error'));
  assert.ok(has(healthy({ targetSourceSec: 2 }), 'hit-frame-error'));
});

test('非法 ramp 不抛异常', () => {
  for (const input of [{ ramp: [{ at: 0, rate: 1 }] }, null, undefined, { ramp: 'x' },
    { ramp: [{ at: 1, rate: 1 }, { at: 0, rate: 1 }] }]) {
    const r = validateSpeedRamp(input);
    assert.ok(has(r, 'invalid-ramp'));
    assert.equal(r.ok, false);
    assert.equal(r.advisoryOnly, true);
    assert.equal(r.hardBlock, false);
  }
});
