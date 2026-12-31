/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const FOCUS_STACK_DEFAULTS = Object.freeze({
  version: '3.0.269',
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

export function computeFocusStepMm(dofMm, overlapRatio) {
  if (!isFiniteNumber(dofMm) || !isFiniteNumber(overlapRatio) || dofMm <= 0 || overlapRatio < 0 || overlapRatio >= 1) return null
  return dofMm * (1 - overlapRatio)
}
export function computeFocusShotCount(depthRangeMm, stepMm) {
  if (!isFiniteNumber(depthRangeMm) || !isFiniteNumber(stepMm) || depthRangeMm < 0 || stepMm <= 0) return null
  return Math.ceil(depthRangeMm / stepMm) + 1
}


const FIELD_BANDS = [["dofMm", 0.01, 1000, 0.5, 50, "单张景深", " mm"], ["overlapRatio", 0, 0.95, 0.2, 0.5, "重叠率", ""], ["depthRangeMm", 0.1, 10000, 5, 500, "深度范围", " mm"], ["shotCount", 1, 1000, 3, 100, "拍摄张数", ""], ["stepMm", 0.001, 1000, 0.2, 25, "步距", " mm"]]

export function sanitizeFocusStackParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateFocusStack(input = {}) {
  const params = sanitizeFocusStackParam(input)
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

export function buildFocusStackSnapshot(input = {}) {
  const v = validateFocusStack(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
