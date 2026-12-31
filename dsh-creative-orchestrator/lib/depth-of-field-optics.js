/**
 * Third-party Reference Notice
 * - Referenced mechanisms: generic photographic depth-of-field optics — circle of confusion
 *   CoC = sensor diagonal / 1500 (full frame 0.029mm, Super35 0.021mm, M43 0.015mm),
 *   hyperfocal distance H ≈ f²/(N·c) + f, near = H·d/(H+d), far = H·d/(H−d), the four
 *   depth-of-field variables (aperture / focus distance / focal length / sensor format),
 *   shallow band f/1.4–2.8 vs deep-focus band f/8–16 with wide-angle hyperfocal focusing,
 *   focus-breathing registration, and a generated-shot bokeh-gradient consistency check
 *   that rejects uniform full-frame blur masquerading as shallow depth of field.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. Zero copied
 *   repository code, zero assets, zero network calls, deterministic pure functions.
 *   Heuristic bands are explicitly marked `sourceTier: 'prior'`. Advisory only:
 *   `advisoryOnly: true`, `hardBlock: false` on every result.
 * - Note on sensor format direction: at the SAME focal length a smaller CoC (smaller
 *   format) gives a larger hyperfocal distance and therefore SHALLOWER depth of field by
 *   formula; the familiar "small format = deeper" holds at equivalent framing, where the
 *   smaller format uses a proportionally shorter focal length.
 * - Date: 2026-12-30
 */

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

function positive(v) {
  const n = toFiniteNumber(v)
  return n !== null && n > 0 ? n : null
}

export function sanitizeDepthOfFieldParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export const DOF_PRIORS = Object.freeze({
  sourceTier: 'prior',
  advisoryOnly: true,
  hardBlock: false,
  cocDivisor: 1500,
  shallowApertureBand: Object.freeze([1.4, 2.8]),
  deepApertureBand: Object.freeze([8, 16]),
  claimedToleranceM: 0.02,
  claimedToleranceRatio: 0.02,
  breathingMildPercent: 1,
  breathingNoticeablePercent: 3,
  uniformBlurRangeRatio: 0.1,
  focusPlaneBlurMaxPx: 1.5,
})

export const SENSOR_FORMATS = Object.freeze([
  Object.freeze({ id: 'full_frame', nameZh: '全画幅', nameEn: 'Full Frame', diagonalMm: 43.27, cocMm: 0.029 }),
  Object.freeze({ id: 'super35', nameZh: 'Super 35', nameEn: 'Super 35', diagonalMm: 31.1, cocMm: 0.021 }),
  Object.freeze({ id: 'm43', nameZh: 'M43', nameEn: 'Micro Four Thirds', diagonalMm: 21.64, cocMm: 0.015 }),
])

export const DOF_VARIABLE_ROLES = Object.freeze([
  Object.freeze({
    id: 'aperture',
    nameZh: '光圈',
    effectZh: 'N 越小（光圈越大）景深越浅；f/1.4–2.8 为浅景深档，f/8–16 为深焦档。',
  }),
  Object.freeze({
    id: 'focusDistance',
    nameZh: '对焦距离',
    effectZh: '对焦越近景深越浅，且近限/远限不对称：远侧景深大于近侧。',
  }),
  Object.freeze({
    id: 'focalLength',
    nameZh: '焦段',
    effectZh: '焦段越长景深越浅、透视压缩越强；广角配合超焦对焦是深焦的标准做法。',
  }),
  Object.freeze({
    id: 'sensorFormat',
    nameZh: '画幅',
    effectZh: 'CoC 决定清晰判定标准；同焦段小 CoC 公式上更浅，等效构图下小画幅用更短焦段故景深更深。',
  }),
])

export function lookupSensorFormat(id) {
  const key = sanitizeDepthOfFieldParam(id, 40).toLowerCase()
  return SENSOR_FORMATS.find((s) => s.id === key) || null
}

export function computeCircleOfConfusionMm(diagonalMm) {
  const diag = positive(diagonalMm)
  if (diag === null) return null
  return diag / DOF_PRIORS.cocDivisor
}

export function computeHyperfocalMm(input) {
  if (!isPlainObject(input)) return null
  const focalMm = positive(input.focalMm)
  const aperture = positive(input.aperture)
  const cocMm = positive(input.cocMm)
  if (focalMm === null || aperture === null || cocMm === null) return null
  return (focalMm * focalMm) / (aperture * cocMm) + focalMm
}

function resolveCocMm(input) {
  const explicit = positive(input.cocMm)
  if (explicit !== null) return explicit
  const fmt = typeof input.sensorFormat === 'string'
    ? lookupSensorFormat(input.sensorFormat)
    : isPlainObject(input.sensorFormat)
      ? lookupSensorFormat(input.sensorFormat.id)
      : null
  return fmt ? fmt.cocMm : null
}

export function computeDepthOfField(input) {
  if (!isPlainObject(input)) return null
  const focalMm = positive(input.focalMm)
  const aperture = positive(input.aperture)
  const focusDistanceM = positive(input.focusDistanceM)
  const cocMm = resolveCocMm(input)
  if (focalMm === null || aperture === null || focusDistanceM === null || cocMm === null) return null
  const hyperfocalMm = computeHyperfocalMm({ focalMm, aperture, cocMm })
  const dMm = focusDistanceM * 1000
  const nearMm = (hyperfocalMm * dMm) / (hyperfocalMm + dMm)
  const farMm = dMm >= hyperfocalMm ? Infinity : (hyperfocalMm * dMm) / (hyperfocalMm - dMm)
  const nearM = nearMm / 1000
  const farM = farMm === Infinity ? Infinity : farMm / 1000
  return {
    focalMm,
    aperture,
    focusDistanceM,
    cocMm,
    hyperfocalM: hyperfocalMm / 1000,
    nearM,
    farM,
    totalM: farM === Infinity ? Infinity : farM - nearM,
    frontM: focusDistanceM - nearM,
    backM: farM === Infinity ? Infinity : farM - focusDistanceM,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function checkSubjectCoverage(computed, subjectNearM, subjectFarM) {
  const near = positive(subjectNearM)
  const far = positive(subjectFarM)
  if (!isPlainObject(computed) || typeof computed.nearM !== 'number' || typeof computed.farM !== 'number') {
    return { covered: false, reason: 'no_computed_depth_of_field', nearMarginM: null, farMarginM: null, advisoryOnly: true, hardBlock: false }
  }
  if (near === null || far === null || far < near) {
    return { covered: false, reason: 'invalid_subject_range', nearMarginM: null, farMarginM: null, advisoryOnly: true, hardBlock: false }
  }
  const nearMarginM = near - computed.nearM
  const farMarginM = computed.farM === Infinity ? Infinity : computed.farM - far
  return {
    covered: nearMarginM >= 0 && farMarginM >= 0,
    reason: nearMarginM >= 0 && farMarginM >= 0 ? 'within_depth_of_field' : 'subject_outside_depth_of_field',
    nearMarginM,
    farMarginM,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function classifyDepthRegime(input) {
  const aperture = isPlainObject(input) ? positive(input.aperture) : null
  if (aperture === null) {
    return { regime: 'unknown', aperture: null, adviceZh: '缺少有效光圈值，无法判定景深档位。', advisoryOnly: true, hardBlock: false }
  }
  const [shallowLo, shallowHi] = DOF_PRIORS.shallowApertureBand
  const [deepLo, deepHi] = DOF_PRIORS.deepApertureBand
  if (aperture >= shallowLo && aperture <= shallowHi) {
    return { regime: 'shallow', aperture, adviceZh: '浅景深档 f/1.4–2.8：主体分离强，焦点精度与呼吸效应需登记。', advisoryOnly: true, hardBlock: false }
  }
  if (aperture >= deepLo && aperture <= deepHi) {
    return { regime: 'deep', aperture, adviceZh: '深焦档 f/8–16：配合广角与超焦对焦可让近限至无穷清晰。', advisoryOnly: true, hardBlock: false }
  }
  if (aperture > deepHi) {
    return { regime: 'deep', aperture, adviceZh: '光圈小于 f/16：景深更深但衍射软化上升（prior 提示）。', advisoryOnly: true, hardBlock: false }
  }
  return { regime: 'transitional', aperture, adviceZh: '过渡档：景深适中，按主体覆盖校验决定是否调整光圈/距离。', advisoryOnly: true, hardBlock: false }
}

export function recommendHyperfocalSetup(input) {
  if (!isPlainObject(input)) return null
  const focalMm = positive(input.focalMm)
  const aperture = positive(input.aperture)
  const cocMm = resolveCocMm(input)
  if (focalMm === null || aperture === null || cocMm === null) return null
  const hyperfocalM = computeHyperfocalMm({ focalMm, aperture, cocMm }) / 1000
  return {
    focalMm,
    aperture,
    cocMm,
    hyperfocalM,
    focusAtM: hyperfocalM,
    nearM: hyperfocalM / 2,
    farM: Infinity,
    adviceZh: '对焦于超焦距 H：近限 H/2、远限无穷；深焦宜广角 + f/8–16。',
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function registerFocusBreathing(input) {
  const src = isPlainObject(input) ? input : {}
  const lensId = sanitizeDepthOfFieldParam(src.lensId ?? '', 80) || 'unknown_lens'
  const breathingPercent = toFiniteNumber(src.breathingPercent)
  const focusFromM = positive(src.focusFromM)
  const focusToM = positive(src.focusToM)
  let severity = 'unknown'
  let compensationZh = '缺少呼吸量测值：登记待测，对焦行程中预留构图余量。'
  if (breathingPercent !== null && breathingPercent >= 0) {
    if (breathingPercent < DOF_PRIORS.breathingMildPercent) {
      severity = 'negligible'
      compensationZh = '呼吸可忽略：无需裁切补偿。'
    } else if (breathingPercent <= DOF_PRIORS.breathingNoticeablePercent) {
      severity = 'mild'
      compensationZh = '轻微呼吸：预留约呼吸量百分比的构图余量，或后期轻微缩放对齐。'
    } else {
      severity = 'noticeable'
      compensationZh = '呼吸明显：登记裁切/重构图补偿，拉焦镜头慎用或改用呼吸抑制镜头。'
    }
  }
  return {
    lensId,
    breathingPercent: breathingPercent !== null && breathingPercent >= 0 ? breathingPercent : null,
    focusFromM,
    focusToM,
    severity,
    compensationZh,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function assessBokehGradient(samples) {
  const invalid = (warnings) => ({
    status: 'invalid',
    monotonic: false,
    uniformBlurSuspected: false,
    focusPlaneBlurPx: null,
    maxBlurPx: null,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  })
  if (!Array.isArray(samples) || samples.length < 3) {
    return invalid(['虚化梯度采样不足：至少 3 个离焦采样点。'])
  }
  const pts = []
  for (const s of samples) {
    if (!isPlainObject(s)) return invalid(['虚化梯度采样含非法项。'])
    const offset = toFiniteNumber(s.offsetFromFocusM)
    const blur = toFiniteNumber(s.blurPx)
    if (offset === null || blur === null || blur < 0) return invalid(['虚化梯度采样数值非法。'])
    pts.push({ absOffset: Math.abs(offset), blurPx: blur })
  }
  pts.sort((a, b) => a.absOffset - b.absOffset)
  const blurs = pts.map((p) => p.blurPx)
  const maxBlurPx = Math.max(...blurs)
  const minBlurPx = Math.min(...blurs)
  const focusPlaneBlurPx = pts[0].blurPx
  let monotonic = true
  for (let i = 1; i < pts.length; i += 1) {
    if (pts[i].blurPx < pts[i - 1].blurPx - 1e-9) monotonic = false
  }
  const warnings = []
  const uniformBlurSuspected =
    maxBlurPx > DOF_PRIORS.focusPlaneBlurMaxPx &&
    maxBlurPx - minBlurPx <= maxBlurPx * DOF_PRIORS.uniformBlurRangeRatio
  if (uniformBlurSuspected) {
    warnings.push('疑似全屏均匀糊：各离焦距离 blur 近似常数，不符合虚化梯度，生成镜验收不通过（advisory）。')
  }
  if (!monotonic) {
    warnings.push('虚化梯度非单调：blur 未随离焦距离增大而增大。')
  }
  if (focusPlaneBlurPx > DOF_PRIORS.focusPlaneBlurMaxPx) {
    warnings.push('焦平面附近 blur 过大：主体应接近清晰。')
  }
  return {
    status: warnings.length ? 'warning' : 'ok',
    monotonic,
    uniformBlurSuspected,
    focusPlaneBlurPx,
    maxBlurPx,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function validateDepthOfField(input) {
  const base = {
    warnings: [],
    errors: [],
    computed: null,
    subjectCoverage: null,
    regime: null,
    bokehGradient: null,
    breathing: null,
    advisoryOnly: true,
    hardBlock: false,
  }
  if (!isPlainObject(input) || Object.keys(input).length === 0) {
    return { ...base, status: 'not_evaluated' }
  }
  const computed = computeDepthOfField(input)
  if (computed === null) {
    return { ...base, status: 'invalid', errors: ['焦段/光圈/对焦距离/画幅 CoC 缺失或非法，无法计算景深。'] }
  }
  const warnings = []
  const regime = classifyDepthRegime(input)

  const claimedNearM = positive(input.claimedNearM)
  const claimedFarM = positive(input.claimedFarM)
  const tol = (expected) => Math.max(DOF_PRIORS.claimedToleranceM, Math.abs(expected) * DOF_PRIORS.claimedToleranceRatio)
  if (claimedNearM !== null && Math.abs(claimedNearM - computed.nearM) > tol(computed.nearM)) {
    warnings.push(`声称近限 ${claimedNearM}m 与公式值 ${computed.nearM.toFixed(3)}m 不符（advisory）。`)
  }
  if (claimedFarM !== null && computed.farM !== Infinity && Math.abs(claimedFarM - computed.farM) > tol(computed.farM)) {
    warnings.push(`声称远限 ${claimedFarM}m 与公式值 ${computed.farM.toFixed(3)}m 不符（advisory）。`)
  }

  let subjectCoverage = null
  if (input.subjectNearM !== undefined || input.subjectFarM !== undefined) {
    subjectCoverage = checkSubjectCoverage(computed, input.subjectNearM, input.subjectFarM)
    if (!subjectCoverage.covered) {
      warnings.push('主体深度区间未被景深完全覆盖（advisory）：考虑收光圈、拉远距离或缩短焦段。')
    }
  }

  let bokehGradient = null
  if (input.bokehSamples !== undefined) {
    bokehGradient = assessBokehGradient(input.bokehSamples)
    warnings.push(...bokehGradient.warnings)
  }

  let breathing = null
  if (input.breathingPercent !== undefined || input.lensId !== undefined) {
    breathing = registerFocusBreathing(input)
    if (breathing.severity === 'noticeable') {
      warnings.push('呼吸效应明显：已登记，需裁切/重构图补偿（advisory）。')
    }
  }

  return {
    ...base,
    status: warnings.length ? 'warning' : 'ok',
    warnings,
    computed,
    subjectCoverage,
    regime,
    bokehGradient,
    breathing,
  }
}

export function buildDepthOfFieldSnapshot(input) {
  const example = computeDepthOfField({
    focalMm: 85,
    aperture: 2.8,
    focusDistanceM: 3.05,
    sensorFormat: 'full_frame',
  })
  return {
    version: '3.0.140',
    sensorFormatCount: SENSOR_FORMATS.length,
    variableCount: DOF_VARIABLE_ROLES.length,
    example85: example
      ? { nearM: example.nearM, farM: example.farM, totalM: example.totalM }
      : null,
    evaluation: validateDepthOfField(input),
    advisoryOnly: true,
    hardBlock: false,
  }
}
