/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public physically-based Bloom glow extraction using soft-threshold
 *   knee curves, 13-tap bilinear downsample pyramid chains (4-8 mip levels), energy-conserving
 *   lerp compositing, intensity/radius bands, and lens-dirt blending caps.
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

export const BLOOM_GLOW_DEFAULTS = Object.freeze({
  thresholdBand: Object.freeze({ min: 0.7, max: 3.0, default: 1.0 }),
  kneeBand: Object.freeze({ min: 0.05, max: 1.0, default: 0.5 }),
  mipLevelsBand: Object.freeze([4, 8]),
  mipLevelsDefault: 6,
  downsampleTapCount: 13,
  energyConserving: true,
  intensityBand: Object.freeze({ min: 0.01, max: 0.35, default: 0.08 }),
  radiusBand: Object.freeze({ min: 0.2, max: 1.0, default: 0.65 }),
  maxLensDirtIntensity: 0.5,
  sourceTier: 'prior',
})

export function evaluateBloomSoftThreshold(luminance, threshold = 1.0, knee = 0.5) {
  const lum = toFiniteNumber(luminance)
  const th = toFiniteNumber(threshold)
  const k = toFiniteNumber(knee)
  if (lum === null || th === null || k === null || lum < 0 || th < 0 || k < 0) return null
  const kneeHalf = th * k
  let soft = lum - th + kneeHalf
  soft = Math.max(0, Math.min(2 * kneeHalf, soft))
  const contribSoft = kneeHalf > 0 ? (soft * soft) / (4 * kneeHalf + 1e-6) : 0
  const contribHard = Math.max(lum - th, 0)
  return Number(Math.max(contribSoft, contribHard).toFixed(6))
}

export function sanitizeBloomGlowParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const threshold = toFiniteNumber(input.threshold)
  const knee = toFiniteNumber(input.knee)
  const mipLevels = toFiniteNumber(input.mipLevels)
  const downsampleTapCount = toFiniteNumber(input.downsampleTapCount)
  const intensity = toFiniteNumber(input.intensity)
  const radius = toFiniteNumber(input.radius)
  const lensDirtIntensity = toFiniteNumber(input.lensDirtIntensity)

  const energyConserving =
    typeof input.energyConserving === 'boolean' ? input.energyConserving : null

  return {
    declaredIntent,
    threshold: threshold !== null ? Math.max(0, threshold) : null,
    knee: knee !== null ? Math.max(0, Math.min(2, knee)) : null,
    mipLevels: mipLevels !== null ? Math.max(0, Math.round(mipLevels)) : null,
    downsampleTapCount:
      downsampleTapCount !== null ? Math.max(0, Math.round(downsampleTapCount)) : null,
    energyConserving,
    intensity: intensity !== null ? Math.max(0, intensity) : null,
    radius: radius !== null ? Math.max(0, radius) : null,
    lensDirtIntensity: lensDirtIntensity !== null ? Math.max(0, lensDirtIntensity) : null,
  }
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateBloomGlowThreshold(spec = {}, opts = {}) {
  const p = sanitizeBloomGlowParam(spec)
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

  // 1. Threshold & soft knee curve
  if (p.threshold !== null || p.knee !== null) {
    evaluatedCount += 1
    if (
      p.threshold !== null &&
      (p.threshold < BLOOM_GLOW_DEFAULTS.thresholdBand.min ||
        p.threshold > BLOOM_GLOW_DEFAULTS.thresholdBand.max)
    ) {
      addWarning(
        'BLOOM_THRESHOLD_OUT_OF_BAND',
        `Bloom 阈值 (${p.threshold}) 超出建议带 [${BLOOM_GLOW_DEFAULTS.thresholdBand.min}, ${BLOOM_GLOW_DEFAULTS.thresholdBand.max}]`,
        { threshold: p.threshold, band: [BLOOM_GLOW_DEFAULTS.thresholdBand.min, BLOOM_GLOW_DEFAULTS.thresholdBand.max] }
      )
    }
    if (p.knee !== null) {
      if (p.knee <= 0) {
        addWarning(
          'BLOOM_KNEE_HARD_CUT',
          'Bloom soft-threshold knee 为 0，亮部硬切边易产生闪烁',
          { knee: p.knee }
        )
      } else if (p.knee < BLOOM_GLOW_DEFAULTS.kneeBand.min || p.knee > BLOOM_GLOW_DEFAULTS.kneeBand.max) {
        addWarning(
          'BLOOM_KNEE_OUT_OF_BAND',
          `Bloom knee (${p.knee}) 超出建议带 [${BLOOM_GLOW_DEFAULTS.kneeBand.min}, ${BLOOM_GLOW_DEFAULTS.kneeBand.max}]`,
          { knee: p.knee, band: [BLOOM_GLOW_DEFAULTS.kneeBand.min, BLOOM_GLOW_DEFAULTS.kneeBand.max] }
        )
      }
    }
  }

  // 2. Downsample pyramid mip levels & 13-tap filter
  if (p.mipLevels !== null || p.downsampleTapCount !== null) {
    evaluatedCount += 1
    if (
      p.mipLevels !== null &&
      (p.mipLevels < BLOOM_GLOW_DEFAULTS.mipLevelsBand[0] || p.mipLevels > BLOOM_GLOW_DEFAULTS.mipLevelsBand[1])
    ) {
      addWarning(
        'BLOOM_MIP_LEVELS_OUT_OF_BAND',
        `Bloom 降采样金字塔层数 (${p.mipLevels}) 超出建议带 [${BLOOM_GLOW_DEFAULTS.mipLevelsBand[0]}, ${BLOOM_GLOW_DEFAULTS.mipLevelsBand[1]}]`,
        { mipLevels: p.mipLevels, band: BLOOM_GLOW_DEFAULTS.mipLevelsBand }
      )
    }
    if (
      p.downsampleTapCount !== null &&
      p.downsampleTapCount !== BLOOM_GLOW_DEFAULTS.downsampleTapCount
    ) {
      addWarning(
        'BLOOM_TAP_COUNT_NONSTANDARD',
        `Bloom 下采样滤波核 (${p.downsampleTapCount}-tap) 非标准 13-tap 双线性滤波`,
        { downsampleTapCount: p.downsampleTapCount, expected: BLOOM_GLOW_DEFAULTS.downsampleTapCount }
      )
    }
  }

  // 3. Energy-conserving compositing
  if (p.energyConserving !== null) {
    evaluatedCount += 1
    if (p.energyConserving === false) {
      addWarning(
        'BLOOM_NOT_ENERGY_CONSERVING',
        '未启用能量守恒混合（建议使用 lerp(scene, bloom, intensity) 防过曝叠加）',
        { energyConserving: false }
      )
    }
  }

  // 4. Intensity & radius bands
  if (p.intensity !== null || p.radius !== null) {
    evaluatedCount += 1
    if (
      p.intensity !== null &&
      (p.intensity < BLOOM_GLOW_DEFAULTS.intensityBand.min || p.intensity > BLOOM_GLOW_DEFAULTS.intensityBand.max)
    ) {
      addWarning(
        'BLOOM_INTENSITY_OUT_OF_BAND',
        `Bloom 强度 (${p.intensity}) 超出建议带 [${BLOOM_GLOW_DEFAULTS.intensityBand.min}, ${BLOOM_GLOW_DEFAULTS.intensityBand.max}]`,
        { intensity: p.intensity, band: [BLOOM_GLOW_DEFAULTS.intensityBand.min, BLOOM_GLOW_DEFAULTS.intensityBand.max] }
      )
    }
    if (
      p.radius !== null &&
      (p.radius < BLOOM_GLOW_DEFAULTS.radiusBand.min || p.radius > BLOOM_GLOW_DEFAULTS.radiusBand.max)
    ) {
      addWarning(
        'BLOOM_RADIUS_OUT_OF_BAND',
        `Bloom 半径 (${p.radius}) 超出建议带 [${BLOOM_GLOW_DEFAULTS.radiusBand.min}, ${BLOOM_GLOW_DEFAULTS.radiusBand.max}]`,
        { radius: p.radius, band: [BLOOM_GLOW_DEFAULTS.radiusBand.min, BLOOM_GLOW_DEFAULTS.radiusBand.max] }
      )
    }
  }

  // 5. Lens dirt intensity cap
  if (p.lensDirtIntensity !== null) {
    evaluatedCount += 1
    if (p.lensDirtIntensity > BLOOM_GLOW_DEFAULTS.maxLensDirtIntensity) {
      addWarning(
        'LENS_DIRT_EXCEEDS_CAP',
        `脏镜头纹理混合强度 (${p.lensDirtIntensity}) 超出上限 (${BLOOM_GLOW_DEFAULTS.maxLensDirtIntensity})`,
        { lensDirtIntensity: p.lensDirtIntensity, cap: BLOOM_GLOW_DEFAULTS.maxLensDirtIntensity }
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
    sourceTier: BLOOM_GLOW_DEFAULTS.sourceTier,
    evaluatedCount,
    exempted: exemptions.length > 0,
    warnings,
    exemptions,
    sanitized: p,
  }
}

export function buildBloomGlowSnapshot(spec = {}, opts = {}) {
  const validation = validateBloomGlowThreshold(spec, opts)
  const th = validation.sanitized.threshold ?? BLOOM_GLOW_DEFAULTS.thresholdBand.default
  const knee = validation.sanitized.knee ?? BLOOM_GLOW_DEFAULTS.kneeBand.default
  return {
    version: '3.0.178',
    defaults: BLOOM_GLOW_DEFAULTS,
    sampleAt12: evaluateBloomSoftThreshold(1.2, th, knee),
    validation,
  }
}
