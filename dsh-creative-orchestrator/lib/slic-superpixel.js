/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const SLIC_DEFAULTS = Object.freeze({
  version: '3.0.286',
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

export function computeGridStep(pixelCount, superpixels) {
  if (!isFiniteNumber(pixelCount) || !isFiniteNumber(superpixels) || pixelCount <= 0 || superpixels <= 0) return null
  return Math.sqrt(pixelCount / superpixels)
}
export function computeSlicDistance(colorDist, spatialDist, compactness, gridStep) {
  if (![colorDist, spatialDist, compactness, gridStep].every(isFiniteNumber) || compactness <= 0 || gridStep <= 0) return null
  const a = colorDist / compactness
  const b = spatialDist / gridStep
  return Math.sqrt(a * a + b * b)
}


const FIELD_BANDS = [["pixelCount", 100, 100000000.0, 100000.0, 100000000.0, "像素数 N", ""], ["superpixels", 10, 1000000.0, 200, 20000.0, "超像素数 K", ""], ["compactness", 1, 100, 5, 40, "紧致度 m", ""], ["iterations", 1, 50, 5, 15, "迭代数", ""], ["gridStepPx", 1, 1000, 8, 80, "网格步距 S", " px"]]

export function sanitizeSlicParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateSlic(input = {}) {
  const params = sanitizeSlicParam(input)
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

export function buildSlicSnapshot(input = {}) {
  const v = validateSlic(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
