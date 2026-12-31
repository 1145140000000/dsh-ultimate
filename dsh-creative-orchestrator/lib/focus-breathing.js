/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const FOCUS_BREATHING_DEFAULTS = Object.freeze({
  version: '3.0.374',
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

export function computeBreathingPct(focalNearMm, focalFarMm) {
  if (![focalNearMm, focalFarMm].every(isFiniteNumber) || focalFarMm <= 0) return null
  return Math.abs(focalNearMm - focalFarMm) / focalFarMm * 100
}
export function computeBreathingPass(driftPct) {
  if (!isFiniteNumber(driftPct)) return null
  return driftPct <= 2
}


const FIELD_BANDS = [["focalDriftPct", 0, 30, 0, 2, "焦距漂移", " %"], ["cropCompPct", 0, 30, 0, 5, "裁切补偿", " %"], ["focusRangeM", 0.1, 100, 0.5, 10, "对焦行程", " m"], ["frameShiftPx", 0, 200, 0, 8, "画面位移", " px"], ["cineLens", 0, 1, 0, 1, "电影镜头", ""]]

export function sanitizeFocusBreathingParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateFocusBreathing(input = {}) {
  const params = sanitizeFocusBreathingParam(input)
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

export function buildFocusBreathingSnapshot(input = {}) {
  const v = validateFocusBreathing(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
