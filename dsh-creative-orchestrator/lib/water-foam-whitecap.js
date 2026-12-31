/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const WATER_FOAM_DEFAULTS = Object.freeze({
  version: '3.0.186',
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

export function computeFoamCoverage(curvature, threshold) {
  if (!isFiniteNumber(curvature) || !isFiniteNumber(threshold)) return null
  return Math.round(clamp((curvature - threshold) / Math.max(threshold, 1e-6), 0, 1) * 1e6) / 1e6
}
export function computeWhitecapFraction(windSpeedMps) {
  if (!isFiniteNumber(windSpeedMps) || windSpeedMps < 0) return null
  return Math.round(clamp(3.84e-6 * Math.pow(windSpeedMps, 3.41), 0, 1) * 1e6) / 1e6
}

const FIELD_BANDS = [["curvatureThreshold", 0, 10, 0.2, 2, "曲率阈值", ""], ["foamDecaySec", 0, 60, 1, 15, "泡沫衰减", "s"], ["shoreBandM", 0, 100, 0.5, 10, "岸边带宽", "m"], ["windSpeedMps", 0, 50, 3, 20, "风速", "m/s"]]

export function sanitizeWaterFoamParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateWaterFoam(input = {}) {
  const params = sanitizeWaterFoamParam(input)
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

export function buildWaterFoamSnapshot(input = {}) {
  const v = validateWaterFoam(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
