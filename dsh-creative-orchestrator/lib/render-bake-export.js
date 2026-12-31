/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const RENDER_BAKE_DEFAULTS = Object.freeze({
  version: '3.0.343',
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

export function computeNoiseAfterSamples(baseNoise, samples) {
  if (!isFiniteNumber(baseNoise) || !isFiniteNumber(samples) || samples <= 0) return null
  return baseNoise / Math.sqrt(samples)
}
export function computeSamplesForNoise(baseNoise, targetNoise) {
  if (!isFiniteNumber(baseNoise) || !isFiniteNumber(targetNoise) || targetNoise <= 0) return null
  return Math.ceil(Math.pow(baseNoise / targetNoise, 2))
}


const FIELD_BANDS = [["samples", 1, 100000, 16, 4096, "采样数", ""], ["noiseLevel", 0, 1, 0, 0.05, "杂点水平", ""], ["renderMinutes", 0, 10000, 0, 240, "渲染分钟", " min"], ["bakeFidelity", 0, 1, 0.9, 1, "烘焙保真", ""], ["denoiseStrength", 0, 1, 0, 0.7, "降噪强度", ""]]

export function sanitizeRenderBakeParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateRenderBake(input = {}) {
  const params = sanitizeRenderBakeParam(input)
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

export function buildRenderBakeSnapshot(input = {}) {
  const v = validateRenderBake(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
