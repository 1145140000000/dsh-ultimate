/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const DYNAMIC_RANGE_DEFAULTS = Object.freeze({
  version: '3.0.379',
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

export function computeDynamicStops(fullWellE, readNoiseE) {
  if (![fullWellE, readNoiseE].every(isFiniteNumber) || fullWellE <= 0 || readNoiseE <= 0) return null
  return Math.log2(fullWellE / readNoiseE)
}
export function computeUsableStops(fullWellE, readNoiseE, snrFloor) {
  const d = computeDynamicStops(fullWellE, readNoiseE)
  if (d === null || !isFiniteNumber(snrFloor) || snrFloor <= 0) return null
  return d - Math.log2(snrFloor)
}


const FIELD_BANDS = [["fullWellE", 0, 200000, 10000, 100000, "满阱容量", " e-"], ["readNoiseE", 0, 50, 1, 5, "读出噪声", " e-"], ["stops", 0, 20, 10, 15, "动态范围", " stops"], ["dualGainIso", 100, 12800, 400, 3200, "双增益切换 ISO", ""], ["usableStops", 0, 20, 8, 13, "可用档位", " stops"]]

export function sanitizeDynamicRangeParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateDynamicRange(input = {}) {
  const params = sanitizeDynamicRangeParam(input)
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

export function buildDynamicRangeSnapshot(input = {}) {
  const v = validateDynamicRange(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
