import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

import { buildNullProjectionSnippet } from '../lib/blender-renderer.js'
import {
  createRemoteJobPacket,
  createRemoteJobTracker,
  detectStaleJobs,
} from '../lib/remote-worker-protocol.js'

test('v23 null_projection snippet projects named anchors into normalized 2D coords', () => {
  const snippet = buildNullProjectionSnippet({
    anchorNames: ['Tower_Top', 'Door_Pin'],
    outputJsonPath: 'out/anchors.json',
  })
  assert.match(snippet, /world_to_camera_view/)
  assert.match(snippet, /"Tower_Top"/)
  assert.match(snippet, /"Door_Pin"/)
  assert.match(snippet, /out\/anchors\.json/)
  assert.match(snippet, /inFrame/)
})

test('v23 detectStaleJobs flags active timed-out workers and skips terminal jobs', async () => {
  const p1 = createRemoteJobPacket({ projectId: 'p1', manifestHash: 'h1' })
  const p2 = createRemoteJobPacket({ projectId: 'p2', manifestHash: 'h2' })
  const t1 = createRemoteJobTracker(p1)
  const t2 = createRemoteJobTracker(p2)
  t1.heartbeat({ nextState: 'rendering', progress: 40 })
  t2.heartbeat({ nextState: 'completed', progress: 100 })

  const futureNow = Date.now() + 180_000
  const stale = detectStaleJobs([t1, t2], { staleAfterMs: 60_000, nowMs: futureNow })
  assert.equal(stale.length, 1)
  assert.equal(stale[0].jobId, p1.jobId)
  assert.equal(stale[0].state, 'rendering')
})

test('v23 fx-library expands to 25 cards with chromatic-split-snap and parallax-caption-rail', async () => {
  const raw = await readFile(new URL('../lib/fx-library.json', import.meta.url), 'utf8')
  const list = JSON.parse(raw)
  assert.ok(list.length >= 25, `expected >= 25 fx cards, got ${list.length}`)
  for (const id of ['chromatic-split-snap', 'parallax-caption-rail']) {
    assert.ok(list.some(c => c.id === id), `missing fx card: ${id}`)
  }
})
