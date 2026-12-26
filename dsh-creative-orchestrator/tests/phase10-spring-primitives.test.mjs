import test from 'node:test'
import assert from 'node:assert/strict'
import { SPRING_PRESETS, evaluateSpring, sampleSpringCurve, createSmoothFollower } from '../lib/spring-motion-primitives.js'

test('evaluateSpring handles underdamped, critically damped, and overdamped regimes deterministically', () => {
  assert.equal(evaluateSpring(0, { from: 10, to: 100 }), 10)

  // Underdamped bouncy spring should overshoot 1.0 before settling
  const midBouncy = evaluateSpring(0.22, { ...SPRING_PRESETS.bouncy, from: 0, to: 1 })
  assert.ok(midBouncy > 1.0, `expected overshoot > 1.0, got ${midBouncy}`)
  const endBouncy = evaluateSpring(2.0, { ...SPRING_PRESETS.bouncy, from: 0, to: 1 })
  assert.ok(Math.abs(endBouncy - 1.0) < 0.01)

  // Critically damped (zeta = 1: c = 2 * sqrt(k * m))
  const crit = evaluateSpring(1.5, { from: 0, to: 1, stiffness: 100, damping: 20, mass: 1 })
  assert.ok(Math.abs(crit - 1.0) < 0.01)

  // Overdamped converges monotonically without overshoot
  const over = evaluateSpring(0.2, { from: 0, to: 1, stiffness: 100, damping: 40, mass: 1 })
  assert.ok(over > 0 && over < 1.0)
})

test('sampleSpringCurve produces frame-accurate deterministic samples', () => {
  const res = sampleSpringCurve({ durationSec: 0.5, fps: 30, preset: 'editorial', from: 0, to: 100 })
  assert.equal(res.ok, true)
  assert.equal(res.preset, 'editorial')
  assert.equal(res.samples[0].value, 0)
  assert.equal(res.frameCount, 16)
  assert.ok(res.samples[res.samples.length - 1].value > 90)
})

test('createSmoothFollower converges smoothly and is resettable', () => {
  const f = createSmoothFollower({ initial: 0, timeConstantSec: 0.1 })
  f.setTarget(100)
  const v1 = f.step(1 / 30)
  const v2 = f.step(1 / 30)
  assert.ok(v1 > 0 && v1 < 100)
  assert.ok(v2 > v1 && v2 < 100)
  for (let i = 0; i < 40; i++) f.step(1 / 30)
  assert.ok(Math.abs(f.value - 100) < 0.01)
  f.reset(5)
  assert.equal(f.value, 5)
})
