/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const FROST_ICE_DEFAULTS = Object.freeze({
  version: '3.0.197',
  meltPointC: 0,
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

export function computeFrostCoverage(rate, seconds) {
  if (!isFiniteNumber(rate) || !isFiniteNumber(seconds) || rate < 0 || seconds < 0) return null
  return 1 - Math.exp(-rate * seconds)
}

export function computeSupercoolingC(surfaceTempC) {
  if (!isFiniteNumber(surfaceTempC)) return null
  return Math.max(0, -surfaceTempC)
}


const FIELD_BANDS = [["surfaceTempC", -40, 10, -18, -2, "表面温度", " °C"], ["coverage", 0, 1, 0.15, 0.9, "霜覆盖率", ""], ["growthRate", 0, 1, 0.02, 0.35, "生长率", " /s"], ["iceRoughness", 0, 1, 0.08, 0.55, "冰面粗糙度", ""], ["transmission", 0, 1, 0.2, 0.85, "透射率", ""]]

export function sanitizeFrostIceParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateFrostIce(input = {}) {
  const params = sanitizeFrostIceParam(input)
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

export function buildFrostIceSnapshot(input = {}) {
  const v = validateFrostIce(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
