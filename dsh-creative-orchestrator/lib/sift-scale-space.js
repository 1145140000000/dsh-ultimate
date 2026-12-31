/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const SIFT_DEFAULTS = Object.freeze({
  version: '3.0.262',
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

export function computeSiftK(layersPerOctave) {
  if (!isFiniteNumber(layersPerOctave) || layersPerOctave <= 0) return null
  return Math.pow(2, 1 / layersPerOctave)
}
export function computeSiftSigma(baseSigma, octave, layer, layersPerOctave) {
  if (![baseSigma, octave, layer, layersPerOctave].every(isFiniteNumber) || baseSigma <= 0 || layersPerOctave <= 0) return null
  return baseSigma * Math.pow(2, octave + layer / layersPerOctave)
}


const FIELD_BANDS = [["layersPerOctave", 1, 10, 3, 5, "每倍频程层数", ""], ["octaves", 1, 12, 3, 6, "倍频程数", ""], ["baseSigma", 0.1, 10, 1.2, 2, "基础 σ", ""], ["scaleFactor", 1, 4, 1.1, 1.6, "层间尺度比 k", ""], ["keypointCount", 0, 100000, 100, 10000, "关键点数", ""]]

export function sanitizeSiftParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateSift(input = {}) {
  const params = sanitizeSiftParam(input)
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

export function buildSiftSnapshot(input = {}) {
  const v = validateSift(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
