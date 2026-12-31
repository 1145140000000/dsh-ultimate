/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const GRAD_CLIP_DEFAULTS = Object.freeze({
  version: '3.0.306',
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

export function computeClipScale(gradNorm, clipNorm) {
  if (!isFiniteNumber(gradNorm) || !isFiniteNumber(clipNorm) || gradNorm < 0 || clipNorm <= 0) return null
  return gradNorm > clipNorm ? clipNorm / gradNorm : 1
}
export function computeClippedNorm(gradNorm, clipNorm) {
  const s = computeClipScale(gradNorm, clipNorm)
  return s === null ? null : gradNorm * s
}


const FIELD_BANDS = [["clipNorm", 0.001, 1000, 0.1, 10, "裁剪阈值 c", ""], ["gradNorm", 0, 1000000.0, 0, 100, "梯度范数", ""], ["clipRatio", 0, 1, 0, 0.5, "裁剪触发率", ""], ["layers", 1, 1000, 2, 200, "层数", ""], ["spikeRatio", 1, 1000000.0, 1, 100, "尖峰倍数", ""]]

export function sanitizeGradClipParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateGradClip(input = {}) {
  const params = sanitizeGradClipParam(input)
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

export function buildGradClipSnapshot(input = {}) {
  const v = validateGradClip(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
