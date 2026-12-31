/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const THREE_POINT_DEFAULTS = Object.freeze({
  version: '3.0.342',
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

export function computeFillStops(keyFillRatio) {
  if (!isFiniteNumber(keyFillRatio) || keyFillRatio <= 0) return null
  return Math.log2(keyFillRatio)
}
export function computePenumbra(lightSizeM, distanceM) {
  if (!isFiniteNumber(lightSizeM) || !isFiniteNumber(distanceM) || distanceM <= 0) return null
  return 2 * Math.atan((lightSizeM / 2) / distanceM) * 180 / Math.PI
}


const FIELD_BANDS = [["keyFillRatio", 0, 50, 2, 8, "主辅光比", ""], ["rimRatio", 0, 10, 0.5, 3, "轮廓光比", ""], ["lightSizeM", 0.01, 20, 0.5, 5, "灯面尺寸", " m"], ["shadowSoftness", 0, 1, 0.2, 0.8, "影边柔度", ""], ["aoStrength", 0, 2, 0, 1, "AO 强度", ""]]

export function sanitizeThreePointParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateThreePoint(input = {}) {
  const params = sanitizeThreePointParam(input)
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

export function buildThreePointSnapshot(input = {}) {
  const v = validateThreePoint(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
