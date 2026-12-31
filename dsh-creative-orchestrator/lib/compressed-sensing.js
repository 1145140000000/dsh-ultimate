/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const COMPRESSED_SENSING_DEFAULTS = Object.freeze({
  version: '3.0.284',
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

export function computeMeasurementBound(signalDim, sparsity, constantC) {
  if (![signalDim, sparsity, constantC].every(isFiniteNumber) || sparsity <= 0 || signalDim <= sparsity || constantC <= 0) return null
  return Math.ceil(constantC * sparsity * Math.log(signalDim / sparsity))
}
export function computeCompressionRatio(measurements, signalDim) {
  if (!isFiniteNumber(measurements) || !isFiniteNumber(signalDim) || signalDim <= 0 || measurements < 0) return null
  return measurements / signalDim
}


const FIELD_BANDS = [["signalDim", 16, 100000000.0, 1024, 100000000.0, "信号维 n", ""], ["sparsity", 1, 1000000.0, 4, 10000.0, "稀疏度 s", ""], ["measurements", 1, 1000000000.0, 64, 10000000.0, "测量数 m", ""], ["constantC", 0.1, 10, 0.5, 4, "常数 C", ""], ["compressionRatio", 0, 1, 0.01, 0.5, "压缩比 m/n", ""]]

export function sanitizeCompressedSensingParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateCompressedSensing(input = {}) {
  const params = sanitizeCompressedSensingParam(input)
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

export function buildCompressedSensingSnapshot(input = {}) {
  const v = validateCompressedSensing(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
