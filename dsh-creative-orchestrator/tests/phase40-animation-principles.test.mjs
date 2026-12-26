import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import {
  ANIMATION_PRINCIPLES,
  squashAndStretch,
  anticipation,
  staging,
  evaluatePoseToPose,
  followThroughAndOverlapping,
  slowInSlowOut,
  arcPath,
  secondaryAction,
  timingAndSpacing,
  exaggeration,
  solidDrawing,
  appeal,
  evaluateAnimationPrinciple,
  buildTwelvePrinciplesSpec,
} from '../lib/animation-principles.js'

test('phase40 [1]: VERSION bumped to 3.0.0-phase48 and all 12 principles cataloged', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const ver = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim()
  assert.match(pkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(ver, /^3\.0\.0(?:-phase\d+)?$/)
  assert.equal(ANIMATION_PRINCIPLES.length, 12)
  assert.deepEqual(ANIMATION_PRINCIPLES.map(p => p.index), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
})

test('phase40 [2]: squashAndStretch preserves volume and anticipation pulls backward before action', () => {
  const sq = squashAndStretch(0.5, { impactAt: 0.5, amplitude: 0.25 })
  assert.ok(sq.scaleY < 1 && sq.scaleX > 1)
  assert.ok(Math.abs(sq.scaleX * sq.scaleY - 1) < 1e-4)

  const ant = anticipation(0.31, { actionAt: 0.4, windupDuration: 0.18, pullBack: 0.2 })
  assert.equal(ant.phase, 'windup')
  assert.ok(ant.offset < 0, 'anticipation must pull opposite direction')
  const idle = anticipation(0.1, { actionAt: 0.4, windupDuration: 0.18, pullBack: 0.2 })
  assert.equal(idle.offset, 0)
})

test('phase40 [3]: staging, pose-to-pose, follow-through, slow-in-slow-out, and arcPath work deterministically', () => {
  const goodStage = staging({ subjectBox: { x: 400, y: 200, width: 400, height: 300 }, contrastRatio: 7 })
  assert.equal(goodStage.ok, true)
  const badStage = staging({ subjectBox: { x: 10, y: 10, width: 200, height: 200 }, contrastRatio: 2.0 })
  assert.equal(badStage.ok, false)
  assert.ok(badStage.issues.includes('subject-outside-safe-area'))
  assert.ok(badStage.issues.includes('contrast-below-threshold'))

  const pose = evaluatePoseToPose([{ t: 0, value: 0 }, { t: 1, value: 100 }], 0.5)
  assert.ok(Math.abs(pose.value - 50) < 1e-2)

  const layers = followThroughAndOverlapping(0.3, { layers: 3, lagStepSec: 0.06, damping: 0.85 })
  assert.equal(layers.length, 3)
  assert.ok(layers[0].value > layers[1].value && layers[1].value > layers[2].value)

  assert.equal(slowInSlowOut(0), 0)
  assert.equal(slowInSlowOut(1), 1)
  assert.ok(slowInSlowOut(0.1) < 0.1, 'slow-in starts slower than linear')

  const apex = arcPath(0.5, { from: { x: 0, y: 0 }, to: { x: 200, y: 0 }, lift: 60 })
  assert.equal(apex.x, 100)
  assert.ok(apex.y < 0, 'arc apex lifts above baseline')
})

test('phase40 [4]: secondaryAction, timingAndSpacing, exaggeration, solidDrawing, appeal, and dispatcher', () => {
  const sec = secondaryAction(0.125, { primaryProgress: 0.5, freqHz: 2, amplitude: 0.1 })
  assert.ok(Math.abs(sec.offset) > 0)

  const timing = timingAndSpacing({ durationSec: 0.5, fps: 30, weight: 'heavy' })
  assert.equal(timing.frameCount, 15)
  assert.equal(timing.spacing.length, 15)

  const ex = exaggeration(1.0, { factor: 2.5, pivot: 0, clampMin: -2, clampMax: 2 })
  assert.equal(ex.value, 2)
  assert.equal(ex.clamped, true)

  assert.equal(solidDrawing({ scaleX: 1, scaleY: 1, skewDeg: 10 }).ok, true)
  assert.equal(solidDrawing({ scaleX: 0, scaleY: 1, skewDeg: 35 }).ok, false)

  const app = appeal({ contrastRatio: 7, focalCount: 1, rhythmVariety: 0.9, overshootPct: 8 })
  assert.equal(app.basis, 'heuristic')
  assert.ok(app.score >= 80)

  const spec = buildTwelvePrinciplesSpec('snappy-ui')
  assert.equal(spec.principleCount, 12)
  assert.equal(spec.profile, 'snappy-ui')

  const dispatched = evaluateAnimationPrinciple('arcs', { u: 0.5, from: { x: 0, y: 0 }, to: { x: 100, y: 0 }, lift: 40 })
  assert.equal(dispatched.x, 50)
  assert.throws(() => evaluateAnimationPrinciple('not-a-principle'), /Unknown animation principle/)
})
