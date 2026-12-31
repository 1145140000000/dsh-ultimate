/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const RAIN_WET_DEFAULTS = Object.freeze({
  version: '3.0.182',
  fallSpeedBand: Object.freeze([5, 12]),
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

export function computeStreakLengthM(fallSpeedMps, exposureSec) {
  if (!isFiniteNumber(fallSpeedMps) || !isFiniteNumber(exposureSec) || fallSpeedMps < 0 || exposureSec < 0) return null
  return Math.round(fallSpeedMps * exposureSec * 1e6) / 1e6
}

export function computeWetRoughness(dryRoughness, wetRoughnessDrop, wetness) {
  if (![dryRoughness, wetRoughnessDrop, wetness].every(isFiniteNumber)) return null
  return Math.round(clamp(dryRoughness - wetRoughnessDrop * clamp(wetness, 0, 1), 0.02, 1) * 1e6) / 1e6
}

const FIELD_BANDS = [["fallSpeedMps", 0, 30, 5, 12, "下落速度", "m/s"], ["streakStretch", 0, 10, 1, 4, "拉伸比", ""], ["wetRoughnessDrop", 0, 1, 0.1, 0.6, "粗糙度下降", ""], ["rippleStrength", 0, 2, 0.05, 0.8, "涟漪强度", ""]]

export function sanitizeRainWetParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateRainWet(input = {}) {
  const params = sanitizeRainWetParam(input)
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

export function buildRainWetSnapshot(input = {}) {
  const v = validateRainWet(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
