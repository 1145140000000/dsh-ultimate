/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const LK_FLOW_DEFAULTS = Object.freeze({
  version: '3.0.258',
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

export function computeTopLevelDisplacement(maxDisplacementPx, levels) {
  if (!isFiniteNumber(maxDisplacementPx) || !isFiniteNumber(levels) || maxDisplacementPx < 0 || levels < 0) return null
  return maxDisplacementPx / Math.pow(2, levels)
}
export function computeLevelsNeeded(maxDisplacementPx, solvablePx) {
  if (!isFiniteNumber(maxDisplacementPx) || !isFiniteNumber(solvablePx) || maxDisplacementPx <= 0 || solvablePx <= 0) return null
  return Math.max(0, Math.ceil(Math.log2(maxDisplacementPx / solvablePx)))
}


const FIELD_BANDS = [["windowPx", 3, 101, 11, 31, "窗口边长", " px"], ["pyramidLevels", 0, 10, 1, 5, "金字塔层数", ""], ["maxDisplacementPx", 0, 1000, 1, 100, "最大位移", " px"], ["lambdaMin", 0, 1000000000.0, 10, 10000000.0, "λmin 阈值", ""], ["fbErrorPx", 0, 100, 0, 1, "往返一致性误差", " px"]]

export function sanitizeLkFlowParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateLkFlow(input = {}) {
  const params = sanitizeLkFlowParam(input)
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

export function buildLkFlowSnapshot(input = {}) {
  const v = validateLkFlow(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
