import assert from 'node:assert/strict'
import { summarizeReferenceCard } from '../reference-card.js'

assert.equal(summarizeReferenceCard(null), null)
assert.equal(summarizeReferenceCard({ schemaVersion: 2 }).accepted, false)
const source = {
  schemaVersion: 1, source: { path: '/private/user/movie.mp4', durationSec: 10, fps: 30, resolution: '1920x1080' },
  confidence: 1.4, pace: { avgShotSec: 1.25, cutsPerMin: null },
  motion: { motionMean: 3.2, motionP95: null }, color: { lumaMean: 90, palette: ['#102030', 'x'.repeat(100)] },
  camera: { zoomRate: null, panSpeed: 0.4 }, typography: { textDensity: null },
  postfx: { bloom: null, grain: 0.5 }, transitions: [{ atSec: 3, type: 'cut', estSec: 0 }],
  todo: ['镜头运动未测', 'x'.repeat(300)],
}
const result = summarizeReferenceCard(source)
assert.equal(result.accepted, true)
assert.equal(result.source.durationSec, 10)
assert.equal(result.confidence, 1)
assert.equal(result.pace.avgShotSec, 1.25)
assert.equal('cutsPerMin' in result.pace, false)
assert.equal('path' in result.source, false)
assert.equal(result.color.palette[1].length, 32)
assert.equal(result.unknowns[1].length, 180)
console.log('reference card tests: 10 assertions passed')
