/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const PROJECTILE_DEFAULTS = Object.freeze({
  version: '3.0.216',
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

export function computeProjectileRangeM(speedMs, launchDeg, gravity = 9.81) {
  if (![speedMs, launchDeg, gravity].every(isFiniteNumber) || speedMs < 0 || gravity <= 0) return null
  return speedMs * speedMs * Math.sin(2 * launchDeg * Math.PI / 180) / gravity
}

export function computeProjectileApexM(speedMs, launchDeg, gravity = 9.81) {
  if (![speedMs, launchDeg, gravity].every(isFiniteNumber) || speedMs < 0 || gravity <= 0) return null
  const vy = speedMs * Math.sin(launchDeg * Math.PI / 180)
  return vy * vy / (2 * gravity)
}


const FIELD_BANDS = [["speedMs", 0, 200, 2, 50, "初速", " m/s"], ["launchDeg", 0, 90, 15, 75, "发射角", " °"], ["gravity", 1, 30, 9, 10.5, "重力加速度", " m/s²"], ["rangeM", 0, 2000, 0, 500, "射程", " m"], ["apexM", 0, 1000, 0, 200, "最高点", " m"]]

export function sanitizeProjectileParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateProjectile(input = {}) {
  const params = sanitizeProjectileParam(input)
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

export function buildProjectileSnapshot(input = {}) {
  const v = validateProjectile(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
