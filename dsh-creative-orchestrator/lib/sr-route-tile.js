/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const SR_ROUTE_DEFAULTS = Object.freeze({
  version: '3.0.362',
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

export function computeTileCount(widthPx, heightPx, tilePx, overlapPx) {
  if (![widthPx, heightPx, tilePx, overlapPx].every(isFiniteNumber) || tilePx <= overlapPx || tilePx <= 0) return null
  const step = tilePx - overlapPx
  return Math.ceil(widthPx / step) * Math.ceil(heightPx / step)
}
export function computeOutputPixels(widthPx, heightPx, scaleFactor) {
  if (![widthPx, heightPx, scaleFactor].every(isFiniteNumber) || scaleFactor <= 0) return null
  return widthPx * heightPx * scaleFactor * scaleFactor
}


const FIELD_BANDS = [["tilePx", 0, 2048, 64, 512, "tile 边长", " px"], ["overlapPx", 0, 256, 8, 64, "tile 重叠", " px"], ["scaleFactor", 1, 16, 2, 4, "放大倍率", "x"], ["vramGB", 0, 96, 4, 24, "显存", " GB"], ["fp16", 0, 1, 0, 1, "半精度", ""]]

export function sanitizeSrRouteParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateSrRoute(input = {}) {
  const params = sanitizeSrRouteParam(input)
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

export function buildSrRouteSnapshot(input = {}) {
  const v = validateSrRoute(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
