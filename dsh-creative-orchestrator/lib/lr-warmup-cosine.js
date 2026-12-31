/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const LR_SCHEDULE_DEFAULTS = Object.freeze({
  version: '3.0.305',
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

export function computeCosineLr(peakLr, minRatio, progress) {
  if (![peakLr, minRatio, progress].every(isFiniteNumber) || peakLr < 0 || progress < 0 || progress > 1) return null
  return peakLr * (minRatio + 0.5 * (1 - minRatio) * (1 + Math.cos(Math.PI * progress)))
}
export function computeWarmupSteps(totalSteps, warmupRatio) {
  if (!isFiniteNumber(totalSteps) || !isFiniteNumber(warmupRatio) || totalSteps <= 0 || warmupRatio < 0) return null
  return Math.round(totalSteps * warmupRatio)
}


const FIELD_BANDS = [["peakLr", 1e-08, 1, 1e-05, 0.01, "峰值学习率", ""], ["warmupRatio", 0, 0.5, 0.01, 0.1, "预热占比", ""], ["minRatio", 0, 1, 0, 0.1, "最小学习率比", ""], ["totalSteps", 100, 1000000000.0, 1000, 10000000.0, "总步数", ""], ["progress", 0, 1, 0, 1, "进度", ""]]

export function sanitizeLrScheduleParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateLrSchedule(input = {}) {
  const params = sanitizeLrScheduleParam(input)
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

export function buildLrScheduleSnapshot(input = {}) {
  const v = validateLrSchedule(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
