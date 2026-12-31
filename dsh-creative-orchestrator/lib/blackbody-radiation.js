/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const BLACKBODY_DEFAULTS = Object.freeze({
  version: '3.0.213',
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

export function computePeakWavelengthNm(temperatureK) {
  if (!isFiniteNumber(temperatureK) || temperatureK <= 0) return null
  return 2.898e6 / temperatureK
}

export function computeExitanceWm2(temperatureK, emissivity = 1) {
  if (!isFiniteNumber(temperatureK) || !isFiniteNumber(emissivity) || temperatureK < 0) return null
  return emissivity * 5.67e-8 * Math.pow(temperatureK, 4)
}


const FIELD_BANDS = [["temperatureK", 100, 20000, 1000, 10000, "温度", " K"], ["peakNm", 50, 30000, 300, 1500, "峰值波长", " nm"], ["emissivity", 0, 1, 0.8, 1, "发射率", ""], ["exitanceKwM2", 0, 100000, 0, 2000, "辐射出射度", " kW/m²"], ["areaM2", 0, 100, 0, 10, "面积", " m²"]]

export function sanitizeBlackbodyParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateBlackbody(input = {}) {
  const params = sanitizeBlackbodyParam(input)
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

export function buildBlackbodySnapshot(input = {}) {
  const v = validateBlackbody(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
