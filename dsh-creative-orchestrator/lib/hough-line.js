/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const HOUGH_DEFAULTS = Object.freeze({
  version: '3.0.263',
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

export function computeHoughRho(x, y, thetaDeg) {
  if (![x, y, thetaDeg].every(isFiniteNumber)) return null
  const t = thetaDeg * Math.PI / 180
  return x * Math.cos(t) + y * Math.sin(t)
}
export function computeAccumulatorCells(diagPx, rhoStepPx, thetaStepDeg) {
  if (![diagPx, rhoStepPx, thetaStepDeg].every(isFiniteNumber) || diagPx <= 0 || rhoStepPx <= 0 || thetaStepDeg <= 0) return null
  return Math.ceil(2 * diagPx / rhoStepPx) * Math.ceil(180 / thetaStepDeg)
}


const FIELD_BANDS = [["thetaStepDeg", 0.05, 10, 0.5, 2, "θ 步长", " °"], ["rhoStepPx", 0.1, 10, 0.5, 2, "ρ 步长", " px"], ["diagPx", 10, 20000, 500, 8000, "图像对角线", " px"], ["accumulatorCells", 0, 1000000000.0, 10000.0, 5000000.0, "累加器单元数", ""], ["peakVotes", 0, 100000, 30, 5000, "峰值票数", ""]]

export function sanitizeHoughParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateHough(input = {}) {
  const params = sanitizeHoughParam(input)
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

export function buildHoughSnapshot(input = {}) {
  const v = validateHough(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
