/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const FLAME_FIELD_DEFAULTS = Object.freeze({
  version: '3.0.196',
  ambientK: 293,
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

export function computeFlameHeightM(heatReleaseKw, diameterM) {
  if (!isFiniteNumber(heatReleaseKw) || !isFiniteNumber(diameterM)) return null
  if (heatReleaseKw <= 0 || diameterM <= 0) return null
  return Math.max(0, 0.235 * Math.pow(heatReleaseKw, 0.4) - 1.02 * diameterM)
}

export function computeBlackbodyPeakNm(temperatureK) {
  if (!isFiniteNumber(temperatureK) || temperatureK <= 0) return null
  return 2.897771955e6 / temperatureK
}


const FIELD_BANDS = [["temperatureK", 300, 3000, 900, 1900, "火焰温度", " K"], ["heatReleaseKw", 0, 10000, 10, 2500, "热释放率", " kW"], ["fuelRate", 0, 10, 0.05, 2, "燃料消耗率", " kg/s"], ["buoyancy", 0, 5, 0.6, 2.2, "浮力系数", ""], ["sootFactor", 0, 1, 0.05, 0.6, "烟炱因子", ""]]

export function sanitizeFlameFieldParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateFlameField(input = {}) {
  const params = sanitizeFlameFieldParam(input)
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

export function buildFlameFieldSnapshot(input = {}) {
  const v = validateFlameField(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
