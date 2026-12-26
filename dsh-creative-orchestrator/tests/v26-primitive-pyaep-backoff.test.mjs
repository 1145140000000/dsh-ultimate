import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

import { buildBeveledPrimitiveBlock } from '../lib/blender-renderer.js'
import { buildPyAepProjectSpec } from '../lib/ae-extendscript.js'
import { computeRetryBackoffMs } from '../lib/remote-worker-protocol.js'

test('v26 beveled primitive block emits safe geometry and bevel modifier', () => {
  const block = buildBeveledPrimitiveBlock({
    kind: 'torus',
    name: 'Hero Ring!',
    location: [1, 2, 3],
    bevelWidth: 0.05,
    bevelSegments: 4,
  })
  assert.match(block, /primitive_torus_add/)
  assert.match(block, /Hero_Ring_/)
  assert.match(block, /type="BEVEL"/)
  assert.match(block, /segments = 4/)
})

test('v26 py-aep project spec clamps bounds and sanitizes layers', () => {
  const spec = buildPyAepProjectSpec({
    compName: 'Final_Reel',
    width: 1920,
    height: 1080,
    fps: 240,
    durationSec: 12,
    layers: [
      { name: 'BG:Solid', type: 'solid', inPointSec: -1, outPointSec: 99 },
      { name: 'Grade', type: 'adjustment', inPointSec: 0, outPointSec: 12 },
    ],
  })
  assert.equal(spec.target, 'py-aep')
  assert.equal(spec.fps, 120)
  assert.equal(spec.layers.length, 2)
  assert.equal(spec.layers[0].inPointSec, 0)
  assert.equal(spec.layers[0].outPointSec, 12)
  assert.equal(spec.layers[0].name, 'BG_Solid')
})

test('v26 computeRetryBackoffMs grows exponentially and respects maxMs', () => {
  const a0 = computeRetryBackoffMs(0, { baseMs: 500, maxMs: 4000, jitterRatio: 0 })
  const a1 = computeRetryBackoffMs(1, { baseMs: 500, maxMs: 4000, jitterRatio: 0 })
  const a5 = computeRetryBackoffMs(5, { baseMs: 500, maxMs: 4000, jitterRatio: 0 })
  assert.equal(a0, 500)
  assert.equal(a1, 1000)
  assert.equal(a5, 4000)
})

test('v26 fx-library expands to 31 cards with motion-blur-whip and matte-frame-unfold', async () => {
  const raw = await readFile(new URL('../lib/fx-library.json', import.meta.url), 'utf8')
  const list = JSON.parse(raw)
  assert.ok(list.length >= 31)
  for (const id of ['motion-blur-whip', 'matte-frame-unfold']) {
    assert.ok(list.some(c => c.id === id), `missing fx card: ${id}`)
  }
})
