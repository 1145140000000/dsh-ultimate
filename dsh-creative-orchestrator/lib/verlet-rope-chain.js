/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const VERLET_ROPE_DEFAULTS = Object.freeze({
  version: '3.0.195',
  segmentCount: 24,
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

export function computeStretchRatio(length, restLength) {
  if (!isFiniteNumber(length) || !isFiniteNumber(restLength) || restLength <= 0) return null
  return Math.abs(length - restLength) / restLength
}

export function computeVerletStep(pos, prev, accel, dt, damping) {
  if (![pos, prev, accel, dt, damping].every(isFiniteNumber) || dt <= 0) return null
  return pos + (pos - prev) * (1 - clamp(damping, 0, 0.9)) + accel * dt * dt
}


const FIELD_BANDS = [["iterations", 1, 64, 6, 32, "约束迭代", " 次"], ["damping", 0, 0.5, 0.005, 0.08, "阻尼", ""], ["stretchRatio", 0, 1, 0, 0.03, "拉伸率", ""], ["gravityScale", 0, 3, 0.7, 1.3, "重力缩放", ""], ["collisionRadius", 0, 1, 0.01, 0.2, "碰撞半径", " m"]]

export function sanitizeVerletRopeParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateVerletRope(input = {}) {
  const params = sanitizeVerletRopeParam(input)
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

export function buildVerletRopeSnapshot(input = {}) {
  const v = validateVerletRope(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
