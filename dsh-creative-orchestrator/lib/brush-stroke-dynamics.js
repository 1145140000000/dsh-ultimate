/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const BRUSH_STROKE_DYNAMICS_DEFAULTS = Object.freeze({
  version: '3.0.537',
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

export function computeBrushStrokeDynamicsValue(a, b) {
  if (![a, b].every(isFiniteNumber)) return null
  return a*b
}
export function computeBrushStrokeDynamicsFinite(a, b) {
  const v = computeBrushStrokeDynamicsValue(a, b)
  return v === null ? null : Number.isFinite(v)
}


const FIELD_BANDS = [["pressureWidthGain", 0, 3, 0.5, 1.5, "压感笔宽增益", ""], ["tiltFlowGain", 0, 3, 0, 1, "倾斜流量增益", ""], ["strokeSpacingRatio", 0, 1, 0.05, 0.25, "笔触间距比", ""], ["jitterSmoothRatio", 0, 1, 0.5, 0.95, "抖动平滑率", ""], ["velocityLagMs", 0, 200, 0, 30, "速度滞后", " ms"]]

export function sanitizeBrushStrokeDynamicsParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateBrushStrokeDynamics(input = {}) {
  const params = sanitizeBrushStrokeDynamicsParam(input)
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

export function buildBrushStrokeDynamicsSnapshot(input = {}) {
  const v = validateBrushStrokeDynamics(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
