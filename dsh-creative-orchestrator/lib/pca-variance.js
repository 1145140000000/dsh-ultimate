/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const PCA_VARIANCE_DEFAULTS = Object.freeze({
  version: '3.0.297',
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

export function computeExplainedRatio(eigenvalue, totalVariance) {
  if (!isFiniteNumber(eigenvalue) || !isFiniteNumber(totalVariance) || totalVariance <= 0 || eigenvalue < 0) return null
  return eigenvalue / totalVariance
}
export function computeCompressionRatio(components, featureDim) {
  if (!isFiniteNumber(components) || !isFiniteNumber(featureDim) || featureDim <= 0 || components < 0) return null
  return components / featureDim
}


const FIELD_BANDS = [["components", 1, 10000, 2, 500, "保留成分数", ""], ["explainedRatio", 0, 1, 0.8, 0.999, "累计解释率", ""], ["featureDim", 2, 100000, 8, 10000, "特征维", ""], ["sampleCount", 10, 100000000.0, 100, 10000000.0, "样本数", ""], ["conditionNumber", 1, 1000000000000.0, 10, 1000000.0, "条件数", ""]]

export function sanitizePcaVarianceParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validatePcaVariance(input = {}) {
  const params = sanitizePcaVarianceParam(input)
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

export function buildPcaVarianceSnapshot(input = {}) {
  const v = validatePcaVariance(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
