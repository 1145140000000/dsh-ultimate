/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const MEAN_SHIFT_DEFAULTS = Object.freeze({
  version: '3.0.277',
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

export function computeMeanShiftVector(weightedSum, weightSum, current) {
  if (![weightedSum, weightSum, current].every(isFiniteNumber) || weightSum <= 0) return null
  return weightedSum / weightSum - current
}
export function hasMeanShiftConverged(shiftPx, thresholdPx) {
  if (!isFiniteNumber(shiftPx) || !isFiniteNumber(thresholdPx) || thresholdPx <= 0) return null
  return Math.abs(shiftPx) < thresholdPx
}


const FIELD_BANDS = [["spatialBandwidthPx", 1, 200, 5, 40, "空间带宽", " px"], ["rangeBandwidth", 0.01, 255, 10, 60, "值域带宽", ""], ["iterations", 1, 200, 3, 30, "迭代次数", ""], ["shiftThresholdPx", 0.001, 10, 0.05, 1, "停止阈值", " px"], ["modeCount", 1, 100000, 5, 2000, "模式数", ""]]

export function sanitizeMeanShiftParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateMeanShift(input = {}) {
  const params = sanitizeMeanShiftParam(input)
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

export function buildMeanShiftSnapshot(input = {}) {
  const v = validateMeanShift(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
