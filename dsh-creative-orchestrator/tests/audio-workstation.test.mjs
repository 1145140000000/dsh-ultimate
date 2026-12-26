import test from 'node:test'
import assert from 'node:assert/strict'
import { normalizeAudioEffect, normalizeAudioAutomation, interpolateAutomationDb, buildAutomationExpression } from '../lib/audio-workstation.js'
import { createAudioProject, createAudioTrack, createAudioClip, addAudioTrack, addAudioClip, setAudioTrackEffects, setAudioTrackAutomation, setAudioMasterEffects, validateAudioProject } from '../lib/audio-edit-project.js'

test('validates effect rack types and parameter bounds', () => {
  assert.equal(normalizeAudioEffect({ type: 'equalizer', frequency: 1200, width: 1.2, gainDb: 3 }).gainDb, 3)
  assert.throws(() => normalizeAudioEffect({ type: 'equalizer', frequency: 999999 }), /frequency/)
  assert.throws(() => normalizeAudioEffect({ type: 'shell', command: 'rm -rf /' }), /unsupported/)
})

test('automation points are sorted, unique and interpolated in dB', () => {
  const points = normalizeAudioAutomation([{ timeSec: 2, valueDb: -12 }, { timeSec: 0, valueDb: 0 }])
  assert.deepEqual(points.map(p => p.timeSec), [0, 2])
  assert.equal(interpolateAutomationDb(points, 1), -6)
  assert.match(buildAutomationExpression(points), /^if\(/)
  assert.throws(() => normalizeAudioAutomation([{ timeSec: 1, valueDb: 0 }, { timeSec: 1, valueDb: -3 }]), /unique/)
})

test('effect and automation edits remain immutable and validate in project schema', () => {
  let project = createAudioProject()
  project = addAudioTrack(project, createAudioTrack({ id: 'music' }))
  project = addAudioClip(project, 'music', createAudioClip({ id: 'clip', source: '/media/a.wav', sourceIn: 0, sourceOut: 4 }))
  const fx = setAudioTrackEffects(project, 'music', [{ type: 'highpass', frequency: 70 }, { type: 'compressor', thresholdDb: -20, ratio: 4 }])
  const automated = setAudioTrackAutomation(fx, 'music', [{ timeSec: 0, valueDb: -3 }, { timeSec: 4, valueDb: -9 }])
  assert.equal(project.tracks[0].effects.length, 0)
  assert.equal(automated.tracks[0].effects.length, 2)
  assert.equal(automated.tracks[0].automation.length, 2)
  assert.equal(validateAudioProject(automated).ok, true)
  const invalid = structuredClone(automated); invalid.tracks[0].effects[0].frequency = 50000
  assert.equal(validateAudioProject(invalid).ok, false)
})

test('master bus rack is immutable, bounded and schema validated', () => {
  const project = createAudioProject()
  const mastered = setAudioMasterEffects(project, [{ type: 'equalizer', frequency: 120, width: 1, gainDb: -1 }, { type: 'limiter', limit: 0.92 }])
  assert.equal(project.masterEffects.length, 0)
  assert.equal(mastered.masterEffects.length, 2)
  assert.equal(validateAudioProject(mastered).ok, true)
  const corrupted = structuredClone(mastered); corrupted.masterEffects[0].frequency = 30000
  assert.equal(validateAudioProject(corrupted).ok, false)
  const duplicate = structuredClone(mastered); duplicate.masterEffects[1] = { ...duplicate.masterEffects[0] }
  assert.equal(validateAudioProject(duplicate).ok, false)
  const excessive = structuredClone(mastered); excessive.masterEffects = Array.from({ length: 17 }, (_, i) => ({ id: `fx-${i}`, type: 'limiter' }))
  assert.equal(validateAudioProject(excessive).ok, false)
  assert.throws(() => setAudioMasterEffects(project, Array.from({ length: 17 }, () => ({ type: 'limiter' }))), /at most 16/)
})

test('clip automation is normalized, bounded and included in project validation', () => {
  let project = createAudioProject()
  project = addAudioTrack(project, createAudioTrack({ id: 'music' }))
  project = addAudioClip(project, 'music', createAudioClip({ id: 'clip-auto', source: '/media/a.wav', sourceIn: 0, sourceOut: 4, automation: [{ timeSec: 3, valueDb: -12 }, { timeSec: 0, valueDb: 0 }] }))
  assert.deepEqual(project.tracks[0].clips[0].automation.map(point => point.timeSec), [0, 3])
  const invalid = structuredClone(project); invalid.tracks[0].clips[0].automation[1].valueDb = 30
  assert.equal(validateAudioProject(invalid).ok, false)
})
