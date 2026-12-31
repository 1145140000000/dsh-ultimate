/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public path-tracing Monte Carlo sampling convergence, adaptive
 *   variance sampling, OIDN auxiliary-feature denoising, firefly clamping, and temporal
 *   accumulation parameterization (noise ~ 1 / sqrt(N) so halving noise requires 4x SPP;
 *   adaptive variance threshold; required feature AOVs albedo & normal; firefly clamp band;
 *   and temporal blend weight vs ghosting error budget).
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

export const SAMPLING_DENOISE_DEFAULTS = Object.freeze({
  sppBand: Object.freeze({ min: 16, max: 4096, default: 128 }),
  adaptiveVarianceBand: Object.freeze({ min: 0.001, max: 0.05, default: 0.01 }),
  requiredAovs: Object.freeze(['albedo', 'normal']),
  fireflyClampBand: Object.freeze({ min: 4, max: 50, default: 10 }),
  temporalBlendWeightBand: Object.freeze({ min: 0.05, max: 0.9, default: 0.75 }),
  maxGhostingError: 0.05,
  sourceTier: 'prior',
})

export function sanitizeSamplingDenoiseParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const featureAovs = Array.isArray(input.featureAovs)
    ? input.featureAovs.map((x) => cleanText(String(x), 32).toLowerCase()).filter(Boolean)
    : null

  const spp = toFiniteNumber(input.spp)
  const measuredNoise = toFiniteNumber(input.measuredNoise)
  const baselineSpp = toFiniteNumber(input.baselineSpp)
  const baselineNoise = toFiniteNumber(input.baselineNoise)
  const adaptiveVarianceThreshold = toFiniteNumber(input.adaptiveVarianceThreshold)
  const fireflyClampMax = toFiniteNumber(input.fireflyClampMax)
  const temporalBlendWeight = toFiniteNumber(input.temporalBlendWeight)
  const ghostingError = toFiniteNumber(input.ghostingError)

  return {
    declaredIntent,
    spp: spp !== null ? Math.max(0, Math.round(spp)) : null,
    measuredNoise: measuredNoise !== null ? Math.max(0, measuredNoise) : null,
    baselineSpp: baselineSpp !== null && baselineSpp > 0 ? Math.round(baselineSpp) : null,
    baselineNoise: baselineNoise !== null && baselineNoise > 0 ? baselineNoise : null,
    adaptiveVarianceThreshold:
      adaptiveVarianceThreshold !== null ? Math.max(0, adaptiveVarianceThreshold) : null,
    featureAovs,
    fireflyClampMax: fireflyClampMax !== null ? Math.max(0, fireflyClampMax) : null,
    temporalBlendWeight:
      temporalBlendWeight !== null ? Math.max(0, Math.min(1, temporalBlendWeight)) : null,
    ghostingError: ghostingError !== null ? Math.max(0, ghostingError) : null,
  }
}

export function estimateRelativeNoise(spp) {
  const n = toFiniteNumber(spp)
  if (n === null || n <= 0) return null
  return Number((1 / Math.sqrt(n)).toFixed(6))
}

export function estimateSppForNoiseReduction(currentSpp, reductionFactor) {
  const n = toFiniteNumber(currentSpp)
  const f = toFiniteNumber(reductionFactor)
  if (n === null || f === null || n <= 0 || f <= 0) return null
  return Math.ceil(n * f * f)
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateSamplingDenoiseBudget(spec = {}, opts = {}) {
  const p = sanitizeSamplingDenoiseParam(spec)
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

  // 1. SPP & Monte Carlo 1/sqrt(N) convergence
  const expectedNoise = p.spp !== null && p.spp > 0 ? estimateRelativeNoise(p.spp) : null
  if (p.spp !== null) {
    evaluatedCount += 1
    if (p.spp < SAMPLING_DENOISE_DEFAULTS.sppBand.min) {
      addWarning(
        'SPP_TOO_LOW',
        `采样数 SPP (${p.spp}) 低于建议下限 (${SAMPLING_DENOISE_DEFAULTS.sppBand.min})，残留噪点与降噪涂抹风险高`,
        { spp: p.spp, minSpp: SAMPLING_DENOISE_DEFAULTS.sppBand.min }
      )
    }
  }
  if (p.baselineSpp !== null && p.baselineNoise !== null && p.spp !== null && p.spp > 0 && p.measuredNoise !== null) {
    evaluatedCount += 1
    const predictedNoise = p.baselineNoise * Math.sqrt(p.baselineSpp / p.spp)
    const relErr = Math.abs(p.measuredNoise - predictedNoise) / Math.max(predictedNoise, 1e-9)
    if (relErr > 0.35) {
      addWarning(
        'NOISE_CONVERGENCE_DEVIATION',
        `实测噪声 (${p.measuredNoise}) 偏离 1/sqrt(N) 预期 (${predictedNoise.toFixed(4)})，检查 Firefly 或相关性采样偏差`,
        { measuredNoise: p.measuredNoise, predictedNoise: Number(predictedNoise.toFixed(4)), spp: p.spp }
      )
    }
  }

  // 2. Adaptive sampling variance threshold
  if (p.adaptiveVarianceThreshold !== null) {
    evaluatedCount += 1
    if (
      p.adaptiveVarianceThreshold < SAMPLING_DENOISE_DEFAULTS.adaptiveVarianceBand.min ||
      p.adaptiveVarianceThreshold > SAMPLING_DENOISE_DEFAULTS.adaptiveVarianceBand.max
    ) {
      addWarning(
        'ADAPTIVE_VARIANCE_OUT_OF_BAND',
        `自适应采样方差阈值 (${p.adaptiveVarianceThreshold}) 超出建议带 [${SAMPLING_DENOISE_DEFAULTS.adaptiveVarianceBand.min}, ${SAMPLING_DENOISE_DEFAULTS.adaptiveVarianceBand.max}]`,
        {
          adaptiveVarianceThreshold: p.adaptiveVarianceThreshold,
          band: [
            SAMPLING_DENOISE_DEFAULTS.adaptiveVarianceBand.min,
            SAMPLING_DENOISE_DEFAULTS.adaptiveVarianceBand.max,
          ],
        }
      )
    }
  }

  // 3. OIDN feature AOVs (albedo, normal)
  let missingAovs = []
  if (p.featureAovs !== null) {
    evaluatedCount += 1
    const set = new Set(p.featureAovs)
    missingAovs = SAMPLING_DENOISE_DEFAULTS.requiredAovs.filter((a) => !set.has(a))
    if (missingAovs.length > 0) {
      addWarning(
        'DENOISE_AOV_MISSING',
        `OIDN 特征引导缓冲缺失：${missingAovs.join(', ')}（需启用 albedo 与 normal 保边降噪）`,
        { missingAovs, requiredAovs: SAMPLING_DENOISE_DEFAULTS.requiredAovs }
      )
    }
  }

  // 4. Firefly clamp band
  if (p.fireflyClampMax !== null) {
    evaluatedCount += 1
    if (
      p.fireflyClampMax < SAMPLING_DENOISE_DEFAULTS.fireflyClampBand.min ||
      p.fireflyClampMax > SAMPLING_DENOISE_DEFAULTS.fireflyClampBand.max
    ) {
      addWarning(
        'FIREFLY_CLAMP_OUT_OF_BAND',
        `Firefly clamp 上限 (${p.fireflyClampMax}) 超出建议带 [${SAMPLING_DENOISE_DEFAULTS.fireflyClampBand.min}, ${SAMPLING_DENOISE_DEFAULTS.fireflyClampBand.max}]`,
        {
          fireflyClampMax: p.fireflyClampMax,
          band: [
            SAMPLING_DENOISE_DEFAULTS.fireflyClampBand.min,
            SAMPLING_DENOISE_DEFAULTS.fireflyClampBand.max,
          ],
        }
      )
    }
  }

  // 5. Temporal accumulation weight & ghosting budget
  if (p.temporalBlendWeight !== null) {
    evaluatedCount += 1
    if (p.temporalBlendWeight > SAMPLING_DENOISE_DEFAULTS.temporalBlendWeightBand.max) {
      addWarning(
        'TEMPORAL_WEIGHT_TOO_HIGH',
        `时间累积历史权重 (${p.temporalBlendWeight}) 偏高（建议 <= ${SAMPLING_DENOISE_DEFAULTS.temporalBlendWeightBand.max}），易产生运动鬼影/拖影`,
        {
          temporalBlendWeight: p.temporalBlendWeight,
          maxWeight: SAMPLING_DENOISE_DEFAULTS.temporalBlendWeightBand.max,
        }
      )
    }
  }
  if (p.ghostingError !== null) {
    evaluatedCount += 1
    if (p.ghostingError > SAMPLING_DENOISE_DEFAULTS.maxGhostingError) {
      addWarning(
        'GHOSTING_ERROR_OVER_BUDGET',
        `时间降噪鬼影误差 (${p.ghostingError}) 超出建议上限 (${SAMPLING_DENOISE_DEFAULTS.maxGhostingError})`,
        { ghostingError: p.ghostingError, maxGhostingError: SAMPLING_DENOISE_DEFAULTS.maxGhostingError }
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
    expectedNoise,
    missingAovs,
    warnings,
    exemptions,
    params: p,
    sourceTier: 'prior',
  }
}

export function buildSamplingDenoiseSnapshot(spec = {}, opts = {}) {
  const validation = validateSamplingDenoiseBudget(spec, opts)
  return {
    version: 'v3.0.167',
    advisoryOnly: true,
    hardBlock: false,
    sourceTier: 'prior',
    defaults: SAMPLING_DENOISE_DEFAULTS,
    sampleConvergence: {
      spp16: estimateRelativeNoise(16),
      spp64: estimateRelativeNoise(64),
      spp256: estimateRelativeNoise(256),
      sppForHalfNoiseFrom64: estimateSppForNoiseReduction(64, 2),
    },
    validation,
  }
}
