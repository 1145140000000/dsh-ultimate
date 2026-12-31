/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public 3D LUT color grading (33^3 = 35937 entries, trilinear
 *   interpolation), normalized intensity blend [0, 1], skin-tone hue vector protection
 *   (10-45 deg with hue-shift tolerance), black/white point & contrast S-curve bounds,
 *   and color-pipeline space placement verification (log vs. display space matching).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate. Zero copied repository
 *   code, zero assets, zero character names, and zero network calls. Heuristic bands are explicitly
 *   marked `sourceTier: 'prior'`.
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

function cleanText(v, maxLen = 160) {
  if (typeof v !== 'string') return ''
  return v.replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, maxLen)
}

export const COLOR_GRADE_LUT_DEFAULTS = Object.freeze({
  lutSize: 33,
  allowedLutSizes: Object.freeze([17, 33, 65]),
  interpolation: 'trilinear',
  intensityBand: Object.freeze([0, 1]),
  skinToneHueBandDeg: Object.freeze([10, 45]),
  skinToneHueShiftMaxDeg: 6.0,
  blackPointBand: Object.freeze({ min: -0.05, max: 0.1, default: 0.0 }),
  whitePointBand: Object.freeze({ min: 0.85, max: 1.15, default: 1.0 }),
  contrastCurveBand: Object.freeze({ min: 0.7, max: 1.6, default: 1.0 }),
  validSpaces: Object.freeze(['log', 'display']),
  sourceTier: 'prior',
})

export function sampleLutEntryCount(lutSize = COLOR_GRADE_LUT_DEFAULTS.lutSize) {
  const s = toFiniteNumber(lutSize)
  if (s === null || s < 2) return null
  const n = Math.round(s)
  return n * n * n
}

export function blendLutOutput(originalRgb, gradedRgb, intensity) {
  if (!Array.isArray(originalRgb) || !Array.isArray(gradedRgb)) return null
  if (originalRgb.length !== 3 || gradedRgb.length !== 3) return null
  const wRaw = toFiniteNumber(intensity)
  if (wRaw === null) return null
  const w = Math.max(0, Math.min(1, wRaw))
  const out = []
  for (let i = 0; i < 3; i += 1) {
    const a = toFiniteNumber(originalRgb[i])
    const b = toFiniteNumber(gradedRgb[i])
    if (a === null || b === null) return null
    out.push(Number((a + (b - a) * w).toFixed(6)))
  }
  return out
}

export function sanitizeColorGradeLutParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const lutSize = toFiniteNumber(input.lutSize)
  const interpolation =
    typeof input.interpolation === 'string' && input.interpolation.trim()
      ? cleanText(input.interpolation, 24).toLowerCase()
      : null
  const intensity = toFiniteNumber(input.intensity)
  const skinToneProtectionEnabled =
    typeof input.skinToneProtectionEnabled === 'boolean' ? input.skinToneProtectionEnabled : null
  const skinToneHueShiftDeg = toFiniteNumber(input.skinToneHueShiftDeg)
  const blackPoint = toFiniteNumber(input.blackPoint)
  const whitePoint = toFiniteNumber(input.whitePoint)
  const contrastCurve = toFiniteNumber(input.contrastCurve)
  const lutSpace =
    typeof input.lutSpace === 'string' && input.lutSpace.trim()
      ? cleanText(input.lutSpace, 24).toLowerCase()
      : null
  const inputSpace =
    typeof input.inputSpace === 'string' && input.inputSpace.trim()
      ? cleanText(input.inputSpace, 24).toLowerCase()
      : null

  return {
    declaredIntent,
    lutSize: lutSize !== null ? Math.max(0, Math.round(lutSize)) : null,
    interpolation,
    intensityRaw: intensity,
    intensity: intensity !== null ? Math.max(0, Math.min(1, intensity)) : null,
    skinToneProtectionEnabled,
    skinToneHueShiftDeg: skinToneHueShiftDeg !== null ? Math.abs(skinToneHueShiftDeg) : null,
    blackPoint,
    whitePoint,
    contrastCurve: contrastCurve !== null ? Math.max(0, contrastCurve) : null,
    lutSpace,
    inputSpace,
  }
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateColorGradeLut(spec = {}, opts = {}) {
  const p = sanitizeColorGradeLutParam(spec)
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

  // 1. LUT size (17/33/65, recommended 33) & trilinear interpolation
  if (p.lutSize !== null || p.interpolation !== null) {
    evaluatedCount += 1
    if (p.lutSize !== null && !COLOR_GRADE_LUT_DEFAULTS.allowedLutSizes.includes(p.lutSize)) {
      addWarning(
        'LUT_SIZE_NONSTANDARD',
        `3D LUT 尺寸 (${p.lutSize}^3) 非标准尺寸（推荐 33，允许 17/33/65）`,
        { lutSize: p.lutSize, allowed: COLOR_GRADE_LUT_DEFAULTS.allowedLutSizes }
      )
    }
    if (p.interpolation !== null && p.interpolation !== COLOR_GRADE_LUT_DEFAULTS.interpolation) {
      addWarning(
        'LUT_INTERPOLATION_NONTRILINEAR',
        `3D LUT 插值方式 (${p.interpolation}) 非推荐三线性插值 (trilinear)`,
        { interpolation: p.interpolation, recommended: COLOR_GRADE_LUT_DEFAULTS.interpolation }
      )
    }
  }

  // 2. Intensity blend [0, 1]
  if (p.intensityRaw !== null) {
    evaluatedCount += 1
    if (p.intensityRaw < 0 || p.intensityRaw > 1) {
      addWarning(
        'LUT_INTENSITY_OUT_OF_BAND',
        `LUT 强度混合 (${p.intensityRaw}) 超出 [0, 1] 范围`,
        { intensityRaw: p.intensityRaw, clamped: p.intensity }
      )
    }
  }

  // 3. Skin-tone hue vector protection
  if (p.skinToneProtectionEnabled !== null || p.skinToneHueShiftDeg !== null) {
    evaluatedCount += 1
    if (p.skinToneProtectionEnabled === false) {
      addWarning(
        'SKIN_TONE_PROTECTION_DISABLED',
        '未启用肤色色相矢量保护（10°–45°），调色易导致肤色偏绿或偏品红',
        { skinToneProtectionEnabled: false }
      )
    }
    if (
      p.skinToneHueShiftDeg !== null &&
      p.skinToneHueShiftDeg > COLOR_GRADE_LUT_DEFAULTS.skinToneHueShiftMaxDeg
    ) {
      addWarning(
        'SKIN_TONE_HUE_SHIFT_HIGH',
        `肤色色相偏移 (${p.skinToneHueShiftDeg}°) 超出保护容差 (${COLOR_GRADE_LUT_DEFAULTS.skinToneHueShiftMaxDeg}°)`,
        {
          skinToneHueShiftDeg: p.skinToneHueShiftDeg,
          maxDeg: COLOR_GRADE_LUT_DEFAULTS.skinToneHueShiftMaxDeg,
        }
      )
    }
  }

  // 4. Black/white point & contrast S-curve
  if (p.blackPoint !== null || p.whitePoint !== null || p.contrastCurve !== null) {
    evaluatedCount += 1
    if (
      p.blackPoint !== null &&
      (p.blackPoint < COLOR_GRADE_LUT_DEFAULTS.blackPointBand.min ||
        p.blackPoint > COLOR_GRADE_LUT_DEFAULTS.blackPointBand.max)
    ) {
      addWarning(
        'BLACK_POINT_OUT_OF_BAND',
        `黑点偏移 (${p.blackPoint}) 超出建议带 [${COLOR_GRADE_LUT_DEFAULTS.blackPointBand.min}, ${COLOR_GRADE_LUT_DEFAULTS.blackPointBand.max}]`,
        { blackPoint: p.blackPoint }
      )
    }
    if (
      p.whitePoint !== null &&
      (p.whitePoint < COLOR_GRADE_LUT_DEFAULTS.whitePointBand.min ||
        p.whitePoint > COLOR_GRADE_LUT_DEFAULTS.whitePointBand.max)
    ) {
      addWarning(
        'WHITE_POINT_OUT_OF_BAND',
        `白点偏移 (${p.whitePoint}) 超出建议带 [${COLOR_GRADE_LUT_DEFAULTS.whitePointBand.min}, ${COLOR_GRADE_LUT_DEFAULTS.whitePointBand.max}]`,
        { whitePoint: p.whitePoint }
      )
    }
    if (p.blackPoint !== null && p.whitePoint !== null && p.whitePoint <= p.blackPoint) {
      addWarning(
        'BLACK_WHITE_INVERTED',
        `白点 (${p.whitePoint}) 必须大于黑点 (${p.blackPoint})`,
        { blackPoint: p.blackPoint, whitePoint: p.whitePoint }
      )
    }
    if (
      p.contrastCurve !== null &&
      (p.contrastCurve < COLOR_GRADE_LUT_DEFAULTS.contrastCurveBand.min ||
        p.contrastCurve > COLOR_GRADE_LUT_DEFAULTS.contrastCurveBand.max)
    ) {
      addWarning(
        'CONTRAST_CURVE_OUT_OF_BAND',
        `对比 S 曲线系数 (${p.contrastCurve}) 超出建议带 [${COLOR_GRADE_LUT_DEFAULTS.contrastCurveBand.min}, ${COLOR_GRADE_LUT_DEFAULTS.contrastCurveBand.max}]`,
        { contrastCurve: p.contrastCurve }
      )
    }
  }

  // 5. Color-pipeline space placement (log vs display)
  if (p.lutSpace !== null || p.inputSpace !== null) {
    evaluatedCount += 1
    if (p.lutSpace !== null && p.inputSpace !== null && p.lutSpace !== p.inputSpace) {
      addWarning(
        'LUT_SPACE_MISMATCH',
        `LUT 期望色彩空间 (${p.lutSpace}) 与管线输入空间 (${p.inputSpace}) 不匹配，存在错置或双重套用风险`,
        { lutSpace: p.lutSpace, inputSpace: p.inputSpace }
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
    sourceTier: COLOR_GRADE_LUT_DEFAULTS.sourceTier,
    evaluatedCount,
    exempted: exemptions.length > 0,
    warnings,
    exemptions,
    sanitized: p,
  }
}

export function buildColorGradeLutSnapshot(spec = {}, opts = {}) {
  const validation = validateColorGradeLut(spec, opts)
  const size = validation.sanitized.lutSize ?? COLOR_GRADE_LUT_DEFAULTS.lutSize
  return {
    version: '3.0.176',
    defaults: COLOR_GRADE_LUT_DEFAULTS,
    entryCount: sampleLutEntryCount(size),
    validation,
  }
}
