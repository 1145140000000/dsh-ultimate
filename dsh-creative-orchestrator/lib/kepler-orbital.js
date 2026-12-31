/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const KEPLER_DEFAULTS = Object.freeze({
  version: '3.0.217',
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

export function computeOrbitalPeriodS(muKm3s2, semiMajorKm) {
  if (!isFiniteNumber(muKm3s2) || !isFiniteNumber(semiMajorKm) || muKm3s2 <= 0 || semiMajorKm <= 0) return null
  return 2 * Math.PI * Math.sqrt(Math.pow(semiMajorKm, 3) / muKm3s2)
}

export function computeEscapeSpeedKms(muKm3s2, radiusKm) {
  if (!isFiniteNumber(muKm3s2) || !isFiniteNumber(radiusKm) || muKm3s2 <= 0 || radiusKm <= 0) return null
  return Math.sqrt(2 * muKm3s2 / radiusKm)
}


const FIELD_BANDS = [["semiMajorKm", 1000, 500000, 6000, 50000, "半长轴", " km"], ["muKm3s2", 1, 1000000000.0, 300000.0, 500000.0, "引力参数 μ", " km³/s²"], ["periodMin", 1, 100000, 80, 2000, "周期", " min"], ["orbitalSpeedKms", 0, 50, 3, 12, "轨道速度", " km/s"], ["eccentricity", 0, 0.99, 0, 0.3, "偏心率", ""]]

export function sanitizeKeplerParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateKepler(input = {}) {
  const params = sanitizeKeplerParam(input)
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

export function buildKeplerSnapshot(input = {}) {
  const v = validateKepler(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
