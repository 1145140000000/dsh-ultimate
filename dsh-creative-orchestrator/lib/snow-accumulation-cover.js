/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const SNOW_COVER_DEFAULTS = Object.freeze({
  version: '3.0.181',
  upThresholdBand: Object.freeze([0.3, 0.8]),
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

export function computeSnowCoverage(normalY, upThreshold, noiseBreak, noiseValue) {
  if (![normalY, upThreshold, noiseBreak, noiseValue].every(isFiniteNumber)) return null
  const edge = clamp((normalY - upThreshold + noiseBreak * (noiseValue - 0.5)) / Math.max(noiseBreak, 1e-6) + 0.5, 0, 1)
  return Math.round(edge * 1e6) / 1e6
}

export function computeSnowSink(sinkDepthM, loadRatio) {
  if (!isFiniteNumber(sinkDepthM) || !isFiniteNumber(loadRatio) || sinkDepthM < 0) return null
  return Math.round(sinkDepthM * clamp(loadRatio, 0, 1) * 1e6) / 1e6
}

const FIELD_BANDS = [["upThreshold", -1, 1, 0.3, 0.8, "朝上阈值", ""], ["noiseBreak", 0, 1, 0.05, 0.5, "噪声破碎", ""], ["sinkDepthM", 0, 2, 0.01, 0.3, "下陷深度", "m"], ["glintDensity", 0, 10000, 10, 2000, "glint 密度", "/m2"]]

export function sanitizeSnowCoverParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateSnowCover(input = {}) {
  const params = sanitizeSnowCoverParam(input)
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

export function buildSnowCoverSnapshot(input = {}) {
  const v = validateSnowCover(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
