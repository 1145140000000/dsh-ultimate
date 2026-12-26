import test from 'node:test'
import assert from 'node:assert/strict'
import { createAudioProject, createAudioTrack, createAudioClip, addAudioTrack, addAudioClip } from '../lib/audio-edit-project.js'
import { createAudioTimelineViewport, quantizeAudioTime, snapAudioTime, placeAudioClip } from '../lib/audio-timeline.js'
import { applyAudioProjectEdit, undoAudioProjectEdit } from '../lib/audio-edit-history.js'

function fixture() {
  let p = createAudioProject({ id: 'timeline', sampleRate: 48000 })
  p = addAudioTrack(p, createAudioTrack({ id: 'music' }))
  return addAudioClip(p, 'music', createAudioClip({ id: 'clip', source: '/media/a.wav', sourceIn: 1, sourceOut: 9, at: 0 }))
}

test('timeline viewport maps seconds and pixels bidirectionally', () => {
  const view = createAudioTimelineViewport({ startSec: 10, endSec: 30, widthPx: 1000 })
  assert.equal(view.secondsToPixels(20), 500)
  assert.equal(view.pixelsToSeconds(250), 15)
})

test('time quantization is sample accurate', () => {
  assert.equal(quantizeAudioTime(1.00001, 48000), 1)
  assert.equal(quantizeAudioTime(1.00002, 48000), 1 + 1 / 48000)
})

test('snap uses pixel tolerance for grid and markers', () => {
  const viewport = createAudioTimelineViewport({ startSec: 0, endSec: 10, widthPx: 1000 })
  assert.equal(snapAudioTime(2.03, { viewport, gridSec: 0.5, tolerancePx: 5 }).timeSec, 2)
  assert.equal(snapAudioTime(2.2, { viewport, markers: [2.5], tolerancePx: 5 }).snapped, false)
  assert.equal(snapAudioTime(2.48, { viewport, markers: [2.5], tolerancePx: 5 }).snapped, true)
})

test('placing a clip snaps and quantizes without changing its source trim', () => {
  const p = fixture()
  const viewport = createAudioTimelineViewport({ startSec: 0, endSec: 10, widthPx: 1000 })
  const snap = snapAudioTime(3.02, { viewport, gridSec: 1, tolerancePx: 5 })
  const placed = placeAudioClip(p, 'clip', { at: 3.02, snap })
  const clip = placed.tracks[0].clips[0]
  assert.equal(clip.at, 3)
  assert.equal(clip.sourceIn, 1)
  assert.equal(clip.sourceOut, 9)
})

test('command wrapper records one undoable edit', () => {
  const p = fixture()
  const edited = applyAudioProjectEdit(p, current => {
    const next = structuredClone(current)
    next.revision++
    next.tracks[0].clips[0].at = 2
    return next
  }, { label: 'move clip' })
  assert.equal(edited.tracks[0].clips[0].at, 2)
  const undone = undoAudioProjectEdit(edited)
  assert.equal(undone.project.tracks[0].clips[0].at, 0)
})
