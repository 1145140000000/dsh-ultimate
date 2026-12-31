/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const STEREO_DEFAULTS = Object.freeze({
  version: '3.0.266',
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

export function computeStereoDepthM(focalPx, baselineM, disparityPx) {
  if (![focalPx, baselineM, disparityPx].every(isFiniteNumber) || focalPx <= 0 || baselineM <= 0 || disparityPx <= 0) return null
  return focalPx * baselineM / disparityPx
}
export function computeDepthErrorM(depthM, focalPx, baselineM, disparityErrorPx) {
  if (![depthM, focalPx, baselineM, disparityErrorPx].every(isFiniteNumber) || focalPx <= 0 || baselineM <= 0) return null
  return depthM * depthM / (focalPx * baselineM) * disparityErrorPx
}


const FIELD_BANDS = [["baselineM", 0.01, 10, 0.05, 0.5, "基线 B", " m"], ["focalPx", 100, 20000, 800, 8000, "焦距 f", " px"], ["disparityPx", 0.1, 2000, 4, 256, "视差 d", " px"], ["depthM", 0.1, 1000, 0.5, 50, "深度 Z", " m"], ["depthErrorM", 0, 100, 0, 1, "深度误差", " m"]]

export function sanitizeStereoParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateStereo(input = {}) {
  const params = sanitizeStereoParam(input)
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

export function buildStereoSnapshot(input = {}) {
  const v = validateStereo(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
