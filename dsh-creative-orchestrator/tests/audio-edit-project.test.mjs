import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createAudioProject, createAudioTrack, createAudioClip, addAudioTrack, addAudioClip,
  updateAudioClip, splitAudioClip, removeAudioClip, appendAudioSequence,
  setAudioTrackState, validateAudioProject, getAudioProjectDuration, addAudioBus, updateAudioBus, removeAudioBus, setAudioTrackRouting,
} from '../lib/audio-edit-project.js'

function fixture() {
  let project = createAudioProject({ name: 'Test mix' })
  project = addAudioTrack(project, createAudioTrack({ id: 'music', name: 'Music' }))
  project = addAudioClip(project, 'music', createAudioClip({ id: 'a', source: '/media/a.wav', sourceIn: 1, sourceOut: 9, at: 0, fadeIn: 0.5, fadeOut: 0.5 }))
  return project
}

test('creates schema-versioned project and immutable track/clip updates', () => {
  const p = fixture()
  assert.equal(p.schemaVersion, 1)
  assert.equal(p.revision, 2)
  assert.equal(p.tracks[0].clips[0].sourceIn, 1)
  const moved = updateAudioClip(p, 'a', { at: 3 })
  assert.equal(p.tracks[0].clips[0].at, 0)
  assert.equal(moved.tracks[0].clips[0].at, 3)
  assert.equal(moved.revision, 3)
})

test('splits a clip at source time and preserves timeline continuity', () => {
  const p = fixture()
  const withAutomation = updateAudioClip(p, 'a', { automation: [{ timeSec: 0, valueDb: 0 }, { timeSec: 4, valueDb: -12 }, { timeSec: 8, valueDb: -24 }] })
  const split = splitAudioClip(withAutomation, 'a', 4)
  const clips = split.tracks[0].clips
  assert.equal(clips.length, 2)
  assert.equal(clips[0].sourceOut, 4)
  assert.equal(clips[1].sourceIn, 4)
  assert.equal(clips[1].at, 3)
  assert.equal(clips[0].at + clips[0].sourceOut - clips[0].sourceIn, clips[1].at)
  assert.deepEqual(clips[0].automation, [{ timeSec: 0, valueDb: 0 }, { timeSec: 3, valueDb: -9 }])
  assert.deepEqual(clips[1].automation, [{ timeSec: 0, valueDb: -9 }, { timeSec: 1, valueDb: -12 }, { timeSec: 5, valueDb: -24 }])
  assert.equal(validateAudioProject(split).ok, true)
})

test('appends sequential clips with a real timeline overlap', () => {
  let p = fixture()
  p = appendAudioSequence(p, 'music', [
    { id: 'b', source: '/media/b.wav', sourceIn: 0, sourceOut: 5 },
    { id: 'c', source: '/media/c.wav', sourceIn: 2, sourceOut: 8 },
  ], { crossfade: 1 })
  const b = p.tracks[0].clips.find(x => x.id === 'b')
  const c = p.tracks[0].clips.find(x => x.id === 'c')
  assert.equal(b.at, 8)
  assert.equal(c.at, 12)
  assert.equal(b.fadeOut, 1)
  assert.equal(c.fadeIn, 1)
})

test('validates bounds, track controls, and project duration', () => {
  assert.throws(() => createAudioClip({ source: 'a.wav', sourceIn: 2, sourceOut: 1 }), /sourceOut/)
  assert.throws(() => createAudioClip({ source: 'a.wav', sourceIn: 0, sourceOut: 2, fadeIn: 2, fadeOut: 1 }), /fade lengths/)
  let p = fixture()
  p = setAudioTrackState(p, 'music', { gainDb: -6, pan: 0.25, mute: true })
  assert.equal(p.tracks[0].gainDb, -6)
  assert.equal(p.tracks[0].mute, true)
  assert.equal(getAudioProjectDuration(p), 8)
})

test('removes clips and rejects duplicate IDs', () => {
  const p = fixture()
  assert.throws(() => addAudioClip(p, 'music', { id: 'a', source: '/media/b.wav', sourceIn: 0, sourceOut: 1 }), /already exists/)
  const next = removeAudioClip(p, 'a')
  assert.equal(next.tracks[0].clips.length, 0)
  assert.equal(p.tracks[0].clips.length, 1)
})

test('moving a clip reorders timeline clips and can move it across tracks', async () => {
  const { moveAudioClip } = await import('../lib/audio-edit-project.js')
  let p = fixture()
  p = addAudioTrack(p, createAudioTrack({ id: 'fx' }))
  p = addAudioClip(p, 'music', createAudioClip({ id: 'later', source: '/media/b.wav', sourceIn: 0, sourceOut: 2, at: 10 }))
  const moved = moveAudioClip(p, 'later', { at: 1, trackId: 'fx' })
  assert.deepEqual(moved.tracks.find(t => t.id === 'music').clips.map(c => c.id), ['a'])
  assert.equal(moved.tracks.find(t => t.id === 'fx').clips[0].at, 1)
  assert.equal(moved.tracks.find(t => t.id === 'fx').clips[0].sourceIn, 0)
  assert.equal(p.tracks.find(t => t.id === 'music').clips.length, 2)
})

test('trim preserves source alignment and clamps fades', async () => {
  const { trimAudioClip } = await import('../lib/audio-edit-project.js')
  const p = fixture()
  const left = trimAudioClip(p, 'a', { edge: 'left', to: 2 })
  assert.equal(left.tracks[0].clips[0].at, 2)
  assert.equal(left.tracks[0].clips[0].sourceIn, 3)
  assert.equal(left.tracks[0].clips[0].fadeIn, 0)
  const withAutomation = updateAudioClip(p, 'a', { automation: [{ timeSec: 0, valueDb: 0 }, { timeSec: 4, valueDb: -12 }, { timeSec: 8, valueDb: -24 }] })
  const leftAuto = trimAudioClip(withAutomation, 'a', { edge: 'left', to: 2 })
  assert.deepEqual(leftAuto.tracks[0].clips[0].automation, [{ timeSec: 0, valueDb: -6 }, { timeSec: 2, valueDb: -12 }, { timeSec: 6, valueDb: -24 }])
  const right = trimAudioClip(p, 'a', { edge: 'right', to: 6 })
  assert.equal(right.tracks[0].clips[0].sourceOut, 7)
  assert.equal(right.tracks[0].clips[0].fadeOut, 0)
})

test('clip update sorts by timeline time and project validation checks imported controls', () => {
  const p = fixture()
  const withLater = addAudioClip(p, 'music', createAudioClip({ id: 'later', source: '/media/b.wav', sourceIn: 0, sourceOut: 2, at: 10 }))
  const moved = updateAudioClip(withLater, 'later', { at: 0.5 })
  assert.deepEqual(moved.tracks[0].clips.map(c => c.id), ['a', 'later'])
  const corrupted = structuredClone(p)
  corrupted.tracks[0].gainDb = 999
  assert.equal(validateAudioProject(corrupted).ok, false)
})


test('adds buses, validates output and aux routing, and removes references immutably', () => {
  let p = fixture()
  p = addAudioBus(p, { id: 'verb', name: 'Reverb Return', gainDb: -2 })
  p = setAudioTrackRouting(p, 'music', { outputBusId: 'verb', sends: [{ busId: 'verb', gainDb: -12 }] })
  assert.equal(validateAudioProject(p).ok, true)
  assert.equal(p.tracks[0].outputBusId, 'verb')
  assert.equal(p.tracks[0].sends[0].gainDb, -12)
  const changed = updateAudioBus(p, 'verb', { gainDb: -6 })
  assert.equal(p.buses[0].gainDb, -2)
  assert.equal(changed.buses[0].gainDb, -6)
  const removed = removeAudioBus(changed, 'verb')
  assert.equal(removed.tracks[0].outputBusId, null)
  assert.deepEqual(removed.tracks[0].sends, [])
  assert.equal(validateAudioProject(removed).ok, true)
})

test('rejects invalid bus references, duplicate sends, and unbounded send counts', () => {
  const p = addAudioBus(fixture(), { id: 'aux' })
  assert.throws(() => setAudioTrackRouting(p, 'music', { sends: [{ busId: 'missing', gainDb: 0 }] }), /unknown send bus/)
  assert.throws(() => setAudioTrackRouting(fixture(), 'music', { sends: Array.from({ length: 9 }, (_, i) => ({ busId: `b${i}` })) }), /invariant failed/)
})


test('validator reports malformed bus and send collections without throwing', () => {
  const p = fixture()
  assert.equal(validateAudioProject({ ...p, buses: { bad: true } }).ok, false)
  const malformedTrack = { ...p.tracks[0], sends: { bad: true } }
  assert.equal(validateAudioProject({ ...p, tracks: [malformedTrack] }).ok, false)
})
