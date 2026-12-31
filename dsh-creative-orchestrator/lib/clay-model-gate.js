/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const CLAY_GATE_DEFAULTS = Object.freeze({
  version: '3.0.330',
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

export function computeScaleErrorPct(figureHeightM) {
  if (!isFiniteNumber(figureHeightM) || figureHeightM <= 0) return null
  return Math.abs(figureHeightM - 1.75) / 1.75 * 100
}
export function computeClayGatePass(compositionScore, floatGapCm) {
  if (!isFiniteNumber(compositionScore) || !isFiniteNumber(floatGapCm)) return null
  return compositionScore >= 0.6 && floatGapCm <= 2
}


const FIELD_BANDS = [["figureHeightM", 0.1, 5, 1.6, 1.9, "假人身高", " m"], ["floatGapCm", 0, 100, 0, 2, "悬空间隙", " cm"], ["compositionScore", 0, 1, 0.6, 1, "构图分", ""], ["materialStarted", 0, 1, 0, 0, "已上材质", ""], ["longTaskStarted", 0, 1, 0, 0, "已开长任务", ""]]

export function sanitizeClayGateParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateClayGate(input = {}) {
  const params = sanitizeClayGateParam(input)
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

export function buildClayGateSnapshot(input = {}) {
  const v = validateClayGate(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
