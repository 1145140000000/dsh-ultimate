import test from 'node:test'
import assert from 'node:assert/strict'
import { buildAudioMotionPlan, sampleAudioMotionPlan } from '../lib/audio-motion-director.js'
import { buildDirectorPlan } from '../lib/director.js'

const analysis = {
  metadata: { durationSec: 40 },
  analysis: {
    method: 'test-spectrum',
    tempo: { bpm: 120, source: 'synthetic-verified-fixture' },
    audioFeatures: Array.from({ length: 40 }, (_, i) => ({
      timeSec: i + 0.5,
      rmsNorm: 0.45 + (i % 2) * 0.25,
      lowNorm: i < 21 ? 0.8 : 0.25,
      midNorm: i < 21 ? 0.15 : 0.85,
      highNorm: i < 21 ? 0.1 : 0.7,
      brightnessNorm: i < 21 ? 0.12 : 0.82,
      fluxNorm: i % 4 === 0 ? 0.95 : 0.18,
    })),
    structuralCandidates: [{ timeSec: 21.1, novelty: 0.73, evidence: 'spectral-change' }],
  },
  beatGrid: {
    ok: true, bpm: 120, offsetSec: 0, source: 'synthetic-verified-fixture',
    beats: Array.from({ length: 80 }, (_, i) => ({ index: i, timeSec: i * 0.5, bar: Math.floor(i / 4) + 1, beat: i % 4 + 1 })),
  },
}

test('audio motion plan is deterministic, bounded and supports global-frame sampling', () => {
  const a = buildAudioMotionPlan({ audioAnalysis: analysis, fps: 30, durationFrames: 1200, styleId: 'restrained', seed: 'same' })
  const b = buildAudioMotionPlan({ audioAnalysis: analysis, fps: 30, durationFrames: 1200, styleId: 'restrained', seed: 'same' })
  assert.equal(a.ok, true)
  assert.equal(a.timing.totalFrames, 1200)
  assert.equal(a.beatEvents.length, 80)
  assert.equal(a.structuralCandidates[0].authority, 'candidate-only-not-an-editorial-cut')
  assert.equal(a.source.analysisFingerprint, b.source.analysisFingerprint)
  assert.deepEqual(a.controlPoints, b.controlPoints)
  const sample = sampleAudioMotionPlan(a, 4.25)
  assert.equal(sample.ok, true)
  assert.ok(sample.controls.drive >= 0 && sample.controls.drive <= 1)
  assert.equal(sampleAudioMotionPlan(a, -1).ok, false)
})

test('style profile changes response intensity without changing audio evidence', () => {
  const restrained = buildAudioMotionPlan({ audioAnalysis: analysis, fps: 30, styleId: 'restrained' })
  const kinetic = buildAudioMotionPlan({ audioAnalysis: analysis, fps: 30, styleId: 'kinetic' })
  assert.equal(restrained.source.analysisFingerprint, kinetic.source.analysisFingerprint)
  assert.notEqual(restrained.source.planFingerprint, kinetic.source.planFingerprint)
  assert.ok(kinetic.beatEvents[8].drive > restrained.beatEvents[8].drive)
})

test('unknown BPM still yields feature-driven controls but never invented beat events', () => {
  const unknown = { ...analysis, beatGrid: { ok: false, status: 'unknown', reason: 'ambiguous' } }
  const plan = buildAudioMotionPlan({ audioAnalysis: unknown, fps: 24 })
  assert.equal(plan.status, 'feature-driven-beat-unknown')
  assert.equal(plan.beatEvents.length, 0)
  assert.ok(plan.controlPoints.length > 0)
})

test('director attaches audio motion and labels structure-derived work boundaries as unverified candidates', () => {
  const plan = buildDirectorPlan({ durationSec: 40, fps: 30, audioAnalysis: analysis, motionStyle: 'kinetic' })
  assert.equal(plan.audioMotion.ok, true)
  assert.equal(plan.audioMotion.timing.totalFrames, 1200)
  assert.ok(plan.workSegments.some(segment => segment.boundarySource === 'audio-feature-candidate-not-verified'))
  assert.ok(plan.musicSections.every(section => section.type === 'unknown'))
})

test('audio motion plan rejects style and duration mismatches', () => {
  assert.equal(buildAudioMotionPlan({ audioAnalysis: analysis, styleId: 'missing' }).ok, false)
  assert.equal(buildAudioMotionPlan({ audioAnalysis: analysis, fps: 0 }).ok, false)
  assert.equal(buildAudioMotionPlan({ audioAnalysis: analysis, durationSec: 4000 }).ok, false)
})
