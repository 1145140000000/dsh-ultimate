import { randomUUID } from 'node:crypto'
import { normalizeAudioEffect, normalizeAudioAutomation, interpolateAutomationDb } from './audio-workstation.js'
import { clampValue, sanitizeString } from './core/spec-engine.js'

export const AUDIO_PROJECT_SCHEMA_VERSION = 1
const finite = value => Number.isFinite(Number(value))
const clamp = (value, min, max) => clampValue(Number(value), min, max)
const clone = value => structuredClone(value)
const GAIN_DB_MIN = -96
const GAIN_DB_MAX = 24
const PAN_MIN = -1
const PAN_MAX = 1
const isValidGainDb = value => finite(value) && Number(value) >= GAIN_DB_MIN && Number(value) <= GAIN_DB_MAX
const isValidPan = value => finite(value) && Number(value) >= PAN_MIN && Number(value) <= PAN_MAX
function assertGainAndPan(gainDb, pan, prefix = '') {
  const p = prefix ? `${prefix} ` : ''
  if (!isValidGainDb(gainDb)) throw new RangeError(`${p}gainDb must be within [${GAIN_DB_MIN}, ${GAIN_DB_MAX}]`)
  if (!isValidPan(pan)) throw new RangeError(`${p}pan must be within [${PAN_MIN}, ${PAN_MAX}]`)
}
function normalizeEffectRackList(effects, label, duplicateLabel = 'effect') {
  if (!Array.isArray(effects) || effects.length > 16) throw new RangeError(`${label} must contain at most 16 items`)
  const normalized = effects.map(normalizeAudioEffect)
  const ids = new Set()
  for (const effect of normalized) {
    if (ids.has(effect.id)) throw new Error(`duplicate ${duplicateLabel} id: ${effect.id}`)
    ids.add(effect.id)
  }
  return normalized
}

export function createAudioProject({ id = randomUUID(), name = 'Untitled audio project', sampleRate = 48000, channels = 2, durationSec = 0 } = {}) {
  if (!Number.isInteger(sampleRate) || sampleRate < 8000 || sampleRate > 192000) throw new RangeError('sampleRate must be an integer in [8000, 192000]')
  if (![1, 2].includes(channels)) throw new RangeError('channels must be 1 or 2 in schema v1')
  if (!finite(durationSec) || Number(durationSec) < 0 || Number(durationSec) > 86400) throw new RangeError('durationSec must be within [0, 86400]')
  return { schemaVersion: AUDIO_PROJECT_SCHEMA_VERSION, id, name: sanitizeString(name, { fallback: '', maxLength: 160, trim: false }), sampleRate, channels, durationSec: Number(durationSec), revision: 0, masterEffects: [], buses: [], tracks: [], createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
}

const TRACK_TYPES = new Set(['music', 'vocal', 'dialogue', 'ambience', 'foley', 'sfx'])
export function createAudioTrack({ id = randomUUID(), name = 'Track', trackType = undefined, gainDb = 0, pan = 0, mute = false, solo = false } = {}) {
  if (trackType !== undefined && !TRACK_TYPES.has(trackType)) throw new RangeError('trackType must be one of music|vocal|dialogue|ambience|foley|sfx')
  assertGainAndPan(gainDb, pan)
  return { id, name: sanitizeString(name, { fallback: '', maxLength: 120, trim: false }), ...(trackType ? { trackType } : {}), gainDb: Number(gainDb), pan: Number(pan), mute: Boolean(mute), solo: Boolean(solo), outputBusId: null, sends: [], effects: [], automation: [], clips: [] }
}

export function createAudioBus({ id = randomUUID(), name = 'Bus', gainDb = 0, pan = 0, mute = false, effects = [] } = {}) {
  assertGainAndPan(gainDb, pan, 'bus')
  const bus = { id, name: sanitizeString(name, { fallback: '', maxLength: 120, trim: false }), gainDb: Number(gainDb), pan: Number(pan), mute: Boolean(mute), effects: clone(effects) }
  validateEffectRack(bus.effects, `bus ${id} effects`)
  return bus
}

export function createAudioClip({ id = randomUUID(), source, sourceIn = 0, sourceOut, at = 0, gainDb = 0, fadeIn = 0, fadeOut = 0, fadeCurve = 'tri', label = '', automation = [] } = {}) {
  if (typeof source !== 'string' || !source.trim() || source.length > 4096) throw new TypeError('clip source must be a non-empty path')
  for (const [key, value] of Object.entries({ sourceIn, sourceOut, at, gainDb, fadeIn, fadeOut })) if (!finite(value)) throw new TypeError(`${key} must be finite`)
  if (Number(sourceIn) < 0 || Number(sourceOut) <= Number(sourceIn)) throw new RangeError('sourceOut must be greater than sourceIn >= 0')
  if (Number(at) < 0) throw new RangeError('at must be >= 0')
  if (Number(gainDb) < -96 || Number(gainDb) > 24) throw new RangeError('gainDb must be within [-96, 24]')
  const duration = Number(sourceOut) - Number(sourceIn)
  if (Number(fadeIn) < 0 || Number(fadeOut) < 0 || Number(fadeIn) + Number(fadeOut) > duration) throw new RangeError('fade lengths cannot exceed the trimmed clip duration')
  if (!['tri', 'qsin', 'hsin', 'esin', 'log', 'exp'].includes(fadeCurve)) throw new RangeError('unsupported fadeCurve')
  return { id, source: source.trim(), sourceIn: Number(sourceIn), sourceOut: Number(sourceOut), at: Number(at), gainDb: Number(gainDb), fadeIn: Number(fadeIn), fadeOut: Number(fadeOut), fadeCurve, label: sanitizeString(label, { fallback: '', maxLength: 160, trim: false }), automation: normalizeAudioAutomation(automation) }
}



function validateEffectRack(effects, label) {
  if (!Array.isArray(effects)) throw new TypeError(`${label} must be an array`)
  if (effects.length > 16) throw new RangeError(`${label} must contain at most 16 items`)
  const ids = new Set()
  for (const raw of effects) {
    const effect = normalizeAudioEffect(raw)
    if (ids.has(effect.id)) throw new Error(`duplicate effect id: ${effect.id}`)
    ids.add(effect.id)
  }
}

function sliceAutomation(points = [], startSec = 0, endSec = Infinity) {
  const normalized = normalizeAudioAutomation(points)
  if (!normalized.length) return []
  const out = [{ timeSec: 0, valueDb: interpolateAutomationDb(normalized, startSec) }]
  for (const point of normalized) {
    if (point.timeSec > startSec && point.timeSec < endSec) out.push({ timeSec: point.timeSec - startSec, valueDb: point.valueDb })
  }
  if (Number.isFinite(endSec) && endSec > startSec) out.push({ timeSec: endSec - startSec, valueDb: interpolateAutomationDb(normalized, endSec) })
  return normalizeAudioAutomation(out)
}

function update(project, tracks) {
  const next = { ...clone(project), tracks, revision: project.revision + 1, updatedAt: new Date().toISOString() }
  const result = validateAudioProject(next)
  if (!result.ok) throw new Error(`audio project invariant failed: ${result.errors.join('; ')}`)
  return next
}

export function validateAudioProject(project) {
  const errors = []
  if (!project || project.schemaVersion !== AUDIO_PROJECT_SCHEMA_VERSION) errors.push('unsupported schemaVersion')
  if (!Number.isInteger(project?.sampleRate) || project.sampleRate < 8000 || project.sampleRate > 192000) errors.push('sampleRate must be an integer in [8000, 192000]')
  if (![1, 2].includes(project?.channels)) errors.push('channels must be 1 or 2 in schema v1')
  if (!finite(project?.durationSec) || Number(project.durationSec) < 0 || Number(project.durationSec) > 86400) errors.push('durationSec must be within [0, 86400]')
  if (!Number.isInteger(project?.revision) || project.revision < 0) errors.push('revision must be a non-negative integer')
  if (!Array.isArray(project?.tracks)) errors.push('tracks must be an array')
  const busIds = new Set()
  if (project?.buses !== undefined && !Array.isArray(project.buses)) errors.push('buses must be an array')
  const buses = Array.isArray(project?.buses) ? project.buses : []
  for (const bus of buses) {
    if (!bus?.id || busIds.has(bus.id)) errors.push(`duplicate or missing bus id: ${bus?.id || '(missing)'}`)
    busIds.add(bus?.id)
    if (!isValidGainDb(bus?.gainDb)) errors.push(`invalid bus gainDb: ${bus?.id}`)
    if (!isValidPan(bus?.pan)) errors.push(`invalid bus pan: ${bus?.id}`)
    try { validateEffectRack(bus.effects || [], `bus ${bus?.id} effects`) } catch (error) { errors.push(`invalid bus processing ${bus?.id}: ${error.message}`) }
  }
  const trackIds = new Set(), clipIds = new Set()
  try { validateEffectRack(project?.masterEffects || [], 'masterEffects') } catch (error) { errors.push(`invalid master processing: ${error.message}`) }
  for (const track of project?.tracks || []) {
    if (!track?.id || trackIds.has(track.id)) errors.push(`duplicate or missing track id: ${track?.id || '(missing)'}`)
    trackIds.add(track?.id)
    if (track?.trackType !== undefined && !TRACK_TYPES.has(track.trackType)) errors.push(`invalid trackType for ${track?.id}: ${track.trackType}`)
    if (track?.outputBusId != null && !busIds.has(track.outputBusId)) errors.push(`unknown output bus for track ${track?.id}: ${track.outputBusId}`)
    if (track?.outputBusId != null && track?.outputBusId === track?.id) errors.push(`track cannot route to itself: ${track?.id}`)
    if (track?.sends !== undefined && !Array.isArray(track.sends)) errors.push(`track ${track?.id} sends must be an array`)
    if ((track?.sends || []).length > 8) errors.push(`track ${track?.id} may have at most 8 sends`)
    const sendIds = new Set()
    const sends = Array.isArray(track?.sends) ? track.sends : []
    for (const send of sends) {
      if (!busIds.has(send?.busId)) errors.push(`unknown send bus for track ${track?.id}: ${send?.busId}`)
      if (sendIds.has(send?.busId)) errors.push(`duplicate send bus for track ${track?.id}: ${send?.busId}`)
      sendIds.add(send?.busId)
      if (!finite(send?.gainDb) || Number(send.gainDb) < -96 || Number(send.gainDb) > 12) errors.push(`invalid send gainDb for track ${track?.id}`)
    }
    if (!isValidGainDb(track?.gainDb)) errors.push(`invalid track gainDb: ${track?.id}`)
    if (!isValidPan(track?.pan)) errors.push(`invalid track pan: ${track?.id}`)
    if (!Array.isArray(track?.clips)) { errors.push(`track ${track?.id} clips must be an array`); continue }
    try { validateEffectRack(track.effects || [], `track ${track?.id} effects`); normalizeAudioAutomation(track.automation || []) } catch (error) { errors.push(`invalid track processing ${track?.id}: ${error.message}`) }
    for (const clip of track.clips) {
      if (!clip?.id || clipIds.has(clip.id)) errors.push(`duplicate or missing clip id: ${clip?.id || '(missing)'}`)
      clipIds.add(clip?.id)
      const duration = Number(clip?.sourceOut) - Number(clip?.sourceIn)
      if (typeof clip?.source !== 'string' || !clip.source || !finite(clip.sourceIn) || !finite(clip.sourceOut) || !finite(clip.at) || duration <= 0 || Number(clip.at) < 0) errors.push(`invalid clip range: ${clip?.id}`)
      if (!isValidGainDb(clip?.gainDb)) errors.push(`invalid clip gainDb: ${clip?.id}`)
      if (!finite(clip?.fadeIn) || !finite(clip?.fadeOut) || Number(clip.fadeIn) < 0 || Number(clip.fadeOut) < 0 || Number(clip.fadeIn) + Number(clip.fadeOut) > duration + 1e-9) errors.push(`invalid fade lengths: ${clip?.id}`)
      if (!['tri', 'qsin', 'hsin', 'esin', 'log', 'exp'].includes(clip?.fadeCurve)) errors.push(`invalid fadeCurve: ${clip?.id}`)
      try { normalizeAudioAutomation(clip?.automation || []) } catch (error) { errors.push(`invalid clip automation ${clip?.id}: ${error.message}`) }
    }
  }
  return { ok: errors.length === 0, errors, trackCount: trackIds.size, clipCount: clipIds.size }
}

export function addAudioTrack(project, trackOrOptions = {}) {
  const track = trackOrOptions.clips ? { ...createAudioTrack(trackOrOptions), ...clone(trackOrOptions), clips: clone(trackOrOptions.clips) } : createAudioTrack(trackOrOptions)
  if (project.tracks.some(item => item.id === track.id)) throw new Error(`track already exists: ${track.id}`)
  return update(project, [...project.tracks, track])
}

export function removeAudioTrack(project, trackId) {
  if (!project.tracks.some(track => track.id === trackId)) throw new Error(`track not found: ${trackId}`)
  return update(project, project.tracks.filter(track => track.id !== trackId))
}

export function addAudioClip(project, trackId, clipOrOptions) {
  const clip = createAudioClip(clipOrOptions)
  const tracks = project.tracks.map(track => {
    if (track.id !== trackId) return track
    if (track.clips.some(item => item.id === clip.id)) throw new Error(`clip already exists: ${clip.id}`)
    return { ...track, clips: [...track.clips, clip].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id)) }
  })
  if (!tracks.some(track => track.id === trackId)) throw new Error(`track not found: ${trackId}`)
  return update(project, tracks)
}

export function updateAudioClip(project, clipId, patch = {}) {
  let found = false
  const tracks = project.tracks.map(track => ({ ...track, clips: track.clips.map(clip => {
    if (clip.id !== clipId) return clip
    found = true
    return createAudioClip({ ...clip, ...patch, id: clip.id })
  }).sort((a, b) => a.at - b.at || a.id.localeCompare(b.id)) }))
  if (!found) throw new Error(`clip not found: ${clipId}`)
  return update(project, tracks)
}

export function splitAudioClip(project, clipId, sourceTimeSec) {
  let found = false
  const tracks = project.tracks.map(track => ({ ...track, clips: track.clips.flatMap(clip => {
    if (clip.id !== clipId) return [clip]
    found = true
    const cut = Number(sourceTimeSec)
    if (!finite(cut) || cut <= clip.sourceIn || cut >= clip.sourceOut) throw new RangeError('split point must be inside the source range')
    const timelineCut = clip.at + cut - clip.sourceIn
    const leftDuration = cut - clip.sourceIn
    const rightDuration = clip.sourceOut - cut
    const leftFadeOut = Math.min(clip.fadeOut, leftDuration)
    const rightFadeIn = Math.min(clip.fadeIn, rightDuration)
    const left = createAudioClip({ ...clip, sourceOut: cut, fadeIn: Math.min(clip.fadeIn, leftDuration), fadeOut: leftFadeOut, automation: sliceAutomation(clip.automation, 0, leftDuration), id: `${clip.id}-a` })
    const right = createAudioClip({ ...clip, sourceIn: cut, at: timelineCut, fadeIn: rightFadeIn, fadeOut: Math.min(clip.fadeOut, rightDuration), automation: sliceAutomation(clip.automation, leftDuration, leftDuration + rightDuration), id: `${clip.id}-b` })
    return [left, right]
  }) }))
  if (!found) throw new Error(`clip not found: ${clipId}`)
  return update(project, tracks)
}

export function removeAudioClip(project, clipId) {
  let found = false
  const tracks = project.tracks.map(track => ({ ...track, clips: track.clips.filter(clip => { if (clip.id === clipId) found = true; return clip.id !== clipId }) }))
  if (!found) throw new Error(`clip not found: ${clipId}`)
  return update(project, tracks)
}

export function appendAudioSequence(project, trackId, clips, { crossfade = 0, startAt } = {}) {
  if (!Array.isArray(clips) || clips.length === 0) throw new TypeError('clips must be a non-empty array')
  if (!finite(crossfade) || Number(crossfade) < 0 || Number(crossfade) > 30) throw new RangeError('crossfade must be within [0, 30] seconds')
  const track = project.tracks.find(item => item.id === trackId)
  if (!track) throw new Error(`track not found: ${trackId}`)
  let cursor = startAt === undefined ? track.clips.reduce((end, clip) => Math.max(end, clip.at + clip.sourceOut - clip.sourceIn), 0) : Number(startAt)
  if (!finite(cursor) || cursor < 0) throw new RangeError('startAt must be >= 0')
  let next = project
  let previousDuration = 0
  for (let i = 0; i < clips.length; i++) {
    const raw = typeof clips[i] === 'string' ? { source: clips[i] } : clips[i]
    if (!finite(raw.sourceOut) || !finite(raw.sourceIn ?? 0)) throw new TypeError('appendAudioSequence requires sourceOut and optional sourceIn for each clip')
    const duration = Number(raw.sourceOut) - Number(raw.sourceIn || 0)
    const overlap = i === 0 ? 0 : Math.min(Number(crossfade), duration, previousDuration)
    const clipAt = cursor - overlap
    const clip = createAudioClip({ ...raw, at: clipAt, fadeIn: Math.max(Number(raw.fadeIn || 0), overlap), fadeOut: Math.max(Number(raw.fadeOut || 0), i < clips.length - 1 ? Math.min(Number(crossfade), duration) : 0) })
    next = addAudioClip(next, trackId, clip)
    cursor = clipAt + duration
    previousDuration = duration
  }
  return next
}

export function setAudioTrackState(project, trackId, patch = {}) {
  let found = false
  const tracks = project.tracks.map(track => {
    if (track.id !== trackId) return track
    found = true
    const next = { ...track, ...patch, id: track.id, clips: track.clips }
    if (!isValidGainDb(next.gainDb) || !isValidPan(next.pan)) throw new RangeError('invalid track gainDb or pan')
    return next
  })
  if (!found) throw new Error(`track not found: ${trackId}`)
  return update(project, tracks)
}

export function getAudioProjectDuration(project) {
  return Math.max(Number(project.durationSec) || 0, ...project.tracks.flatMap(track => track.clips.map(clip => clip.at + clip.sourceOut - clip.sourceIn)), 0)
}


/** Move a clip between tracks or along the timeline without changing its source range. */
export function moveAudioClip(project, clipId, { at, trackId } = {}) {
  if (at !== undefined && (!finite(at) || Number(at) < 0)) throw new RangeError('at must be a finite non-negative time')
  let found = null
  for (const track of project.tracks) for (const clip of track.clips) if (clip.id === clipId) found = { trackId: track.id, clip }
  if (!found) throw new Error(`clip not found: ${clipId}`)
  const destinationId = trackId ?? found.trackId
  if (!project.tracks.some(track => track.id === destinationId)) throw new Error(`track not found: ${destinationId}`)
  const moved = createAudioClip({ ...found.clip, at: at === undefined ? found.clip.at : Number(at) })
  const tracks = project.tracks.map(track => {
    const clips = track.clips.filter(clip => clip.id !== clipId)
    if (track.id === destinationId) clips.push(moved)
    clips.sort((a, b) => a.at - b.at || a.id.localeCompare(b.id))
    return { ...track, clips }
  })
  return update(project, tracks)
}

/** Trim a clip edge in timeline seconds while retaining source/timeline alignment. */
export function trimAudioClip(project, clipId, { edge, to } = {}) {
  if (!['left', 'right'].includes(edge)) throw new TypeError("edge must be 'left' or 'right'")
  if (!finite(to)) throw new TypeError('trim target must be finite')
  const track = project.tracks.find(item => item.clips.some(clip => clip.id === clipId))
  if (!track) throw new Error(`clip not found: ${clipId}`)
  const clip = track.clips.find(item => item.id === clipId)
  const end = clip.at + clip.sourceOut - clip.sourceIn
  if (edge === 'left') {
    const nextAt = Number(to)
    if (nextAt < 0 || nextAt >= end) throw new RangeError('left trim must remain before the clip end')
    const delta = nextAt - clip.at
    return updateAudioClip(project, clipId, { at: nextAt, sourceIn: clip.sourceIn + delta, fadeIn: Math.max(0, clip.fadeIn - delta), fadeOut: Math.min(clip.fadeOut, end - nextAt), automation: sliceAutomation(clip.automation, delta, clip.sourceOut - clip.sourceIn) })
  }
  const nextEnd = Number(to)
  if (nextEnd <= clip.at || nextEnd > end) throw new RangeError('right trim must remain after the clip start and cannot extend source media')
  const removed = end - nextEnd
  return updateAudioClip(project, clipId, { sourceOut: clip.sourceOut - removed, fadeOut: Math.max(0, clip.fadeOut - removed), fadeIn: Math.min(clip.fadeIn, nextEnd - clip.at), automation: sliceAutomation(clip.automation, 0, nextEnd - clip.at) })
}


/** Replace a track's ordered, validated non-destructive effect rack. */
export function setAudioTrackEffects(project, trackId, effects = []) {
  const normalized = normalizeEffectRackList(effects, 'effects', 'effect')
  let found = false
  const tracks = project.tracks.map(track => { if (track.id !== trackId) return track; found = true; return { ...track, effects: normalized } })
  if (!found) throw new Error(`track not found: ${trackId}`)
  return update(project, tracks)
}

/** Set sample-independent, linearly interpolated track volume automation in dB. */
export function setAudioTrackAutomation(project, trackId, points = []) {
  const automation = normalizeAudioAutomation(points)
  let found = false
  const tracks = project.tracks.map(track => { if (track.id !== trackId) return track; found = true; return { ...track, automation } })
  if (!found) throw new Error(`track not found: ${trackId}`)
  return update(project, tracks)
}

/** Replace the ordered, validated master-bus effect rack. */
export function setAudioMasterEffects(project, effects = []) {
  const normalized = normalizeEffectRackList(effects, 'masterEffects', 'master effect')
  const next = { ...clone(project), masterEffects: normalized, revision: project.revision + 1, updatedAt: new Date().toISOString() }
  const result = validateAudioProject(next)
  if (!result.ok) throw new Error(`audio project invariant failed: ${result.errors.join('; ')}`)
  return next
}


/** Add a non-nested auxiliary bus. */
export function addAudioBus(project, busOrOptions = {}) {
  const bus = createAudioBus(busOrOptions)
  if ((project.buses || []).some(item => item.id === bus.id)) throw new Error(`bus already exists: ${bus.id}`)
  return update({ ...project, buses: [...(project.buses || []), bus] }, project.tracks)
}

/** Update bus controls/effects without mutating the source project. */
export function updateAudioBus(project, busId, patch = {}) {
  let found = false
  const buses = (project.buses || []).map(bus => {
    if (bus.id !== busId) return bus
    found = true
    return createAudioBus({ ...bus, ...patch, id: bus.id })
  })
  if (!found) throw new Error(`bus not found: ${busId}`)
  return update({ ...project, buses }, project.tracks)
}

/** Remove a bus only when no track output or send still references it. */
export function removeAudioBus(project, busId) {
  if (!(project.buses || []).some(bus => bus.id === busId)) throw new Error(`bus not found: ${busId}`)
  const tracks = project.tracks.map(track => ({ ...track, outputBusId: track.outputBusId === busId ? null : track.outputBusId, sends: (track.sends || []).filter(send => send.busId !== busId) }))
  return update({ ...project, buses: project.buses.filter(bus => bus.id !== busId) }, tracks)
}

/** Configure a track's direct output and post-fader auxiliary sends. */
export function setAudioTrackRouting(project, trackId, { outputBusId = null, sends = [] } = {}) {
  let found = false
  const tracks = project.tracks.map(track => {
    if (track.id !== trackId) return track
    found = true
    return { ...track, outputBusId, sends: clone(sends).map(send => ({ busId: String(send.busId), gainDb: Number(send.gainDb ?? 0) })) }
  })
  if (!found) throw new Error(`track not found: ${trackId}`)
  return update(project, tracks)
}
