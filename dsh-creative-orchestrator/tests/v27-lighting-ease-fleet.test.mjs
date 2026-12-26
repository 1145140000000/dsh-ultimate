import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

import { buildThreePointLightingBlock } from '../lib/blender-renderer.js'
import { buildAeKeyframeEaseExpression } from '../lib/ae-extendscript.js'
import {
  createRemoteJobPacket,
  createRemoteJobTracker,
  summarizeWorkerFleet,
} from '../lib/remote-worker-protocol.js'

test('v27 three-point lighting block creates key, fill and rim area lights', () => {
  const block = buildThreePointLightingBlock({ keyEnergy: 220, fillEnergy: 80, rimEnergy: 150, distance: 6 })
  assert.match(block, /DSH_Key_Light/)
  assert.match(block, /DSH_Fill_Light/)
  assert.match(block, /DSH_Rim_Light/)
  assert.match(block, /type="AREA"/)
})

test('v27 AE keyframe ease expression supports outExpo, inOutCubic and springSoft', () => {
  const e1 = buildAeKeyframeEaseExpression({ easeType: 'outExpo', durationSec: 0.5 })
  assert.equal(e1.easeType, 'outExpo')
  assert.match(e1.expression, /Math\.pow\(2, -10 \* t\)/)

  const e2 = buildAeKeyframeEaseExpression({ easeType: 'springSoft', durationSec: 0.8 })
  assert.equal(e2.easeType, 'springSoft')
  assert.match(e2.expression, /Math\.exp/)
})

test('v27 summarizeWorkerFleet aggregates states, progress and stale count', () => {
  const t1 = createRemoteJobTracker(createRemoteJobPacket({ projectId: 'p1', manifestHash: 'h1' }))
  const t2 = createRemoteJobTracker(createRemoteJobPacket({ projectId: 'p2', manifestHash: 'h2' }))
  t1.heartbeat({ nextState: 'rendering', progress: 50 })
  t2.heartbeat({ nextState: 'completed', progress: 100 })

  const summary = summarizeWorkerFleet([t1, t2], { staleAfterMs: 60_000, nowMs: Date.now() + 120_000 })
  assert.equal(summary.total, 2)
  assert.equal(summary.byState.rendering, 1)
  assert.equal(summary.byState.completed, 1)
  assert.equal(summary.staleCount, 1)
  assert.equal(summary.avgProgressPct, 75)
})

test('v27 fx-library expands to 33 cards with iris-aperture-close and kinetic-underline-sweep', async () => {
  const raw = await readFile(new URL('../lib/fx-library.json', import.meta.url), 'utf8')
  const list = JSON.parse(raw)
  assert.ok(list.length >= 33)
  for (const id of ['iris-aperture-close', 'kinetic-underline-sweep']) {
    assert.ok(list.some(c => c.id === id), `missing fx card: ${id}`)
  }
})
