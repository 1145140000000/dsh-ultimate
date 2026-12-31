/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const NLM_DEFAULTS = Object.freeze({
  version: '3.0.281',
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

export function computeNlmWeight(patchDiffSq, h) {
  if (!isFiniteNumber(patchDiffSq) || !isFiniteNumber(h) || patchDiffSq < 0 || h <= 0) return null
  return Math.exp(-patchDiffSq / (h * h))
}
export function computeSuggestedH(noiseSigma, factor) {
  if (!isFiniteNumber(noiseSigma) || !isFiniteNumber(factor) || noiseSigma < 0 || factor <= 0) return null
  return factor * noiseSigma
}


const FIELD_BANDS = [["h", 0.001, 10, 0.05, 1, "滤波强度 h", ""], ["noiseSigma", 0, 1, 0.005, 0.2, "噪声 σ", ""], ["patchRadius", 1, 20, 2, 7, "patch 半径", " px"], ["searchRadius", 1, 60, 5, 21, "搜索半径", " px"], ["weightFloor", 0, 1, 0, 0.1, "权重下限", ""]]

export function sanitizeNlmParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateNlm(input = {}) {
  const params = sanitizeNlmParam(input)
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

export function buildNlmSnapshot(input = {}) {
  const v = validateNlm(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
