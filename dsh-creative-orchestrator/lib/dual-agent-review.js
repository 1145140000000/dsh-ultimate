/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const DUAL_AGENT_DEFAULTS = Object.freeze({
  version: '3.0.333',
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

export function computeIsolationOk(reviewerProjectAccess, timestampedRatio) {
  if (!isFiniteNumber(reviewerProjectAccess) || !isFiniteNumber(timestampedRatio)) return null
  return reviewerProjectAccess === 0 && timestampedRatio >= 0.8
}
export function computeMinimalFix(timeShiftSec, fixScopeRatio) {
  if (!isFiniteNumber(timeShiftSec) || !isFiniteNumber(fixScopeRatio)) return null
  return timeShiftSec <= 3 && fixScopeRatio <= 0.3
}


const FIELD_BANDS = [["reviewerProjectAccess", 0, 1, 0, 0, "审片碰工程", ""], ["timestampedRatio", 0, 1, 0.8, 1, "时间戳缺陷比", ""], ["timeShiftSec", 0, 30, 0, 3, "时序错开", " s"], ["sameFramePairs", 0, 100, 1, 50, "同帧对照对", ""], ["fixScopeRatio", 0, 1, 0, 0.3, "修复范围比", ""]]

export function sanitizeDualAgentParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateDualAgent(input = {}) {
  const params = sanitizeDualAgentParam(input)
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

export function buildDualAgentSnapshot(input = {}) {
  const v = validateDualAgent(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
