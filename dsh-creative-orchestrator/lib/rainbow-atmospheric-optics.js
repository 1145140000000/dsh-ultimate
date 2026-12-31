/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const RAINBOW_DEFAULTS = Object.freeze({
  version: '3.0.201',
  waterIndex: 1.333,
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

export function computePrimaryBowRadiusDeg(n) {
  if (!isFiniteNumber(n) || n <= 1 || n >= 2) return null
  const cosI = Math.sqrt((n * n - 1) / 3)
  const i = Math.acos(cosI)
  const r = Math.asin(Math.sin(i) / n)
  return (4 * r - 2 * i) * 180 / Math.PI
}

export function computeSecondaryBowRadiusDeg(n) {
  if (!isFiniteNumber(n) || n <= 1 || n >= 2) return null
  const cosI = Math.sqrt((n * n - 1) / 8)
  const i = Math.acos(cosI)
  const r = Math.asin(Math.sin(i) / n)
  return 180 - (6 * r - 2 * i) * 180 / Math.PI
}


const FIELD_BANDS = [["sunAltitudeDeg", 0, 90, 0, 42, "太阳高度角", " °"], ["dropletRadiusMm", 0.001, 5, 0.1, 2.5, "雨滴半径", " mm"], ["primaryRadiusDeg", 35, 48, 40.5, 42.5, "主虹半径", " °"], ["secondaryRadiusDeg", 45, 58, 50, 54, "副虹半径", " °"], ["darkBandWidthDeg", 0, 15, 6, 10, "暗带宽度", " °"]]

export function sanitizeRainbowParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateRainbow(input = {}) {
  const params = sanitizeRainbowParam(input)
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

export function buildRainbowSnapshot(input = {}) {
  const v = validateRainbow(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
