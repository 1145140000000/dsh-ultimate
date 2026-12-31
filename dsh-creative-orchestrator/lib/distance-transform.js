/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const DIST_TRANSFORM_DEFAULTS = Object.freeze({
  version: '3.0.275',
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

export function computeChamferDistance(dx, dy) {
  if (!isFiniteNumber(dx) || !isFiniteNumber(dy) || dx < 0 || dy < 0) return null
  const lo = Math.min(dx, dy)
  const hi = Math.max(dx, dy)
  return lo * Math.SQRT2 + (hi - lo)
}
export function computeChamferErrorPct(dx, dy) {
  const approx = computeChamferDistance(dx, dy)
  if (approx === null || (dx === 0 && dy === 0)) return null
  const exact = Math.hypot(dx, dy)
  return Math.abs(approx - exact) / exact * 100
}


const FIELD_BANDS = [["maxDistancePx", 0, 10000, 5, 500, "最大距离", " px"], ["chamferErrorPct", 0, 50, 0, 8, "倒角误差", " %"], ["maskRadiusPx", 1, 100, 2, 20, "掩膜半径", " px"], ["foregroundRatio", 0, 1, 0.05, 0.8, "前景占比", ""], ["skeletonLengthPx", 0, 100000, 50, 10000, "骨架长度", " px"]]

export function sanitizeDistTransformParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateDistTransform(input = {}) {
  const params = sanitizeDistTransformParam(input)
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

export function buildDistTransformSnapshot(input = {}) {
  const v = validateDistTransform(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
