import test from 'node:test'
import assert from 'node:assert/strict'
import { buildPhrasePacedCutPlan, detectOnsetCutCandidates } from '../lib/audio-analysis.js'
import { buildShotsFromLyricsOrDuration } from '../lib/sequence-composer.js'

test('detectOnsetCutCandidates finds transient peaks, enforces minGapSec, and keeps candidate-only authority', () => {
  const features = []
  for (let i = 0; i < 60; i++) {
    const t = Number((i * 0.1).toFixed(2))
    const isPeak = i === 12 || i === 13 || i === 28 || i === 45
    features.push({
      timeSec: t,
      fluxNorm: isPeak ? 0.92 : 0.08,
      lowNorm: isPeak ? 0.85 : 0.12,
      highNorm: isPeak ? 0.70 : 0.05,
    })
  }
  const res = detectOnsetCutCandidates({ audioFeatures: features, durationSec: 6.0, minGapSec: 0.3 })
  assert.equal(res.ok, true)
  assert.equal(res.authority, 'candidate-only-not-an-editorial-cut')
  // 1.2s and 1.3s are merged within minGapSec=0.3 -> 3 peaks total
  assert.equal(res.candidates.length, 3)
})

test('buildPhrasePacedCutPlan alternates buildup-hold and climax-burst and snaps to nearby onsets', () => {
  const shots = buildShotsFromLyricsOrDuration({
    topic: 'TOWER',
    durationSec: 12,
    bpm: 120,
    cadence: 'phrase-onset',
    onsetTimes: [1.22, 4.45, 4.82, 5.21],
  })
  assert.ok(shots.some((s) => s.phase === 'buildup-hold'))
  assert.ok(shots.some((s) => s.phase === 'climax-burst'))
  assert.ok(shots.some((s) => s.snappedToOnset === true))
  const holdAvg = shots.filter((s) => s.phase === 'buildup-hold').reduce((a, b) => a + b.durationSec, 0) / shots.filter((s) => s.phase === 'buildup-hold').length
  const burstAvg = shots.filter((s) => s.phase === 'climax-burst').reduce((a, b) => a + b.durationSec, 0) / shots.filter((s) => s.phase === 'climax-burst').length
  assert.ok(holdAvg > burstAvg * 2, `expected buildup-hold (${holdAvg}) > 2x climax-burst (${burstAvg})`)
})
