import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

import { buildPbrMaterialBlock } from '../lib/blender-renderer.js'
import { buildAeAdjustmentLayerSnippet } from '../lib/ae-extendscript.js'
import {
  createRemoteJobPacket,
  createRemoteJobTracker,
  pruneTerminalTrackers,
} from '../lib/remote-worker-protocol.js'

test('v28 PBR material block configures Principled BSDF with clamped scalars', () => {
  const block = buildPbrMaterialBlock({
    name: 'Brushed Steel!',
    baseColor: [0.7, 0.72, 0.76],
    metallic: 1.5,
    roughness: 0.25,
    emissionColor: [0.2, 0.6, 1.0],
    emissionStrength: 3.0,
  })
  assert.match(block, /Principled BSDF/)
  assert.match(block, /Brushed_Steel_/)
  assert.match(block, /Metallic"\]\.default_value = 1/)
  assert.match(block, /Emission Strength"\]\.default_value = 3/)
})

test('v28 AE adjustment layer snippet allowlists effects only', () => {
  const sn = buildAeAdjustmentLayerSnippet({
    compName: 'Main_Comp',
    name: 'Grade_Adj',
    effects: ['ADBE Glo2', 'UNSAFE_FX', 'ADBE CurvesCustom'],
  })
  assert.equal(sn.ok, true)
  assert.deepEqual(sn.effects, ['ADBE Glo2', 'ADBE CurvesCustom'])
  assert.match(sn.jsx, /adjustmentLayer = true/)
})

test('v28 pruneTerminalTrackers retains active jobs and trims old terminal ones', () => {
  const trackers = [0, 1, 2, 3].map(i => {
    const t = createRemoteJobTracker(createRemoteJobPacket({ projectId: `p${i}`, manifestHash: `h${i}` }))
    t.heartbeat({ nextState: i === 3 ? 'rendering' : 'completed', progress: i === 3 ? 30 : 100 })
    return t
  })
  const res = pruneTerminalTrackers(trackers, { keepLatest: 1 })
  assert.equal(res.prunedCount, 2)
  assert.equal(res.retained.length, 2)
})

test('v28 fx-library expands to 35 cards with film-gate-weave and grid-snap-reveal', async () => {
  const raw = await readFile(new URL('../lib/fx-library.json', import.meta.url), 'utf8')
  const list = JSON.parse(raw)
  assert.ok(list.length >= 35)
  for (const id of ['film-gate-weave', 'grid-snap-reveal']) {
    assert.ok(list.some(c => c.id === id), `missing fx card: ${id}`)
  }
})
