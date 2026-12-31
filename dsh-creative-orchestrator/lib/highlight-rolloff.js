/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const HIGHLIGHT_ROLLOFF_DEFAULTS = Object.freeze({
  version: '3.0.380',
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

export function computeSoftKnee(x, kneePoint, slope) {
  if (![x, kneePoint, slope].every(isFiniteNumber)) return null
  return x <= kneePoint ? x : kneePoint + (x - kneePoint) * slope
}
export function computeClipRisk(clipRatio) {
  if (!isFiniteNumber(clipRatio)) return null
  return clipRatio > 0.01
}


const FIELD_BANDS = [["kneePoint", 0, 1, 0.6, 0.9, "膝部起点", ""], ["rolloffSlope", 0, 1, 0.1, 0.5, "滚降斜率", ""], ["clipRatio", 0, 1, 0, 0.01, "硬裁切比", ""], ["hueShiftDeg", 0, 90, 0, 5, "色相偏移", "°"], ["headroomStops", 0, 6, 0.5, 3, "高光余量", " stops"]]

export function sanitizeHighlightRolloffParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateHighlightRolloff(input = {}) {
  const params = sanitizeHighlightRolloffParam(input)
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

export function buildHighlightRolloffSnapshot(input = {}) {
  const v = validateHighlightRolloff(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
