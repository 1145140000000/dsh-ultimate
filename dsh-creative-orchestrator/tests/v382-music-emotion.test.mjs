import test from 'node:test'
import assert from 'node:assert/strict'
import { analyzeMusicEmotion, segmentEmotion } from '../lib/music-emotion.js'

test('v82 emotion arc + transition cue on arousal lift', () => {
  const r = analyzeMusicEmotion([
    { startSec: 0, endSec: 10, bpm: 80, energy: 0.2, density: 0.2 },
    { startSec: 10, endSec: 20, bpm: 150, energy: 0.95, density: 0.9 },
  ])
  assert.equal(r.ok, true)
  assert.equal(r.arc[0].label, 'calm')
  assert.equal(r.arc[1].label, 'euphoric')
  assert.equal(r.transitions.length, 1)
  assert.equal(r.transitions[0].atSec, 10)
  assert.match(r.note, /not audio ML/)
})
test('v82 weak evidence is not_evaluated, never fabricated', () => {
  assert.equal(segmentEmotion({}).label, 'not_evaluated')
  assert.equal(analyzeMusicEmotion([]).status, 'not_evaluated')
  assert.equal(analyzeMusicEmotion([{ startSec: 0 }]).status, 'not_evaluated')
})
