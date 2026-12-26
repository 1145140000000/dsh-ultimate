/**
 * AtomStudy -> Sequence Composer executable parameter bridge.
 *
 * Translates ReferenceProfile + compareRemakeAgainstReference() remediation
 * actions into concrete patches for keyframe-curves, color-grade, post-editor,
 * and sequence-composer.
 */

export function mapEasingHintToCurve(easingHint = '') {
  const s = String(easingHint || '').toLowerCase()
  if (s.includes('2^(-10') || s.includes('expo')) return { preset: 'expoOut', bezier: [0.16, 1, 0.3, 1] }
  if (s.includes('spring') || s.includes('back') || s.includes('overshoot')) return { preset: 'overshootSpring', bezier: [0.34, 1.56, 0.64, 1] }
  if (s.includes('0.22,1,0.36,1') || s.includes('quint')) return { preset: 'quintOut', bezier: [0.22, 1, 0.36, 1] }
  if (s.includes('linear')) return { preset: 'linear', bezier: [0, 0, 1, 1] }
  return { preset: 'cubicOut', bezier: [0.33, 1, 0.68, 1] }
}

const clamp = (v, min, max) => Math.max(min, Math.min(max, v))

export function compileAtomStudyRemediationPatch({
  referenceProfile = {},
  comparison = {},
  motionHints = {},
  maxRounds = 3,
  round = 1,
} = {}) {
  const remList = Array.isArray(comparison?.remediation) ? comparison.remediation : []
  const shotOverrides = {}
  const colorGradePatch = {}
  const postFxPatch = { blur: false, strobe: false }

  const globalEasing = mapEasingHintToCurve(motionHints?.easing || motionHints?.formula || '')

  for (const r of remList) {
    const idx = Number.isInteger(r?.shotIndex) ? r.shotIndex : 0
    if (!shotOverrides[idx]) shotOverrides[idx] = {}
    const [lo, hi] = Array.isArray(r?.clamp) && r.clamp.length === 2 ? r.clamp : [-1, 1]

    if (r.tool === 'color-grade' && r.param === 'brightness') {
      const deltaNorm = (Number(r.target) - Number(r.current)) / 255
      const val = Number(clamp(deltaNorm, lo, hi).toFixed(3))
      shotOverrides[idx].brightness = val
      colorGradePatch.brightness = val
    } else if (r.tool === 'color-grade' && r.param === 'saturation') {
      const ratio = Number(r.current) > 0 ? Number(r.target) / Number(r.current) : 1
      const val = Number(clamp(ratio, lo, hi).toFixed(3))
      shotOverrides[idx].saturation = val
      colorGradePatch.saturation = val
    } else if (r.tool === 'keyframe-curves' && r.param === 'easing') {
      const speedRatio = Number(r.current) || 1
      shotOverrides[idx].easing = speedRatio < 0.75
        ? { preset: 'expoOut', bezier: [0.16, 1, 0.3, 1] }
        : { preset: 'cubicInOut', bezier: [0.65, 0, 0.35, 1] }
    } else if (r.tool === 'sequence-composer' && r.param === 'durationSec') {
      shotOverrides[idx].durationSec = Number(clamp(Number(r.target) || 1, lo, hi).toFixed(3))
    }
  }

  const refShots = Array.isArray(referenceProfile?.shots) ? referenceProfile.shots : []
  if (refShots.some(s => s?.blur === true)) postFxPatch.blur = true
  if (refShots.some(s => s?.strobe === true)) postFxPatch.strobe = true

  const affectedShotIndices = Object.keys(shotOverrides).map(Number).sort((a, b) => a - b)
  const passed = Boolean(comparison?.passed)

  return {
    ok: true,
    round,
    maxRounds,
    shouldRetry: !passed && round < maxRounds && affectedShotIndices.length > 0,
    thresholds: { maxCutDeltaFrames: 4, motionRatioRange: [0.75, 1.33], paceRatioRange: [0.7, 1.43] },
    globalEasing,
    colorGradePatch,
    postFxPatch,
    affectedShotIndices,
    shotOverrides,
  }
}
