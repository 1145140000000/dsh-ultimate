/**
 * Third-party Reference Notice (2026-12-30)
 * Independently implemented clean-room advisory heuristics based on public
 * rendering concepts. No external code, assets, or character names copied.
 * Zero network access. All heuristics are advisory priors (sourceTier: 'prior').
 */

export const PUNCH_FEEL_DEFAULTS = Object.freeze({
  version: '3.0.349',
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

export function computeHitStopMs(frames, fps) {
  if (!isFiniteNumber(frames) || !isFiniteNumber(fps) || fps <= 0) return null
  return frames / fps * 1000
}
export function computeImpactScore(hitStopFrames, debrisAlign) {
  if (!isFiniteNumber(hitStopFrames) || !isFiniteNumber(debrisAlign)) return null
  return Math.min(hitStopFrames, 8) / 8 * 0.5 + debrisAlign * 0.5
}


const FIELD_BANDS = [["anticipationPx", 0, 500, 10, 120, "反向位移", " px"], ["hitStopFrames", 0, 60, 2, 8, "冻结帧数", ""], ["crackRadiusPx", 0, 2000, 50, 800, "裂纹半径", " px"], ["debrisAlign", 0, 1, 0.7, 1, "碎块方向一致", ""], ["fps", 1, 240, 24, 60, "帧率", " fps"]]

export function sanitizePunchFeelParam(input = {}) {
  const src = input && typeof input === 'object' ? input : {}
  const out = {}
  for (const [name, lo, hi] of FIELD_BANDS) {
    if (isFiniteNumber(src[name])) out[name] = clamp(src[name], lo, hi)
  }
  if (typeof src.declaredIntent === 'string') out.declaredIntent = sanitizeText(src.declaredIntent)
  return out
}

export function validatePunchFeel(input = {}) {
  const params = sanitizePunchFeelParam(input)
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

export function buildPunchFeelSnapshot(input = {}) {
  const v = validatePunchFeel(input)
  const cards = FIELD_BANDS.slice(0, 3).map(([name, lo, hi, warnLo, warnHi, label, unit]) => ({
    label,
    value: isFiniteNumber(v.params[name]) ? String(v.params[name]) + unit : 'not_evaluated',
  }))
  return { ...v, cards }
}
