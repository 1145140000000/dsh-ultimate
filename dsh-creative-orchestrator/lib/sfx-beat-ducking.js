/**
 * Third-party Reference Notice
 * - Referenced mechanisms: explainable SFX selection scoring (category/scene/duration-fit/
 *   near-repeat penalty with deterministic tie-break), BPM+offsetMs beat-grid quantization (non-
 *   mutating suggestedStartMs & pre-roll detection), and voice-driven attack/hold/release ducking
 *   automation envelopes (clamped dB depth, adjacent segment merging, peak-overlap reporting),
 *   inspired by CC0-1.0 sfx-kit structured metadata workflows.
 * - Extends: lib/sfx-kit-metadata.js (reuses validateSfxEntry without duplicating match/mix).
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no copied tables,
 *   NO audio files bundled, and zero network calls).
 * - Date: 2026-12-30
 */

import { validateSfxEntry, SFX_KIT_DEFAULTS } from './sfx-kit-metadata.js'

function isPlainObject(v) {
  return v !== null && typeof v === 'object' && !Array.isArray(v)
}

function round2(n) {
  return Math.round(n * 100) / 100
}

function round3(n) {
  return Math.round(n * 1000) / 1000
}

function toFiniteNumber(v) {
  if (typeof v === 'number' && Number.isFinite(v)) return v
  if (typeof v === 'string' && v.trim() !== '') {
    const n = Number(v)
    if (Number.isFinite(n)) return n
  }
  return null
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v))
}

export function sanitizeSfxBeatDuckingParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

export const SFX_BEAT_DUCKING_DEFAULTS = Object.freeze({
  defaultFps: SFX_KIT_DEFAULTS.defaultFps,
  defaultToleranceMs: 25,
  nearRepeatGapMs: SFX_KIT_DEFAULTS.nearRepeatGapMs,
  nearRepeatPenalty: -3,
  ducking: Object.freeze({
    defaultDepthDb: -8,
    minDepthDb: -18,
    maxDepthDb: -3,
    attackMs: 30,
    releaseMs: 220,
  }),
})

export function explainSfxSelection(eventSpec = {}, candidates = [], opts = {}) {
  const ev = isPlainObject(eventSpec) ? eventSpec : {}
  const eventType = sanitizeSfxBeatDuckingParam(ev.type ?? ev.eventType ?? '', 32).toLowerCase()
  const scene = sanitizeSfxBeatDuckingParam(ev.scene ?? '', 48).toLowerCase()
  const targetDurationMs = toFiniteNumber(ev.targetDurationMs)
  const eventMs = toFiniteNumber(ev.eventMs) ?? 0
  const recentUsage = Array.isArray(opts?.recentUsage) ? opts.recentUsage : []
  const nearGapMs = toFiniteNumber(opts?.nearRepeatGapMs) ?? SFX_BEAT_DUCKING_DEFAULTS.nearRepeatGapMs
  const list = Array.isArray(candidates) ? candidates : []

  if (list.length === 0 || (!eventType && !scene)) {
    return {
      status: 'not_evaluated',
      reason: list.length === 0 ? 'empty_candidates' : 'missing_event_type_and_scene',
      selected: null,
      selectedReason: null,
      candidates: [],
      excluded: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const scored = []
  const excluded = []
  const seen = new Set()

  for (const raw of list) {
    const entry = validateSfxEntry(raw)
    if (!entry.id || entry.status === 'not_evaluated') {
      excluded.push({
        id: entry.id || null,
        reason: entry.reason || 'invalid_entry',
        exportEligible: false,
      })
      continue
    }
    if (seen.has(entry.id)) continue
    seen.add(entry.id)

    if (scene && entry.avoidScenes.includes(scene)) {
      excluded.push({
        id: entry.id,
        reason: `avoid_scene:${scene}`,
        exportEligible: entry.exportEligible,
      })
      continue
    }

    const categoryScore = eventType && entry.category === eventType ? 2 : 0
    const sceneScore = scene && entry.useScenes.includes(scene) ? 3 : 0

    let durationFitScore = 0
    if (targetDurationMs !== null && targetDurationMs > 0) {
      const diffRatio = Math.abs(entry.durationMs - targetDurationMs) / targetDurationMs
      if (diffRatio <= 0.15) durationFitScore = 2
      else if (diffRatio <= 0.35) durationFitScore = 1
      else durationFitScore = -1
    }

    const recentHit = recentUsage.find(
      (u) =>
        isPlainObject(u) &&
        sanitizeSfxBeatDuckingParam(u.id, 64) === entry.id &&
        Math.abs(eventMs - (toFiniteNumber(u.eventMs) ?? 0)) < nearGapMs
    )
    const nearRepeatPenalty = recentHit ? SFX_BEAT_DUCKING_DEFAULTS.nearRepeatPenalty : 0

    const totalScore = round2(categoryScore + sceneScore + durationFitScore + nearRepeatPenalty)

    const reasons = []
    if (categoryScore > 0) reasons.push(`category_match(${entry.category})`)
    if (sceneScore > 0) reasons.push(`scene_match(${scene})`)
    if (durationFitScore > 0) reasons.push(`duration_fit(+${durationFitScore})`)
    if (durationFitScore < 0) reasons.push(`duration_mismatch(${durationFitScore})`)
    if (nearRepeatPenalty < 0) reasons.push(`near_repeat(${nearRepeatPenalty})`)
    if (!entry.exportEligible) reasons.push('unregistered_license_excluded_from_export')

    scored.push({
      id: entry.id,
      category: entry.category,
      exportEligible: entry.exportEligible,
      scoreBreakdown: {
        categoryScore,
        sceneScore,
        durationFitScore,
        nearRepeatPenalty,
        totalScore,
      },
      explanation: reasons.join(', ') || 'baseline_candidate',
    })
  }

  // Deterministic tie-break: totalScore desc, then id asc
  scored.sort((a, b) => {
    const diff = b.scoreBreakdown.totalScore - a.scoreBreakdown.totalScore
    if (diff !== 0) return diff
    return a.id.localeCompare(b.id)
  })

  const selected = scored.length > 0 ? scored[0] : null
  const selectedReason = selected
    ? `最高分 ${selected.scoreBreakdown.totalScore}（按总分降序、id 字典序升序 tie-break）：${selected.explanation}`
    : null

  return {
    status: selected ? 'ok' : 'not_evaluated',
    reason: selected ? null : 'all_candidates_excluded',
    tieBreakRule: 'totalScore_desc_then_id_asc',
    selected,
    selectedReason,
    candidates: scored,
    excluded,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function quantizeSfxToBeatGrid(placement = {}, gridOpts = {}) {
  const p = isPlainObject(placement) ? placement : {}
  const g = isPlainObject(gridOpts) ? gridOpts : {}

  const bpm = toFiniteNumber(g.bpm)
  const gridOffsetMs = toFiniteNumber(g.offsetMs) ?? 0
  const fps = toFiniteNumber(g.fps ?? p.fps) ?? SFX_BEAT_DUCKING_DEFAULTS.defaultFps
  const frameMs = round2(1000 / fps)
  const toleranceMs = toFiniteNumber(g.toleranceMs) ?? SFX_BEAT_DUCKING_DEFAULTS.defaultToleranceMs

  const eventMs = toFiniteNumber(p.eventMs)
  const syncPointMs = toFiniteNumber(p.syncPointMs) ?? 0

  if (bpm === null || bpm <= 0 || eventMs === null) {
    return {
      status: 'not_evaluated',
      reason: 'missing_bpm_or_event_ms',
      mutatedInput: false,
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const beatIntervalMs = round2(60000 / bpm)
  const rawBeatIndex = (eventMs - gridOffsetMs) / beatIntervalMs
  const nearestBeatIndex = Math.round(rawBeatIndex)
  const nearestBeatMs = round2(gridOffsetMs + nearestBeatIndex * beatIntervalMs)
  const offsetMs = round2(eventMs - nearestBeatMs)
  const offsetFrames = round3(offsetMs / frameMs)
  const withinTolerance = Math.abs(offsetMs) <= toleranceMs
  const suggestedStartMs = round2(nearestBeatMs - syncPointMs)
  const needsPreRoll = suggestedStartMs < 0

  const warnings = []
  if (!withinTolerance) {
    warnings.push({
      type: 'beat_offset_outside_tolerance',
      offsetMs,
      toleranceMs,
    })
  }
  if (needsPreRoll) {
    warnings.push({
      type: 'suggested_start_negative_needs_preroll',
      suggestedStartMs,
    })
  }

  return {
    status: warnings.length > 0 ? 'warning' : 'ok',
    mutatedInput: false,
    bpm,
    gridOffsetMs,
    beatIntervalMs,
    fps,
    frameMs,
    toleranceMs,
    originalEventMs: eventMs,
    syncPointMs,
    nearestBeatIndex,
    nearestBeatMs,
    offsetMs,
    offsetFrames,
    withinTolerance,
    suggestedStartMs,
    needsPreRoll,
    warnings,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildDuckingEnvelope(voiceSegments = [], opts = {}) {
  const options = isPlainObject(opts) ? opts : {}
  const rawSegs = Array.isArray(voiceSegments) ? voiceSegments.filter(isPlainObject) : []

  if (rawSegs.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'empty_voice_segments',
      mergedSegments: [],
      points: [],
      peakOverlapCount: 0,
      peakOverlaps: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const attackMs = Math.max(0, toFiniteNumber(options.attackMs) ?? SFX_BEAT_DUCKING_DEFAULTS.ducking.attackMs)
  const releaseMs = Math.max(0, toFiniteNumber(options.releaseMs) ?? SFX_BEAT_DUCKING_DEFAULTS.ducking.releaseMs)
  const mergeGapMs = Math.max(0, toFiniteNumber(options.mergeGapMs) ?? releaseMs)
  const rawDepthDb = toFiniteNumber(options.depthDb) ?? SFX_BEAT_DUCKING_DEFAULTS.ducking.defaultDepthDb
  const minDepthDb = toFiniteNumber(options.minDepthDb) ?? SFX_BEAT_DUCKING_DEFAULTS.ducking.minDepthDb
  const maxDepthDb = toFiniteNumber(options.maxDepthDb) ?? SFX_BEAT_DUCKING_DEFAULTS.ducking.maxDepthDb
  const depthDb = round2(clamp(rawDepthDb, minDepthDb, maxDepthDb))
  const depthClamped = depthDb !== round2(rawDepthDb)

  const sorted = rawSegs
    .map((s) => ({
      startMs: toFiniteNumber(s.startMs),
      endMs: toFiniteNumber(s.endMs),
    }))
    .filter((s) => s.startMs !== null && s.endMs !== null && s.endMs > s.startMs)
    .sort((a, b) => a.startMs - b.startMs)

  if (sorted.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'no_valid_voice_segments',
      mergedSegments: [],
      points: [],
      peakOverlapCount: 0,
      peakOverlaps: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const mergedSegments = [{ startMs: sorted[0].startMs, endMs: sorted[0].endMs }]
  for (let i = 1; i < sorted.length; i++) {
    const cur = sorted[i]
    const last = mergedSegments[mergedSegments.length - 1]
    if (cur.startMs - last.endMs <= mergeGapMs) {
      last.endMs = Math.max(last.endMs, cur.endMs)
    } else {
      mergedSegments.push({ startMs: cur.startMs, endMs: cur.endMs })
    }
  }

  const points = []
  for (const seg of mergedSegments) {
    const atkStart = round2(Math.max(0, seg.startMs - attackMs))
    const relEnd = round2(seg.endMs + releaseMs)
    points.push({ timeMs: atkStart, gainDb: 0, phase: 'attack_start' })
    points.push({ timeMs: round2(seg.startMs), gainDb: depthDb, phase: 'hold_start' })
    points.push({ timeMs: round2(seg.endMs), gainDb: depthDb, phase: 'hold_end' })
    points.push({ timeMs: relEnd, gainDb: 0, phase: 'release_end' })
  }
  points.sort((a, b) => a.timeMs - b.timeMs)

  // Check overlaps against sfxPeaks or placements
  const peakInputs = Array.isArray(options.sfxPeaks ?? options.placements)
    ? (options.sfxPeaks ?? options.placements).filter(isPlainObject)
    : []
  const peakOverlaps = []
  for (const p of peakInputs) {
    const peakMs = toFiniteNumber(p.peakMs ?? p.eventMs)
    if (peakMs === null) continue
    for (const seg of mergedSegments) {
      const envStart = Math.max(0, seg.startMs - attackMs)
      const envEnd = seg.endMs + releaseMs
      if (peakMs >= envStart && peakMs <= envEnd) {
        peakOverlaps.push({
          id: sanitizeSfxBeatDuckingParam(p.id ?? '', 64) || null,
          peakMs,
          envelopeStartMs: round2(envStart),
          envelopeEndMs: round2(envEnd),
          depthDb,
        })
      }
    }
  }

  return {
    status: peakOverlaps.length > 0 ? 'warning' : 'ok',
    depthDb,
    depthClamped,
    attackMs,
    releaseMs,
    mergeGapMs,
    mergedCount: mergedSegments.length,
    mergedSegments,
    points,
    peakOverlapCount: peakOverlaps.length,
    peakOverlaps,
    advisoryOnly: true,
    hardBlock: false,
  }
}

export function buildSfxBeatDuckingSnapshot(input = {}, opts = {}) {
  const spec = isPlainObject(input) ? input : {}
  const selection = spec.eventSpec
    ? explainSfxSelection(spec.eventSpec, spec.candidates ?? [], opts)
    : null
  const beatGrid = spec.placement
    ? quantizeSfxToBeatGrid(spec.placement, spec.gridOpts ?? opts)
    : null
  const envelope = buildDuckingEnvelope(spec.voiceSegments ?? [], spec.duckOpts ?? opts)

  return {
    version: '3.0.123',
    module: 'sfx-beat-ducking',
    extends: 'lib/sfx-kit-metadata.js',
    bundlesAudio: false,
    advisoryOnly: true,
    hardBlock: false,
    defaults: SFX_BEAT_DUCKING_DEFAULTS,
    evaluation: {
      selection,
      beatGrid,
      envelope,
    },
  }
}
