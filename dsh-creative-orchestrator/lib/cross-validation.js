/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const CROSS_VALIDATION_DEFAULTS = Object.freeze({
  version: '3.0.313',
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

export function computeFoldSize(sampleCount, folds) {
  if (!isFiniteNumber(sampleCount) || !isFiniteNumber(folds) || folds <= 0 || sampleCount < 0) return null
  return Math.floor(sampleCount / folds)
}
export function computeMeanStdErr(foldSd, folds) {
  if (!isFiniteNumber(foldSd) || !isFiniteNumber(folds) || folds <= 0 || foldSd < 0) return null
  return foldSd / Math.sqrt(folds)
}


const FIELD_BANDS = [["folds", 2, 100, 3, 20, "折数 K", ""], ["sampleCount", 10, 1000000000.0, 100, 100000000.0, "样本数 n", ""], ["foldSd", 0, 10, 0, 1, "折间标准差", ""], ["meanScore", 0, 1, 0.3, 1, "平均分", ""], ["repeats", 1, 100, 1, 10, "重复次数", ""]]

export function sanitizeCrossValidationParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateCrossValidation(input = {}) {
  const params = sanitizeCrossValidationParam(input)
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

export function buildCrossValidationSnapshot(input = {}) {
  const v = validateCrossValidation(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
