/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const ERROR_REPORT_DEFAULTS = Object.freeze({
  version: '3.0.346',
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

export function computeErrorConcentration(maxRegionError, meanError) {
  if (!isFiniteNumber(maxRegionError) || !isFiniteNumber(meanError) || meanError <= 0) return null
  return maxRegionError / meanError
}
export function computeReportComplete(attributedRatio, anomalyRegions) {
  if (!isFiniteNumber(attributedRatio) || !isFiniteNumber(anomalyRegions)) return null
  return anomalyRegions === 0 || attributedRatio >= 0.8
}


const FIELD_BANDS = [["meanError", 0, 1, 0, 0.05, "平均误差", ""], ["maxRegionError", 0, 1, 0, 0.15, "最大分区误差", ""], ["anomalyRegions", 0, 500, 0, 20, "异常区域数", ""], ["attributedRatio", 0, 1, 0.8, 1, "几何归因比", ""], ["iouScore", 0, 1, 0.85, 1, "IoU", ""]]

export function sanitizeErrorReportParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateErrorReport(input = {}) {
  const params = sanitizeErrorReportParam(input)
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

export function buildErrorReportSnapshot(input = {}) {
  const v = validateErrorReport(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
