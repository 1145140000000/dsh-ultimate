/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const RAYLEIGH_DEFAULTS = Object.freeze({
  version: '3.0.224',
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

export function computeRayleighRelative(wavelengthNm, referenceNm = 550) {
  if (!isFiniteNumber(wavelengthNm) || !isFiniteNumber(referenceNm) || wavelengthNm <= 0 || referenceNm <= 0) return null
  return Math.pow(referenceNm / wavelengthNm, 4)
}

export function computeScatteringRatio(shortNm, longNm) {
  if (!isFiniteNumber(shortNm) || !isFiniteNumber(longNm) || shortNm <= 0 || longNm <= 0) return null
  return Math.pow(longNm / shortNm, 4)
}


const FIELD_BANDS = [["wavelengthNm", 100, 3000, 380, 750, "波长", " nm"], ["referenceNm", 100, 3000, 450, 650, "参考波长", " nm"], ["relativeIntensity", 0, 100, 0.1, 10, "相对强度", ""], ["opticalDepth", 0, 5, 0, 1, "光学深度", ""], ["particleNm", 0.1, 1000, 0.1, 50, "粒子尺寸", " nm"]]

export function sanitizeRayleighParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateRayleigh(input = {}) {
  const params = sanitizeRayleighParam(input)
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

export function buildRayleighSnapshot(input = {}) {
  const v = validateRayleigh(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
