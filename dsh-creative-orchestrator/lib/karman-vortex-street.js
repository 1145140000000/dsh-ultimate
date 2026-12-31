/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const KARMAN_VORTEX_DEFAULTS = Object.freeze({
  version: '3.0.204',
  airKinematicViscosity: 0.000015,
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

export function computeSheddingHz(flowSpeedMs, diameterM, strouhal = 0.2) {
  if (![flowSpeedMs, diameterM, strouhal].every(isFiniteNumber)) return null
  if (flowSpeedMs <= 0 || diameterM <= 0 || strouhal <= 0) return null
  return strouhal * flowSpeedMs / diameterM
}

export function computeReynolds(flowSpeedMs, diameterM, nu = 1.5e-5) {
  if (![flowSpeedMs, diameterM, nu].every(isFiniteNumber)) return null
  if (flowSpeedMs < 0 || diameterM <= 0 || nu <= 0) return null
  return flowSpeedMs * diameterM / nu
}


const FIELD_BANDS = [["flowSpeedMs", 0, 60, 1, 30, "来流速度", " m/s"], ["diameterM", 0.001, 10, 0.01, 2, "钝体直径", " m"], ["strouhal", 0.05, 0.5, 0.16, 0.24, "Strouhal 数", ""], ["reynolds", 0, 10000000, 300, 150000, "雷诺数 Re", ""], ["sheddingHz", 0, 500, 0.1, 80, "脱涡频率", " Hz"]]

export function sanitizeKarmanVortexParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateKarmanVortex(input = {}) {
  const params = sanitizeKarmanVortexParam(input)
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

export function buildKarmanVortexSnapshot(input = {}) {
  const v = validateKarmanVortex(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
