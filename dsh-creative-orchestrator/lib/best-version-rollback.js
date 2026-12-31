/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const ROLLBACK_DEFAULTS = Object.freeze({
  version: '3.0.347',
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

export function computeDominates(newErrors, bestErrors) {
  if (!Array.isArray(newErrors) || !Array.isArray(bestErrors) || newErrors.length !== bestErrors.length || !newErrors.length) return null
  return newErrors.every((e, i) => isFiniteNumber(e) && isFiniteNumber(bestErrors[i]) && e <= bestErrors[i])
}
export function computeShouldRollback(currentError, bestError, threshold) {
  if (![currentError, bestError, threshold].every(isFiniteNumber)) return null
  return currentError > bestError + threshold
}


const FIELD_BANDS = [["frontError", 0, 1, 0, 0.05, "正面误差", ""], ["sideError", 0, 1, 0, 0.05, "侧面误差", ""], ["bestError", 0, 1, 0, 0.05, "历史最佳误差", ""], ["regressThreshold", 0, 0.5, 0.005, 0.05, "退化阈值", ""], ["snapshotCount", 0, 1000, 1, 100, "快照数", ""]]

export function sanitizeRollbackParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateRollback(input = {}) {
  const params = sanitizeRollbackParam(input)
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

export function buildRollbackSnapshot(input = {}) {
  const v = validateRollback(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
