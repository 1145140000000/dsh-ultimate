/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const MAINS_FLICKER_DEFAULTS = Object.freeze({
  version: '3.0.238',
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

export function computeFlickerCycles(shutterSec, mainsHz) {
  if (!isFiniteNumber(shutterSec) || !isFiniteNumber(mainsHz) || shutterSec <= 0 || mainsHz <= 0) return null
  return shutterSec * 2 * mainsHz
}
export function computeBandingPhase(shutterSec, mainsHz) {
  const c = computeFlickerCycles(shutterSec, mainsHz)
  if (c === null) return null
  return Math.abs(c - Math.round(c))
}


const FIELD_BANDS = [["mainsHz", 40, 70, 49, 61, "市电频率", " Hz"], ["shutterSec", 0.0001, 1, 0.001, 0.05, "曝光时间", " s"], ["flickerCycles", 0, 100, 0.5, 10, "曝光内闪烁周期", ""], ["frameRate", 1, 240, 24, 60, "帧率", " fps"], ["bandCount", 0, 100, 0, 10, "条带数", ""]]

export function sanitizeMainsFlickerParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateMainsFlicker(input = {}) {
  const params = sanitizeMainsFlickerParam(input)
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

export function buildMainsFlickerSnapshot(input = {}) {
  const v = validateMainsFlicker(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
