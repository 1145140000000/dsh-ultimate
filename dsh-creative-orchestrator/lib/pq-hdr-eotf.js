/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const PQ_HDR_DEFAULTS = Object.freeze({
  version: '3.0.252',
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

export function computePqLuminanceNit(codeValue) {
  if (!isFiniteNumber(codeValue) || codeValue < 0 || codeValue > 1) return null
  const m1 = 0.1593017578125, m2 = 78.84375
  const c1 = 0.8359375, c2 = 18.8515625, c3 = 18.6875
  const p = Math.pow(codeValue, 1 / m2)
  const num = Math.max(p - c1, 0)
  const den = c2 - c3 * p
  if (den <= 0) return null
  return 10000 * Math.pow(num / den, 1 / m1)
}
export function computePqHeadroomStops(codeValue, peakNit) {
  const l = computePqLuminanceNit(codeValue)
  if (l === null || !isFiniteNumber(peakNit) || peakNit <= 0 || l <= 0) return null
  return Math.log2(peakNit / l)
}


const FIELD_BANDS = [["codeValue", 0, 1, 0, 1, "归一化码值", ""], ["luminanceNit", 0, 10000, 0, 4000, "亮度", " nit"], ["peakNit", 100, 10000, 600, 4000, "峰值亮度", " nit"], ["bitDepth", 8, 16, 10, 12, "位深", " bit"], ["codeStepNit", 0, 100, 0, 5, "码值步进亮度", " nit"]]

export function sanitizePqHdrParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validatePqHdr(input = {}) {
  const params = sanitizePqHdrParam(input)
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

export function buildPqHdrSnapshot(input = {}) {
  const v = validatePqHdr(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
