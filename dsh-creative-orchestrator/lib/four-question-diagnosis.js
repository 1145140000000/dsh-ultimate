/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const DIAG_PHRASE_DEFAULTS = Object.freeze({
  version: '3.0.344',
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

export function computeRubberBand(roughness) {
  if (!isFiniteNumber(roughness) || roughness < 0 || roughness > 1) return null
  return roughness < 0.3 ? 'glossy' : (roughness > 0.7 ? 'matte' : 'rubber')
}
export function computeExposureStops(exposureRatio) {
  if (!isFiniteNumber(exposureRatio) || exposureRatio <= 0) return null
  return Math.log2(exposureRatio)
}


const FIELD_BANDS = [["rubberRoughness", 0, 1, 0.4, 0.6, "橡胶粗糙度", ""], ["exposureRatio", 0, 100, 1, 16, "明暗比", ""], ["memoryRatio", 0, 1, 0, 0.5, "瘦身内存比", ""], ["shadowNoise", 0, 1, 0, 0.05, "暗部杂点", ""], ["circledRatio", 0, 1, 0.8, 1, "圈选定位比", ""]]

export function sanitizeDiagPhraseParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateDiagPhrase(input = {}) {
  const params = sanitizeDiagPhraseParam(input)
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

export function buildDiagPhraseSnapshot(input = {}) {
  const v = validateDiagPhrase(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
