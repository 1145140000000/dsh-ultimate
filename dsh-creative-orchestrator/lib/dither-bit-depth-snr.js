/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const DITHER_SNR_DEFAULTS = Object.freeze({
  version: '3.0.250',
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

export function computeQuantizationSnrDb(bitDepth) {
  if (!isFiniteNumber(bitDepth) || bitDepth <= 0) return null
  return 6.02 * bitDepth + 1.76
}
export function computeQuantizationLevels(bitDepth) {
  if (!isFiniteNumber(bitDepth) || bitDepth <= 0 || bitDepth > 53) return null
  return Math.pow(2, bitDepth)
}


const FIELD_BANDS = [["bitDepth", 1, 64, 16, 24, "位深", " bit"], ["snrDb", 0, 400, 90, 150, "量化信噪比", " dB"], ["levels", 2, 1000000000.0, 65536, 16777216, "量化级数", ""], ["lsbDb", -200, 0, -150, -90, "LSB 电平", " dB"], ["ditherLsb", 0, 4, 0.5, 1.5, "抖动幅度", " LSB"]]

export function sanitizeDitherSnrParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateDitherSnr(input = {}) {
  const params = sanitizeDitherSnrParam(input)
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

export function buildDitherSnrSnapshot(input = {}) {
  const v = validateDitherSnr(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
