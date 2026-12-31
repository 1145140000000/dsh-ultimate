/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const GOP_INTERVAL_DEFAULTS = Object.freeze({
  version: '3.0.240',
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

export function computeKeyframeIntervalSec(gopFrames, frameRate) {
  if (!isFiniteNumber(gopFrames) || !isFiniteNumber(frameRate) || gopFrames <= 0 || frameRate <= 0) return null
  return gopFrames / frameRate
}
export function computeAverageSeekFrames(gopFrames) {
  if (!isFiniteNumber(gopFrames) || gopFrames < 1) return null
  return (gopFrames - 1) / 2
}


const FIELD_BANDS = [["gopFrames", 1, 10000, 12, 300, "GOP 长度", " 帧"], ["frameRate", 1, 480, 24, 60, "帧率", " fps"], ["keyframeSec", 0.01, 600, 0.5, 10, "关键帧间隔", " s"], ["seekFrames", 0, 10000, 0, 150, "平均 seek 距离", " 帧"], ["bitrateMbps", 0.1, 1000, 1, 100, "码率", " Mbps"]]

export function sanitizeGopIntervalParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateGopInterval(input = {}) {
  const params = sanitizeGopIntervalParam(input)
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

export function buildGopIntervalSnapshot(input = {}) {
  const v = validateGopInterval(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
