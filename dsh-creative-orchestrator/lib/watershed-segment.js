/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const WATERSHED_DEFAULTS = Object.freeze({
  version: '3.0.276',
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

export function computeOversegmentationRatio(regionCount, markerCount) {
  if (!isFiniteNumber(regionCount) || !isFiniteNumber(markerCount) || markerCount <= 0 || regionCount < 0) return null
  return regionCount / markerCount
}
export function computeMergedRegionCount(regionCount, mergeRatio) {
  if (!isFiniteNumber(regionCount) || !isFiniteNumber(mergeRatio) || regionCount < 0 || mergeRatio < 0 || mergeRatio > 1) return null
  return Math.round(regionCount * (1 - mergeRatio))
}


const FIELD_BANDS = [["markerCount", 1, 100000, 5, 1000, "标记数", ""], ["regionCount", 1, 100000, 5, 1000, "区域数", ""], ["gradientThreshold", 0, 1, 0.05, 0.5, "梯度阈值", ""], ["mergeRatio", 0, 1, 0, 0.5, "区域合并比", ""], ["boundaryLengthPx", 0, 1000000, 100, 50000, "边界长度", " px"]]

export function sanitizeWatershedParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateWatershed(input = {}) {
  const params = sanitizeWatershedParam(input)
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

export function buildWatershedSnapshot(input = {}) {
  const v = validateWatershed(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
