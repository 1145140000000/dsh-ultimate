/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const PLASTIC_LOOK_DEFAULTS = Object.freeze({
  version: '3.0.355',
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

export function computePlasticScore(contrastRatio, edgeSeparation, perspectiveChange) {
  if (![contrastRatio, edgeSeparation, perspectiveChange].every(isFiniteNumber)) return null
  const flat = [contrastRatio < 2, edgeSeparation < 0.3, perspectiveChange < 0.1].filter(Boolean).length
  return flat
}
export function computePlasticAlarm(contrastRatio, edgeSeparation, perspectiveChange) {
  const s = computePlasticScore(contrastRatio, edgeSeparation, perspectiveChange)
  return s === null ? null : s === 3
}


const FIELD_BANDS = [["contrastRatio", 0, 50, 2, 16, "明暗比", ""], ["edgeSeparation", 0, 1, 0.3, 1, "边缘分离", ""], ["perspectiveChange", 0, 1, 0.1, 1, "透视运动变化", ""], ["shadowDirection", 0, 1, 0.3, 1, "阴影方向性", ""], ["saturationBoost", 0, 2, 0, 0.5, "饱和提升", ""]]

export function sanitizePlasticLookParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validatePlasticLook(input = {}) {
  const params = sanitizePlasticLookParam(input)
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

export function buildPlasticLookSnapshot(input = {}) {
  const v = validatePlasticLook(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
