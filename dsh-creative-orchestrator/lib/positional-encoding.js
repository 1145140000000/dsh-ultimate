/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const POSITIONAL_ENCODING_DEFAULTS = Object.freeze({
  version: '3.0.319',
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

export function computeWavelength(dimIndex, modelDim, base) {
  if (![dimIndex, modelDim, base].every(isFiniteNumber) || modelDim <= 0 || base <= 0) return null
  return 2 * Math.PI * Math.pow(base, (2 * dimIndex) / modelDim)
}
export function computeAngularFreq(dimIndex, modelDim, base) {
  const w = computeWavelength(dimIndex, modelDim, base)
  return w === null ? null : (2 * Math.PI) / w
}


const FIELD_BANDS = [["modelDim", 16, 16384, 256, 8192, "模型维 d", ""], ["dimIndex", 0, 8192, 0, 4096, "维度序号 i", ""], ["base", 100, 1000000.0, 1000, 50000, "基数", ""], ["wavelength", 1, 1000000000.0, 10, 100000000.0, "波长", ""], ["maxPos", 128, 10000000.0, 1024, 1000000.0, "最大位置", ""]]

export function sanitizePositionalEncodingParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validatePositionalEncoding(input = {}) {
  const params = sanitizePositionalEncodingParam(input)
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

export function buildPositionalEncodingSnapshot(input = {}) {
  const v = validatePositionalEncoding(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
