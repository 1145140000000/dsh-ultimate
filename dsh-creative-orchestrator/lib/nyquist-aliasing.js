/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const NYQUIST_DEFAULTS = Object.freeze({
  version: '3.0.228',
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

export function computeNyquistHz(sampleRateHz) {
  if (!isFiniteNumber(sampleRateHz) || sampleRateHz <= 0) return null
  return sampleRateHz / 2
}

export function computeAliasHz(signalHz, sampleRateHz) {
  if (!isFiniteNumber(signalHz) || !isFiniteNumber(sampleRateHz) || signalHz < 0 || sampleRateHz <= 0) return null
  const k = Math.round(signalHz / sampleRateHz)
  return Math.abs(signalHz - k * sampleRateHz)
}


const FIELD_BANDS = [["sampleRateHz", 10, 384000, 8000, 96000, "采样率", " Hz"], ["signalHz", 0, 200000, 0, 20000, "信号频率", " Hz"], ["nyquistHz", 5, 192000, 4000, 48000, "奈奎斯特频率", " Hz"], ["aliasHz", 0, 192000, 0, 24000, "混叠频率", " Hz"], ["oversampleRatio", 1, 64, 1, 8, "过采样倍数", ""]]

export function sanitizeNyquistParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateNyquist(input = {}) {
  const params = sanitizeNyquistParam(input)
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

export function buildNyquistSnapshot(input = {}) {
  const v = validateNyquist(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
