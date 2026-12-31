/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const BOKEH_DEFAULTS = Object.freeze({
  version: '3.0.373',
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

export function computeBokehSides(bladeCount, roundness) {
  if (![bladeCount, roundness].every(isFiniteNumber)) return null
  return roundness >= 0.9 ? 0 : Math.round(bladeCount)
}
export function computeBokehDiameter(defocusMm, apertureMm, focalMm) {
  if (![defocusMm, apertureMm, focalMm].every(isFiniteNumber) || focalMm <= 0) return null
  return Math.abs(defocusMm) * apertureMm / focalMm
}


const FIELD_BANDS = [["bladeCount", 3, 24, 7, 11, "叶片数", ""], ["roundness", 0, 1, 0.5, 1, "圆角程度", ""], ["bokehPx", 0, 200, 5, 80, "散景直径", " px"], ["catEyeRatio", 0, 1, 0, 0.3, "猫眼切口比", ""], ["onionRing", 0, 1, 0, 0.1, "洋葱圈纹", ""]]

export function sanitizeBokehParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateBokeh(input = {}) {
  const params = sanitizeBokehParam(input)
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

export function buildBokehSnapshot(input = {}) {
  const v = validateBokeh(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
