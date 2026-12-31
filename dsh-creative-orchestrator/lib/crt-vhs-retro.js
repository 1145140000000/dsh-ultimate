/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const CRT_VHS_DEFAULTS = Object.freeze({
  version: '3.0.200',
  chromaBandwidthMhz: 0.5,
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

export function computeScanlineFactor(y, periodPx, strength) {
  if (![y, periodPx, strength].every(isFiniteNumber) || periodPx <= 0) return null
  const phase = ((y % periodPx) + periodPx) % periodPx / periodPx
  return 1 - clamp(strength, 0, 1) * (0.5 - 0.5 * Math.cos(2 * Math.PI * phase))
}

export function computeChromaBleedPx(bandwidthMhz, widthPx) {
  if (!isFiniteNumber(bandwidthMhz) || !isFiniteNumber(widthPx)) return null
  if (bandwidthMhz <= 0 || widthPx <= 0) return null
  return widthPx / (bandwidthMhz * 100)
}


const FIELD_BANDS = [["scanlineStrength", 0, 1, 0.15, 0.75, "扫描线强度", ""], ["aperturePitchMm", 0.1, 1.2, 0.22, 0.6, "孔径栅距", " mm"], ["chromaBleedPx", 0, 40, 1, 12, "色度串扰", " px"], ["tapeJitterPx", 0, 20, 0.2, 4, "磁带抖动", " px"], ["trackingBandY", 0, 1, 0.05, 0.95, "跟踪带位置", ""]]

export function sanitizeCrtVhsParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateCrtVhs(input = {}) {
  const params = sanitizeCrtVhsParam(input)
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

export function buildCrtVhsSnapshot(input = {}) {
  const v = validateCrtVhs(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
