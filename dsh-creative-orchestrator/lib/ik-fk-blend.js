/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public character rigging IK/FK blending, pole-vector flip prevention,
 *   stretch/squash clamping, smoothstep weight blending, knee/elbow hyperextension soft-lock,
 *   and end-effector error budget parameterization (pole alignment dot threshold, stretch/squash
 *   [0.9, 1.1], smoothstep w = t^2 * (3 - 2*t), max extension angle 175–178 deg, and end-effector
 *   positional error threshold).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. Zero copied repository
 *   code, zero assets, zero character names, and zero network calls. Heuristic bands are explicitly
 *   marked `sourceTier: 'prior'`.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function clamp(num, min, max) {
  return Math.min(max, Math.max(min, num))
}

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

function cleanText(v, maxLen = 160) {
  if (typeof v !== 'string') return ''
  return v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen)
}

export const IK_FK_BLEND_DEFAULTS = Object.freeze({
  minPoleAlignmentDot: 0.25,
  stretchSquashBand: Object.freeze({ min: 0.9, max: 1.1, default: 1.0 }),
  blendCurveType: 'smoothstep',
  maxExtensionAngleDeg: 175,
  maxExtensionCeilingDeg: 178,
  maxEndEffectorErrorM: 0.01,
  sourceTier: 'prior',
})

export function sanitizeIkFkBlendParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const poleAlignmentDot = toFiniteNumber(input.poleAlignmentDot)
  const stretchScale = toFiniteNumber(input.stretchScale)
  const blendT = toFiniteNumber(input.blendT)
  const reportedWeight = toFiniteNumber(input.reportedWeight)
  const jointAngleDeg = toFiniteNumber(input.jointAngleDeg)
  const endEffectorErrorM = toFiniteNumber(input.endEffectorErrorM)

  const blendCurveRaw =
    typeof input.blendCurve === 'string' ? cleanText(input.blendCurve, 32).toLowerCase() : null
  const poleFlipDetected =
    typeof input.poleFlipDetected === 'boolean' ? input.poleFlipDetected : null
  const hyperextensionProtected =
    typeof input.hyperextensionProtected === 'boolean' ? input.hyperextensionProtected : null

  return {
    declaredIntent,
    poleFlipDetected,
    poleAlignmentDot: poleAlignmentDot !== null ? clamp(poleAlignmentDot, -1, 1) : null,
    stretchScale: stretchScale !== null ? Math.max(0, stretchScale) : null,
    blendCurve: blendCurveRaw || null,
    blendT,
    reportedWeight,
    hyperextensionProtected,
    jointAngleDeg: jointAngleDeg !== null ? Math.max(0, jointAngleDeg) : null,
    endEffectorErrorM: endEffectorErrorM !== null ? Math.max(0, endEffectorErrorM) : null,
  }
}

export function computeSmoothstepWeight(t) {
  const raw = toFiniteNumber(t)
  if (raw === null) return null
  const x = clamp(raw, 0, 1)
  return Number((x * x * (3 - 2 * x)).toFixed(6))
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateIkFkBlend(spec = {}, opts = {}) {
  const p = sanitizeIkFkBlendParam(spec)
  const declaredIntent = [
    ...p.declaredIntent,
    ...(isPlainObject(opts) && Array.isArray(opts.declaredIntent)
      ? opts.declaredIntent.map((x) => cleanText(String(x), 64)).filter(Boolean)
      : []),
  ]
  const warnings = []
  const exemptions = []
  let evaluatedCount = 0

  const addWarning = (code, message, detail) => {
    if (hasExemption(declaredIntent, code)) {
      exemptions.push({ code, message, detail, exempted: true })
      return
    }
    warnings.push({ code, severity: 'warn', message, detail, exempted: false })
  }

  // 1. Pole vector flip & alignment dot check
  if (p.poleFlipDetected !== null || p.poleAlignmentDot !== null) {
    evaluatedCount += 1
    if (p.poleFlipDetected === true) {
      addWarning(
        'POLE_VECTOR_FLIP',
        '检测到 IK pole vector 极向翻转风险，关节弯曲平面可能出现 180° 突跳',
        { poleFlipDetected: true }
      )
    } else if (
      p.poleAlignmentDot !== null &&
      p.poleAlignmentDot < IK_FK_BLEND_DEFAULTS.minPoleAlignmentDot
    ) {
      addWarning(
        'POLE_ALIGNMENT_TOO_LOW',
        `pole vector 对齐点积 (${p.poleAlignmentDot}) 低于下限 (${IK_FK_BLEND_DEFAULTS.minPoleAlignmentDot})`,
        {
          poleAlignmentDot: p.poleAlignmentDot,
          minPoleAlignmentDot: IK_FK_BLEND_DEFAULTS.minPoleAlignmentDot,
        }
      )
    }
  }

  // 2. Stretch/squash clamping [0.9, 1.1]
  if (p.stretchScale !== null) {
    evaluatedCount += 1
    if (
      p.stretchScale < IK_FK_BLEND_DEFAULTS.stretchSquashBand.min ||
      p.stretchScale > IK_FK_BLEND_DEFAULTS.stretchSquashBand.max
    ) {
      addWarning(
        'STRETCH_SQUASH_OUT_OF_BAND',
        `拉伸/压缩系数 (${p.stretchScale}) 超出建议限幅 [${IK_FK_BLEND_DEFAULTS.stretchSquashBand.min}, ${IK_FK_BLEND_DEFAULTS.stretchSquashBand.max}]`,
        {
          stretchScale: p.stretchScale,
          band: [
            IK_FK_BLEND_DEFAULTS.stretchSquashBand.min,
            IK_FK_BLEND_DEFAULTS.stretchSquashBand.max,
          ],
        }
      )
    }
  }

  // 3. Smoothstep weight curve check
  const expectedWeight = computeSmoothstepWeight(p.blendT)
  if (p.blendCurve !== null || (expectedWeight !== null && p.reportedWeight !== null)) {
    evaluatedCount += 1
    if (p.blendCurve !== null && p.blendCurve !== IK_FK_BLEND_DEFAULTS.blendCurveType) {
      addWarning(
        'BLEND_CURVE_NOT_SMOOTHSTEP',
        `IK 混合权重曲线为 ${p.blendCurve}，建议采用 smoothstep (t^2*(3-2*t)) 避免起止突跳`,
        { blendCurve: p.blendCurve, recommended: IK_FK_BLEND_DEFAULTS.blendCurveType }
      )
    }
    if (
      expectedWeight !== null &&
      p.reportedWeight !== null &&
      Math.abs(p.reportedWeight - expectedWeight) > 0.05
    ) {
      addWarning(
        'BLEND_WEIGHT_CURVE_MISMATCH',
        `上报权重 (${p.reportedWeight}) 与 smoothstep(${p.blendT})=${expectedWeight} 偏差过大`,
        { blendT: p.blendT, reportedWeight: p.reportedWeight, expectedWeight }
      )
    }
  }

  // 4. Knee / elbow hyperextension protection
  if (p.hyperextensionProtected !== null || p.jointAngleDeg !== null) {
    evaluatedCount += 1
    if (p.hyperextensionProtected === false) {
      addWarning(
        'HYPEREXTENSION_UNPROTECTED',
        '未启用膝/肘过伸软保护，极限伸直姿态易产生反关节弹跳',
        { hyperextensionProtected: false }
      )
    }
    if (
      p.jointAngleDeg !== null &&
      p.jointAngleDeg > IK_FK_BLEND_DEFAULTS.maxExtensionCeilingDeg
    ) {
      addWarning(
        'JOINT_HYPEREXTENSION_DETECTED',
        `关节伸展角 (${p.jointAngleDeg}°) 超过过伸保护上限 (${IK_FK_BLEND_DEFAULTS.maxExtensionCeilingDeg}°)`,
        {
          jointAngleDeg: p.jointAngleDeg,
          maxExtensionAngleDeg: IK_FK_BLEND_DEFAULTS.maxExtensionAngleDeg,
          maxExtensionCeilingDeg: IK_FK_BLEND_DEFAULTS.maxExtensionCeilingDeg,
        }
      )
    }
  }

  // 5. End-effector positional error budget
  if (p.endEffectorErrorM !== null) {
    evaluatedCount += 1
    if (p.endEffectorErrorM > IK_FK_BLEND_DEFAULTS.maxEndEffectorErrorM) {
      addWarning(
        'END_EFFECTOR_ERROR_HIGH',
        `末端执行器误差 (${p.endEffectorErrorM}m) 超出建议预算 (${IK_FK_BLEND_DEFAULTS.maxEndEffectorErrorM}m)`,
        {
          endEffectorErrorM: p.endEffectorErrorM,
          maxEndEffectorErrorM: IK_FK_BLEND_DEFAULTS.maxEndEffectorErrorM,
        }
      )
    }
  }

  const status =
    evaluatedCount === 0
      ? 'not_evaluated'
      : warnings.length === 0
        ? 'pass'
        : 'warn'

  return {
    status,
    advisoryOnly: true,
    hardBlock: false,
    exempted: exemptions.length > 0,
    evaluatedCount,
    expectedWeight,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function buildIkFkBlendSnapshot(spec = {}, opts = {}) {
  const validation = validateIkFkBlend(spec, opts)
  return {
    version: 'v3.0.165',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    defaults: IK_FK_BLEND_DEFAULTS,
    sampleSmoothstep: {
      t0: computeSmoothstepWeight(0),
      t25: computeSmoothstepWeight(0.25),
      t50: computeSmoothstepWeight(0.5),
      t75: computeSmoothstepWeight(0.75),
      t1: computeSmoothstepWeight(1),
    },
    validation,
  }
}
