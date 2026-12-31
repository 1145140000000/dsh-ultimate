/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const FFT_RES_DEFAULTS = Object.freeze({
  version: '3.0.229',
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

export function computeBinWidthHz(sampleRateHz, fftSize) {
  if (!isFiniteNumber(sampleRateHz) || !isFiniteNumber(fftSize) || sampleRateHz <= 0 || fftSize <= 0) return null
  return sampleRateHz / fftSize
}

export function computeRecordSeconds(sampleRateHz, sampleCount) {
  if (!isFiniteNumber(sampleRateHz) || !isFiniteNumber(sampleCount) || sampleRateHz <= 0 || sampleCount <= 0) return null
  return sampleCount / sampleRateHz
}


const FIELD_BANDS = [["sampleRateHz", 10, 384000, 8000, 96000, "采样率", " Hz"], ["fftSize", 16, 1048576, 256, 16384, "FFT 点数", ""], ["binWidthHz", 0.001, 10000, 0.5, 100, "频点间隔", " Hz"], ["recordSec", 0.001, 60, 0.02, 2, "记录时长", " s"], ["hopSamples", 1, 65536, 64, 4096, "帧移", " 样本"]]

export function sanitizeFftResParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateFftRes(input = {}) {
  const params = sanitizeFftResParam(input)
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

export function buildFftResSnapshot(input = {}) {
  const v = validateFftRes(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
