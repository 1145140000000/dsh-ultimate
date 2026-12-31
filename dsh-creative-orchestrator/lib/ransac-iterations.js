/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const RANSAC_DEFAULTS = Object.freeze({
  version: '3.0.264',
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

export function computeRansacIterations(inlierRatio, sampleSize, successProb) {
  if (![inlierRatio, sampleSize, successProb].every(isFiniteNumber)) return null
  if (inlierRatio <= 0 || inlierRatio >= 1 || sampleSize <= 0 || successProb <= 0 || successProb >= 1) return null
  return Math.ceil(Math.log(1 - successProb) / Math.log(1 - Math.pow(inlierRatio, sampleSize)))
}
export function computeAllInlierProb(inlierRatio, sampleSize) {
  if (!isFiniteNumber(inlierRatio) || !isFiniteNumber(sampleSize) || inlierRatio < 0 || inlierRatio > 1 || sampleSize <= 0) return null
  return Math.pow(inlierRatio, sampleSize)
}


const FIELD_BANDS = [["inlierRatio", 0.01, 0.99, 0.3, 0.9, "内点率 w", ""], ["sampleSize", 1, 50, 2, 8, "最小样本 s", ""], ["successProb", 0.5, 0.9999, 0.95, 0.999, "成功概率 p", ""], ["iterations", 1, 10000000.0, 10, 10000, "迭代数 N", ""], ["thresholdPx", 0.1, 50, 1, 5, "内点阈值", " px"]]

export function sanitizeRansacParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateRansac(input = {}) {
  const params = sanitizeRansacParam(input)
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

export function buildRansacSnapshot(input = {}) {
  const v = validateRansac(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
