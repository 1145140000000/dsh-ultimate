/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const LANDING_FEEL_DEFAULTS = Object.freeze({
  version: '3.0.353',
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

export function computeFallTimeSec(dropHeightM) {
  if (!isFiniteNumber(dropHeightM) || dropHeightM < 0) return null
  return Math.sqrt(2 * dropHeightM / 9.81)
}
export function computeImpactVelocity(dropHeightM) {
  if (!isFiniteNumber(dropHeightM) || dropHeightM < 0) return null
  return Math.sqrt(2 * 9.81 * dropHeightM)
}


const FIELD_BANDS = [["fallSpacingGrowth", 0, 10, 1.2, 3, "下落间距递增", ""], ["compressionPx", 0, 300, 5, 60, "触地下沉", " px"], ["dustSpeedPxS", 0, 5000, 200, 2000, "尘环外扩速度", " px/s"], ["settleFrames", 0, 120, 6, 36, "停稳帧数", ""], ["dropHeightM", 0, 100, 1, 20, "落差", " m"]]

export function sanitizeLandingFeelParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateLandingFeel(input = {}) {
  const params = sanitizeLandingFeelParam(input)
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

export function buildLandingFeelSnapshot(input = {}) {
  const v = validateLandingFeel(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
