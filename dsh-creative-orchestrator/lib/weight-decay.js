/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const WEIGHT_DECAY_DEFAULTS = Object.freeze({
  version: '3.0.304',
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

export function computeShrinkFactor(learningRate, decayLambda) {
  if (!isFiniteNumber(learningRate) || !isFiniteNumber(decayLambda) || learningRate < 0 || decayLambda < 0) return null
  return 1 - learningRate * decayLambda
}
export function computeNormAfterSteps(weightNorm, learningRate, decayLambda, steps) {
  const f = computeShrinkFactor(learningRate, decayLambda)
  if (f === null || !isFiniteNumber(weightNorm) || !isFiniteNumber(steps) || steps < 0) return null
  return weightNorm * Math.pow(f, steps)
}


const FIELD_BANDS = [["decayLambda", 0, 1, 1e-05, 0.1, "衰减 λ", ""], ["learningRate", 1e-08, 1, 1e-05, 0.01, "学习率 η", ""], ["steps", 1, 1000000000.0, 100, 10000000.0, "步数", ""], ["weightNorm", 0, 1000000.0, 0.1, 1000, "权重范数", ""], ["shrinkPerStep", 0, 0.1, 0, 0.001, "每步收缩率", ""]]

export function sanitizeWeightDecayParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateWeightDecay(input = {}) {
  const params = sanitizeWeightDecayParam(input)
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

export function buildWeightDecaySnapshot(input = {}) {
  const v = validateWeightDecay(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
