/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const HAAS_DELAY_DEFAULTS = Object.freeze({
  version: '3.0.245',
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

export function computePathDiffM(delayMs, soundSpeed = 343) {
  if (!isFiniteNumber(delayMs) || !isFiniteNumber(soundSpeed) || delayMs < 0 || soundSpeed <= 0) return null
  return delayMs / 1000 * soundSpeed
}
export function computeFusionMarginMs(delayMs) {
  if (!isFiniteNumber(delayMs) || delayMs < 0) return null
  return 35 - delayMs
}


const FIELD_BANDS = [["delayMs", 0, 500, 1, 35, "延迟差", " ms"], ["pathDiffM", 0, 100, 0.3, 12, "路程差", " m"], ["levelDiffDb", -30, 30, -10, 10, "电平差", " dB"], ["fusionMarginMs", -500, 500, 0, 34, "融合余量", " ms"], ["soundSpeed", 300, 400, 340, 350, "声速", " m/s"]]

export function sanitizeHaasDelayParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateHaasDelay(input = {}) {
  const params = sanitizeHaasDelayParam(input)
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

export function buildHaasDelaySnapshot(input = {}) {
  const v = validateHaasDelay(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
