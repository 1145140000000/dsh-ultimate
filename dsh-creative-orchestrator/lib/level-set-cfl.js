/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const LEVEL_SET_DEFAULTS = Object.freeze({
  version: '3.0.288',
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

export function computeCflDt(gridDx, maxSpeed) {
  if (!isFiniteNumber(gridDx) || !isFiniteNumber(maxSpeed) || gridDx <= 0 || maxSpeed <= 0) return null
  return gridDx / maxSpeed
}
export function computeStepsNeeded(distancePx, maxSpeed, dt) {
  if (![distancePx, maxSpeed, dt].every(isFiniteNumber) || distancePx < 0 || maxSpeed <= 0 || dt <= 0) return null
  return Math.ceil(distancePx / (maxSpeed * dt))
}


const FIELD_BANDS = [["gridDx", 0.01, 100, 0.5, 4, "网格距 dx", " px"], ["maxSpeed", 0.001, 100, 0.1, 5, "最大速度 |F|", ""], ["dt", 0.0001, 10, 0.01, 0.5, "时间步 dt", ""], ["bandWidthPx", 1, 200, 4, 40, "窄带宽", " px"], ["reinitEvery", 1, 1000, 5, 100, "重初始化间隔", " 步"]]

export function sanitizeLevelSetParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateLevelSet(input = {}) {
  const params = sanitizeLevelSetParam(input)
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

export function buildLevelSetSnapshot(input = {}) {
  const v = validateLevelSet(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
