/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const ITER_BRAKE_DEFAULTS = Object.freeze({
  version: '3.0.348',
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

export function computeBrakeState(iterationsUsed, maxIterations, currentError, errorThreshold) {
  if (![iterationsUsed, maxIterations, currentError, errorThreshold].every(isFiniteNumber)) return null
  if (currentError <= errorThreshold) return 'converged'
  if (iterationsUsed >= maxIterations) return 'max-iterations'
  return 'continue'
}
export function computeOscillation(errors) {
  if (!Array.isArray(errors) || errors.length < 3 || !errors.every(isFiniteNumber)) return null
  let flips = 0
  for (let i = 2; i < errors.length; i++) if ((errors[i] - errors[i-1]) * (errors[i-1] - errors[i-2]) < 0) flips++
  return flips
}


const FIELD_BANDS = [["maxIterations", 1, 1000, 3, 50, "最大迭代", ""], ["iterationsUsed", 0, 1000, 0, 50, "已用迭代", ""], ["errorThreshold", 0, 1, 0.001, 0.05, "误差阈值", ""], ["currentError", 0, 1, 0, 0.05, "当前误差", ""], ["deliverables", 0, 10, 3, 3, "交付件数", ""]]

export function sanitizeIterBrakeParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateIterBrake(input = {}) {
  const params = sanitizeIterBrakeParam(input)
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

export function buildIterBrakeSnapshot(input = {}) {
  const v = validateIterBrake(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
