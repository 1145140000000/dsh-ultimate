/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const BILATERAL_DEFAULTS = Object.freeze({
  version: '3.0.257',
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

export function computeBilateralWeight(distPx, valueDiff, sigmaS, sigmaR) {
  if (![distPx, valueDiff, sigmaS, sigmaR].every(isFiniteNumber) || sigmaS <= 0 || sigmaR <= 0) return null
  return Math.exp(-(distPx * distPx) / (2 * sigmaS * sigmaS) - (valueDiff * valueDiff) / (2 * sigmaR * sigmaR))
}
export function computeWindowRadius(sigmaS) {
  if (!isFiniteNumber(sigmaS) || sigmaS <= 0) return null
  return Math.ceil(2.5 * sigmaS)
}


const FIELD_BANDS = [["sigmaS", 0.1, 100, 1, 10, "空间 σs", " px"], ["sigmaR", 0.001, 10, 0.02, 0.5, "值域 σr", ""], ["windowRadius", 1, 200, 2, 30, "窗口半径", " px"], ["noiseSigma", 0, 1, 0.005, 0.2, "噪声 σ", ""], ["edgeKeepRatio", 0, 1, 0.7, 1, "边缘保持率", ""]]

export function sanitizeBilateralParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateBilateral(input = {}) {
  const params = sanitizeBilateralParam(input)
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

export function buildBilateralSnapshot(input = {}) {
  const v = validateBilateral(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
