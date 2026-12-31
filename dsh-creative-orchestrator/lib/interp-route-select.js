/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const INTERP_ROUTE_DEFAULTS = Object.freeze({
  version: '3.0.358',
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

export function computeInterpRoute(motionPx, hasGpu) {
  if (!isFiniteNumber(motionPx) || motionPx < 0) return null
  if (motionPx > 80) return 'film'
  return hasGpu ? 'rife' : 'minterpolate-mci'
}
export function computeSynthFrameCount(sourceFrames, scaleFactor) {
  if (![sourceFrames, scaleFactor].every(isFiniteNumber) || sourceFrames < 1 || scaleFactor < 1) return null
  return Math.round(sourceFrames * scaleFactor) - sourceFrames
}


const FIELD_BANDS = [["timestep", 0, 1, 0, 1, "中间帧位置", ""], ["motionPx", 0, 500, 0, 80, "帧间位移", " px"], ["gpuFps", 0, 240, 24, 240, "GPU 插帧速度", " fps"], ["licenseOk", 0, 1, 1, 1, "许可合规", ""], ["scaleFactor", 1, 16, 1, 4, "升格倍率", "x"]]

export function sanitizeInterpRouteParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateInterpRoute(input = {}) {
  const params = sanitizeInterpRouteParam(input)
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

export function buildInterpRouteSnapshot(input = {}) {
  const v = validateInterpRoute(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
