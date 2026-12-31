/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const IAIDO_FEEL_DEFAULTS = Object.freeze({
  version: '3.0.351',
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

export function computeBurstRatio(holdFrames, slashFrames) {
  if (!isFiniteNumber(holdFrames) || !isFiniteNumber(slashFrames) || slashFrames <= 0) return null
  return holdFrames / slashFrames
}
export function computeLagMs(envLagFrames, fps) {
  if (!isFiniteNumber(envLagFrames) || !isFiniteNumber(fps) || fps <= 0) return null
  return envLagFrames / fps * 1000
}


const FIELD_BANDS = [["holdFrames", 0, 120, 6, 24, "蓄势帧数", ""], ["arcCompleteness", 0, 1, 0.8, 1, "弧线完整度", ""], ["envLagFrames", 0, 60, 2, 12, "环境滞后帧", ""], ["slashFrames", 1, 60, 2, 8, "出刀帧数", ""], ["fps", 1, 240, 24, 60, "帧率", " fps"]]

export function sanitizeIaidoFeelParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateIaidoFeel(input = {}) {
  const params = sanitizeIaidoFeelParam(input)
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

export function buildIaidoFeelSnapshot(input = {}) {
  const v = validateIaidoFeel(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
