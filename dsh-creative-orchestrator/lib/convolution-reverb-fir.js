/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const CONVOLUTION_DEFAULTS = Object.freeze({
  version: '3.0.230',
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

export function computeConvolutionLength(signalSamples, irSamples) {
  if (!isFiniteNumber(signalSamples) || !isFiniteNumber(irSamples) || signalSamples < 1 || irSamples < 1) return null
  return signalSamples + irSamples - 1
}

export function computeFftBlockSize(signalSamples, irSamples) {
  const len = computeConvolutionLength(signalSamples, irSamples)
  if (len === null) return null
  return Math.pow(2, Math.ceil(Math.log2(len)))
}


const FIELD_BANDS = [["signalSamples", 1, 100000000.0, 1024, 10000000.0, "信号长度", " 样本"], ["irSamples", 1, 10000000.0, 1024, 500000.0, "冲激响应长度", " 样本"], ["sampleRateHz", 8000, 192000, 44100, 96000, "采样率", " Hz"], ["blockSize", 16, 1048576, 256, 16384, "块长", " 样本"], ["latencyMs", 0, 1000, 0, 50, "延迟", " ms"]]

export function sanitizeConvolutionParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateConvolution(input = {}) {
  const params = sanitizeConvolutionParam(input)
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

export function buildConvolutionSnapshot(input = {}) {
  const v = validateConvolution(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
