/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public Ground-Truth Ambient Occlusion (GTAO) horizon-slice
 *   sampling (world radius ~1.5 m, 2-4 slices, 4-6 steps per side), thickness heuristic
 *   (~0.35 m), intensity power curve (pow(ao, intensityPow)), multi-bounce albedo
 *   compensation, half-resolution bilateral upsampling, and temporal blend (~0.85).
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

export const GTAO_DEFAULTS = Object.freeze({
  radiusM: 1.5,
  radiusBandM: Object.freeze([0.5, 4.0]),
  sliceCountBand: Object.freeze([2, 4]),
  sliceCountDefault: 3,
  stepsPerSideBand: Object.freeze([4, 6]),
  stepsPerSideDefault: 5,
  thicknessM: 0.35,
  thicknessBandM: Object.freeze([0.1, 1.0]),
  intensityPowBand: Object.freeze([0.5, 2.5]),
  intensityPowDefault: 1.0,
  multiBounceEnabled: true,
  halfResEnabled: true,
  bilateralUpsample: true,
  temporalBlendWeight: 0.85,
  temporalBlendBand: Object.freeze([0.7, 0.95]),
  sourceTier: 'prior',
})

export function applyGtaoIntensityPow(ao, intensityPow = GTAO_DEFAULTS.intensityPowDefault) {
  const a = toFiniteNumber(ao)
  const p = toFiniteNumber(intensityPow)
  if (a === null || p === null || p <= 0) return null
  const clamped = Math.max(0, Math.min(1, a))
  return Number(Math.pow(clamped, p).toFixed(6))
}

export function sanitizeGtaoParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const radiusM = toFiniteNumber(input.radiusM)
  const sliceCount = toFiniteNumber(input.sliceCount)
  const stepsPerSide = toFiniteNumber(input.stepsPerSide)
  const thicknessM = toFiniteNumber(input.thicknessM)
  const intensityPow = toFiniteNumber(input.intensityPow)
  const temporalBlendWeight = toFiniteNumber(input.temporalBlendWeight)

  const multiBounceEnabled =
    typeof input.multiBounceEnabled === 'boolean' ? input.multiBounceEnabled : null
  const halfResEnabled =
    typeof input.halfResEnabled === 'boolean' ? input.halfResEnabled : null
  const bilateralUpsample =
    typeof input.bilateralUpsample === 'boolean' ? input.bilateralUpsample : null

  return {
    declaredIntent,
    radiusM: radiusM !== null ? Math.max(0, radiusM) : null,
    sliceCount: sliceCount !== null ? Math.max(0, Math.round(sliceCount)) : null,
    stepsPerSide: stepsPerSide !== null ? Math.max(0, Math.round(stepsPerSide)) : null,
    thicknessM: thicknessM !== null ? Math.max(0, thicknessM) : null,
    intensityPow: intensityPow !== null ? Math.max(0, intensityPow) : null,
    multiBounceEnabled,
    halfResEnabled,
    bilateralUpsample,
    temporalBlendWeight:
      temporalBlendWeight !== null ? Math.max(0, Math.min(1, temporalBlendWeight)) : null,
  }
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateGtaoAmbientOcclusion(spec = {}, opts = {}) {
  const p = sanitizeGtaoParam(spec)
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

  // 1. Radius, sliceCount [2,4] & stepsPerSide [4,6]
  if (p.radiusM !== null || p.sliceCount !== null || p.stepsPerSide !== null) {
    evaluatedCount += 1
    if (
      p.radiusM !== null &&
      (p.radiusM < GTAO_DEFAULTS.radiusBandM[0] || p.radiusM > GTAO_DEFAULTS.radiusBandM[1])
    ) {
      addWarning(
        'GTAO_RADIUS_OUT_OF_BAND',
        `GTAO 采样半径 (${p.radiusM}m) 超出建议带 [${GTAO_DEFAULTS.radiusBandM[0]}, ${GTAO_DEFAULTS.radiusBandM[1]}]m`,
        { radiusM: p.radiusM, band: GTAO_DEFAULTS.radiusBandM }
      )
    }
    if (
      p.sliceCount !== null &&
      (p.sliceCount < GTAO_DEFAULTS.sliceCountBand[0] || p.sliceCount > GTAO_DEFAULTS.sliceCountBand[1])
    ) {
      addWarning(
        'GTAO_SLICES_OUT_OF_BAND',
        `GTAO 切片数 (${p.sliceCount}) 超出建议带 [${GTAO_DEFAULTS.sliceCountBand[0]}, ${GTAO_DEFAULTS.sliceCountBand[1]}]`,
        { sliceCount: p.sliceCount, band: GTAO_DEFAULTS.sliceCountBand }
      )
    }
    if (
      p.stepsPerSide !== null &&
      (p.stepsPerSide < GTAO_DEFAULTS.stepsPerSideBand[0] || p.stepsPerSide > GTAO_DEFAULTS.stepsPerSideBand[1])
    ) {
      addWarning(
        'GTAO_STEPS_OUT_OF_BAND',
        `GTAO 每侧步数 (${p.stepsPerSide}) 超出建议带 [${GTAO_DEFAULTS.stepsPerSideBand[0]}, ${GTAO_DEFAULTS.stepsPerSideBand[1]}]`,
        { stepsPerSide: p.stepsPerSide, band: GTAO_DEFAULTS.stepsPerSideBand }
      )
    }
  }

  // 2. Thickness heuristic (~0.35m)
  if (p.thicknessM !== null) {
    evaluatedCount += 1
    if (
      p.thicknessM < GTAO_DEFAULTS.thicknessBandM[0] ||
      p.thicknessM > GTAO_DEFAULTS.thicknessBandM[1]
    ) {
      addWarning(
        'GTAO_THICKNESS_OUT_OF_BAND',
        `GTAO 厚度启发值 (${p.thicknessM}m) 超出建议带 [${GTAO_DEFAULTS.thicknessBandM[0]}, ${GTAO_DEFAULTS.thicknessBandM[1]}]m`,
        { thicknessM: p.thicknessM, band: GTAO_DEFAULTS.thicknessBandM }
      )
    }
  }

  // 3. Intensity power curve
  if (p.intensityPow !== null) {
    evaluatedCount += 1
    if (
      p.intensityPow < GTAO_DEFAULTS.intensityPowBand[0] ||
      p.intensityPow > GTAO_DEFAULTS.intensityPowBand[1]
    ) {
      addWarning(
        'GTAO_POW_OUT_OF_BAND',
        `GTAO intensityPow (${p.intensityPow}) 超出建议带 [${GTAO_DEFAULTS.intensityPowBand[0]}, ${GTAO_DEFAULTS.intensityPowBand[1]}]（过高易压黑暗部）`,
        { intensityPow: p.intensityPow, band: GTAO_DEFAULTS.intensityPowBand }
      )
    }
  }

  // 4. Multi-bounce & half-res bilateral upsample
  if (p.multiBounceEnabled !== null || p.halfResEnabled !== null || p.bilateralUpsample !== null) {
    evaluatedCount += 1
    if (p.multiBounceEnabled === false) {
      addWarning(
        'GTAO_MULTIBOUNCE_DISABLED',
        '未启用 multi-bounce 反照率补偿，高反照率暗角易出现死黑',
        { multiBounceEnabled: false }
      )
    }
    if (p.halfResEnabled === true && p.bilateralUpsample === false) {
      addWarning(
        'GTAO_BILATERAL_UPSAMPLE_DISABLED',
        '半分辨率 GTAO 未启用双边滤波上采样，边缘易出现光晕渗漏',
        { halfResEnabled: true, bilateralUpsample: false }
      )
    }
  }

  // 5. Temporal blend weight (~0.85)
  if (p.temporalBlendWeight !== null) {
    evaluatedCount += 1
    if (
      p.temporalBlendWeight < GTAO_DEFAULTS.temporalBlendBand[0] ||
      p.temporalBlendWeight > GTAO_DEFAULTS.temporalBlendBand[1]
    ) {
      addWarning(
        'GTAO_TEMPORAL_BLEND_OUT_OF_BAND',
        `GTAO 时间混合权重 (${p.temporalBlendWeight}) 超出建议带 [${GTAO_DEFAULTS.temporalBlendBand[0]}, ${GTAO_DEFAULTS.temporalBlendBand[1]}]`,
        { temporalBlendWeight: p.temporalBlendWeight, band: GTAO_DEFAULTS.temporalBlendBand }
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
    sourceTier: GTAO_DEFAULTS.sourceTier,
    evaluatedCount,
    exempted: exemptions.length > 0,
    warnings,
    exemptions,
    sanitized: p,
  }
}

export function buildGtaoSnapshot(spec = {}, opts = {}) {
  const validation = validateGtaoAmbientOcclusion(spec, opts)
  const pow = validation.sanitized.intensityPow ?? GTAO_DEFAULTS.intensityPowDefault
  return {
    version: '3.0.177',
    defaults: GTAO_DEFAULTS,
    samplePowAt05: applyGtaoIntensityPow(0.5, pow),
    validation,
  }
}
