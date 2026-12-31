/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const TIR_DEFAULTS = Object.freeze({
  version: '3.0.209',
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

export function computeCriticalAngleDeg(n1, n2) {
  if (!isFiniteNumber(n1) || !isFiniteNumber(n2) || n2 <= 0 || n2 >= n1) return null
  return Math.asin(n2 / n1) * 180 / Math.PI
}

export function computeTirMarginDeg(incidentDeg, n1, n2) {
  const c = computeCriticalAngleDeg(n1, n2)
  if (c === null || !isFiniteNumber(incidentDeg)) return null
  return incidentDeg - c
}


const FIELD_BANDS = [["denseIndex", 1, 2.5, 1.3, 1.6, "密介质折射率", ""], ["rareIndex", 1, 2, 1, 1.05, "疏介质折射率", ""], ["incidentDeg", 0, 90, 0, 60, "入射角", " °"], ["criticalDeg", 10, 90, 40, 55, "临界角", " °"], ["fiberNa", 0, 1, 0.1, 0.5, "光纤数值孔径", ""]]

export function sanitizeTirParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateTir(input = {}) {
  const params = sanitizeTirParam(input)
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

export function buildTirSnapshot(input = {}) {
  const v = validateTir(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
