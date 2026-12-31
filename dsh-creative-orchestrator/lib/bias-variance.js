/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const BIAS_VARIANCE_DEFAULTS = Object.freeze({
  version: '3.0.311',
  advisoryOnly: true,
  hardBlock: false,
  sourceTier: 'prior',
})

function isFiniteNumber(v) {
  return typeof v === 'number' && Number.isFinite(v)
}

function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v))
}

function sanitizeText(v) {
  return String(v ?? '').replace(/[<>]/g, '').trim().slice(0, 120)
}

export function computeExpectedMse(biasSq, variance, noiseVar) {
  if (![biasSq, variance, noiseVar].every(isFiniteNumber) || biasSq < 0 || variance < 0 || noiseVar < 0) return null
  return biasSq + variance + noiseVar
}
export function computeVarianceShare(biasSq, variance, noiseVar) {
  const total = computeExpectedMse(biasSq, variance, noiseVar)
  return total === null || total === 0 ? null : variance / total
}


const FIELD_BANDS = [["biasSq", 0, 1000, 0, 10, "偏差²", ""], ["variance", 0, 1000, 0, 10, "方差", ""], ["noiseVar", 0, 1000, 0, 5, "噪声方差", ""], ["mse", 0, 10000, 0, 20, "MSE", ""], ["modelParams", 1, 1000000000000.0, 10, 1000000000.0, "参数量", ""]]

export function sanitizeBiasVarianceParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateBiasVariance(input = {}) {
  const params = sanitizeBiasVarianceParam(input)
  const warnings = []
  const exemptions = []
  const present = FIELD_BANDS.filter(([name]) => isFiniteNumber(params[name]))
  if (present.length === 0) {
    return { status: 'not_evaluated', advisoryOnly: true, hardBlock: false, sourceTier: 'prior', warnings, exemptions, params }
  }
  for (const [name, lo, hi, warnLo, warnHi, label] of FIELD_BANDS) {
    if (!isFiniteNumber(params[name])) continue
    if (params[name] < warnLo || params[name] > warnHi) {
      warnings.push({ code: 'OUT_OF_BAND', field: name, message: label + ' out of advisory band [' + warnLo + ', ' + warnHi + ']: ' + params[name] })
    }
  }
  if (warnings.length && params.declaredIntent) {
    exemptions.push({ code: 'DECLARED_INTENT', message: params.declaredIntent })
    return { status: 'pass', advisoryOnly: true, hardBlock: false, sourceTier: 'prior', warnings, exemptions, params }
  }
  return { status: warnings.length ? 'warn' : 'pass', advisoryOnly: true, hardBlock: false, sourceTier: 'prior', warnings, exemptions, params }
}

export function buildBiasVarianceSnapshot(input = {}) {
  const v = validateBiasVariance(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
