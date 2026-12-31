/**
 * Third-party Reference Notice
 * - Referenced mechanisms: public Temporal Anti-Aliasing (TAA) Halton(2, 3) sub-pixel jitter
 *   sequences (8- and 16-frame cycles), exponential moving average (EMA) history blending
 *   with effective sample count N_eff = 2 / alpha - 1, neighborhood variance clipping/clamping
 *   (gamma ~ 1.0), velocity/depth history rejection, and UI jitter-bypass checks.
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

export const TAA_DEFAULTS = Object.freeze({
  jitterSequenceType: 'halton_2_3',
  jitterPeriods: Object.freeze([8, 16]),
  alphaBand: Object.freeze({ min: 0.05, max: 0.1, default: 0.08 }),
  varianceClampGamma: 1.0,
  varianceClampGammaBand: Object.freeze({ min: 0.75, max: 1.5, default: 1.0 }),
  velocityRejectThresholdBand: Object.freeze({ min: 0.002, max: 0.08, default: 0.02 }),
  depthRejectThresholdBand: Object.freeze({ min: 0.005, max: 0.15, default: 0.04 }),
  uiBypassJitter: true,
  sourceTier: 'prior',
})

export function haltonSequence(index, base) {
  const idx = toFiniteNumber(index)
  const b = toFiniteNumber(base)
  if (idx === null || b === null || idx < 0 || b < 2) return null
  let i = Math.floor(idx) + 1
  const baseInt = Math.floor(b)
  let f = 1
  let r = 0
  while (i > 0) {
    f /= baseInt
    r += f * (i % baseInt)
    i = Math.floor(i / baseInt)
  }
  return Number(r.toFixed(6))
}

export function computeHaltonJitter2D(frameIndex, period = 16) {
  const idx = toFiniteNumber(frameIndex)
  const p = toFiniteNumber(period)
  if (idx === null || p === null || p < 1) return null
  const periodInt = Math.floor(p)
  const wrapped = ((Math.floor(idx) % periodInt) + periodInt) % periodInt
  const hx = haltonSequence(wrapped, 2)
  const hy = haltonSequence(wrapped, 3)
  if (hx === null || hy === null) return null
  return {
    frameIndex: wrapped,
    period: periodInt,
    x: Number((hx - 0.5).toFixed(6)),
    y: Number((hy - 0.5).toFixed(6)),
  }
}

export function computeEffectiveSampleCount(alpha) {
  const a = toFiniteNumber(alpha)
  if (a === null || a <= 0 || a > 1) return null
  return Number((2 / a - 1).toFixed(3))
}

export function sanitizeTaaParam(raw = {}) {
  const input = isPlainObject(raw) ? raw : {}
  const declaredIntentRaw = Array.isArray(input.declaredIntent)
    ? input.declaredIntent
    : typeof input.declaredIntent === 'string' && input.declaredIntent.trim()
      ? [input.declaredIntent]
      : []
  const declaredIntent = declaredIntentRaw
    .map((x) => cleanText(String(x), 64))
    .filter(Boolean)

  const jitterSequenceType =
    typeof input.jitterSequenceType === 'string' && input.jitterSequenceType.trim()
      ? cleanText(input.jitterSequenceType, 32).toLowerCase()
      : null

  const jitterPeriod = toFiniteNumber(input.jitterPeriod)
  const alpha = toFiniteNumber(input.alpha)
  const effectiveSampleCount = toFiniteNumber(input.effectiveSampleCount)
  const varianceClampGamma = toFiniteNumber(input.varianceClampGamma)
  const velocityRejectThreshold = toFiniteNumber(input.velocityRejectThreshold)
  const depthRejectThreshold = toFiniteNumber(input.depthRejectThreshold)

  const velocityRejectEnabled =
    typeof input.velocityRejectEnabled === 'boolean' ? input.velocityRejectEnabled : null
  const depthRejectEnabled =
    typeof input.depthRejectEnabled === 'boolean' ? input.depthRejectEnabled : null
  const uiBypassJitter =
    typeof input.uiBypassJitter === 'boolean' ? input.uiBypassJitter : null

  return {
    declaredIntent,
    jitterSequenceType,
    jitterPeriod: jitterPeriod !== null ? Math.max(0, Math.round(jitterPeriod)) : null,
    alpha: alpha !== null ? Math.max(0, Math.min(1, alpha)) : null,
    effectiveSampleCount: effectiveSampleCount !== null ? Math.max(0, effectiveSampleCount) : null,
    varianceClampGamma:
      varianceClampGamma !== null ? Math.max(0, Math.min(5, varianceClampGamma)) : null,
    velocityRejectEnabled,
    velocityRejectThreshold:
      velocityRejectThreshold !== null ? Math.max(0, Math.min(1, velocityRejectThreshold)) : null,
    depthRejectEnabled,
    depthRejectThreshold:
      depthRejectThreshold !== null ? Math.max(0, Math.min(1, depthRejectThreshold)) : null,
    uiBypassJitter,
  }
}

function hasExemption(declaredIntent, code) {
  const normalized = declaredIntent.map((x) => x.toLowerCase())
  return normalized.includes(code.toLowerCase()) || normalized.includes('all_advisory')
}

export function validateTemporalAntiAliasing(spec = {}, opts = {}) {
  const p = sanitizeTaaParam(spec)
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

  // 1. Halton(2, 3) jitter sequence & period (8 or 16)
  if (p.jitterSequenceType !== null || p.jitterPeriod !== null) {
    evaluatedCount += 1
    if (
      p.jitterSequenceType !== null &&
      p.jitterSequenceType !== TAA_DEFAULTS.jitterSequenceType
    ) {
      addWarning(
        'JITTER_SEQUENCE_NONSTANDARD',
        `TAA jitter 序列 (${p.jitterSequenceType}) 非 Halton(2,3) 建议方案`,
        {
          jitterSequenceType: p.jitterSequenceType,
          recommended: TAA_DEFAULTS.jitterSequenceType,
        }
      )
    }
    if (
      p.jitterPeriod !== null &&
      !TAA_DEFAULTS.jitterPeriods.includes(p.jitterPeriod)
    ) {
      addWarning(
        'JITTER_PERIOD_NONSTANDARD',
        `TAA jitter 周期 (${p.jitterPeriod}) 非标准建议值（8 或 16）`,
        {
          jitterPeriod: p.jitterPeriod,
          recommended: TAA_DEFAULTS.jitterPeriods,
        }
      )
    }
  }

  // 2. EMA alpha band [0.05, 0.1] & N_eff = 2 / alpha - 1 consistency
  if (p.alpha !== null || p.effectiveSampleCount !== null) {
    evaluatedCount += 1
    if (
      p.alpha !== null &&
      (p.alpha < TAA_DEFAULTS.alphaBand.min || p.alpha > TAA_DEFAULTS.alphaBand.max)
    ) {
      addWarning(
        'ALPHA_OUT_OF_BAND',
        `TAA 历史混合系数 alpha (${p.alpha}) 超出建议带 [${TAA_DEFAULTS.alphaBand.min}, ${TAA_DEFAULTS.alphaBand.max}]`,
        {
          alpha: p.alpha,
          band: [TAA_DEFAULTS.alphaBand.min, TAA_DEFAULTS.alphaBand.max],
        }
      )
    }
    if (p.alpha !== null && p.effectiveSampleCount !== null) {
      const expected = computeEffectiveSampleCount(p.alpha)
      if (expected !== null && Math.abs(p.effectiveSampleCount - expected) > Math.max(0.5, expected * 0.05)) {
        addWarning(
          'NEFF_MISMATCH',
          `等效样本数 N_eff (${p.effectiveSampleCount}) 与 2/alpha-1 理论值 (${expected}) 不一致`,
          { alpha: p.alpha, reported: p.effectiveSampleCount, expected }
        )
      }
    }
  }

  // 3. Neighborhood variance clamp gamma (~1.0)
  if (p.varianceClampGamma !== null) {
    evaluatedCount += 1
    if (
      p.varianceClampGamma < TAA_DEFAULTS.varianceClampGammaBand.min ||
      p.varianceClampGamma > TAA_DEFAULTS.varianceClampGammaBand.max
    ) {
      addWarning(
        'VARIANCE_GAMMA_OUT_OF_BAND',
        `邻域方差裁剪系数 gamma (${p.varianceClampGamma}) 超出建议带 [${TAA_DEFAULTS.varianceClampGammaBand.min}, ${TAA_DEFAULTS.varianceClampGammaBand.max}]`,
        {
          varianceClampGamma: p.varianceClampGamma,
          band: [
            TAA_DEFAULTS.varianceClampGammaBand.min,
            TAA_DEFAULTS.varianceClampGammaBand.max,
          ],
        }
      )
    }
  }

  // 4. Velocity & depth history rejection
  if (
    p.velocityRejectEnabled !== null ||
    p.velocityRejectThreshold !== null ||
    p.depthRejectEnabled !== null ||
    p.depthRejectThreshold !== null
  ) {
    evaluatedCount += 1
    if (p.velocityRejectEnabled === false) {
      addWarning(
        'VELOCITY_REJECT_DISABLED',
        '未启用速度历史拒绝，快速运动区域可能出现重影拖尾',
        { velocityRejectEnabled: false }
      )
    }
    if (
      p.velocityRejectThreshold !== null &&
      (p.velocityRejectThreshold < TAA_DEFAULTS.velocityRejectThresholdBand.min ||
        p.velocityRejectThreshold > TAA_DEFAULTS.velocityRejectThresholdBand.max)
    ) {
      addWarning(
        'VELOCITY_THRESHOLD_OUT_OF_BAND',
        `速度拒绝阈值 (${p.velocityRejectThreshold}) 超出建议带 [${TAA_DEFAULTS.velocityRejectThresholdBand.min}, ${TAA_DEFAULTS.velocityRejectThresholdBand.max}]`,
        {
          velocityRejectThreshold: p.velocityRejectThreshold,
          band: [
            TAA_DEFAULTS.velocityRejectThresholdBand.min,
            TAA_DEFAULTS.velocityRejectThresholdBand.max,
          ],
        }
      )
    }
    if (p.depthRejectEnabled === false) {
      addWarning(
        'DEPTH_REJECT_DISABLED',
        '未启用深度历史拒绝，遮挡边界可能出现历史污染',
        { depthRejectEnabled: false }
      )
    }
    if (
      p.depthRejectThreshold !== null &&
      (p.depthRejectThreshold < TAA_DEFAULTS.depthRejectThresholdBand.min ||
        p.depthRejectThreshold > TAA_DEFAULTS.depthRejectThresholdBand.max)
    ) {
      addWarning(
        'DEPTH_THRESHOLD_OUT_OF_BAND',
        `深度拒绝阈值 (${p.depthRejectThreshold}) 超出建议带 [${TAA_DEFAULTS.depthRejectThresholdBand.min}, ${TAA_DEFAULTS.depthRejectThresholdBand.max}]`,
        {
          depthRejectThreshold: p.depthRejectThreshold,
          band: [
            TAA_DEFAULTS.depthRejectThresholdBand.min,
            TAA_DEFAULTS.depthRejectThresholdBand.max,
          ],
        }
      )
    }
  }

  // 5. UI bypass jitter check
  if (p.uiBypassJitter !== null) {
    evaluatedCount += 1
    if (p.uiBypassJitter === false) {
      addWarning(
        'UI_JITTER_NOT_BYPASSED',
        'UI 层未绕过 TAA 亚像素抖动，文字与细线可能出现模糊或闪烁',
        { uiBypassJitter: false }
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
    sourceTier: TAA_DEFAULTS.sourceTier,
    evaluatedCount,
    exempted: exemptions.length > 0,
    warnings,
    exemptions,
    sanitized: p,
  }
}

export function buildTaaSnapshot(spec = {}, opts = {}) {
  const validation = validateTemporalAntiAliasing(spec, opts)
  const period = validation.sanitized.jitterPeriod || 8
  const sampleJitter = [0, 1, 2, 3].map((i) => computeHaltonJitter2D(i, period))
  const alphaForTable = validation.sanitized.alpha ?? TAA_DEFAULTS.alphaBand.default
  return {
    version: '3.0.169',
    defaults: TAA_DEFAULTS,
    sampleJitter,
    effectiveSamples: {
      atAlpha005: computeEffectiveSampleCount(0.05),
      atAlpha010: computeEffectiveSampleCount(0.1),
      current: computeEffectiveSampleCount(alphaForTable),
    },
    validation,
  }
}
