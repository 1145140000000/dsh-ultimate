// 快门角与运动模糊量化纯确定性 ESM 库（v3.0.137）
// 所有校验均为建议性提示（advisoryOnly: true, hardBlock: false），不对输入抛错。

export const SHUTTER_ANGLE_POLICY = Object.freeze({
  advisoryOnly: true,
  hardBlock: false,
  version: '3.0.137',
  defaultAngleDeg: 180,
  defaultFps: 24,
  minAngleDeg: 0,
  maxAngleDeg: 360,
  minFps: 1,
  maxFps: 1000,
  naturalToleranceDeg: 0.5,
  highEquivalentAngleThresholdDeg: 270
});

// 三语义预设带（含起止角度与创作意图提示）
export const SHUTTER_PRESETS = Object.freeze({
  staccato: Object.freeze({
    key: 'staccato',
    label: '断奏/顿挫感',
    minDeg: 45,
    maxDeg: 90,
    intentHint: '强调动作切片、颗粒感或紧张打击感时使用（45°–90°）'
  }),
  natural: Object.freeze({
    key: 'natural',
    label: '自然运动模糊',
    minDeg: 180,
    maxDeg: 180,
    intentHint: '电影工业默认 180° 法则，兼顾流畅度与自然拖影'
  }),
  dreamy: Object.freeze({
    key: 'dreamy',
    label: '梦幻拖影',
    minDeg: 270,
    maxDeg: 360,
    intentHint: '强化时间流逝、迷离或高速拖影氛围时使用（270°–360°）'
  })
});

// 50Hz / 60Hz 电网灯光频闪安全快门登记表
// 50Hz 电网对应 100Hz 频闪（周期 1/100s），60Hz 电网对应 120Hz 频闪（周期 1/120s）
export const FLICKER_SAFE_SHUTTERS = Object.freeze({
  50: Object.freeze({
    mainsHz: 50,
    flickerHz: 100,
    periodSeconds: 1 / 100,
    safeDenominators: Object.freeze([25, 50, 100]),
    safeExposureSeconds: Object.freeze([1 / 25, 1 / 50, 1 / 100])
  }),
  60: Object.freeze({
    mainsHz: 60,
    flickerHz: 120,
    periodSeconds: 1 / 120,
    safeDenominators: Object.freeze([30, 60, 120]),
    safeExposureSeconds: Object.freeze([1 / 30, 1 / 60, 1 / 120])
  })
});

/**
 * 钳制快门角度到 [0, 360]；非有限数字回退 180°。
 */
export function clampShutterAngle(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return SHUTTER_ANGLE_POLICY.defaultAngleDeg;
  }
  if (value < SHUTTER_ANGLE_POLICY.minAngleDeg) return SHUTTER_ANGLE_POLICY.minAngleDeg;
  if (value > SHUTTER_ANGLE_POLICY.maxAngleDeg) return SHUTTER_ANGLE_POLICY.maxAngleDeg;
  return value;
}

/**
 * 钳制帧率到 [1, 1000]；非有限数字或 <= 0 回退 24fps。
 */
export function clampFps(value) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return SHUTTER_ANGLE_POLICY.defaultFps;
  }
  if (value < SHUTTER_ANGLE_POLICY.minFps) return SHUTTER_ANGLE_POLICY.minFps;
  if (value > SHUTTER_ANGLE_POLICY.maxFps) return SHUTTER_ANGLE_POLICY.maxFps;
  return value;
}

/**
 * 计算曝光时间（秒）：曝光时间 = (角度 / 360) × (1 / fps)。
 */
export function exposureTimeSeconds(angleDeg, fps) {
  const angle = clampShutterAngle(angleDeg);
  const safeFps = clampFps(fps);
  return (angle / 360) * (1 / safeFps);
}

/**
 * 生成确定性快门曝光标签：小于 1s 返回 '1/分母'，>= 1s 返回 'Xs'，0 返回 '0s'。
 */
export function exposureTimeLabel(angleDeg, fps) {
  const seconds = exposureTimeSeconds(angleDeg, fps);
  if (seconds === 0) return '0s';
  if (seconds >= 1) {
    const rounded = Number(seconds.toFixed(3));
    return `${rounded}s`;
  }
  const denominator = Math.max(1, Math.round(1 / seconds));
  return `1/${denominator}`;
}

/**
 * 估算拖影长度与帧间位移之比：ratio ≈ 角度 / 360，范围 [0, 1]。
 */
export function motionBlurRatio(angleDeg) {
  const angle = clampShutterAngle(angleDeg);
  return angle / 360;
}

/**
 * 划分快门角度语义带：
 * staccato [45, 90]、natural 180±0.5、dreamy [270, 360]、其余为 custom。
 */
export function classifyShutterAngle(angleDeg) {
  const angle = clampShutterAngle(angleDeg);
  if (angle >= SHUTTER_PRESETS.staccato.minDeg && angle <= SHUTTER_PRESETS.staccato.maxDeg) {
    return 'staccato';
  }
  if (Math.abs(angle - SHUTTER_ANGLE_POLICY.defaultAngleDeg) <= SHUTTER_ANGLE_POLICY.naturalToleranceDeg) {
    return 'natural';
  }
  if (angle >= SHUTTER_PRESETS.dreamy.minDeg && angle <= SHUTTER_PRESETS.dreamy.maxDeg) {
    return 'dreamy';
  }
  return 'custom';
}

/**
 * 计算升格拍摄维持回放目标等效快门角所需的拍摄端角度：
 * 所需角度 = 目标角度 × (captureFps / playbackFps)。
 */
export function requiredCaptureAngleDeg(options) {
  const opts = options && typeof options === 'object' ? options : {};
  const target = opts.targetAngleDeg !== undefined
    ? clampShutterAngle(opts.targetAngleDeg)
    : SHUTTER_ANGLE_POLICY.defaultAngleDeg;
  const playback = opts.playbackFps !== undefined
    ? clampFps(opts.playbackFps)
    : SHUTTER_ANGLE_POLICY.defaultFps;
  const capture = opts.captureFps !== undefined
    ? clampFps(opts.captureFps)
    : playback;
  return target * (capture / playback);
}

/**
 * 校验给定曝光时间在指定电网频率（50/60Hz）下是否频闪安全：
 * 仅认可 mainsHz 为 50 或 60；曝光需为频闪周期（1/100s 或 1/120s）的正整数倍（相对容差 1e-6）。
 */
export function isFlickerSafeExposure(exposureSeconds, mainsHz) {
  if (typeof exposureSeconds !== 'number' || !Number.isFinite(exposureSeconds) || exposureSeconds <= 0) {
    return false;
  }
  const entry = mainsHz === 50 || mainsHz === 60 ? FLICKER_SAFE_SHUTTERS[mainsHz] : null;
  if (!entry) {
    return false;
  }
  const multiple = exposureSeconds * entry.flickerHz;
  const nearest = Math.round(multiple);
  if (nearest < 1) {
    return false;
  }
  return Math.abs(multiple - nearest) <= 1e-6 * nearest;
}

/**
 * 综合校验快门角、创作意图、升格等效角度、后期去模糊请求与频闪风险。
 * 永不抛错，始终返回 advisoryOnly: true, hardBlock: false。
 */
export function validateShutterAngle(input) {
  const opts = input && typeof input === 'object' ? input : {};
  const angleDeg = clampShutterAngle(opts.angleDeg);
  const fps = clampFps(opts.fps);
  const exposureSeconds = exposureTimeSeconds(angleDeg, fps);
  const exposureLabel = exposureTimeLabel(angleDeg, fps);
  const blurRatio = motionBlurRatio(angleDeg);
  const classification = classifyShutterAngle(angleDeg);

  const playbackFps = opts.playbackFps !== undefined
    ? clampFps(opts.playbackFps)
    : (opts.fps !== undefined ? fps : SHUTTER_ANGLE_POLICY.defaultFps);
  const captureFps = opts.captureFps !== undefined
    ? clampFps(opts.captureFps)
    : playbackFps;
  const equivalentCaptureAngleDeg = requiredCaptureAngleDeg({
    targetAngleDeg: opts.targetAngleDeg,
    captureFps,
    playbackFps
  });

  const warnings = [];

  // 规则 1：偏离 180°（±0.5° 之外）需登记非空创作意图 intent
  const deviatesFromNatural = Math.abs(angleDeg - SHUTTER_ANGLE_POLICY.defaultAngleDeg) > SHUTTER_ANGLE_POLICY.naturalToleranceDeg;
  const hasIntent = typeof opts.intent === 'string' && opts.intent.trim().length > 0;
  if (deviatesFromNatural && !hasIntent) {
    warnings.push({
      code: 'MISSING_INTENT',
      message: `当前快门角为 ${angleDeg}°，偏离默认 180°，请登记明确的创作意图（intent）。`
    });
  }

  // 规则 2：升格拍摄（captureFps > playbackFps）且所需拍摄角度 > 270°
  if (captureFps > playbackFps && equivalentCaptureAngleDeg > SHUTTER_ANGLE_POLICY.highEquivalentAngleThresholdDeg) {
    const roundedAngle = Number(equivalentCaptureAngleDeg.toFixed(2));
    const overLimitNote = equivalentCaptureAngleDeg > SHUTTER_ANGLE_POLICY.maxAngleDeg
      ? `并已超过 ${SHUTTER_ANGLE_POLICY.maxAngleDeg}° 物理快门上限`
      : '已进入梦幻拖影带';
    warnings.push({
      code: 'EQUIVALENT_ANGLE_HIGH',
      message: `升格拍摄（${captureFps}fps → ${playbackFps}fps）等效所需快门角为 ${roundedAngle}°，高于 270°（${overLimitNote}）。`
    });
  }

  // 规则 3：后期只能追加运动模糊，不能去除已拍入的运动模糊
  if (opts.postProcess === 'remove-blur' || opts.removeBlur === true) {
    warnings.push({
      code: 'POST_CANNOT_REMOVE_BLUR',
      message: '后期处理仅能添加运动模糊，无法可靠去除前期曝光中已拍入的运动模糊。'
    });
  }

  // 规则 4：登记 50/60Hz 电网频率时校验曝光是否频闪安全
  const hasMainsHz = opts.mainsHz === 50 || opts.mainsHz === 60;
  const flickerSafe = hasMainsHz ? isFlickerSafeExposure(exposureSeconds, opts.mainsHz) : null;
  if (hasMainsHz && !flickerSafe) {
    const flickerHz = FLICKER_SAFE_SHUTTERS[opts.mainsHz].flickerHz;
    warnings.push({
      code: 'FLICKER_RISK',
      message: `当前曝光时间（${exposureLabel}）不是 ${opts.mainsHz}Hz 电网 ${flickerHz}Hz 频闪周期（1/${flickerHz}s）的整数倍，存在灯光频闪风险。`
    });
  }

  return {
    advisoryOnly: SHUTTER_ANGLE_POLICY.advisoryOnly,
    hardBlock: SHUTTER_ANGLE_POLICY.hardBlock,
    angleDeg,
    fps,
    exposureSeconds,
    exposureLabel,
    motionBlurRatio: blurRatio,
    classification,
    requiredCaptureAngleDeg: equivalentCaptureAngleDeg,
    flickerSafe,
    warnings
  };
}
