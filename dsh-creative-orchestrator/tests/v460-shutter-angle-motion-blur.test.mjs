import test from 'node:test';
import assert from 'node:assert/strict';
import {
  SHUTTER_ANGLE_POLICY,
  SHUTTER_PRESETS,
  FLICKER_SAFE_SHUTTERS,
  clampShutterAngle,
  clampFps,
  exposureTimeSeconds,
  exposureTimeLabel,
  motionBlurRatio,
  classifyShutterAngle,
  requiredCaptureAngleDeg,
  isFlickerSafeExposure,
  validateShutterAngle
} from '../lib/shutter-angle-motion-blur.js';

function assertApprox(actual, expected, eps = 1e-9) {
  assert.ok(
    Math.abs(actual - expected) <= eps,
    `Expected ${actual} to be within ${eps} of ${expected}`
  );
}

test('策略常量与校验返回值均保持 advisoryOnly 且不硬阻断', () => {
  assert.equal(SHUTTER_ANGLE_POLICY.advisoryOnly, true);
  assert.equal(SHUTTER_ANGLE_POLICY.hardBlock, false);
  assert.equal(Object.isFrozen(SHUTTER_ANGLE_POLICY), true);

  const res = validateShutterAngle({
    angleDeg: 45,
    fps: 24,
    postProcess: 'remove-blur',
    mainsHz: 50
  });
  assert.equal(res.advisoryOnly, true);
  assert.equal(res.hardBlock, false);
});

test('180° 标准三例曝光时间与标签（24/30/60fps）', () => {
  assertApprox(exposureTimeSeconds(180, 24), 1 / 48);
  assert.equal(exposureTimeLabel(180, 24), '1/48');

  assertApprox(exposureTimeSeconds(180, 30), 1 / 60);
  assert.equal(exposureTimeLabel(180, 30), '1/60');

  assertApprox(exposureTimeSeconds(180, 60), 1 / 120);
  assert.equal(exposureTimeLabel(180, 60), '1/120');
});

test('非 180° 公式计算与曝光标签（90°@24 与 360°@24 及 0°）', () => {
  assertApprox(exposureTimeSeconds(90, 24), 1 / 96);
  assert.equal(exposureTimeLabel(90, 24), '1/96');

  assertApprox(exposureTimeSeconds(360, 24), 1 / 24);
  assert.equal(exposureTimeLabel(360, 24), '1/24');

  assertApprox(exposureTimeSeconds(0, 24), 0);
  assert.equal(exposureTimeLabel(0, 24), '0s');
});

test('motionBlurRatio 估算拖影比例（180→0.5、360→1、0→0）', () => {
  assertApprox(motionBlurRatio(180), 0.5);
  assertApprox(motionBlurRatio(360), 1);
  assertApprox(motionBlurRatio(0), 0);
  assertApprox(motionBlurRatio(90), 0.25);
});

test('预设表 SHUTTER_PRESETS 三语义带边界正确', () => {
  assert.equal(SHUTTER_PRESETS.staccato.minDeg, 45);
  assert.equal(SHUTTER_PRESETS.staccato.maxDeg, 90);
  assert.equal(SHUTTER_PRESETS.natural.minDeg, 180);
  assert.equal(SHUTTER_PRESETS.natural.maxDeg, 180);
  assert.equal(SHUTTER_PRESETS.dreamy.minDeg, 270);
  assert.equal(SHUTTER_PRESETS.dreamy.maxDeg, 360);
});

test('classifyShutterAngle 四类划分含边界 45/90/270/360 与 custom', () => {
  assert.equal(classifyShutterAngle(45), 'staccato');
  assert.equal(classifyShutterAngle(90), 'staccato');
  assert.equal(classifyShutterAngle(180), 'natural');
  assert.equal(classifyShutterAngle(179.5), 'natural');
  assert.equal(classifyShutterAngle(180.5), 'natural');
  assert.equal(classifyShutterAngle(270), 'dreamy');
  assert.equal(classifyShutterAngle(360), 'dreamy');

  assert.equal(classifyShutterAngle(0), 'custom');
  assert.equal(classifyShutterAngle(44.9), 'custom');
  assert.equal(classifyShutterAngle(90.1), 'custom');
  assert.equal(classifyShutterAngle(179), 'custom');
  assert.equal(classifyShutterAngle(181), 'custom');
  assert.equal(classifyShutterAngle(269.9), 'custom');
});

test('偏离 180° 无 intent 发出 MISSING_INTENT 警告，有 intent 则无此警告', () => {
  const withoutIntent = validateShutterAngle({ angleDeg: 90, fps: 24 });
  assert.ok(withoutIntent.warnings.some((w) => w.code === 'MISSING_INTENT'));

  const whitespaceIntent = validateShutterAngle({ angleDeg: 270, fps: 24, intent: '   ' });
  assert.ok(whitespaceIntent.warnings.some((w) => w.code === 'MISSING_INTENT'));

  const withIntent = validateShutterAngle({
    angleDeg: 90,
    fps: 24,
    intent: '强调打斗动作顿挫与颗粒感'
  });
  assert.equal(withIntent.warnings.some((w) => w.code === 'MISSING_INTENT'), false);
});

test('升格等效快门角计算及 >270° 触发 EQUIVALENT_ANGLE_HIGH 警告', () => {
  const needed = requiredCaptureAngleDeg({
    targetAngleDeg: 180,
    captureFps: 60,
    playbackFps: 24
  });
  assertApprox(needed, 450);

  const res = validateShutterAngle({
    angleDeg: 180,
    fps: 60,
    targetAngleDeg: 180,
    captureFps: 60,
    playbackFps: 24
  });
  assertApprox(res.requiredCaptureAngleDeg, 450);
  assert.ok(res.warnings.some((w) => w.code === 'EQUIVALENT_ANGLE_HIGH'));

  const safeOvercrank = validateShutterAngle({
    angleDeg: 180,
    fps: 30,
    targetAngleDeg: 180,
    captureFps: 30,
    playbackFps: 24
  });
  assertApprox(safeOvercrank.requiredCaptureAngleDeg, 225);
  assert.equal(safeOvercrank.warnings.some((w) => w.code === 'EQUIVALENT_ANGLE_HIGH'), false);
});

test('postProcess remove-blur 或 removeBlur=true 触发 POST_CANNOT_REMOVE_BLUR 警告', () => {
  const res1 = validateShutterAngle({
    angleDeg: 180,
    fps: 24,
    postProcess: 'remove-blur'
  });
  assert.ok(res1.warnings.some((w) => w.code === 'POST_CANNOT_REMOVE_BLUR'));

  const res2 = validateShutterAngle({
    angleDeg: 180,
    fps: 24,
    removeBlur: true
  });
  assert.ok(res2.warnings.some((w) => w.code === 'POST_CANNOT_REMOVE_BLUR'));
});

test('频闪安全表与 isFlickerSafeExposure（1/50@50Hz 安全、1/48@50Hz 不安全、1/60@60Hz 安全）', () => {
  assert.deepEqual(FLICKER_SAFE_SHUTTERS[50].safeDenominators, [25, 50, 100]);
  assert.deepEqual(FLICKER_SAFE_SHUTTERS[60].safeDenominators, [30, 60, 120]);

  assert.equal(isFlickerSafeExposure(1 / 50, 50), true);
  assert.equal(isFlickerSafeExposure(1 / 48, 50), false);
  assert.equal(isFlickerSafeExposure(1 / 60, 60), true);
  assert.equal(isFlickerSafeExposure(1 / 48, 60), false);
  assert.equal(isFlickerSafeExposure(1 / 50, 55), false);
});

test('validateShutterAngle 登记电网频率时检测 FLICKER_RISK 警告', () => {
  const unsafe50 = validateShutterAngle({ angleDeg: 180, fps: 24, mainsHz: 50 });
  assert.equal(unsafe50.flickerSafe, false);
  assert.ok(unsafe50.warnings.some((w) => w.code === 'FLICKER_RISK'));

  const safe50 = validateShutterAngle({ angleDeg: 180, fps: 25, mainsHz: 50 });
  assert.equal(safe50.flickerSafe, true);
  assert.equal(safe50.warnings.some((w) => w.code === 'FLICKER_RISK'), false);

  const safe60 = validateShutterAngle({ angleDeg: 180, fps: 30, mainsHz: 60 });
  assert.equal(safe60.flickerSafe, true);
  assert.equal(safe60.warnings.some((w) => w.code === 'FLICKER_RISK'), false);
});

test('clampShutterAngle 与 clampFps 边界钳制与垃圾输入回退', () => {
  assert.equal(clampShutterAngle(-20), 0);
  assert.equal(clampShutterAngle(999), 360);
  assert.equal(clampShutterAngle(NaN), 180);
  assert.equal(clampShutterAngle(null), 180);
  assert.equal(clampShutterAngle('90'), 180);
  assert.equal(clampShutterAngle(Infinity), 180);

  assert.equal(clampFps(0.5), 1);
  assert.equal(clampFps(5000), 1000);
  assert.equal(clampFps(0), 24);
  assert.equal(clampFps(-12), 24);
  assert.equal(clampFps(NaN), 24);
  assert.equal(clampFps(null), 24);
  assert.equal(clampFps('24'), 24);
});

test('validateShutterAngle 面对垃圾输入不抛错且返回合法结构', () => {
  const garbageInputs = [
    undefined,
    null,
    'invalid',
    123,
    { angleDeg: NaN, fps: -5, mainsHz: 'bad', targetAngleDeg: Infinity },
    { angleDeg: -100, fps: 999999, captureFps: null, playbackFps: 'abc' }
  ];

  for (const input of garbageInputs) {
    assert.doesNotThrow(() => {
      const res = validateShutterAngle(input);
      assert.equal(res.advisoryOnly, true);
      assert.equal(res.hardBlock, false);
      assert.equal(Number.isFinite(res.angleDeg), true);
      assert.equal(Number.isFinite(res.fps), true);
      assert.equal(Number.isFinite(res.exposureSeconds), true);
      assert.equal(Array.isArray(res.warnings), true);
    });
  }
});

test('确定性校验：相同输入两次调用返回结果完全一致', () => {
  const input = {
    angleDeg: 72,
    fps: 24,
    targetAngleDeg: 180,
    captureFps: 48,
    playbackFps: 24,
    postProcess: 'remove-blur',
    mainsHz: 50
  };

  const first = validateShutterAngle(input);
  const second = validateShutterAngle({ ...input });

  assert.deepEqual(first, second);
});
