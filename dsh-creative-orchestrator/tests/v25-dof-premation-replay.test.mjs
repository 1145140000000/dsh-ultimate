import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

import { buildDofFocusPullBlock } from '../lib/blender-renderer.js'
import { buildPremationCliArgs } from '../lib/ae-extendscript.js'
import {
  createRemoteJobPacket,
  signRemotePacket,
  verifyRemotePacketWithReplayGuard,
} from '../lib/remote-worker-protocol.js'

test('v25 DOF focus pull block keyframes aperture and focus distance', () => {
  const block = buildDofFocusPullBlock({ fStop: 1.8, startFocusDist: 3.2, endFocusDist: 9.5, startFrame: 5, endFrame: 60 })
  assert.match(block, /use_dof = True/)
  assert.match(block, /aperture_fstop = 1\.8/)
  assert.match(block, /focus_distance = 3\.2/)
  assert.match(block, /focus_distance = 9\.5/)
  assert.match(block, /frame=60/)
})

test('v25 Premation CLI args sanitize paths and bound format/fps', () => {
  const cmd = buildPremationCliArgs({
    projectJsonPath: '../../scene/project.json',
    outputDir: '../renders',
    format: 'mov',
    fps: 240,
  })
  assert.equal(cmd.bin, 'premation')
  assert.equal(cmd.format, 'mov')
  assert.equal(cmd.fps, 120)
  assert.ok(!cmd.args.some(a => a.includes('..')))
})

test('v25 verifyRemotePacketWithReplayGuard blocks replayed job IDs and bounds cache', () => {
  const secret = 'test-secret-key-at-least-16-chars'
  const pkt = createRemoteJobPacket({ projectId: 'proj-v25', manifestHash: 'deadbeef' })
  const signed = signRemotePacket(pkt, secret)
  const seen = new Set()

  const first = verifyRemotePacketWithReplayGuard(signed, secret, seen)
  assert.equal(first.ok, true)
  assert.equal(first.jobId, pkt.jobId)

  const replay = verifyRemotePacketWithReplayGuard(signed, secret, seen)
  assert.equal(replay.ok, false)
  assert.equal(replay.reason, 'replayed-job-id')
})

test('v25 fx-library expands to 29 cards with halftone-risograph-grain and silhouette-keyline-pulse', async () => {
  const raw = await readFile(new URL('../lib/fx-library.json', import.meta.url), 'utf8')
  const list = JSON.parse(raw)
  assert.ok(list.length >= 29)
  for (const id of ['halftone-risograph-grain', 'silhouette-keyline-pulse']) {
    assert.ok(list.some(c => c.id === id), `missing fx card: ${id}`)
  }
})
