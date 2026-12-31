/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const SVM_MARGIN_DEFAULTS = Object.freeze({
  version: '3.0.294',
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

export function computeGeometricMargin(weightNorm) {
  if (!isFiniteNumber(weightNorm) || weightNorm <= 0) return null
  return 2 / weightNorm
}
export function computeFunctionalMargin(weightNorm, geometricMargin) {
  if (!isFiniteNumber(weightNorm) || !isFiniteNumber(geometricMargin) || weightNorm <= 0) return null
  return weightNorm * geometricMargin
}


const FIELD_BANDS = [["weightNorm", 0.001, 1000, 0.1, 50, "||w||", ""], ["margin", 0.001, 1000, 0.04, 20, "几何间隔", ""], ["penaltyC", 0.001, 10000, 0.1, 100, "惩罚 C", ""], ["supportRatio", 0, 1, 0.01, 0.6, "支持向量比", ""], ["gamma", 0.0001, 10, 0.001, 1, "RBF γ", ""]]

export function sanitizeSvmMarginParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateSvmMargin(input = {}) {
  const params = sanitizeSvmMarginParam(input)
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

export function buildSvmMarginSnapshot(input = {}) {
  const v = validateSvmMargin(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
