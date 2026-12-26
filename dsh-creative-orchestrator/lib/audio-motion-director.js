import { createHash } from 'node:crypto'
import { resolveMotionStyle } from './motion-style-profile.js'

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value))
const finite = value => Number.isFinite(Number(value))

function featureAt(frames, timeSec) {
  if (!Array.isArray(frames) || !frames.length) return null
  let low = 0, high = frames.length - 1
  while (low < high) {
    const mid = (low + high) >> 1
    if (Number(frames[mid]?.timeSec) < timeSec) low = mid + 1
    else high = mid
  }
  const right = frames[low]
  const left = frames[Math.max(0, low - 1)]
  if (!right) return left || null
  if (!left || left === right || right.timeSec === left.timeSec) return right
  const ratio = clamp((timeSec - left.timeSec) / (right.timeSec - left.timeSec), 0, 1)
  const output = { timeSec }
  for (const key of ['rmsNorm', 'lowNorm', 'midNorm', 'highNorm', 'brightnessNorm', 'fluxNorm']) {
    const a = Number(left[key] || 0), b = Number(right[key] || 0)
    output[key] = a + (b - a) * ratio
  }
  return output
}

function deriveControls(feature, profile) {
  const f = feature || {}
  const rms = clamp(Number(f.rmsNorm) || 0)
  const low = clamp(Number(f.lowNorm) || 0)
  const mid = clamp(Number(f.midNorm) || 0)
  const high = clamp(Number(f.highNorm) || 0)
  const flux = clamp(Number(f.fluxNorm) || 0)
  const brightness = clamp(Number(f.brightnessNorm) || 0)
  const energy = clamp(rms * 0.16 + low * 0.18 + mid * 0.16 + high * 0.12 + flux * 0.30 + brightness * 0.08)
  const drive = clamp(energy * profile.audio.reactivity * profile.intensity)
  return {
    energy: Number(energy.toFixed(4)),
    drive: Number(drive.toFixed(4)),
    typographyScale: Number((1 + drive * (profile.id === 'restrained' ? 0.028 : 0.09)).toFixed(5)),
    cameraImpulse: Number((drive * (profile.id === 'restrained' ? 0.012 : 0.06)).toFixed(5)),
    particleEmission: Number(clamp(0.08 + drive * 0.58 + high * 0.22 + flux * 0.12).toFixed(4)),
    chromaticEnergy: Number(clamp(high * 0.65 + flux * 0.35).toFixed(4)),
    lowFrequencyWeight: Number(low.toFixed(4)),
    highFrequencyWeight: Number(high.toFixed(4)),
  }
}

/**
 * Deterministic, evidence-bound audio-to-motion mapping.
 * Structural candidates remain candidates; they are never silently promoted to edit cuts.
 */
export function buildAudioMotionPlan({ audioAnalysis, styleId = 'restrained', fps = 30, durationSec: requestedDurationSec, durationFrames: requestedDurationFrames, seed = 'dsh-audio-motion', controlIntervalSec = 0.5, maxBeatEvents = 12000 } = {}) {
  if (!audioAnalysis || typeof audioAnalysis !== 'object') return { ok: false, error: 'audioAnalysis is required' }
  if (!Number.isFinite(fps) || fps < 1 || fps > 120) return { ok: false, error: 'fps must be within [1, 120]' }
  if (!Number.isFinite(controlIntervalSec) || controlIntervalSec < 0.1 || controlIntervalSec > 2) return { ok: false, error: 'controlIntervalSec must be within [0.1, 2]' }
  if (!Number.isInteger(maxBeatEvents) || maxBeatEvents < 1 || maxBeatEvents > 20000) return { ok: false, error: 'maxBeatEvents must be an integer within [1, 20000]' }
  const sourceDurationSec = Number(audioAnalysis.metadata?.durationSec || audioAnalysis.analysis?.decodedDurationSec)
  if (!Number.isFinite(sourceDurationSec) || sourceDurationSec <= 0 || sourceDurationSec > 1800) return { ok: false, error: 'audio analysis duration is missing or outside the 30-minute bound' }
  const requestedDuration = Number.isSafeInteger(requestedDurationFrames) && requestedDurationFrames > 0
    ? requestedDurationFrames / fps
    : (finite(requestedDurationSec) && Number(requestedDurationSec) > 0 ? Number(requestedDurationSec) : sourceDurationSec)
  if (!Number.isFinite(requestedDuration) || requestedDuration <= 0 || requestedDuration > 3600) return { ok: false, error: 'target duration must be within (0, 3600] seconds' }
  const style = resolveMotionStyle(styleId)
  if (!style.ok) return style
  const profile = style.profile
  const features = Array.isArray(audioAnalysis.analysis?.audioFeatures) ? audioAnalysis.analysis.audioFeatures : []
  const beatGrid = audioAnalysis.beatGrid
  const beatKnown = Boolean(beatGrid?.ok && Array.isArray(beatGrid.beats) && Number.isFinite(beatGrid.bpm))
  const totalFrames = Number.isSafeInteger(requestedDurationFrames) && requestedDurationFrames > 0 ? requestedDurationFrames : Math.round(requestedDuration * fps)
  const durationSec = totalFrames / fps
  const controlStepFrames = Math.max(1, Math.round(controlIntervalSec * fps))
  const controlPoints = []
  for (let frame = 0; frame < totalFrames; frame += controlStepFrames) {
    const timeSec = frame / fps
    const controls = deriveControls(timeSec <= sourceDurationSec ? featureAt(features, timeSec) : null, profile)
    controlPoints.push({ frame, timeSec: Number(timeSec.toFixed(4)), ...controls })
  }
  const beatRows = beatKnown ? beatGrid.beats.filter(beat => Number(beat.timeSec) < durationSec).slice(0, maxBeatEvents) : []
  const beatEvents = beatRows.map(beat => {
    const frame = Math.min(totalFrames - 1, Math.max(0, Math.round(Number(beat.timeSec) * fps)))
    const controls = deriveControls(Number(beat.timeSec) <= sourceDurationSec ? featureAt(features, Number(beat.timeSec)) : null, profile)
    const downbeat = Number(beat.beat) === 1
    return {
      id: `BEAT-${String(beat.index).padStart(5, '0')}`,
      frame,
      timeSec: Number(Number(beat.timeSec).toFixed(6)),
      beatIndex: beat.index,
      bar: beat.bar,
      beat: beat.beat,
      kind: downbeat ? 'bar-accent' : 'beat-pulse',
      attackFrames: Math.max(1, Math.round(fps * 0.035)),
      releaseFrames: Math.max(2, Math.round(fps * (downbeat ? 0.22 : 0.15))),
      ...controls,
    }
  })
  const candidates = Array.isArray(audioAnalysis.analysis?.structuralCandidates)
    ? audioAnalysis.analysis.structuralCandidates.filter(x => finite(x.timeSec) && x.timeSec > 0 && x.timeSec < durationSec).slice(0, 32).map((item, index) => ({
      id: `STRUCT-${String(index + 1).padStart(2, '0')}`,
      frame: Math.round(Number(item.timeSec) * fps),
      timeSec: Number(Number(item.timeSec).toFixed(3)),
      novelty: Number.isFinite(Number(item.novelty)) ? clamp(Number(item.novelty), 0, 1) : null,
      type: 'unknown',
      evidence: item.evidence || 'audio-feature-change',
      authority: 'candidate-only-not-an-editorial-cut',
    })) : []
  // Keep source-evidence identity separate from the creative rendering recipe.
  // Changing a style must not make the underlying audio analysis appear different.
  const analysisFingerprint = createHash('sha256').update(JSON.stringify({
    metadata: audioAnalysis.metadata || null,
    decodedDurationSec: audioAnalysis.analysis?.decodedDurationSec || null,
    method: audioAnalysis.analysis?.method || null,
    tempo: audioAnalysis.analysis?.tempo || null,
    beatGrid: beatKnown ? { bpm: beatGrid.bpm, offsetSec: beatGrid.offsetSec, source: beatGrid.source } : { status: 'unknown' },
    features,
    structuralCandidates: audioAnalysis.analysis?.structuralCandidates || [],
  })).digest('hex')
  const planFingerprint = createHash('sha256').update(JSON.stringify({
    analysisFingerprint, styleId: profile.id, intensity: profile.intensity,
    reactivity: profile.audio.reactivity, fps, durationSec, totalFrames,
    controlIntervalSec, seed,
  })).digest('hex')
  return {
    ok: true,
    status: beatKnown ? 'beat-and-feature-driven' : features.length ? 'feature-driven-beat-unknown' : 'audio-motion-unavailable',
    schemaVersion: 1,
    source: {
      tempoSource: beatKnown ? (audioAnalysis.analysis?.tempo?.source || beatGrid.source || 'measured-or-user-supplied') : 'unknown',
      featureMethod: audioAnalysis.analysis?.method || 'caller-supplied-feature-series',
      analysisFingerprint,
      planFingerprint,
      semanticSections: 'unknown; no automatic verse/chorus/drop labels',
    },
    timing: { fps, durationSec, totalFrames, frameRange: `[0,${totalFrames})`, globalFrameOrigin: 0 },
    style: { id: profile.id, intensity: profile.intensity, reactivity: profile.audio.reactivity },
    controlPoints,
    beatEvents,
    structuralCandidates: candidates,
    limits: {
      controlIntervalSec,
      beatEventLimit: maxBeatEvents,
      eventsTruncated: beatKnown && beatGrid.beats.length > maxBeatEvents,
      editorialCutsGenerated: false,
      meterVerified: false,
    },
    notes: [
      'Motion controls are deterministic and sampled from measured audio features.',
      'The caller must evaluate control points by global frame/time, not segment-local time.',
      'Structural candidates are not semantic music sections and do not authorize editorial cuts.',
      'BPM estimates may contain half-time/double-time ambiguity; inspect the attached tempo evidence.',
    ],
  }
}

export function sampleAudioMotionPlan(plan, timeSec) {
  if (!plan?.ok || !Array.isArray(plan.controlPoints) || !finite(timeSec) || timeSec < 0 || timeSec > plan.timing?.durationSec) return { ok: false, error: 'timeSec or audio motion plan is invalid' }
  const frame = timeSec * plan.timing.fps
  const points = plan.controlPoints
  let low = 0, high = points.length - 1
  while (low < high) {
    const mid = (low + high) >> 1
    if (points[mid].frame < frame) low = mid + 1
    else high = mid
  }
  const right = points[low], left = points[Math.max(0, low - 1)]
  if (!right) return { ok: true, controls: points.at(-1) }
  if (!left || left === right || right.frame === left.frame) return { ok: true, controls: right }
  const ratio = clamp((frame - left.frame) / (right.frame - left.frame))
  const controls = { frame, timeSec }
  for (const key of ['energy', 'drive', 'typographyScale', 'cameraImpulse', 'particleEmission', 'chromaticEnergy', 'lowFrequencyWeight', 'highFrequencyWeight']) controls[key] = Number((left[key] + (right[key] - left[key]) * ratio).toFixed(5))
  return { ok: true, controls }
}
