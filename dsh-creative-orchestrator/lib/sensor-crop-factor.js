/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const CROP_FACTOR_DEFAULTS = Object.freeze({
  version: '3.0.236',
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

export function computeEquivalentFocalMm(focalMm, cropFactor) {
  if (!isFiniteNumber(focalMm) || !isFiniteNumber(cropFactor) || focalMm <= 0 || cropFactor <= 0) return null
  return focalMm * cropFactor
}
export function computeCropFactor(sensorDiagMm) {
  if (!isFiniteNumber(sensorDiagMm) || sensorDiagMm <= 0) return null
  return 43.27 / sensorDiagMm
}


const FIELD_BANDS = [["focalMm", 4, 2000, 18, 200, "实际焦距", " mm"], ["cropFactor", 0.5, 10, 1, 2, "裁切系数", "x"], ["equivMm", 4, 4000, 24, 300, "等效焦距", " mm"], ["sensorDiagMm", 5, 100, 20, 45, "传感器对角线", " mm"], ["sensorWidthMm", 5, 60, 17, 36, "传感器宽度", " mm"]]

export function sanitizeCropFactorParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateCropFactor(input = {}) {
  const params = sanitizeCropFactorParam(input)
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

export function buildCropFactorSnapshot(input = {}) {
  const v = validateCropFactor(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
