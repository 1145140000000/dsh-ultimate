/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const DOPPLER_MACH_DEFAULTS = Object.freeze({
  version: '3.0.207',
  soundSpeedMs: 343,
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

export function computeDopplerHz(baseHz, sourceSpeedMs, observerSpeedMs = 0, soundSpeedMs = 343) {
  if (![baseHz, sourceSpeedMs, observerSpeedMs, soundSpeedMs].every(isFiniteNumber)) return null
  if (baseHz <= 0 || soundSpeedMs <= 0) return null
  const denom = soundSpeedMs - sourceSpeedMs
  if (denom <= 0) return null
  return baseHz * (soundSpeedMs + observerSpeedMs) / denom
}

export function computeMachConeDeg(mach) {
  if (!isFiniteNumber(mach) || mach < 1) return null
  return Math.asin(1 / mach) * 180 / Math.PI
}


const FIELD_BANDS = [["sourceSpeedMs", 0, 1500, 0, 340, "声源速度", " m/s"], ["machNumber", 0, 8, 0, 2.5, "马赫数", ""], ["baseFreqHz", 10, 20000, 50, 8000, "基频", " Hz"], ["observerSpeedMs", 0, 400, 0, 60, "观察者速度", " m/s"], ["coneAngleDeg", 0, 90, 10, 90, "马赫锥半角", " °"]]

export function sanitizeDopplerMachParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateDopplerMach(input = {}) {
  const params = sanitizeDopplerMachParam(input)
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

export function buildDopplerMachSnapshot(input = {}) {
  const v = validateDopplerMach(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
