/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const BATCH_NORM_DEFAULTS = Object.freeze({
  version: '3.0.303',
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

export function computeNormalized(x, mean, variance, epsilon) {
  if (![x, mean, variance, epsilon].every(isFiniteNumber) || variance < 0 || epsilon <= 0) return null
  return (x - mean) / Math.sqrt(variance + epsilon)
}
export function computeRunningStat(oldStat, batchStat, momentum) {
  if (![oldStat, batchStat, momentum].every(isFiniteNumber) || momentum < 0 || momentum > 1) return null
  return momentum * oldStat + (1 - momentum) * batchStat
}


const FIELD_BANDS = [["batchSize", 2, 100000, 16, 4096, "批大小", ""], ["epsilon", 1e-12, 0.1, 1e-08, 0.001, "ε", ""], ["momentum", 0, 0.9999, 0.8, 0.999, "滑动量", ""], ["gamma", 0, 10, 0.1, 3, "缩放 γ", ""], ["beta", -10, 10, -2, 2, "平移 β", ""]]

export function sanitizeBatchNormParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateBatchNorm(input = {}) {
  const params = sanitizeBatchNormParam(input)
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

export function buildBatchNormSnapshot(input = {}) {
  const v = validateBatchNorm(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
