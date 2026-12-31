/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const PHASE_CORRELATION_AUDIO_DEFAULTS = Object.freeze({
  version: '3.0.401',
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

export function computePhaseCorrelationAudioValue(a, b) {
  if (![a, b].every(isFiniteNumber)) return null
  return (1+a)/2
}
export function computePhaseCorrelationAudioFinite(a, b) {
  const v = computePhaseCorrelationAudioValue(a, b)
  return v === null ? null : Number.isFinite(v)
}


const FIELD_BANDS = [["correlation", -1, 1, 0.3, 1, "相位相关", ""], ["monoLossDb", -60, 0, -3, 0, "单声道损失", " dB"], ["lowFreqMonoHz", 20, 500, 80, 150, "低频单声道截止", " Hz"], ["widthRatio", 0, 2, 0.8, 1.4, "立体声宽度比", ""], ["outOfPhaseRatio", 0, 1, 0, 0.1, "反相比", ""]]

export function sanitizePhaseCorrelationAudioParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validatePhaseCorrelationAudio(input = {}) {
  const params = sanitizePhaseCorrelationAudioParam(input)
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

export function buildPhaseCorrelationAudioSnapshot(input = {}) {
  const v = validatePhaseCorrelationAudio(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
