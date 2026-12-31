/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const AURORA_SKY_DEFAULTS = Object.freeze({
  version: '3.0.184',
  curtainHeightKmBand: Object.freeze([100, 300]),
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

export function computeStarBrightness(magnitude) {
  if (!isFiniteNumber(magnitude)) return null
  return Math.round(Math.pow(10, -0.4 * magnitude) * 1e6) / 1e6
}

export function computeExtinctedMagnitude(magnitude, extinctionPerAirmass, airmass) {
  if (![magnitude, extinctionPerAirmass, airmass].every(isFiniteNumber) || airmass < 0) return null
  return Math.round((magnitude + extinctionPerAirmass * airmass) * 1e6) / 1e6
}

const FIELD_BANDS = [["curtainHeightKm", 0, 1000, 100, 300, "帘幕高度", "km"], ["starDensity", 0, 100000, 1000, 20000, "星密度", ""], ["milkyWayBoost", 0, 10, 1, 4, "银河增强", ""], ["extinctionPerAirmass", 0, 2, 0.1, 0.5, "大气消光", "mag"]]

export function sanitizeAuroraSkyParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateAuroraSky(input = {}) {
  const params = sanitizeAuroraSkyParam(input)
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

export function buildAuroraSkySnapshot(input = {}) {
  const v = validateAuroraSky(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
