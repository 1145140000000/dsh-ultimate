/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const NORMAL_CHOICE_DEFAULTS = Object.freeze({
  version: '3.0.341',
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

export function computeBumpChoice(silhouetteNeeded, heightMm, meshDensityK) {
  if (![silhouetteNeeded, heightMm, meshDensityK].every(isFiniteNumber)) return null
  if (silhouetteNeeded >= 0.5 && heightMm > 1) return meshDensityK >= 100 ? 'displacement' : 'needs-denser-mesh'
  return 'normal'
}
export function computeHeightAngle(heightMm, viewDistanceM) {
  if (!isFiniteNumber(heightMm) || !isFiniteNumber(viewDistanceM) || viewDistanceM <= 0) return null
  return Math.atan((heightMm / 1000) / viewDistanceM) * 180 / Math.PI
}


const FIELD_BANDS = [["heightMm", 0, 100, 0, 5, "起伏高度", " mm"], ["silhouetteNeeded", 0, 1, 0, 1, "需改轮廓", ""], ["meshDensityK", 0, 10000, 10, 2000, "网格面数", " k"], ["viewDistanceM", 0, 1000, 0.5, 50, "观看距离", " m"], ["texturePx", 256, 8192, 1024, 4096, "贴图边长", " px"]]

export function sanitizeNormalChoiceParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateNormalChoice(input = {}) {
  const params = sanitizeNormalChoiceParam(input)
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

export function buildNormalChoiceSnapshot(input = {}) {
  const v = validateNormalChoice(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
