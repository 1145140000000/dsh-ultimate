/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const VOL_CLOUD_DEFAULTS = Object.freeze({
  version: '3.0.193',
  primarySteps: 96,
  lightSteps: 6,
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

export function computeBeerPowder(tau) {
  if (!isFiniteNumber(tau) || tau < 0) return null
  return 2 * Math.exp(-tau) * (1 - Math.exp(-2 * tau))
}

export function computeHgPhase(cosTheta, g) {
  if (!isFiniteNumber(cosTheta) || !isFiniteNumber(g)) return null
  const c = clamp(cosTheta, -1, 1)
  const gg = clamp(g, -0.95, 0.95)
  return (1 - gg * gg) / (4 * Math.PI * Math.pow(1 + gg * gg - 2 * gg * c, 1.5))
}


const FIELD_BANDS = [["opticalDepth", 0, 8, 0.2, 3.5, "光学深度 tau", ""], ["forwardG", -0.9, 0.95, 0.5, 0.85, "前向瓣 g", ""], ["coverage", 0, 1, 0.25, 0.75, "覆盖率", ""], ["primarySteps", 8, 256, 48, 160, "主步进数", " 步"], ["densityScale", 0, 4, 0.4, 2.2, "密度缩放", ""]]

export function sanitizeVolCloudParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validateVolCloud(input = {}) {
  const params = sanitizeVolCloudParam(input)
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

export function buildVolCloudSnapshot(input = {}) {
  const v = validateVolCloud(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
