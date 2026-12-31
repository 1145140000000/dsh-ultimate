/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const SHOCKWAVE_DEFAULTS = Object.freeze({
  version: '3.0.185',
  expansionExponent: 0.4,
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

export function computeShockRadiusM(energyMJ, timeSec) {
  if (!isFiniteNumber(energyMJ) || !isFiniteNumber(timeSec) || energyMJ < 0 || timeSec < 0) return null
  return Math.round(Math.pow(energyMJ, 0.2) * Math.pow(timeSec, 0.4) * 10 * 1e6) / 1e6
}
export function computeOverpressureDecay(peakKpa, radiusM, refRadiusM) {
  if (![peakKpa, radiusM, refRadiusM].every(isFiniteNumber) || radiusM <= 0 || refRadiusM <= 0) return null
  return Math.round(peakKpa * Math.pow(refRadiusM / radiusM, 1.5) * 1e6) / 1e6
}

const FIELD_BANDS = [["blastEnergyMJ", 0, 100000, 1, 5000, "爆炸能量", "MJ"], ["overpressureKpa", 0, 10000, 5, 500, "超压", "kPa"], ["dustRingSpeedMps", 0, 500, 5, 80, "尘环速度", "m/s"], ["shockThicknessM", 0, 50, 0.1, 5, "波前厚度", "m"]]

export function sanitizeShockwaveParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateShockwave(input = {}) {
  const params = sanitizeShockwaveParam(input)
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

export function buildShockwaveSnapshot(input = {}) {
  const v = validateShockwave(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
