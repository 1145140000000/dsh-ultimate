/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const POLLEN_DRIFT_DEFAULTS = Object.freeze({
  version: '3.0.188',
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

export function computeDensityAtHeight(baseDensity, heightM, scaleM) {
  if (![baseDensity, heightM, scaleM].every(isFiniteNumber) || scaleM <= 0 || heightM < 0) return null
  return Math.round(baseDensity * Math.exp(-heightM / scaleM) * 1e6) / 1e6
}
export function computeBackscatter(cosAngle, gain) {
  if (!isFiniteNumber(cosAngle) || !isFiniteNumber(gain)) return null
  const g = clamp(gain, 0, 10)
  return Math.round((1 + g * Math.pow(clamp(-cosAngle, 0, 1), 4)) * 1e6) / 1e6
}

const FIELD_BANDS = [["driftSpeedMps", 0, 5, 0.05, 0.8, "漂移速度", "m/s"], ["brownianAmpM", 0, 2, 0.01, 0.4, "布朗幅度", "m"], ["backscatterGain", 0, 10, 1, 4, "逆光增益", ""], ["densityHeightScaleM", 0, 100, 2, 30, "密度标高", "m"]]

export function sanitizePollenDriftParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validatePollenDrift(input = {}) {
  const params = sanitizePollenDriftParam(input)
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

export function buildPollenDriftSnapshot(input = {}) {
  const v = validatePollenDrift(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
