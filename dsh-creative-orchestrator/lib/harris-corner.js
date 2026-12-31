/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const HARRIS_DEFAULTS = Object.freeze({
  version: '3.0.261',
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

export function computeHarrisResponse(lambda1, lambda2, k) {
  if (![lambda1, lambda2, k].every(isFiniteNumber) || lambda1 < 0 || lambda2 < 0 || k <= 0) return null
  const trace = lambda1 + lambda2
  return lambda1 * lambda2 - k * trace * trace
}
export function classifyHarris(lambda1, lambda2, k) {
  const r = computeHarrisResponse(lambda1, lambda2, k)
  if (r === null) return null
  if (r > 0) return 'corner'
  if (r < 0) return 'edge'
  return 'flat'
}


const FIELD_BANDS = [["kFactor", 0.01, 0.2, 0.04, 0.06, "k 系数", ""], ["responseR", -1000000000000.0, 1000000000000.0, 0, 10000000000.0, "响应 R", ""], ["lambda1", 0, 1000000000.0, 10, 10000000.0, "特征值 λ1", ""], ["lambda2", 0, 1000000000.0, 10, 10000000.0, "特征值 λ2", ""], ["cornerCount", 0, 100000, 50, 5000, "角点数", ""]]

export function sanitizeHarrisParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateHarris(input = {}) {
  const params = sanitizeHarrisParam(input)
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

export function buildHarrisSnapshot(input = {}) {
  const v = validateHarris(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
