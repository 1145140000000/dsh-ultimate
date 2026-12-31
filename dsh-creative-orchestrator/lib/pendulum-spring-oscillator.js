/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const PENDULUM_DEFAULTS = Object.freeze({
  version: '3.0.215',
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

export function computePendulumPeriodS(lengthM, gravity = 9.81) {
  if (!isFiniteNumber(lengthM) || !isFiniteNumber(gravity) || lengthM <= 0 || gravity <= 0) return null
  return 2 * Math.PI * Math.sqrt(lengthM / gravity)
}

export function computeSpringPeriodS(massKg, springK) {
  if (!isFiniteNumber(massKg) || !isFiniteNumber(springK) || massKg <= 0 || springK <= 0) return null
  return 2 * Math.PI * Math.sqrt(massKg / springK)
}


const FIELD_BANDS = [["lengthM", 0.01, 20, 0.2, 3, "摆长", " m"], ["gravity", 1, 30, 9, 10.5, "重力加速度", " m/s²"], ["massKg", 0.001, 100, 0.05, 10, "质量", " kg"], ["springK", 0.1, 10000, 5, 500, "劲度系数", " N/m"], ["amplitudeDeg", 0, 90, 0, 30, "摆幅", " °"]]

export function sanitizePendulumParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validatePendulum(input = {}) {
  const params = sanitizePendulumParam(input)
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

export function buildPendulumSnapshot(input = {}) {
  const v = validatePendulum(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
