/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const GBDT_SHRINKAGE_DEFAULTS = Object.freeze({
  version: '3.0.317',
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

export function computeTotalStep(learningRate, trees) {
  if (!isFiniteNumber(learningRate) || !isFiniteNumber(trees) || learningRate < 0 || trees < 0) return null
  return learningRate * trees
}
export function computeTreesForStep(totalStep, learningRate) {
  if (!isFiniteNumber(totalStep) || !isFiniteNumber(learningRate) || learningRate <= 0) return null
  return Math.ceil(totalStep / learningRate)
}


const FIELD_BANDS = [["learningRate", 0.001, 1, 0.01, 0.3, "学习率 η", ""], ["trees", 1, 100000, 100, 10000, "树数", ""], ["maxDepth", 1, 30, 3, 10, "最大深度", ""], ["subsample", 0.1, 1, 0.5, 1, "行采样比", ""], ["colSample", 0.1, 1, 0.5, 1, "列采样比", ""]]

export function sanitizeGbdtShrinkageParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateGbdtShrinkage(input = {}) {
  const params = sanitizeGbdtShrinkageParam(input)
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

export function buildGbdtShrinkageSnapshot(input = {}) {
  const v = validateGbdtShrinkage(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
