/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const EXPOSURE_EV_DEFAULTS = Object.freeze({
  version: '3.0.234',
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

export function computeExposureValue(fNumber, shutterSec) {
  if (!isFiniteNumber(fNumber) || !isFiniteNumber(shutterSec) || fNumber <= 0 || shutterSec <= 0) return null
  return Math.log2(fNumber * fNumber / shutterSec)
}
export function computeStopsBetweenEv(evA, evB) {
  if (!isFiniteNumber(evA) || !isFiniteNumber(evB)) return null
  return evA - evB
}


const FIELD_BANDS = [["fNumber", 0.7, 64, 1.4, 16, "光圈值 f/", ""], ["shutterSec", 0.0001, 60, 0.001, 1, "快门时间", " s"], ["ev", -6, 24, 4, 18, "曝光值 EV", ""], ["iso", 25, 409600, 100, 6400, "ISO", ""], ["stopsDiff", -10, 10, -3, 3, "档位差", " 档"]]

export function sanitizeExposureEvParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateExposureEv(input = {}) {
  const params = sanitizeExposureEvParam(input)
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

export function buildExposureEvSnapshot(input = {}) {
  const v = validateExposureEv(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
