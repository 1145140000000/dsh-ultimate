/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const REYNOLDS_DEFAULTS = Object.freeze({
  version: '3.0.218',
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

export function computeReynolds(densityKgM3, speedMs, lengthM, viscosityPas) {
  if (![densityKgM3, speedMs, lengthM, viscosityPas].every(isFiniteNumber)) return null
  if (densityKgM3 <= 0 || speedMs < 0 || lengthM <= 0 || viscosityPas <= 0) return null
  return densityKgM3 * speedMs * lengthM / viscosityPas
}

export function classifyPipeFlow(reynolds) {
  if (!isFiniteNumber(reynolds) || reynolds < 0) return null
  if (reynolds < 2300) return 'laminar'
  if (reynolds <= 4000) return 'transitional'
  return 'turbulent'
}


const FIELD_BANDS = [["densityKgM3", 0.1, 20000, 0.5, 1500, "密度", " kg/m³"], ["speedMs", 0, 100, 0.01, 20, "流速", " m/s"], ["lengthM", 0.001, 100, 0.01, 10, "特征长度", " m"], ["viscosityPas", 1e-06, 10, 1e-05, 0.1, "动力黏度", " Pa·s"], ["reynolds", 0, 1000000000.0, 0, 1000000.0, "雷诺数", ""]]

export function sanitizeReynoldsParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateReynolds(input = {}) {
  const params = sanitizeReynoldsParam(input)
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

export function buildReynoldsSnapshot(input = {}) {
  const v = validateReynolds(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
