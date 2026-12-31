/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const GRANULAR_AVALANCHE_DEFAULTS = Object.freeze({
  version: '3.0.205',
  gravity: 9.81,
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

export function computeRunoutM(dropHeightM, reposeDeg) {
  if (!isFiniteNumber(dropHeightM) || !isFiniteNumber(reposeDeg)) return null
  if (dropHeightM < 0 || reposeDeg <= 0 || reposeDeg >= 90) return null
  return dropHeightM / Math.tan(reposeDeg * Math.PI / 180)
}

export function computeSlopeSafetyFactor(reposeDeg, slopeDeg) {
  if (!isFiniteNumber(reposeDeg) || !isFiniteNumber(slopeDeg)) return null
  if (reposeDeg <= 0 || slopeDeg <= 0 || slopeDeg >= 90) return null
  return Math.tan(reposeDeg * Math.PI / 180) / Math.tan(slopeDeg * Math.PI / 180)
}


const FIELD_BANDS = [["reposeAngleDeg", 5, 70, 30, 45, "休止角", " °"], ["slopeAngleDeg", 0, 80, 0, 40, "坡面角度", " °"], ["dropHeightM", 0, 500, 0.1, 80, "落差高度", " m"], ["frictionCoeff", 0, 2, 0.4, 0.9, "颗粒摩擦系数", ""], ["flowSpeedMs", 0, 80, 0.1, 35, "颗粒流速", " m/s"]]

export function sanitizeGranularAvalancheParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateGranularAvalanche(input = {}) {
  const params = sanitizeGranularAvalancheParam(input)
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

export function buildGranularAvalancheSnapshot(input = {}) {
  const v = validateGranularAvalanche(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
