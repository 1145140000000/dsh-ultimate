import test from 'node:test'
import assert from 'node:assert/strict'
import { createAudioProject, createAudioTrack, createAudioClip, addAudioTrack, addAudioClip, updateAudioClip } from '../lib/audio-edit-project.js'
import { recordAudioProjectEdit, undoAudioProjectEdit, redoAudioProjectEdit, getAudioEditHistoryState } from '../lib/audio-edit-history.js'

test('audio edit history performs immutable undo/redo and clears redo after a new edit', () => {
  const original = createAudioProject({ id: 'history-project' })
  const withTrack = addAudioTrack(original, createAudioTrack({ id: 'music' }))
  const recordedTrack = recordAudioProjectEdit(original, withTrack, { label: 'add-track' })
  const withClip = addAudioClip(recordedTrack, 'music', createAudioClip({ id: 'clip', source: '/media/a.wav', sourceIn: 0, sourceOut: 4 }))
  const recordedClip = recordAudioProjectEdit(recordedTrack, withClip, { label: 'add-clip' })
  assert.equal(original.tracks.length, 0)
  assert.equal(recordedClip.tracks[0].clips.length, 1)
  const undone = undoAudioProjectEdit(recordedClip)
  assert.equal(undone.changed, true)
  assert.equal(undone.project.tracks[0].clips.length, 0)
  assert.equal(undone.project.revision, recordedClip.revision + 1)
  const redone = redoAudioProjectEdit(undone.project)
  assert.equal(redone.changed, true)
  assert.equal(redone.project.tracks[0].clips.length, 1)
  const editedAgain = updateAudioClip(redone.project, 'clip', { gainDb: -6 })
  const branched = recordAudioProjectEdit(redone.project, editedAgain, { label: 'gain' })
  assert.equal(getAudioEditHistoryState(branched).canRedo, false)
  assert.equal(getAudioEditHistoryState(branched).canUndo, true)
})

test('undo and redo at history boundaries are safe no-ops', () => {
  const project = createAudioProject({ id: 'empty-history' })
  assert.equal(undoAudioProjectEdit(project).reason, 'nothing-to-undo')
  assert.equal(redoAudioProjectEdit(project).reason, 'nothing-to-redo')
})
