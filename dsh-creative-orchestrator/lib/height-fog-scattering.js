/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const HEIGHT_FOG_DEFAULTS = Object.freeze({
  version: '3.0.180',
  densityBand: Object.freeze([0.001, 0.05]),
  heightFalloffBand: Object.freeze([0.01, 0.5]),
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

export function computeFogTransmittance(density, distanceM) {
  if (!isFiniteNumber(density) || !isFiniteNumber(distanceM) || density < 0 || distanceM < 0) return null
  return Math.round(Math.exp(-density * distanceM) * 1e6) / 1e6
}

export function computeHeightFogFactor(density, heightFalloff, camHeightM, distanceM) {
  if (![density, heightFalloff, camHeightM, distanceM].every(isFiniteNumber)) return null
  if (density < 0 || heightFalloff < 0 || distanceM < 0) return null
  const integral = heightFalloff === 0 ? density * distanceM
    : density * Math.exp(-heightFalloff * camHeightM) * distanceM
  return Math.round((1 - Math.exp(-integral)) * 1e6) / 1e6
}

const FIELD_BANDS = [["density", 0, 1, 0.001, 0.05, "雾密度", "/m"], ["heightFalloff", 0, 2, 0.01, 0.5, "高度衰减", ""], ["forwardScatterG", -1, 1, 0.3, 0.9, "前向散射 g", ""], ["fadeDistanceM", 0, 100000, 100, 20000, "淡出距离", "m"]]

export function sanitizeHeightFogParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateHeightFog(input = {}) {
  const params = sanitizeHeightFogParam(input)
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

export function buildHeightFogSnapshot(input = {}) {
  const v = validateHeightFog(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
