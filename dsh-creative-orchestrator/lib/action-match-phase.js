/**
 * Third-party Reference Notice
 * - Referenced mechanisms: action match-cut phase window (1/3 to 1/2 of action duration) and
 *   duplicate-frame tolerance (0 by default, +1..2 allowed in slow motion), cross-cut velocity
 *   direction/speed consistency, and second-shot camera angle/scale variation check.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, or network calls; missing measurement data is honestly marked not_evaluated).
 * - Date: 2026-12-29
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round2(n) {
  return Math.round(n * 100) / 100
}

function round4(n) {
  return Math.round(n * 10000) / 10000
}

export function sanitizeActionMatchParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export function evaluateActionCutPhase(spec = {}) {
  const s = isPlainObject(spec) ? spec : {}
  const minPhase = Number.isFinite(Number(s.minPhase)) ? Number(s.minPhase) : 0.333
  const maxPhase = Number.isFinite(Number(s.maxPhase)) ? Number(s.maxPhase) : 0.5
  const isSlowMo = Boolean(s.isSlowMo)
  const maxDuplicateFrames = Number.isFinite(Number(s.maxDuplicateFrames))
    ? Number(s.maxDuplicateFrames)
    : isSlowMo
      ? 2
      : 0

  const cutFrame = Number(s.cutFrameInAction)
  const totalFrames = Number(s.actionTotalFrames)
  const hasDup = s.duplicateFrames !== undefined && s.duplicateFrames !== null && Number.isFinite(Number(s.duplicateFrames))
  const duplicateFrames = hasDup ? Number(s.duplicateFrames) : null

  const missing = []
  if (!Number.isFinite(cutFrame) || cutFrame < 0) missing.push('cutFrameInAction')
  if (!Number.isFinite(totalFrames) || totalFrames <= 0) missing.push('actionTotalFrames')
  if (!hasDup) missing.push('duplicateFrames')

  if (missing.length > 0) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      isSlowMo,
      missing,
      phase01: null,
      inPhaseWindow: null,
      duplicateFrames,
      maxDuplicateFrames,
      violations: [
        {
          code: 'missing_action_phase_data',
          severity: 'info',
          message: `缺少动作相位数据：${missing.join(', ')}`,
        },
      ],
    }
  }

  const phase01 = round4(cutFrame / totalFrames)
  const inPhaseWindow = phase01 >= minPhase && phase01 <= maxPhase
  const violations = []

  if (!inPhaseWindow) {
    violations.push({
      code: 'phase_out_of_window',
      severity: 'warn',
      message: `切点归一化相位 ${phase01} 不在动作 1/3–1/2 建议窗口 [${minPhase}, ${maxPhase}] 内。`,
    })
  }
  if (duplicateFrames < 0 || duplicateFrames > maxDuplicateFrames) {
    violations.push({
      code: 'duplicate_frames_exceeded',
      severity: 'warn',
      message: `成片重复帧 ${duplicateFrames} 超过当前模式容差上限 ${maxDuplicateFrames}（isSlowMo=${isSlowMo}）。`,
    })
  }

  return {
    status: violations.length === 0 ? 'pass' : 'warn',
    advisoryOnly: true,
    hardBlock: false,
    isSlowMo,
    missing: [],
    cutFrameInAction: cutFrame,
    actionTotalFrames: totalFrames,
    phase01,
    phaseWindow: [minPhase, maxPhase],
    inPhaseWindow,
    duplicateFrames,
    maxDuplicateFrames,
    violations,
  }
}

export function evaluateCrossCutVelocity(outShot = {}, inShot = {}, opts = {}) {
  const o = isPlainObject(outShot) ? outShot : {}
  const n = isPlainObject(inShot) ? inShot : {}
  const cfg = isPlainObject(opts) ? opts : {}

  const minCosineSim = Number.isFinite(Number(cfg.minCosineSim)) ? Number(cfg.minCosineSim) : 0.85
  const minSpeedRatio = Number.isFinite(Number(cfg.minSpeedRatio)) && Number(cfg.minSpeedRatio) > 0
    ? Number(cfg.minSpeedRatio)
    : 0.75
  const maxSpeedRatio = Number.isFinite(Number(cfg.maxSpeedRatio)) && Number(cfg.maxSpeedRatio) > minSpeedRatio
    ? Number(cfg.maxSpeedRatio)
    : 1.35

  const ovx = Number(o.vx)
  const ovy = Number(o.vy)
  const ivx = Number(n.vx)
  const ivy = Number(n.vy)

  if (!Number.isFinite(ovx) || !Number.isFinite(ovy) || !Number.isFinite(ivx) || !Number.isFinite(ivy)) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      missing: ['velocityVector'],
      cosineSimilarity: null,
      angleDeg: null,
      speedRatio: null,
      violations: [
        {
          code: 'missing_velocity_data',
          severity: 'info',
          message: '缺少跨切速度向量数据（vx/vy）。',
        },
      ],
    }
  }

  const outSpeed = Math.hypot(ovx, ovy)
  const inSpeed = Math.hypot(ivx, ivy)
  if (outSpeed === 0 || inSpeed === 0) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      missing: ['nonZeroVelocity'],
      cosineSimilarity: null,
      angleDeg: null,
      speedRatio: null,
      violations: [
        {
          code: 'zero_velocity_vector',
          severity: 'info',
          message: '速度向量为零，无法计算方向夹角与速率比。',
        },
      ],
    }
  }

  const rawCos = (ovx * ivx + ovy * ivy) / (outSpeed * inSpeed)
  const clampedCos = Math.max(-1, Math.min(1, rawCos))
  const cosineSimilarity = round4(clampedCos)
  const angleDeg = round2((Math.acos(clampedCos) * 180) / Math.PI)
  const speedRatio = round4(inSpeed / outSpeed)

  const violations = []
  if (cosineSimilarity < minCosineSim) {
    violations.push({
      code: 'direction_inconsistent',
      severity: 'warn',
      message: `跨切方向余弦相似度 ${cosineSimilarity}（夹角 ${angleDeg}°）低于阈值 ${minCosineSim}。`,
    })
  }
  if (speedRatio < minSpeedRatio || speedRatio > maxSpeedRatio) {
    violations.push({
      code: 'speed_ratio_inconsistent',
      severity: 'warn',
      message: `跨切速率比 ${speedRatio} 超出容差 [${minSpeedRatio}, ${maxSpeedRatio}]。`,
    })
  }

  return {
    status: violations.length === 0 ? 'pass' : 'warn',
    advisoryOnly: true,
    hardBlock: false,
    missing: [],
    cosineSimilarity,
    angleDeg,
    speedRatio,
    outSpeed: round4(outSpeed),
    inSpeed: round4(inSpeed),
    violations,
  }
}

export function evaluateSecondShotVariation(shotA = {}, shotB = {}, opts = {}) {
  const a = isPlainObject(shotA) ? shotA : {}
  const b = isPlainObject(shotB) ? shotB : {}
  const cfg = isPlainObject(opts) ? opts : {}

  const minAngleDeg = Number.isFinite(Number(cfg.minAngleDeg)) && Number(cfg.minAngleDeg) > 0
    ? Number(cfg.minAngleDeg)
    : 30
  const minChanged = Number.isInteger(cfg.minChanged) && cfg.minChanged >= 1 && cfg.minChanged <= 2
    ? cfg.minChanged
    : 1

  const angA = Number(a.cameraAngleDeg)
  const angB = Number(b.cameraAngleDeg)
  const scaleA = sanitizeActionMatchParam(a.scale ?? '', 16).toUpperCase()
  const scaleB = sanitizeActionMatchParam(b.scale ?? '', 16).toUpperCase()

  const missing = []
  if (!Number.isFinite(angA) || !Number.isFinite(angB)) missing.push('cameraAngleDeg')
  if (!scaleA || !scaleB) missing.push('scale')

  if (missing.length > 0) {
    return {
      status: 'not_evaluated',
      advisoryOnly: true,
      hardBlock: false,
      missing,
      angleDeltaDeg: null,
      angleChanged: null,
      scaleChanged: null,
      changedCount: 0,
      minChanged,
      violations: [
        {
          code: 'missing_variation_metadata',
          severity: 'info',
          message: `缺少第二镜角度或景别数据：${missing.join(', ')}`,
        },
      ],
    }
  }

  let rawDelta = Math.abs(angB - angA) % 360
  if (rawDelta > 180) rawDelta = 360 - rawDelta
  const angleDeltaDeg = round2(rawDelta)
  const angleChanged = angleDeltaDeg >= minAngleDeg
  const scaleChanged = scaleA !== scaleB
  const changedCount = (angleChanged ? 1 : 0) + (scaleChanged ? 1 : 0)
  const satisfied = changedCount >= minChanged

  const violations = []
  if (!satisfied) {
    violations.push({
      code: 'insufficient_second_shot_variation',
      severity: 'warn',
      message: `第二镜变化维数 ${changedCount} 低于要求 ${minChanged}（角度差 ${angleDeltaDeg}°，景别 ${scaleA} -> ${scaleB}）。`,
    })
  }

  return {
    status: satisfied ? 'pass' : 'warn',
    advisoryOnly: true,
    hardBlock: false,
    missing: [],
    angleDeltaDeg,
    minAngleDeg,
    angleChanged,
    scaleA,
    scaleB,
    scaleChanged,
    changedCount,
    minChanged,
    satisfied,
    violations,
  }
}

export function buildActionMatchPhaseSnapshot(input = {}) {
  const cfg = isPlainObject(input) ? input : {}
  return {
    version: '3.0.109',
    generatedAt: '2026-12-29',
    networkUsed: false,
    cutPhase: evaluateActionCutPhase(cfg.cutPhase),
    crossCutVelocity: evaluateCrossCutVelocity(cfg.outShot, cfg.inShot, cfg.velocityOpts),
    secondShotVariation: evaluateSecondShotVariation(cfg.shotA, cfg.shotB, cfg.variationOpts),
  }
}
