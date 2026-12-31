/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const PRF_DEFAULTS = Object.freeze({
  version: '3.0.309',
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

export function computeF1(precision, recall) {
  if (!isFiniteNumber(precision) || !isFiniteNumber(recall) || precision < 0 || recall < 0) return null
  return precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall)
}
export function computeFBeta(precision, recall, beta) {
  if (![precision, recall, beta].every(isFiniteNumber) || beta <= 0) return null
  const b2 = beta * beta
  const d = b2 * precision + recall
  return d === 0 ? 0 : ((1 + b2) * precision * recall) / d
}


const FIELD_BANDS = [["precision", 0, 1, 0.3, 1, "精确率 P", ""], ["recall", 0, 1, 0.3, 1, "召回率 R", ""], ["f1Score", 0, 1, 0.3, 1, "F1", ""], ["beta", 0.1, 10, 0.5, 2, "Fβ 的 β", ""], ["threshold", 0, 1, 0.1, 0.9, "判定阈值", ""]]

export function sanitizePrfParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validatePrf(input = {}) {
  const params = sanitizePrfParam(input)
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

export function buildPrfSnapshot(input = {}) {
  const v = validatePrf(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
