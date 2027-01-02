
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  detectEnergyChangeCandidates,
  analyzeMusicStructure,
  annotateMusicEmotionHeuristics,
} from '../lib/audio-analysis.js'

const features = [
  { timeSec: 0, energyNorm: 0.10, lowNorm: 0.20, midNorm: 0.15, highNorm: 0.10, fluxNorm: 0.10 },
  { timeSec: 1, energyNorm: 0.12, lowNorm: 0.22, midNorm: 0.16, highNorm: 0.12, fluxNorm: 0.12 },
  { timeSec: 2, energyNorm: 0.15, lowNorm: 0.25, midNorm: 0.18, highNorm: 0.14, fluxNorm: 0.12 },
  { timeSec: 3, energyNorm: 0.82, lowNorm: 0.70, midNorm: 0.72, highNorm: 0.90, fluxNorm: 0.80 },
  { timeSec: 4, energyNorm: 0.85, lowNorm: 0.72, midNorm: 0.75, highNorm: 0.92, fluxNorm: 0.85 },
  { timeSec: 5, energyNorm: 0.18, lowNorm: 0.75, midNorm: 0.20, highNorm: 0.12, fluxNorm: 0.10 },
  { timeSec: 6, energyNorm: 0.16, lowNorm: 0.72, midNorm: 0.18, highNorm: 0.10, fluxNorm: 0.08 },
  { timeSec: 7, energyNorm: 0.15, lowNorm: 0.70, midNorm: 0.17, highNorm: 0.10, fluxNorm: 0.08 },
  { timeSec: 8, energyNorm: 0.14, lowNorm: 0.68, midNorm: 0.16, highNorm: 0.09, fluxNorm: 0.08 },
  { timeSec: 9, energyNorm: 0.13, lowNorm: 0.65, midNorm: 0.15, highNorm: 0.08, fluxNorm: 0.07 },
]

test('energy-change analysis emits rising and falling candidates, not editorial cuts', () => {
  const result = detectEnergyChangeCandidates({
    audioFeatures: features,
    durationSec: 10,
    minGapSec: 1,
    threshold: 0.2,
  })

  assert.equal(result.ok, true)
  assert.equal(result.status, 'heuristic-candidates')
  assert.equal(result.authority, 'candidate-only-not-a-measured-musical-boundary')
  assert.equal(result.reviewRequired, true)
  assert.equal(result.confidence, null)
  assert.ok(result.candidates.some(candidate => candidate.direction === 'rising'))
  assert.ok(result.candidates.some(candidate => candidate.direction === 'falling'))

  for (const candidate of result.candidates) {
    assert.equal(candidate.confidence, null)
    assert.equal(candidate.reviewRequired, true)
    assert.ok(candidate.magnitude >= 0.2)
    assert.ok(candidate.timeSec > 0 && candidate.timeSec < 10)
  }

  for (let index = 1; index < result.candidates.length; index++) {
    assert.ok(result.candidates[index].timeSec - result.candidates[index - 1].timeSec >= 1)
  }
})

test('music structure returns heuristic sections with bounded ranges and review markers', () => {
  const result = analyzeMusicStructure({
    audioFeatures: features,
    durationSec: 10,
    minSectionSec: 2,
  })

  assert.equal(result.ok, true)
  assert.equal(result.status, 'heuristic-structure-candidates')
  assert.equal(result.confidence, null)
  assert.equal(result.reviewRequired, true)
  assert.equal(result.authority, 'heuristic-structure-candidates-not-verified-song-form')
  assert.ok(result.sections.length >= 2)

  for (const section of result.sections) {
    assert.ok(section.startSec >= 0)
    assert.ok(section.endSec > section.startSec)
    assert.ok(section.endSec <= 10)
    assert.equal(section.confidence, null)
    assert.equal(section.reviewRequired, true)
    assert.equal(section.authority, 'heuristic-structure-candidate-not-verified-song-form')
    assert.ok([
      'high-energy',
      'low-energy',
      'rising-energy',
      'falling-energy',
      'steady',
    ].includes(section.label))
  }

  assert.equal(result.sections[0].startSec, 0)
  assert.equal(result.sections.at(-1).endSec, 10)
})

test('emotion annotations are heuristic prompts and never claim confidence or measurement', () => {
  const structure = analyzeMusicStructure({
    audioFeatures: features,
    durationSec: 10,
    minSectionSec: 2,
  })

  const result = annotateMusicEmotionHeuristics({
    audioFeatures: features,
    sections: structure.sections,
    durationSec: 10,
  })

  assert.equal(result.ok, true)
  assert.equal(result.status, 'heuristic-mood-annotations')
  assert.equal(result.confidence, null)
  assert.equal(result.reviewRequired, true)
  assert.equal(result.authority, 'heuristic-mood-hints-not-emotion-measurement')
  assert.ok(result.annotations.length > 0)

  for (const annotation of result.annotations) {
    assert.ok(Array.isArray(annotation.tags))
    assert.ok(annotation.tags.length > 0)
    assert.ok(Array.isArray(annotation.rationale))
    assert.equal(annotation.confidence, null)
    assert.equal(annotation.reviewRequired, true)
    assert.equal(annotation.authority, 'heuristic-mood-hints-not-emotion-measurement')
    assert.equal(annotation.source, 'heuristic-from-caller-supplied-normalized-features')
  }

  assert.ok(result.annotations.some(annotation => annotation.tags.includes('energetic')))
  assert.ok(result.annotations.some(annotation => annotation.tags.includes('calm')))
})

test('missing normalized energy features do not fabricate structure or emotion', () => {
  const sparse = [
    { timeSec: 0, bpm: 120 },
    { timeSec: 1, bpm: 120 },
    { timeSec: 2, bpm: 120 },
  ]

  const structure = analyzeMusicStructure({ audioFeatures: sparse, durationSec: 3 })
  const emotion = annotateMusicEmotionHeuristics({ audioFeatures: sparse, durationSec: 3 })
  const changes = detectEnergyChangeCandidates({ audioFeatures: sparse, durationSec: 3 })

  assert.equal(structure.ok, true)
  assert.equal(structure.status, 'insufficient-data')
  assert.deepEqual(structure.sections, [])
  assert.equal(structure.confidence, null)

  assert.equal(emotion.ok, true)
  assert.equal(emotion.status, 'insufficient-data')
  assert.deepEqual(emotion.annotations, [])
  assert.equal(emotion.confidence, null)

  assert.equal(changes.ok, true)
  assert.equal(changes.status, 'insufficient-data')
  assert.deepEqual(changes.candidates, [])
})

test('music heuristic APIs reject invalid duration and option ranges', () => {
  assert.equal(
    detectEnergyChangeCandidates({ audioFeatures: features, durationSec: 0 }).ok,
    false,
  )
  assert.equal(
    analyzeMusicStructure({ audioFeatures: features, durationSec: 10, minSectionSec: 0 }).ok,
    false,
  )
  assert.equal(
    annotateMusicEmotionHeuristics({ audioFeatures: features, durationSec: 86401 }).ok,
    false,
  )
  assert.equal(
    detectEnergyChangeCandidates({ audioFeatures: features, durationSec: 10, threshold: 0 }).ok,
    false,
  )
})

