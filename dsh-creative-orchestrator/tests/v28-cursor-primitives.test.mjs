import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

import {
  VIRTUAL_CURSOR_CHANNELS,
  evaluateEasing,
  evaluateCursorSmearQuad,
  computeMagneticCursorState,
  buildCursorSdfShaderSnippet,
  createVirtualCursorFrame,
} from '../lib/cursor-motion-primitives.js'

test('v28 evaluateCursorSmearQuad stretches deterministically mid-motion and settles at endpoints', () => {
  const start = evaluateCursorSmearQuad({ from: { x: 0, y: 0 }, to: { x: 200, y: 0 }, t: 0, durationSec: 0.25 })
  assert.equal(start.active, false)
  assert.equal(start.stretchPx, 0)

  const mid = evaluateCursorSmearQuad({ from: { x: 0, y: 0 }, to: { x: 200, y: 0 }, t: 0.08, durationSec: 0.25 })
  assert.equal(mid.active, true)
  assert.ok(mid.stretchPx > 10, `expected stretch > 10, got ${mid.stretchPx}`)
  assert.equal(mid.corners.length, 4)

  const end = evaluateCursorSmearQuad({ from: { x: 0, y: 0 }, to: { x: 200, y: 0 }, t: 0.25, durationSec: 0.25 })
  assert.equal(end.active, false)
  assert.equal(end.head.x, 200)
})

test('v28 computeMagneticCursorState snaps into rounded rect near target and stays circle far away', () => {
  const targets = [{ id: 'btn_cta', x: 100, y: 100, width: 120, height: 40, borderRadius: 8 }]

  const far = computeMagneticCursorState({ cursor: { x: 400, y: 400 }, targets, attractRadiusPx: 40 })
  assert.equal(far.shape, 'circle')
  assert.equal(far.targetId, null)
  assert.equal(far.strength, 0)

  const near = computeMagneticCursorState({ cursor: { x: 150, y: 120 }, targets, attractRadiusPx: 40, paddingPx: 6 })
  assert.equal(near.shape, 'magnetic-rect')
  assert.equal(near.targetId, 'btn_cta')
  assert.equal(near.strength, 1)
  assert.equal(near.width, 132)
  assert.equal(near.height, 52)
})

test('v28 buildCursorSdfShaderSnippet emits uniform-branched GLSL for ripple and rect-boom', () => {
  const ripple = buildCursorSdfShaderSnippet({ mode: 'ripple', durationSec: 0.2, easeType: 'outExpo' })
  assert.equal(ripple.mode, 'ripple')
  assert.match(ripple.glsl, /if \(progress <= 0\.0 \|\| progress >= 1\.0\) return baseColor;/)
  assert.match(ripple.glsl, /pow\(2\.0, -10\.0 \* t\)/)

  const rectBoom = buildCursorSdfShaderSnippet({ mode: 'rect-boom', durationSec: 0.3 })
  assert.equal(rectBoom.mode, 'rect-boom')
  assert.match(rectBoom.glsl, /halfSize/)
})

test('v28 createVirtualCursorFrame separates all 5 channels deterministically', () => {
  assert.deepEqual(VIRTUAL_CURSOR_CHANNELS, ['pointer', 'trail', 'click', 'hover', 'scroll'])
  const frame = createVirtualCursorFrame({
    t: 0.5,
    keyframes: [
      { t: 0, x: 0, y: 0 },
      { t: 1, x: 200, y: 100 },
    ],
    clicks: [{ t: 0.45, button: 'left' }],
    targets: [{ id: 'card_1', x: 80, y: 30, width: 60, height: 40 }],
    scrollEvents: [{ t: 0.4, durationSec: 0.4, direction: 'down', delta: 120 }],
  })
  assert.equal(frame.channels.pointer.x, 100)
  assert.equal(frame.channels.pointer.y, 50)
  assert.equal(frame.channels.click.length, 1)
  assert.equal(frame.channels.hover.targetId, 'card_1')
  assert.equal(frame.channels.scroll.direction, 'down')
  assert.equal(evaluateEasing(1, 'outCubic'), 1)
})

test('v28 fx-library expands to 36 cards with cursor-sdf-ripple, cursor-smear-warp and magnetic-focus-pill', async () => {
  const raw = await readFile(new URL('../lib/fx-library.json', import.meta.url), 'utf8')
  const list = JSON.parse(raw)
  assert.ok(list.length >= 36)
  for (const id of ['cursor-sdf-ripple', 'cursor-smear-warp', 'magnetic-focus-pill']) {
    assert.ok(list.some(c => c.id === id), `missing fx card: ${id}`)
  }
})
