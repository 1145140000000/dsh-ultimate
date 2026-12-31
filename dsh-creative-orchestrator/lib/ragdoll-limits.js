/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const RAGDOLL_LIMITS_DEFAULTS = Object.freeze({
  version: '3.0.461',
  advisoryOnly: true,
  hardBlock: false,
  sourceTier: 'prior',
})

import { clampValue as clamp, isFiniteNumber, sanitizePlainText as sanitizeText } from './core/spec-engine.js'

export function computeRagdollLimitsValue(a, b) {
  if (![a, b].every(isFiniteNumber)) return null
  return 1-a
}
export function computeRagdollLimitsFinite(a, b) {
  const v = computeRagdollLimitsValue(a, b)
  return v === null ? null : Number.isFinite(v)
}


const FIELD_BANDS = [["limitViolationCount", 0, 1000, 0, 0, "越限计数", ""], ["switchPoseDiff", 0, 10, 0, 0.05, "切换姿态差", ""], ["energyGainRatio", 0, 2, 0, 0.01, "能量增益比", ""], ["blendWeight", 0, 1, 0, 1, "混合权重", ""], ["jointCount", 1, 200, 10, 60, "关节数", ""]]

export function sanitizeRagdollLimitsParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateRagdollLimits(input = {}) {
  const params = sanitizeRagdollLimitsParam(input)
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

export function buildRagdollLimitsSnapshot(input = {}) {
  const v = validateRagdollLimits(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
