/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const SNELL_DEFAULTS = Object.freeze({
  version: '3.0.210',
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

export function computeRefractedAngleDeg(incidentDeg, n1, n2) {
  if (![incidentDeg, n1, n2].every(isFiniteNumber) || n1 <= 0 || n2 <= 0) return null
  const s = n1 * Math.sin(incidentDeg * Math.PI / 180) / n2
  if (s > 1) return null
  return Math.asin(s) * 180 / Math.PI
}

export function computeApparentDepthM(realDepthM, n) {
  if (!isFiniteNumber(realDepthM) || !isFiniteNumber(n) || n <= 0 || realDepthM < 0) return null
  return realDepthM / n
}


const FIELD_BANDS = [["incidentDeg", 0, 90, 0, 60, "入射角", " °"], ["indexFrom", 1, 2.5, 1, 1.05, "入射侧折射率", ""], ["indexTo", 1, 2.5, 1.3, 1.6, "折射侧折射率", ""], ["realDepthM", 0, 50, 0, 10, "实深", " m"], ["refractedDeg", 0, 90, 0, 50, "折射角", " °"]]

export function sanitizeSnellParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateSnell(input = {}) {
  const params = sanitizeSnellParam(input)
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

export function buildSnellSnapshot(input = {}) {
  const v = validateSnell(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
