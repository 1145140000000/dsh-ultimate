/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const ACTIVE_CONTOUR_DEFAULTS = Object.freeze({
  version: '3.0.287',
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

export function computeInternalEnergy(alpha, beta, firstDerivSq, secondDerivSq) {
  if (![alpha, beta, firstDerivSq, secondDerivSq].every(isFiniteNumber) || alpha < 0 || beta < 0) return null
  return 0.5 * (alpha * firstDerivSq + beta * secondDerivSq)
}
export function computePointSpacing(perimeterPx, points) {
  if (!isFiniteNumber(perimeterPx) || !isFiniteNumber(points) || perimeterPx <= 0 || points <= 0) return null
  return perimeterPx / points
}


const FIELD_BANDS = [["alpha", 0, 10, 0.01, 2, "弹性 α", ""], ["beta", 0, 10, 0, 2, "刚性 β", ""], ["gamma", 0, 10, 0.01, 2, "外能权重 γ", ""], ["points", 8, 10000, 50, 2000, "轮廓点数", ""], ["iterations", 1, 10000, 50, 2000, "迭代数", ""]]

export function sanitizeActiveContourParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateActiveContour(input = {}) {
  const params = sanitizeActiveContourParam(input)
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

export function buildActiveContourSnapshot(input = {}) {
  const v = validateActiveContour(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
