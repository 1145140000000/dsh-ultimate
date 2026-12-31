/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const BAYES_POSTERIOR_DEFAULTS = Object.freeze({
  version: '3.0.315',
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

export function computePosterior(priorProb, sensitivity, specificity) {
  if (![priorProb, sensitivity, specificity].every(isFiniteNumber)) return null
  const num = sensitivity * priorProb
  const den = num + (1 - specificity) * (1 - priorProb)
  return den === 0 ? null : num / den
}
export function computeLikelihoodRatioPos(sensitivity, specificity) {
  if (!isFiniteNumber(sensitivity) || !isFiniteNumber(specificity) || specificity >= 1) return null
  return sensitivity / (1 - specificity)
}


const FIELD_BANDS = [["priorProb", 0, 1, 0.001, 0.5, "先验概率", ""], ["sensitivity", 0, 1, 0.8, 0.999, "灵敏度", ""], ["specificity", 0, 1, 0.8, 0.999, "特异度", ""], ["posteriorProb", 0, 1, 0.01, 0.99, "后验概率", ""], ["likelihoodRatio", 0, 10000, 1, 1000, "似然比", ""]]

export function sanitizeBayesPosteriorParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateBayesPosterior(input = {}) {
  const params = sanitizeBayesPosteriorParam(input)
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

export function buildBayesPosteriorSnapshot(input = {}) {
  const v = validateBayesPosterior(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
