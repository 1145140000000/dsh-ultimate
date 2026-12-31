/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const COMBO_FEEL_DEFAULTS = Object.freeze({
  version: '3.0.352',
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

export function computeFlurryPeriodMs(flurryHz) {
  if (!isFiniteNumber(flurryHz) || flurryHz <= 0) return null
  return 1000 / flurryHz
}
export function computeComboDurationSec(hits, flurryHz, pauseFrames, fps) {
  if (![hits, flurryHz, pauseFrames, fps].every(isFiniteNumber) || flurryHz <= 0 || fps <= 0) return null
  return hits / flurryHz + pauseFrames / fps
}


const FIELD_BANDS = [["flurryHz", 0, 30, 4, 12, "连击频率", " Hz"], ["afterimageDensity", 0, 1, 0.3, 0.9, "残影密度", ""], ["pauseFrames", 0, 60, 4, 12, "静默帧数", ""], ["impactFlashFrames", 0, 10, 1, 1, "闪帧数", ""], ["hits", 1, 200, 3, 50, "连击数", ""]]

export function sanitizeComboFeelParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateComboFeel(input = {}) {
  const params = sanitizeComboFeelParam(input)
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

export function buildComboFeelSnapshot(input = {}) {
  const v = validateComboFeel(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
