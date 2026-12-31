import { randomUUID } from 'node:crypto'
import { normalizeColorGrade } from './color-grade.js'
import { assertContinuityForExecution } from './packet-render-continuity.js'

export const VIDEO_EDIT_SCHEMA_VERSION = 1
export const VIDEO_EDIT_HISTORY_LIMIT = 30
export const VIDEO_EDIT_HISTORY_MAX_BYTES = 2 * 1024 * 1024
export const VIDEO_EDIT_MAX_TRACKS = 64
export const VIDEO_EDIT_MAX_CLIPS = 20000
const clone = value => structuredClone(value)
const finite = value => Number.isFinite(Number(value))
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const safeId = value => typeof value === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(value)
const now = () => new Date().toISOString()

export function createVideoTimeline({ fps = 30, durationSec = 0, tracks = [], id = randomUUID() } = {}) {
  if (!finite(fps) || Number(fps) < 1 || Number(fps) > 120) throw new RangeError('fps must be within [1, 120]')
  if (!finite(durationSec) || Number(durationSec) < 0 || Number(durationSec) > 86400) throw new RangeError('durationSec must be within [0, 86400]')
  const project = { schemaVersion: VIDEO_EDIT_SCHEMA_VERSION, id, fps: Number(fps), durationSec: Number(durationSec), revision: 0, tracks: clone(tracks), markers: [], editHistory: { past: [], future: [] }, createdAt: now(), updatedAt: now() }
  const result = validateVideoTimeline(project)
  if (!result.ok) throw new Error(`invalid video timeline: ${result.errors.join('; ')}`)
  return project
}

export function createVideoTrack({ id = randomUUID(), name = 'Video Track', kind = 'video', locked = false, muted = false, solo = false, allowOverlap = kind !== 'video' } = {}) {
  if (!safeId(id)) throw new TypeError('invalid track id')
  if (!['video', 'audio', 'subtitle', 'overlay'].includes(kind)) throw new TypeError('invalid track kind')
  for (const [key, value] of Object.entries({ locked, muted, solo, allowOverlap })) if (typeof value !== 'boolean') throw new TypeError(`${key} must be boolean`)
  if (typeof name !== 'string' || name.length > 120) throw new TypeError('track name must be a string under 120 characters')
  return { id, name, kind, locked, muted, solo, allowOverlap, clips: [] }
}

export function createVideoClip({ id = randomUUID(), assetId, sourceInSec = 0, sourceOutSec, startSec = 0, playbackRate = 1, purpose = '', disabled = false, transitionIn = null, transitionOut = null, keyframes = [], colorGrade = null, speedCurve = null } = {}) {
  if (!safeId(id) || !safeId(assetId)) throw new TypeError('clip id and assetId must be safe identifiers')
  for (const [key, value] of Object.entries({ sourceInSec, sourceOutSec, startSec, playbackRate })) if (!finite(value)) throw new TypeError(`${key} must be finite`)
  if (Number(sourceInSec) < 0 || Number(sourceOutSec) <= Number(sourceInSec) || Number(startSec) < 0) throw new RangeError('invalid clip source or timeline range')
  if (Number(playbackRate) < 0.25 || Number(playbackRate) > 4) throw new RangeError('playbackRate must be within [0.25, 4]')
  const clip = { id, assetId, sourceInSec: Number(sourceInSec), sourceOutSec: Number(sourceOutSec), startSec: Number(startSec), playbackRate: Number(playbackRate), purpose: String(purpose).slice(0, 240), disabled: Boolean(disabled), transitionIn: normalizeTransition(transitionIn), transitionOut: normalizeTransition(transitionOut), keyframes: normalizeKeyframes(keyframes), colorGrade: normalizeColorGrade(colorGrade), speedCurve: normalizeSpeedCurve(speedCurve) }
  return clip
}

function normalizeTransition(value) {
  if (value == null) return null
  if (!['cut', 'dissolve', 'fade', 'wipe-left', 'wipe-right', 'dip-to-black', 'dip-to-white'].includes(value.type)) throw new TypeError('unsupported transition type')
  if (!finite(value.durationSec) || Number(value.durationSec) < 0 || Number(value.durationSec) > 10) throw new RangeError('transition durationSec must be within [0, 10]')
  return { type: value.type, durationSec: Number(value.durationSec) }
}

function normalizeSpeedCurve(points = null) {
  if (points == null) return [{ progress: 0, rate: 1 }, { progress: 1, rate: 1 }]
  if (!Array.isArray(points) || points.length < 2 || points.length > 64) throw new TypeError('speedCurve must contain 2–64 points')
  const rows = points.map(point => {
    if (!finite(point?.progress) || !finite(point?.rate)) throw new TypeError('speedCurve points require finite progress and rate')
    const progress = Number(point.progress), rate = Number(point.rate)
    if (progress < 0 || progress > 1) throw new RangeError('speedCurve progress must be within [0, 1]')
    if (rate < 0.25 || rate > 4) throw new RangeError('speedCurve rate must be within [0.25, 4]')
    return { progress, rate }
  })
  if (rows[0].progress !== 0 || rows.at(-1).progress !== 1) throw new Error('speedCurve must start at progress 0 and end at progress 1')
  for (let i = 1; i < rows.length; i++) if (rows[i].progress <= rows[i - 1].progress) throw new Error('speedCurve progress must be strictly increasing')
  return rows
}

function integrateSpeedCurve(points, progress) {
  const x = clamp(Number(progress), 0, 1)
  let area = 0
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    if (x <= a.progress) break
    const end = Math.min(x, b.progress)
    const span = end - a.progress
    if (span > 0) {
      const ratio = span / (b.progress - a.progress)
      const endRate = a.rate + (b.rate - a.rate) * ratio
      area += span * (a.rate + endRate) / 2
    }
    if (x <= b.progress) break
  }
  return area
}

/** Map normalized timeline progress to normalized source progress using the integral of the linear speed envelope. */
export function mapVideoClipProgressToSource(clip, progress) {
  const curve = normalizeSpeedCurve(clip?.speedCurve)
  const average = integrateSpeedCurve(curve, 1)
  return average > 0 ? integrateSpeedCurve(curve, progress) / average : 0
}

function sliceSpeedCurve(points, from, to) {
  const curve = normalizeSpeedCurve(points)
  const startRate = sampleCurve(curve, from), endRate = sampleCurve(curve, to)
  const rows = [{ progress: 0, rate: startRate }]
  for (const point of curve) if (point.progress > from && point.progress < to) rows.push({ progress: (point.progress - from) / (to - from), rate: point.rate })
  rows.push({ progress: 1, rate: endRate })
  return normalizeSpeedCurve(rows)
}

function sampleCurve(curve, progress) {
  const x = clamp(Number(progress), 0, 1)
  for (let i = 1; i < curve.length; i++) {
    const a = curve[i - 1], b = curve[i]
    if (x <= b.progress) return a.rate + (b.rate - a.rate) * ((x - a.progress) / (b.progress - a.progress))
  }
  return curve.at(-1).rate
}

/** Return the instantaneous speed multiplier at normalized clip progress. */
export function sampleVideoClipSpeed(clip, progress) {
  return sampleCurve(normalizeSpeedCurve(clip?.speedCurve), progress)
}

function normalizeKeyframes(points = []) {
  if (!Array.isArray(points) || points.length > 500) throw new TypeError('keyframes must be an array with at most 500 points')
  const allowed = new Set(['opacity', 'scale', 'rotation', 'positionX', 'positionY', 'volume'])
  const rows = points.map(point => {
    if (!allowed.has(point?.property) || !finite(point?.timeSec) || !finite(point?.value)) throw new TypeError('invalid keyframe')
    if (Number(point.timeSec) < 0) throw new RangeError('keyframe timeSec must be >= 0')
    if (point.property === 'volume' && (Number(point.value) < 0 || Number(point.value) > 4)) throw new RangeError('volume keyframes must be within [0, 4] linear gain')
    return { property: point.property, timeSec: Number(point.timeSec), value: Number(point.value), interpolation: ['linear', 'hold', 'ease'].includes(point.interpolation) ? point.interpolation : 'linear' }
  }).sort((a, b) => a.property.localeCompare(b.property) || a.timeSec - b.timeSec)
  for (let i = 1; i < rows.length; i++) if (rows[i].property === rows[i - 1].property && rows[i].timeSec === rows[i - 1].timeSec) throw new Error(`duplicate keyframe: ${rows[i].property}@${rows[i].timeSec}`)
  return rows
}

const TIME_EPSILON = 1e-6

function sampleKeyframeValue(points, timeSec) {
  if (!points.length) return null
  if (timeSec <= points[0].timeSec) return points[0].value
  for (let index = 0; index < points.length - 1; index++) {
    const from = points[index], to = points[index + 1]
    if (timeSec > to.timeSec) continue
    if (from.interpolation === 'hold') return from.value
    const span = to.timeSec - from.timeSec
    const raw = span <= 0 ? 1 : clamp((timeSec - from.timeSec) / span, 0, 1)
    const ratio = from.interpolation === 'ease' ? raw * raw * (3 - 2 * raw) : raw
    return from.value + (to.value - from.value) * ratio
  }
  return points.at(-1).value
}

function trimKeyframes(points, edge, cutSec) {
  const groups = new Map()
  for (const point of points || []) {
    if (!groups.has(point.property)) groups.set(point.property, [])
    groups.get(point.property).push(point)
  }
  const result = []
  for (const [property, group] of groups) {
    const before = group.filter(point => point.timeSec < cutSec - TIME_EPSILON)
    const exact = group.find(point => Math.abs(point.timeSec - cutSec) <= TIME_EPSILON)
    const after = group.filter(point => point.timeSec > cutSec + TIME_EPSILON)
    if (edge === 'left') {
      if (exact || before.length) {
        const source = exact || before.at(-1)
        result.push({ property, timeSec: 0, value: exact ? exact.value : sampleKeyframeValue(group, cutSec), interpolation: source.interpolation })
      }
      for (const point of after) result.push({ ...point, timeSec: point.timeSec - cutSec })
    } else {
      for (const point of before) result.push(point)
      if (exact) result.push({ ...exact, timeSec: cutSec })
      else if (before.length && after.length) {
        result.push({ property, timeSec: cutSec, value: sampleKeyframeValue(group, cutSec), interpolation: before.at(-1).interpolation })
      }
    }
  }
  return normalizeKeyframes(result)
}

function clampClipTransitions(clip, durationSec) {
  const maximum = Math.max(0, durationSec / 2)
  return {
    ...clip,
    transitionIn: clip.transitionIn ? { ...clip.transitionIn, durationSec: Math.min(clip.transitionIn.durationSec, maximum) } : null,
    transitionOut: clip.transitionOut ? { ...clip.transitionOut, durationSec: Math.min(clip.transitionOut.durationSec, maximum) } : null,
  }
}

function splitClipForGap(clip, atSec, rightId) {
  const leftDuration = atSec - clip.startSec
  const progress = leftDuration / clipDurationSec(clip)
  const sourceCut = clip.sourceInSec + (clip.sourceOutSec - clip.sourceInSec) * mapVideoClipProgressToSource(clip, progress)
  const rightDuration = clipDurationSec(clip) - leftDuration
  const left = createVideoClip({
    ...clip,
    sourceOutSec: sourceCut,
    speedCurve: sliceSpeedCurve(clip.speedCurve, 0, progress),
    transitionOut: null,
    keyframes: trimKeyframes(clip.keyframes, 'right', leftDuration),
  })
  const right = createVideoClip({
    ...clip,
    id: rightId,
    sourceInSec: sourceCut,
    speedCurve: sliceSpeedCurve(clip.speedCurve, progress, 1),
    startSec: atSec,
    transitionIn: null,
    keyframes: trimKeyframes(clip.keyframes, 'left', leftDuration),
  })
  return { left: clampClipTransitions(left, leftDuration), right: clampClipTransitions(right, rightDuration) }
}

export function clipDurationSec(clip) { const curve = normalizeSpeedCurve(clip.speedCurve); const average = integrateSpeedCurve(curve, 1); return (clip.sourceOutSec - clip.sourceInSec) / (clip.playbackRate * average) }
export function clipEndSec(clip) { return clip.startSec + clipDurationSec(clip) }

export function validateVideoTimeline(project) {
  const errors = [], trackIds = new Set(), clipIds = new Set()
  if (!project || project.schemaVersion !== VIDEO_EDIT_SCHEMA_VERSION) errors.push('unsupported schemaVersion')
  if (!finite(project?.fps) || Number(project.fps) < 1 || Number(project.fps) > 120) errors.push('fps must be within [1, 120]')
  if (!finite(project?.durationSec) || Number(project.durationSec) < 0 || Number(project.durationSec) > 86400) errors.push('durationSec must be within [0, 86400]')
  if (!Number.isSafeInteger(project?.revision) || project.revision < 0) errors.push('revision must be a non-negative integer')
  if (!Array.isArray(project?.tracks)) errors.push('tracks must be an array')
  if ((project?.tracks || []).length > VIDEO_EDIT_MAX_TRACKS) errors.push(`track count exceeds ${VIDEO_EDIT_MAX_TRACKS}`)
  let totalClips = 0
  for (const track of project?.tracks || []) {
    if (!safeId(track?.id) || trackIds.has(track.id)) errors.push(`duplicate or invalid track id: ${track?.id}`)
    trackIds.add(track?.id)
    if (!['video', 'audio', 'subtitle', 'overlay'].includes(track?.kind)) errors.push(`invalid track kind: ${track?.id}`)
    if (typeof track?.name !== 'string' || track.name.length > 120) errors.push(`invalid track name: ${track?.id}`)
    for (const key of ['locked', 'muted', 'solo', 'allowOverlap']) if (typeof track?.[key] !== 'boolean') errors.push(`track ${key} must be boolean: ${track?.id}`)
    if (!Array.isArray(track?.clips)) { errors.push(`track clips must be an array: ${track?.id}`); continue }
    totalClips += track.clips.length
    const clips = [...track.clips].sort((a, b) => Number(a.startSec) - Number(b.startSec) || String(a.id).localeCompare(String(b.id)))
    let furthestEnd = -Infinity
    let furthestClipId = null
    for (let i = 0; i < clips.length; i++) {
      const clip = clips[i]
      if (!safeId(clip?.id) || clipIds.has(clip.id)) errors.push(`duplicate or invalid clip id: ${clip?.id}`)
      clipIds.add(clip?.id)
      try {
        const normalized = createVideoClip(clip)
        const end = clipEndSec(normalized)
        if (end > Number(project.durationSec) + 1e-6 && Number(project.durationSec) > 0) errors.push(`clip exceeds project duration: ${clip.id}`)
        if (!track.allowOverlap && Number(clip.startSec) < furthestEnd - TIME_EPSILON) errors.push(`overlap in track ${track.id}: ${clip.id}${furthestClipId ? ` intersects ${furthestClipId}` : ''}`)
        if (end > furthestEnd) { furthestEnd = end; furthestClipId = clip.id }
        if (normalized.keyframes.some(point => point.timeSec > clipDurationSec(normalized) + TIME_EPSILON)) errors.push(`keyframe exceeds clip duration: ${clip.id}`)
        for (const transition of [normalized.transitionIn, normalized.transitionOut]) if (transition && transition.durationSec > clipDurationSec(normalized) / 2) errors.push(`transition exceeds half clip duration: ${clip.id}`)
      } catch (error) { errors.push(`invalid clip ${clip?.id}: ${error.message}`) }
    }
  }
  if (totalClips > VIDEO_EDIT_MAX_CLIPS) errors.push(`clip count exceeds ${VIDEO_EDIT_MAX_CLIPS}`)
  return { ok: errors.length === 0, errors, trackCount: trackIds.size, clipCount: clipIds.size, durationSec: Number(project?.durationSec) || 0 }
}

function trimHistory(history) {
  const next = { past: [...(history.past || [])].slice(-VIDEO_EDIT_HISTORY_LIMIT), future: [...(history.future || [])].slice(-VIDEO_EDIT_HISTORY_LIMIT) }
  while (Buffer.byteLength(JSON.stringify(next)) > VIDEO_EDIT_HISTORY_MAX_BYTES && (next.past.length || next.future.length)) {
    if (next.past.length) next.past.shift()
    else next.future.shift()
  }
  return next
}
function commit(project, tracks, label, durationSec = project.durationSec) {
  const history = trimHistory({ past: [...(project.editHistory?.past || []), { label: String(label).slice(0, 80), snapshot: snapshot(project) }], future: [] })
  const next = { ...clone(project), tracks: clone(tracks), durationSec: Math.max(0, Number(durationSec)), revision: project.revision + 1, updatedAt: now(), editHistory: history }
  const result = validateVideoTimeline(next)
  if (!result.ok) throw new Error(`video timeline invariant failed: ${result.errors.join('; ')}`)
  return next
}
function snapshot(project) { const value = clone(project); delete value.editHistory; return value }
function assertExpected(project, expectedRevision) { if (!Number.isSafeInteger(expectedRevision) || expectedRevision !== project.revision) throw new Error(`revision conflict: expected ${expectedRevision}, current ${project.revision}`) }

export function addVideoTrack(project, trackOptions, { expectedRevision = project.revision } = {}) {
  assertExpected(project, expectedRevision)
  const track = createVideoTrack(trackOptions)
  if (project.tracks.some(item => item.id === track.id)) throw new Error(`track already exists: ${track.id}`)
  return commit(project, [...project.tracks, track], 'add-track')
}
export function addVideoClip(project, trackId, clipOptions, { expectedRevision = project.revision } = {}) {
  assertExpected(project, expectedRevision)
  const clip = createVideoClip(clipOptions)
  let found = false
  const tracks = project.tracks.map(track => {
    if (track.id !== trackId) return track
    found = true
    if (track.locked) throw new Error(`track is locked: ${trackId}`)
    if (track.clips.some(item => item.id === clip.id)) throw new Error(`clip already exists: ${clip.id}`)
    return { ...track, clips: [...track.clips, clip].sort((a, b) => a.startSec - b.startSec || a.id.localeCompare(b.id)) }
  })
  if (!found) throw new Error(`track not found: ${trackId}`)
  return commit(project, tracks, 'add-clip', Math.max(project.durationSec, clipEndSec(clip)))
}
export function splitVideoClip(project, clipId, atSec, { expectedRevision = project.revision } = {}) {
  assertExpected(project, expectedRevision)
  if (!finite(atSec)) throw new TypeError('atSec must be finite')
  let found = false
  const tracks = project.tracks.map(track => ({ ...track, clips: track.clips.flatMap(clip => {
    if (clip.id !== clipId) return [clip]
    found = true
    if (track.locked) throw new Error(`track is locked: ${track.id}`)
    const cut = Number(atSec), end = clipEndSec(clip)
    if (cut <= clip.startSec || cut >= end) throw new RangeError('split point must be inside clip timeline range')
    const progress = (cut - clip.startSec) / clipDurationSec(clip)
    const sourceCut = clip.sourceInSec + (clip.sourceOutSec - clip.sourceInSec) * mapVideoClipProgressToSource(clip, progress)
    const leftDur = cut - clip.startSec, rightDur = end - cut
    const left = createVideoClip({ ...clip, id: `${clip.id}-a`, sourceOutSec: sourceCut, speedCurve: sliceSpeedCurve(clip.speedCurve, 0, progress), transitionOut: null, keyframes: clip.keyframes.filter(p => p.timeSec <= leftDur) })
    const right = createVideoClip({ ...clip, id: `${clip.id}-b`, sourceInSec: sourceCut, speedCurve: sliceSpeedCurve(clip.speedCurve, progress, 1), startSec: cut, transitionIn: null, keyframes: clip.keyframes.filter(p => p.timeSec >= leftDur).map(p => ({ ...p, timeSec: p.timeSec - leftDur })) })
    return [left, right]
  }) }))
  if (!found) throw new Error(`clip not found: ${clipId}`)
  return commit(project, tracks, 'split-clip')
}
export function trimVideoClip(project, clipId, { edge, to } = {}, { expectedRevision = project.revision } = {}) {
  assertExpected(project, expectedRevision)
  if (!['left', 'right'].includes(edge)) throw new TypeError('edge must be left or right')
  if (!finite(to) || Number(to) < 0) throw new RangeError('to must be finite and >= 0')
  let found = false
  const tracks = project.tracks.map(track => ({ ...track, clips: track.clips.map(clip => {
    if (clip.id !== clipId) return clip
    found = true
    if (track.locked) throw new Error(`track is locked: ${track.id}`)
    const target = Number(to), start = clip.startSec, end = clipEndSec(clip)
    if (target <= start || target >= end) throw new RangeError('trim point must be strictly inside clip timeline range')
    let trimmed
    if (edge === 'left') {
      const removedTimelineSec = target - start
      const progress = removedTimelineSec / clipDurationSec(clip)
      trimmed = createVideoClip({
        ...clip,
        startSec: target,
        sourceInSec: clip.sourceInSec + (clip.sourceOutSec - clip.sourceInSec) * mapVideoClipProgressToSource(clip, progress),
        speedCurve: sliceSpeedCurve(clip.speedCurve, progress, 1),
        keyframes: trimKeyframes(clip.keyframes, 'left', removedTimelineSec),
      })
    } else {
      const retainedTimelineSec = target - start
      const progress = retainedTimelineSec / clipDurationSec(clip)
      trimmed = createVideoClip({
        ...clip,
        sourceOutSec: clip.sourceInSec + (clip.sourceOutSec - clip.sourceInSec) * mapVideoClipProgressToSource(clip, progress),
        speedCurve: sliceSpeedCurve(clip.speedCurve, 0, progress),
        keyframes: trimKeyframes(clip.keyframes, 'right', retainedTimelineSec),
      })
    }
    return clampClipTransitions(trimmed, clipDurationSec(trimmed))
  }) }))
  if (!found) throw new Error(`clip not found: ${clipId}`)
  return commit(project, tracks, `trim-${edge}`)
}

export function rippleInsertVideoGap(project, atSec, durationSec, { expectedRevision = project.revision } = {}) {
  assertExpected(project, expectedRevision)
  if (!finite(atSec) || Number(atSec) < 0 || Number(atSec) > project.durationSec + TIME_EPSILON) throw new RangeError('atSec must be within the project timeline')
  if (!finite(durationSec) || Number(durationSec) <= 0 || Number(durationSec) > 86400 || project.durationSec + Number(durationSec) > 86400) throw new RangeError('durationSec must be > 0 and keep project duration within 86400s')
  const at = Number(atSec), gap = Number(durationSec)
  const affected = clip => clip.startSec >= at - TIME_EPSILON || clipEndSec(clip) > at + TIME_EPSILON
  for (const track of project.tracks) {
    if (track.locked && track.clips.some(affected)) throw new Error(`ripple insert would alter locked track: ${track.id}`)
  }
  const usedIds = new Set(project.tracks.flatMap(track => track.clips.map(clip => clip.id)))
  const makeRightId = clip => {
    for (let sequence = 1; sequence <= 1000; sequence++) {
      const suffix = `-ri${project.revision + 1}-${sequence}`
      const candidate = `${clip.id.slice(0, 80 - suffix.length)}${suffix}`
      if (!usedIds.has(candidate)) { usedIds.add(candidate); return candidate }
    }
    throw new Error(`unable to allocate deterministic split id for clip: ${clip.id}`)
  }
  const tracks = project.tracks.map(track => {
    if (track.locked) return track
    const clips = []
    for (const clip of track.clips) {
      const end = clipEndSec(clip)
      if (clip.startSec >= at - TIME_EPSILON) {
        clips.push({ ...clip, startSec: clip.startSec + gap })
      } else if (end > at + TIME_EPSILON) {
        const split = splitClipForGap(clip, at, makeRightId(clip))
        clips.push(split.left, { ...split.right, startSec: at + gap })
      } else clips.push(clip)
    }
    return { ...track, clips: clips.sort((a, b) => a.startSec - b.startSec || a.id.localeCompare(b.id)) }
  })
  return commit(project, tracks, 'ripple-insert-gap', project.durationSec + gap)
}

export function moveVideoClip(project, clipId, { startSec, trackId } = {}, { expectedRevision = project.revision } = {}) {
  assertExpected(project, expectedRevision)
  if (startSec !== undefined && (!finite(startSec) || Number(startSec) < 0)) throw new RangeError('startSec must be finite and >= 0')
  let source = null
  for (const track of project.tracks) for (const clip of track.clips) if (clip.id === clipId) source = { track, clip }
  if (!source) throw new Error(`clip not found: ${clipId}`)
  const targetId = trackId || source.track.id, target = project.tracks.find(track => track.id === targetId)
  if (!target) throw new Error(`track not found: ${targetId}`)
  if (source.track.locked || target.locked) throw new Error('source or destination track is locked')
  const moved = { ...source.clip, startSec: startSec === undefined ? source.clip.startSec : Number(startSec) }
  const tracks = project.tracks.map(track => {
    const clips = track.clips.filter(clip => clip.id !== clipId)
    if (track.id === targetId) clips.push(moved)
    return { ...track, clips: clips.sort((a, b) => a.startSec - b.startSec || a.id.localeCompare(b.id)) }
  })
  return commit(project, tracks, 'move-clip', Math.max(project.durationSec, clipEndSec(moved)))
}
export function rippleDeleteVideoClip(project, clipId, { expectedRevision = project.revision } = {}) {
  assertExpected(project, expectedRevision)
  let removed = null, ownerTrack = null
  for (const track of project.tracks) for (const clip of track.clips) if (clip.id === clipId) { removed = clip; ownerTrack = track }
  if (!removed) throw new Error(`clip not found: ${clipId}`)
  if (ownerTrack.locked) throw new Error(`track is locked: ${ownerTrack.id}`)
  const start = removed.startSec, end = clipEndSec(removed), duration = end - start
  const tracks = project.tracks.map(track => {
    if (track.locked) {
      if (track.clips.some(clip => clip.startSec >= end - 1e-6 || (clip.startSec < end - 1e-6 && clipEndSec(clip) > start + 1e-6))) throw new Error(`ripple would alter locked track: ${track.id}`)
      return track
    }
    const clips = []
    for (const clip of track.clips) {
      if (clip.id === clipId) continue
      const clipEnd = clipEndSec(clip)
      if (clip.startSec < end - 1e-6 && clipEnd > start + 1e-6) throw new Error(`ripple intersects another clip; trim or resolve overlap first: ${clip.id}`)
      clips.push(clip.startSec >= end - 1e-6 ? { ...clip, startSec: clip.startSec - duration } : clip)
    }
    return { ...track, clips: clips.sort((a, b) => a.startSec - b.startSec || a.id.localeCompare(b.id)) }
  })
  return commit(project, tracks, 'ripple-delete', Math.max(0, project.durationSec - duration))
}
export function setVideoTrackState(project, trackId, patch = {}, { expectedRevision = project.revision } = {}) {
  assertExpected(project, expectedRevision)
  const allowed = ['locked', 'muted', 'solo', 'name']
  for (const key of Object.keys(patch)) if (!allowed.includes(key)) throw new Error(`unsupported track state: ${key}`)
  for (const key of ['locked', 'muted', 'solo']) if (Object.hasOwn(patch, key) && typeof patch[key] !== 'boolean') throw new TypeError(`${key} must be boolean`)
  if (Object.hasOwn(patch, 'name') && (typeof patch.name !== 'string' || patch.name.length > 120)) throw new TypeError('track name must be a string under 120 characters')
  let found = false
  const tracks = project.tracks.map(track => { if (track.id !== trackId) return track; found = true; return { ...track, ...patch, id: track.id, clips: track.clips } })
  if (!found) throw new Error(`track not found: ${trackId}`)
  return commit(project, tracks, 'track-state')
}
export function setVideoClipKeyframes(project, clipId, keyframes, { expectedRevision = project.revision } = {}) {
  assertExpected(project, expectedRevision)
  let found = false
  const tracks = project.tracks.map(track => ({ ...track, clips: track.clips.map(clip => {
    if (clip.id !== clipId) return clip
    found = true
    if (track.locked) throw new Error(`track is locked: ${track.id}`)
    return createVideoClip({ ...clip, keyframes })
  }) }))
  if (!found) throw new Error(`clip not found: ${clipId}`)
  return commit(project, tracks, 'clip-keyframes')
}
export function setVideoClipSpeedCurve(project, clipId, speedCurve, { expectedRevision = project.revision } = {}) {
  assertExpected(project, expectedRevision)
  const normalized = normalizeSpeedCurve(speedCurve)
  let found = false
  const tracks = project.tracks.map(track => ({ ...track, clips: track.clips.map(clip => {
    if (clip.id !== clipId) return clip
    found = true
    if (track.locked) throw new Error(`track is locked: ${track.id}`)
    return createVideoClip({ ...clip, speedCurve: normalized })
  }) }))
  if (!found) throw new Error(`clip not found: ${clipId}`)
  return commit(project, tracks, 'clip-speed-curve')
}

export function setVideoClipColorGrade(project, clipId, colorGrade, { expectedRevision = project.revision } = {}) {
  assertExpected(project, expectedRevision)
  let found = false
  const tracks = project.tracks.map(track => ({ ...track, clips: track.clips.map(clip => {
    if (clip.id !== clipId) return clip
    found = true
    if (track.locked) throw new Error(`track is locked: ${track.id}`)
    return createVideoClip({ ...clip, colorGrade })
  }) }))
  if (!found) throw new Error(`clip not found: ${clipId}`)
  return commit(project, tracks, 'clip-color-grade')
}

export function setVideoClipDisabled(project, clipId, disabled, { expectedRevision = project.revision } = {}) {
  assertExpected(project, expectedRevision)
  if (typeof disabled !== 'boolean') throw new TypeError('disabled must be boolean')
  let found = false
  const tracks = project.tracks.map(track => ({ ...track, clips: track.clips.map(clip => {
    if (clip.id !== clipId) return clip
    found = true
    if (track.locked) throw new Error(`track is locked: ${track.id}`)
    return createVideoClip({ ...clip, disabled })
  }) }))
  if (!found) throw new Error(`clip not found: ${clipId}`)
  return commit(project, tracks, disabled ? 'clip-disable' : 'clip-enable')
}

export function addVideoMarker(project, { id = randomUUID(), timeSec, label = '', color = '#82C8F4' } = {}, { expectedRevision = project.revision } = {}) {
  assertExpected(project, expectedRevision)
  if (!safeId(id)) throw new TypeError('invalid marker id')
  if (!finite(timeSec) || Number(timeSec) < 0) throw new RangeError('marker timeSec must be >= 0')
  const markers = [...(project.markers || []).filter(m => m.id !== id), { id, timeSec: Number(timeSec), label: String(label).slice(0, 120), color: String(color).slice(0, 24) }].sort((a, b) => a.timeSec - b.timeSec)
  const next = commit(project, project.tracks, 'add-marker')
  return { ...next, markers }
}

export function removeVideoMarker(project, markerId, { expectedRevision = project.revision } = {}) {
  assertExpected(project, expectedRevision)
  const existing = project.markers || []
  if (!existing.some(m => m.id === markerId)) throw new Error(`marker not found: ${markerId}`)
  const next = commit(project, project.tracks, 'remove-marker')
  return { ...next, markers: existing.filter(m => m.id !== markerId) }
}

export function undoVideoTimeline(project, { expectedRevision = project.revision } = {}) {
  assertExpected(project, expectedRevision)
  const past = project.editHistory?.past || []
  if (!past.length) return { project, changed: false, reason: 'nothing-to-undo' }
  const current = snapshot(project), previous = past.at(-1).snapshot
  const restored = { ...clone(previous), revision: project.revision + 1, updatedAt: now(), editHistory: trimHistory({ past: past.slice(0, -1), future: [...(project.editHistory?.future || []), { snapshot: current }] }) }
  const validation = validateVideoTimeline(restored)
  if (!validation.ok) throw new Error(`undo invariant failed: ${validation.errors.join('; ')}`)
  return { project: restored, changed: true, action: 'undo' }
}
export function redoVideoTimeline(project, { expectedRevision = project.revision } = {}) {
  assertExpected(project, expectedRevision)
  const future = project.editHistory?.future || []
  if (!future.length) return { project, changed: false, reason: 'nothing-to-redo' }
  const current = snapshot(project), next = future.at(-1).snapshot
  const restored = { ...clone(next), revision: project.revision + 1, updatedAt: now(), editHistory: trimHistory({ past: [...(project.editHistory?.past || []), { snapshot: current }], future: future.slice(0, -1) }) }
  const validation = validateVideoTimeline(restored)
  if (!validation.ok) throw new Error(`redo invariant failed: ${validation.errors.join('; ')}`)
  return { project: restored, changed: true, action: 'redo' }
}
export function getVideoTimelineHistory(project) { return { canUndo: Boolean(project.editHistory?.past?.length), canRedo: Boolean(project.editHistory?.future?.length), undoDepth: project.editHistory?.past?.length || 0, redoDepth: project.editHistory?.future?.length || 0, limit: VIDEO_EDIT_HISTORY_LIMIT } }

/** Compile the editable timeline into a deterministic, frame-quantized edit decision list. */
export function compileVideoTimeline(project) {
  const validation = validateVideoTimeline(project)
  if (!validation.ok) return { ok: false, errors: validation.errors }
  const fps = Number(project.fps)
  const frame = sec => Math.round(Number(sec) * fps)
  const tracks = project.tracks.map((track, trackIndex) => ({
    id: track.id, index: trackIndex, kind: track.kind, locked: track.locked, muted: track.muted, solo: track.solo,
    clips: [...track.clips].sort((a, b) => a.startSec - b.startSec || a.id.localeCompare(b.id)).map(clip => {
      const startFrame = frame(clip.startSec)
      const endFrameExclusive = frame(clipEndSec(clip))
      if (endFrameExclusive <= startFrame) throw new Error(`clip collapses below one output frame: ${clip.id}`)
      return {
        id: clip.id, assetId: clip.assetId, purpose: clip.purpose, disabled: Boolean(clip.disabled),
        startFrame, endFrameExclusive, durationFrames: endFrameExclusive - startFrame,
        sourceInSec: clip.sourceInSec, sourceOutSec: clip.sourceOutSec,
        playbackRate: clip.playbackRate, speedCurve: clone(clip.speedCurve || normalizeSpeedCurve()), speedCurveTimebase: 'normalized-clip-progress', speedCurveMapping: 'piecewise-linear-rate-integral', transitionIn: clone(clip.transitionIn), transitionOut: clone(clip.transitionOut),
        keyframes: clip.keyframes.map(point => ({ ...point, frame: frame(point.timeSec) })), colorGrade: clone(clip.colorGrade),
      }
    }),
  }))
  return {
    ok: true, schemaVersion: 1, projectId: project.id, timelineRevision: project.revision,
    fps, durationFrames: frame(project.durationSec), durationSec: project.durationSec,
    timebase: `${fps}/1`, frameConvention: 'start-inclusive-end-exclusive',
    tracks, activeSoloTrackIds: tracks.filter(track => track.solo).map(track => track.id),
    renderStatus: 'plan-only-not-rendered',
    assumptions: ['All timeline seconds are quantized to nearest output frame', 'This EDL is a render plan, not evidence that source assets were resolved or rendered'],
  }
}

/** Convert a deterministic director shot plan into an editable timeline only when every shot has an explicit asset binding. */
export function buildVideoTimelineFromDirectorPlan(plan, assetBindings = {}, options = {}) {
  // Round 23: gated packets hard-require packet-bound continuity;
  // legacy assembly is allowed but explicitly unverified (GPT A).
  const continuity = assertContinuityForExecution({
    packet: options?.packet ?? null,
    bindingRecord: options?.bindingRecord ?? null,
    assetBindings,
    anchorGate: options?.anchorGate ?? null,
    assetsById: options?.assetsById ?? {},
  })
  if (!continuity.ok) return { ok: false, error: 'packet-continuity-rejected', continuity: continuity.continuity, violations: continuity.violations, timeline: null }
  const fps = Number(plan?.rendererContract?.fps)
  const totalFrames = Number(plan?.rendererContract?.frames)
  if (!Number.isFinite(fps) || fps < 1 || fps > 120 || !Number.isSafeInteger(totalFrames) || totalFrames < 1) throw new TypeError('director plan requires a valid fps and positive integer frame count')
  if (!Array.isArray(plan?.shots) || !plan.shots.length) throw new TypeError('director plan requires shots')
  const ordered = [...plan.shots].sort((a, b) => a.startFrame - b.startFrame)
  let cursor = 0
  for (const shot of ordered) {
    if (!Number.isSafeInteger(shot.startFrame) || !Number.isSafeInteger(shot.endFrameExclusive) || shot.startFrame !== cursor || shot.endFrameExclusive <= shot.startFrame || shot.endFrameExclusive > totalFrames) throw new Error(`director shot frame ranges must be contiguous and bounded: ${shot.id}`)
    cursor = shot.endFrameExclusive
  }
  if (cursor !== totalFrames) throw new Error('director shots do not cover the complete planned frame range')
  const missingAssetBindings = ordered.filter(shot => !assetBindings?.[shot.id]?.assetId).map(shot => shot.id)
  if (missingAssetBindings.length) return { ok: false, error: 'missing-explicit-shot-asset-bindings', missingAssetBindings, timeline: null }
  let timeline = createVideoTimeline({ id: `director-${randomUUID().slice(0, 12)}`, fps, durationSec: totalFrames / fps })
  timeline = addVideoTrack(timeline, { id: 'director-main', name: 'Director Assembly', kind: 'video', allowOverlap: false })
  for (const shot of ordered) {
    const binding = assetBindings[shot.id]
    const durationSec = (shot.endFrameExclusive - shot.startFrame) / fps
    const sourceInSec = binding.sourceInSec ?? 0
    const playbackRate = binding.playbackRate ?? 1
    const sourceOutSec = binding.sourceOutSec ?? (sourceInSec + durationSec * playbackRate)
    const clip = createVideoClip({
      id: `shot-${shot.id}`, assetId: binding.assetId, sourceInSec, sourceOutSec,
      startSec: shot.startFrame / fps, playbackRate,
      purpose: shot.purpose || shot.title || `Director shot ${shot.id}`,
    })
    timeline = addVideoClip(timeline, 'director-main', clip)
  }
  const validation = validateVideoTimeline(timeline)
  if (!validation.ok) return { ok: false, errors: validation.errors, timeline: null }
  return { ok: true, timeline, validation, bindingCount: ordered.length, continuity: continuity.continuity, bindingDigest: options?.bindingRecord?.bindingDigest ?? null, sourcePlan: { schemaVersion: plan.schemaVersion ?? null, title: plan.title ?? null, fps, frames: totalFrames } }
}
