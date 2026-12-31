/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const KALMAN_DEFAULTS = Object.freeze({
  version: '3.0.232',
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

export function computeKalmanGain(priorVariance, measureVariance) {
  if (!isFiniteNumber(priorVariance) || !isFiniteNumber(measureVariance)) return null
  if (priorVariance < 0 || measureVariance < 0 || priorVariance + measureVariance <= 0) return null
  return priorVariance / (priorVariance + measureVariance)
}

export function computePosteriorVariance(priorVariance, measureVariance) {
  const k = computeKalmanGain(priorVariance, measureVariance)
  if (k === null) return null
  return (1 - k) * priorVariance
}


const FIELD_BANDS = [["priorVariance", 0, 1000, 0.01, 10, "先验方差 P", ""], ["measureVariance", 0, 1000, 0.01, 10, "测量方差 R", ""], ["processNoise", 0, 100, 0, 1, "过程噪声 Q", ""], ["gain", 0, 1, 0.05, 0.95, "卡尔曼增益 K", ""], ["posteriorVariance", 0, 1000, 0, 5, "后验方差", ""]]

export function sanitizeKalmanParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateKalman(input = {}) {
  const params = sanitizeKalmanParam(input)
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

export function buildKalmanSnapshot(input = {}) {
  const v = validateKalman(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
