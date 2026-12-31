/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const THIN_FILM_DEFAULTS = Object.freeze({
  version: '3.0.203',
  phaseFlip: true,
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

export function computeThinFilmPeakNm(thicknessNm, n, order) {
  if (![thicknessNm, n, order].every(isFiniteNumber)) return null
  if (thicknessNm <= 0 || n <= 1 || order < 0) return null
  return 2 * n * thicknessNm / (order + 0.5)
}

export function computeAngleBlueShiftRatio(incidenceDeg, n) {
  if (!isFiniteNumber(incidenceDeg) || !isFiniteNumber(n) || n <= 1) return null
  const s = Math.sin(clamp(incidenceDeg, 0, 89) * Math.PI / 180) / n
  return Math.sqrt(Math.max(0, 1 - s * s))
}


const FIELD_BANDS = [["thicknessNm", 10, 2000, 80, 800, "膜厚", " nm"], ["refractiveIndex", 1.1, 2.5, 1.3, 1.6, "膜折射率", ""], ["incidenceDeg", 0, 89, 0, 60, "入射角", " °"], ["interferenceOrder", 0, 8, 0, 3, "干涉级次", ""], ["peakWavelengthNm", 200, 1600, 400, 700, "峰值波长", " nm"]]

export function sanitizeThinFilmParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateThinFilm(input = {}) {
  const params = sanitizeThinFilmParam(input)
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

export function buildThinFilmSnapshot(input = {}) {
  const v = validateThinFilm(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
