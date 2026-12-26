import test from 'node:test'
import assert from 'node:assert/strict'
import { createAudioProject, createAudioTrack, createAudioClip, addAudioTrack, addAudioClip, setAudioMasterEffects, addAudioBus, setAudioTrackRouting } from '../lib/audio-edit-project.js'
import { exportAudioProjectDocument, importAudioProjectDocument, AUDIO_PROJECT_DOCUMENT_MAX_BYTES } from '../lib/audio-project-document.js'

function fixture() {
  let project = createAudioProject({ id: 'portable-mix', name: 'Portable mix', sampleRate: 48000, channels: 2 })
  project = addAudioTrack(project, createAudioTrack({ id: 'music', name: 'Music' }))
  project = addAudioClip(project, 'music', createAudioClip({ id: 'clip-1', source: '/media/music.wav', sourceIn: 1, sourceOut: 9, at: 2, fadeIn: 0.5, automation: [{ timeSec: 0, valueDb: 0 }, { timeSec: 8, valueDb: -12 }] }))
  project = setAudioMasterEffects(project, [{ type: 'equalizer', frequency: 120, width: 1, gainDb: -1 }])
  return project
}

test('audio project document exports and imports with verified integrity and fresh identity', () => {
  const original = fixture()
  const exported = exportAudioProjectDocument(original)
  assert.equal(exported.integrityVerified, true)
  assert.equal(exported.mediaFilesEmbedded, false)
  const imported = importAudioProjectDocument(exported.document)
  assert.notEqual(imported.project.id, original.id)
  assert.equal(imported.project.name, 'Portable mix (Imported)')
  assert.equal(imported.project.revision, 0)
  assert.equal(imported.project.tracks[0].clips[0].source, '/media/music.wav')
  assert.equal(imported.project.masterEffects.length, 1)
  assert.deepEqual(imported.project.tracks[0].clips[0].automation, [{ timeSec: 0, valueDb: 0 }, { timeSec: 8, valueDb: -12 }])
  assert.equal(imported.integrityVerified, true)
  assert.equal(imported.project.editHistory, undefined)
})

test('audio project document rejects tampering, invalid schema and oversized input', () => {
  const exported = exportAudioProjectDocument(fixture()).document
  const tampered = structuredClone(exported)
  tampered.project.name = 'tampered'
  assert.throws(() => importAudioProjectDocument(tampered), /integrity check failed/)
  assert.throws(() => importAudioProjectDocument({ ...exported, documentVersion: 99 }), /version/)
  assert.throws(() => importAudioProjectDocument({ padding: 'x'.repeat(AUDIO_PROJECT_DOCUMENT_MAX_BYTES + 1) }), /exceeds/)
})

test('audio project document refuses unsupported format and unsafe import ids', () => {
  const exported = exportAudioProjectDocument(fixture()).document
  assert.throws(() => importAudioProjectDocument({ ...exported, format: 'other' }), /format/)
  assert.throws(() => importAudioProjectDocument(exported, { id: '../escape' }), /id is invalid/)
})


test('portable project document preserves Bus and Aux routing fields', () => {
  let project = fixture()
  project = addAudioBus(project, { id: 'fx-return', name: 'FX Return', gainDb: -3 })
  project = setAudioTrackRouting(project, 'music', { outputBusId: 'fx-return', sends: [{ busId: 'fx-return', gainDb: -15 }] })
  const exported = exportAudioProjectDocument(project)
  const imported = importAudioProjectDocument(exported.document)
  assert.equal(imported.project.buses[0].id, 'fx-return')
  assert.equal(imported.project.tracks[0].outputBusId, 'fx-return')
  assert.deepEqual(imported.project.tracks[0].sends, [{ busId: 'fx-return', gainDb: -15 }])
})
