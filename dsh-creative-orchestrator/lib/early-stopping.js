/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const EARLY_STOPPING_DEFAULTS = Object.freeze({
  version: '3.0.312',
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

export function computeWastedEpochs(epochsRun, bestEpoch) {
  if (!isFiniteNumber(epochsRun) || !isFiniteNumber(bestEpoch) || epochsRun < bestEpoch) return null
  return epochsRun - bestEpoch
}
export function computeImprovement(bestLoss, newLoss) {
  if (!isFiniteNumber(bestLoss) || !isFiniteNumber(newLoss)) return null
  return bestLoss - newLoss
}


const FIELD_BANDS = [["patience", 1, 1000, 3, 50, "耐心轮数", ""], ["minDelta", 0, 1, 0, 0.01, "最小改善", ""], ["bestEpoch", 1, 100000, 5, 1000, "最佳轮", ""], ["epochsRun", 1, 100000, 10, 2000, "已跑轮数", ""], ["valLoss", 0, 1000, 0.01, 10, "验证损失", ""]]

export function sanitizeEarlyStoppingParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateEarlyStopping(input = {}) {
  const params = sanitizeEarlyStoppingParam(input)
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

export function buildEarlyStoppingSnapshot(input = {}) {
  const v = validateEarlyStopping(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
