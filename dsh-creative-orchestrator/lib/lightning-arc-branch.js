/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const LIGHTNING_ARC_DEFAULTS = Object.freeze({
  version: '3.0.183',
  branchProbBand: Object.freeze([0.05, 0.4]),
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

export function computeBranchBrightness(mainBrightness, branchDecay, depth) {
  if (![mainBrightness, branchDecay, depth].every(isFiniteNumber) || depth < 0) return null
  return Math.round(mainBrightness * Math.pow(clamp(branchDecay, 0, 1), depth) * 1e6) / 1e6
}

export function estimateSegmentCount(depth, branchProb) {
  if (!isFiniteNumber(depth) || !isFiniteNumber(branchProb) || depth < 0) return null
  let total = 0
  for (let d = 0; d <= depth; d += 1) total += Math.pow(1 + clamp(branchProb, 0, 1) * 2, d)
  return Math.round(total)
}

const FIELD_BANDS = [["branchProb", 0, 1, 0.05, 0.4, "分支概率", ""], ["branchDecay", 0, 1, 0.4, 0.85, "分支衰减", ""], ["returnStrokes", 0, 20, 1, 6, "回击次数", ""], ["strokeIntervalMs", 0, 1000, 20, 120, "回击间隔", "ms"]]

export function sanitizeLightningArcParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateLightningArc(input = {}) {
  const params = sanitizeLightningArcParam(input)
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

export function buildLightningArcSnapshot(input = {}) {
  const v = validateLightningArc(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
