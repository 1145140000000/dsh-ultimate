/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const INVERSE_SQUARE_DEFAULTS = Object.freeze({
  version: '3.0.214',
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

export function computeIlluminanceLux(intensityCd, distanceM) {
  if (!isFiniteNumber(intensityCd) || !isFiniteNumber(distanceM) || distanceM <= 0 || intensityCd < 0) return null
  return intensityCd / (distanceM * distanceM)
}

export function computeEvShift(distanceFromM, distanceToM) {
  if (!isFiniteNumber(distanceFromM) || !isFiniteNumber(distanceToM) || distanceFromM <= 0 || distanceToM <= 0) return null
  return -2 * Math.log2(distanceToM / distanceFromM)
}


const FIELD_BANDS = [["intensityCd", 0, 100000, 10, 5000, "光强", " cd"], ["distanceM", 0.05, 100, 0.3, 20, "距离", " m"], ["illuminanceLux", 0, 100000, 10, 2000, "照度", " lux"], ["referenceM", 0.05, 100, 0.3, 10, "参考距离", " m"], ["evShift", -10, 10, -4, 4, "EV 偏移", " EV"]]

export function sanitizeInverseSquareParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateInverseSquare(input = {}) {
  const params = sanitizeInverseSquareParam(input)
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

export function buildInverseSquareSnapshot(input = {}) {
  const v = validateInverseSquare(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
