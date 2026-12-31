/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const UV_SEAM_DEFAULTS = Object.freeze({
  version: '3.0.337',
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

export function computeTexelDensity(texturePx, uvAreaRatio, surfaceArea) {
  if (![texturePx, uvAreaRatio, surfaceArea].every(isFiniteNumber) || surfaceArea <= 0) return null
  return texturePx * Math.sqrt(uvAreaRatio) / Math.sqrt(surfaceArea)
}
export function computeSeamOk(seamVisibility, crossSeamErrorPx) {
  if (!isFiniteNumber(seamVisibility) || !isFiniteNumber(crossSeamErrorPx)) return null
  return seamVisibility <= 0.2 && crossSeamErrorPx <= 2
}


const FIELD_BANDS = [["seamVisibility", 0, 1, 0, 0.2, "接缝可见度", ""], ["texelDensityRatio", 0, 10, 0.8, 1.25, "岛密度比", ""], ["crossSeamErrorPx", 0, 100, 0, 2, "跨缝对齐误差", " px"], ["islandCount", 1, 1000, 1, 200, "UV 岛数", ""], ["uvCoverage", 0, 1, 0.5, 0.95, "UV 覆盖率", ""]]

export function sanitizeUvSeamParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateUvSeam(input = {}) {
  const params = sanitizeUvSeamParam(input)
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

export function buildUvSeamSnapshot(input = {}) {
  const v = validateUvSeam(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
