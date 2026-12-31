/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const TIME_STRETCH_DEFAULTS = Object.freeze({
  version: '3.0.248',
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

export function computeStretchedSeconds(inputSec, stretchRatio) {
  if (!isFiniteNumber(inputSec) || !isFiniteNumber(stretchRatio) || inputSec <= 0 || stretchRatio <= 0) return null
  return inputSec * stretchRatio
}
export function computeTempoChangePct(stretchRatio) {
  if (!isFiniteNumber(stretchRatio) || stretchRatio <= 0) return null
  return (1 / stretchRatio - 1) * 100
}


const FIELD_BANDS = [["inputSec", 0.01, 3600, 1, 600, "输入时长", " s"], ["stretchRatio", 0.1, 10, 0.5, 2, "伸缩比", "x"], ["outputSec", 0.01, 7200, 1, 1200, "输出时长", " s"], ["tempoChangePct", -90, 900, -50, 100, "速度变化", " %"], ["windowMs", 1, 500, 10, 100, "分析窗", " ms"]]

export function sanitizeTimeStretchParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateTimeStretch(input = {}) {
  const params = sanitizeTimeStretchParam(input)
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

export function buildTimeStretchSnapshot(input = {}) {
  const v = validateTimeStretch(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
