/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const BITS_PER_PIXEL_DEFAULTS = Object.freeze({
  version: '3.0.239',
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

export function computeBitsPerPixel(bitrateMbps, widthPx, heightPx, frameRate) {
  if (![bitrateMbps, widthPx, heightPx, frameRate].every(isFiniteNumber)) return null
  if (bitrateMbps <= 0 || widthPx <= 0 || heightPx <= 0 || frameRate <= 0) return null
  return bitrateMbps * 1e6 / (widthPx * heightPx * frameRate)
}
export function computeBitrateMbps(bpp, widthPx, heightPx, frameRate) {
  if (![bpp, widthPx, heightPx, frameRate].every(isFiniteNumber)) return null
  if (bpp <= 0 || widthPx <= 0 || heightPx <= 0 || frameRate <= 0) return null
  return bpp * widthPx * heightPx * frameRate / 1e6
}


const FIELD_BANDS = [["bitrateMbps", 0.1, 1000, 1, 100, "码率", " Mbps"], ["widthPx", 160, 16384, 1280, 7680, "宽度", " px"], ["heightPx", 120, 8640, 720, 4320, "高度", " px"], ["frameRate", 1, 480, 24, 60, "帧率", " fps"], ["bpp", 0, 10, 0.05, 0.5, "每像素比特", " bpp"]]

export function sanitizeBitsPerPixelParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateBitsPerPixel(input = {}) {
  const params = sanitizeBitsPerPixelParam(input)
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

export function buildBitsPerPixelSnapshot(input = {}) {
  const v = validateBitsPerPixel(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
