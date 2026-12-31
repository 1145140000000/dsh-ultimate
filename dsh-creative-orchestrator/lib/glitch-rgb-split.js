/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const GLITCH_SPLIT_DEFAULTS = Object.freeze({
  version: '3.0.191',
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

export function computeSplitOffsetPx(intensity, maxSplitPx, seedPhase) {
  if (![intensity, maxSplitPx, seedPhase].every(isFiniteNumber)) return null
  return Math.round(clamp(intensity, 0, 1) * maxSplitPx * Math.sin(seedPhase) * 1e6) / 1e6
}
export function estimateTornRows(heightPx, tearRowHeightPx, blockShiftProb) {
  if (![heightPx, tearRowHeightPx, blockShiftProb].every(isFiniteNumber) || tearRowHeightPx <= 0) return null
  return Math.round(heightPx / tearRowHeightPx * clamp(blockShiftProb, 0, 1) * 1e6) / 1e6
}

const FIELD_BANDS = [["rgbSplitPx", 0, 100, 1, 24, "RGB 分离", "px"], ["blockShiftProb", 0, 1, 0.01, 0.3, "块位移概率", ""], ["tearRowHeightPx", 0, 200, 4, 64, "撕裂行高", "px"], ["glitchIntensity", 0, 1, 0.05, 0.7, "故障强度", ""]]

export function sanitizeGlitchSplitParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateGlitchSplit(input = {}) {
  const params = sanitizeGlitchSplitParam(input)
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

export function buildGlitchSplitSnapshot(input = {}) {
  const v = validateGlitchSplit(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
