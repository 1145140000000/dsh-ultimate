/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const POLARIZATION_DEFAULTS = Object.freeze({
  version: '3.0.208',
  incidentIndex: 1,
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

export function computeBrewsterDeg(n2, n1 = 1) {
  if (!isFiniteNumber(n2) || !isFiniteNumber(n1) || n2 <= 0 || n1 <= 0) return null
  return Math.atan(n2 / n1) * 180 / Math.PI
}

export function computeMalusRatio(angleDeg) {
  if (!isFiniteNumber(angleDeg)) return null
  const c = Math.cos(angleDeg * Math.PI / 180)
  return c * c
}


const FIELD_BANDS = [["refractiveIndex", 1.1, 2.5, 1.3, 1.6, "介质折射率", ""], ["incidenceDeg", 0, 89, 45, 65, "入射角", " °"], ["polarizerAngleDeg", 0, 180, 0, 90, "偏振片夹角", " °"], ["degreeOfPolarization", 0, 1, 0.5, 1, "偏振度", ""], ["transmittedRatio", 0, 1, 0.05, 0.95, "透射比", ""]]

export function sanitizePolarizationParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validatePolarization(input = {}) {
  const params = sanitizePolarizationParam(input)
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

export function buildPolarizationSnapshot(input = {}) {
  const v = validatePolarization(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
