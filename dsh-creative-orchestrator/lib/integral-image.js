/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const INTEGRAL_DEFAULTS = Object.freeze({
  version: '3.0.272',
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

export function computeRectSum(topLeft, topRight, bottomLeft, bottomRight) {
  if (![topLeft, topRight, bottomLeft, bottomRight].every(isFiniteNumber)) return null
  return bottomRight - topRight - bottomLeft + topLeft
}
export function computeRectVariance(mean, meanSquare) {
  if (!isFiniteNumber(mean) || !isFiniteNumber(meanSquare)) return null
  const v = meanSquare - mean * mean
  return v < 0 && v > -1e-9 ? 0 : v
}


const FIELD_BANDS = [["rectWidthPx", 1, 16384, 8, 1024, "矩形宽", " px"], ["rectHeightPx", 1, 16384, 8, 1024, "矩形高", " px"], ["rectSum", 0, 1000000000000.0, 0, 1000000000.0, "矩形和", ""], ["rectMean", 0, 65535, 0, 255, "矩形均值", ""], ["boxRadiusPx", 1, 4096, 2, 256, "盒半径", " px"]]

export function sanitizeIntegralParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateIntegral(input = {}) {
  const params = sanitizeIntegralParam(input)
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

export function buildIntegralSnapshot(input = {}) {
  const v = validateIntegral(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
