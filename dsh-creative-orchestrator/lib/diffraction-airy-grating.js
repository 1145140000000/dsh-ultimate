/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const DIFFRACTION_DEFAULTS = Object.freeze({
  version: '3.0.223',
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

export function computeAiryRadiusArcsec(wavelengthNm, apertureMm) {
  if (!isFiniteNumber(wavelengthNm) || !isFiniteNumber(apertureMm) || wavelengthNm <= 0 || apertureMm <= 0) return null
  const thetaRad = 1.22 * (wavelengthNm * 1e-9) / (apertureMm * 1e-3)
  return thetaRad * 206265
}

export function computeGratingAngleDeg(wavelengthNm, linesPerMm, order = 1) {
  if (![wavelengthNm, linesPerMm, order].every(isFiniteNumber) || linesPerMm <= 0 || order < 0) return null
  const s = order * wavelengthNm * 1e-6 * linesPerMm
  if (s > 1) return null
  return Math.asin(s) * 180 / Math.PI
}


const FIELD_BANDS = [["wavelengthNm", 100, 3000, 380, 750, "波长", " nm"], ["apertureMm", 0.1, 10000, 5, 500, "口径", " mm"], ["airyArcsec", 0, 1000, 0, 10, "艾里斑角半径", " ″"], ["gratingLinesPerMm", 10, 5000, 100, 2000, "光栅线密度", " /mm"], ["diffractionOrder", 0, 10, 0, 3, "衍射级次", ""]]

export function sanitizeDiffractionParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateDiffraction(input = {}) {
  const params = sanitizeDiffractionParam(input)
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

export function buildDiffractionSnapshot(input = {}) {
  const v = validateDiffraction(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
