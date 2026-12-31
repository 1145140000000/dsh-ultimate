/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const CLIP_REVIEW_DEFAULTS = Object.freeze({
  version: '3.0.331',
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

export function computeFpsMismatch(sourceFps, clipFps) {
  if (!isFiniteNumber(sourceFps) || !isFiniteNumber(clipFps) || sourceFps <= 0) return null
  return Math.abs(clipFps - sourceFps) / sourceFps
}
export function computeReviewBrake(reviewPasses, defectCount) {
  if (!isFiniteNumber(reviewPasses) || !isFiniteNumber(defectCount)) return null
  return reviewPasses >= 3 || defectCount === 0
}


const FIELD_BANDS = [["reviewPasses", 0, 20, 1, 3, "自查遍数", ""], ["defectCount", 0, 500, 0, 20, "缺陷数", ""], ["sourceFps", 1, 240, 24, 60, "源帧率", " fps"], ["clipFps", 1, 240, 24, 60, "成片帧率", " fps"], ["timestampCoverage", 0, 1, 0.8, 1, "时间戳覆盖率", ""]]

export function sanitizeClipReviewParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateClipReview(input = {}) {
  const params = sanitizeClipReviewParam(input)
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

export function buildClipReviewSnapshot(input = {}) {
  const v = validateClipReview(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
