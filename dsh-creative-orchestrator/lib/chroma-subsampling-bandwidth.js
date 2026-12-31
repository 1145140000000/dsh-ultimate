/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const CHROMA_DEFAULTS = Object.freeze({
  version: '3.0.227',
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

export function computeRawBitrateMbps(widthPx, heightPx, frameRate, samplesPerPixel, bitDepth = 8) {
  if (![widthPx, heightPx, frameRate, samplesPerPixel, bitDepth].every(isFiniteNumber)) return null
  if (widthPx <= 0 || heightPx <= 0 || frameRate <= 0 || samplesPerPixel <= 0 || bitDepth <= 0) return null
  return widthPx * heightPx * frameRate * samplesPerPixel * bitDepth / 1e6
}

export function computeSamplesPerPixel(chromaSamplesPer4) {
  if (!isFiniteNumber(chromaSamplesPer4) || chromaSamplesPer4 < 0 || chromaSamplesPer4 > 8) return null
  return 1 + chromaSamplesPer4 / 4
}


const FIELD_BANDS = [["widthPx", 16, 16384, 640, 7680, "宽度", " px"], ["heightPx", 16, 16384, 360, 4320, "高度", " px"], ["frameRate", 1, 240, 24, 60, "帧率", " fps"], ["samplesPerPixel", 0.5, 4, 1.5, 3, "每像素样本", ""], ["bitDepth", 1, 16, 8, 12, "位深", " bit"]]

export function sanitizeChromaParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateChroma(input = {}) {
  const params = sanitizeChromaParam(input)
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

export function buildChromaSnapshot(input = {}) {
  const v = validateChroma(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
