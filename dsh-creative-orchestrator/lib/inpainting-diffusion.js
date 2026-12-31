/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const INPAINT_DEFAULTS = Object.freeze({
  version: '3.0.280',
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

export function computeMaxStableDt(diffusivity, gridStepPx) {
  if (!isFiniteNumber(diffusivity) || !isFiniteNumber(gridStepPx) || diffusivity <= 0 || gridStepPx <= 0) return null
  return gridStepPx * gridStepPx / (4 * diffusivity)
}
export function isDiffusionStable(dt, diffusivity, gridStepPx) {
  const maxDt = computeMaxStableDt(diffusivity, gridStepPx)
  if (maxDt === null || !isFiniteNumber(dt)) return null
  return dt <= maxDt
}


const FIELD_BANDS = [["diffusivity", 0.001, 10, 0.05, 1, "扩散系数 D", ""], ["timeStep", 0.0001, 10, 0.01, 0.25, "时间步 dt", ""], ["gridStepPx", 0.1, 10, 0.5, 2, "网格步 dx", " px"], ["iterations", 1, 100000, 50, 5000, "迭代次数", ""], ["holeRadiusPx", 1, 4096, 4, 256, "破洞半径", " px"]]

export function sanitizeInpaintParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateInpaint(input = {}) {
  const params = sanitizeInpaintParam(input)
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

export function buildInpaintSnapshot(input = {}) {
  const v = validateInpaint(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
