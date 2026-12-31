/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const LAVA_FLOW_DEFAULTS = Object.freeze({
  version: '3.0.198',
  crustTempK: 900,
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

export function computeRadiantExitance(tempK) {
  if (!isFiniteNumber(tempK) || tempK <= 0) return null
  return 5.670374419e-8 * Math.pow(tempK, 4)
}

export function computeVftViscosityLog10(tempK) {
  if (!isFiniteNumber(tempK) || tempK <= 400) return null
  return -4.55 + 5726 / (tempK - 384)
}


const FIELD_BANDS = [["lavaTempK", 600, 1800, 1150, 1500, "熔岩温度", " K"], ["viscosityPas", 0, 1000000.0, 10, 100000, "黏度", " Pa·s"], ["crustFraction", 0, 1, 0.1, 0.8, "结壳比例", ""], ["flowSpeed", 0, 30, 0.05, 8, "流速", " m/s"], ["slopeDeg", 0, 60, 1, 25, "坡度", " °"]]

export function sanitizeLavaFlowParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateLavaFlow(input = {}) {
  const params = sanitizeLavaFlowParam(input)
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

export function buildLavaFlowSnapshot(input = {}) {
  const v = validateLavaFlow(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
