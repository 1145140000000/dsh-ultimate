/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const HALFTONE_DEFAULTS = Object.freeze({
  version: '3.0.192',
  cmykAngles: Object.freeze([15, 75, 0, 45]),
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

export function computeDotRadiusRatio(coverage) {
  if (!isFiniteNumber(coverage)) return null
  return Math.round(Math.sqrt(clamp(coverage, 0, 1) / Math.PI) * 1e6) / 1e6
}
export function computeEffectiveCoverage(coverage, dotGain) {
  if (!isFiniteNumber(coverage) || !isFiniteNumber(dotGain)) return null
  const c = clamp(coverage, 0, 1)
  return Math.round(clamp(c + dotGain * 4 * c * (1 - c), 0, 1) * 1e6) / 1e6
}

const FIELD_BANDS = [["screenLpi", 0, 600, 60, 300, "网频", "lpi"], ["dotGain", 0, 1, 0.05, 0.35, "点增益", ""], ["angleOffsetDeg", -90, 90, -5, 5, "角度偏移", "deg"], ["minDotRatio", 0, 1, 0.01, 0.1, "最小网点", ""]]

export function sanitizeHalftoneParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateHalftone(input = {}) {
  const params = sanitizeHalftoneParam(input)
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

export function buildHalftoneSnapshot(input = {}) {
  const v = validateHalftone(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
