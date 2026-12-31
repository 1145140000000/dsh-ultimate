/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const FFT_OCEAN_DEFAULTS = Object.freeze({
  version: '3.0.194',
  gridSize: 256,
  gravity: 9.81,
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

export function computePhillipsPeakWavelength(windSpeed) {
  if (!isFiniteNumber(windSpeed) || windSpeed <= 0) return null
  const L = (windSpeed * windSpeed) / 9.81
  return 2 * Math.PI * L
}

export function computeDispersionOmega(wavenumber) {
  if (!isFiniteNumber(wavenumber) || wavenumber < 0) return null
  return Math.sqrt(9.81 * wavenumber)
}


const FIELD_BANDS = [["windSpeed", 0, 40, 3, 22, "风速", " m/s"], ["choppiness", 0, 3, 0.6, 1.8, "choppiness λ", ""], ["tileSize", 10, 4000, 100, 1500, "平铺尺寸", " m"], ["amplitude", 0, 5, 0.2, 2.5, "谱幅度 A", ""], ["foamBias", -1, 1, -0.2, 0.4, "泡沫偏置", ""]]

export function sanitizeFftOceanParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateFftOcean(input = {}) {
  const params = sanitizeFftOceanParam(input)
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

export function buildFftOceanSnapshot(input = {}) {
  const v = validateFftOcean(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
