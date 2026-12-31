/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const GRAPH_CUT_DEFAULTS = Object.freeze({
  version: '3.0.278',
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

export function computeGraphCutEnergy(dataCost, smoothCost, lambdaWeight) {
  if (![dataCost, smoothCost, lambdaWeight].every(isFiniteNumber) || dataCost < 0 || smoothCost < 0 || lambdaWeight < 0) return null
  return dataCost + lambdaWeight * smoothCost
}
export function computePottsPenalty(labelA, labelB, weight) {
  if (!isFiniteNumber(weight) || weight < 0) return null
  return labelA === labelB ? 0 : weight
}


const FIELD_BANDS = [["lambdaWeight", 0, 100, 0.5, 10, "平滑权重 λ", ""], ["dataCost", 0, 1000000000.0, 0, 1000000.0, "数据项", ""], ["smoothCost", 0, 1000000000.0, 0, 1000000.0, "平滑项", ""], ["labelCount", 2, 1000, 2, 50, "标签数", ""], ["boundaryPenalty", 0, 1000, 1, 50, "边界惩罚", ""]]

export function sanitizeGraphCutParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateGraphCut(input = {}) {
  const params = sanitizeGraphCutParam(input)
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

export function buildGraphCutSnapshot(input = {}) {
  const v = validateGraphCut(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
