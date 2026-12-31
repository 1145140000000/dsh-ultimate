/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const BERNOULLI_DEFAULTS = Object.freeze({
  version: '3.0.219',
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

export function computeDynamicPressurePa(densityKgM3, speedMs) {
  if (!isFiniteNumber(densityKgM3) || !isFiniteNumber(speedMs) || densityKgM3 <= 0 || speedMs < 0) return null
  return 0.5 * densityKgM3 * speedMs * speedMs
}

export function computeBernoulliTotalPa(staticPa, densityKgM3, speedMs, heightM = 0) {
  const q = computeDynamicPressurePa(densityKgM3, speedMs)
  if (q === null || !isFiniteNumber(staticPa) || !isFiniteNumber(heightM)) return null
  return staticPa + q + densityKgM3 * 9.81 * heightM
}


const FIELD_BANDS = [["densityKgM3", 0.1, 20000, 0.5, 1500, "密度", " kg/m³"], ["speedMs", 0, 200, 0, 40, "流速", " m/s"], ["heightM", -100, 1000, 0, 100, "高度", " m"], ["dynamicPa", 0, 1000000.0, 0, 5000, "动压", " Pa"], ["staticPa", 0, 200000.0, 80000, 110000, "静压", " Pa"]]

export function sanitizeBernoulliParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateBernoulli(input = {}) {
  const params = sanitizeBernoulliParam(input)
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

export function buildBernoulliSnapshot(input = {}) {
  const v = validateBernoulli(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
