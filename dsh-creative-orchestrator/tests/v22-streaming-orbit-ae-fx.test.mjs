import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  createRemoteJobPacket,
  createRemoteJobTracker,
  verifyRemoteArtifact,
} from '../lib/remote-worker-protocol.js'
import {
  buildOrbitCameraRigBlock,
  buildColabBlenderEnv,
  buildBlenderColabCommand,
} from '../lib/blender-renderer.js'
import { buildAeMultiCompRenderQueueSnippet } from '../lib/ae-extendscript.js'

test('v22 streaming verifyRemoteArtifact and bounded tracker history', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-v22-rwp-'))
  try {
    const filePath = join(dir, 'sample.bin')
    const payload = Buffer.alloc(128 * 1024, 0xab)
    await writeFile(filePath, payload)
    const expected = createHash('sha256').update(payload).digest('hex')

    const okRes = await verifyRemoteArtifact({ filePath, expectedSha256: expected })
    assert.equal(okRes.ok, true)
    assert.equal(okRes.bytes, payload.length)
    assert.equal(okRes.actualSha256, expected)

    const badRes = await verifyRemoteArtifact({ filePath, expectedSha256: '0'.repeat(64) })
    assert.equal(badRes.ok, false)

    const pkt = createRemoteJobPacket({ projectId: 'proj-v22', manifestHash: 'abc123' })
    const tracker = createRemoteJobTracker(pkt, { maxHistory: 25 })
    for (let i = 0; i < 60; i++) {
      tracker.heartbeat({ nextState: 'rendering', progress: i })
    }
    const snap = tracker.getState()
    assert.ok(snap.history.length <= 25, `expected bounded history <= 25, got ${snap.history.length}`)
    assert.equal(snap.state, 'rendering')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('v22 blender orbit rig, colab command, ae multi-comp queue and fx-library', async () => {
  const rig = buildOrbitCameraRigBlock({ radius: 8, elevation: 3, startDeg: 0, endDeg: 90, totalFrames: 60 })
  assert.match(rig, /TRACK_TO/)
  assert.match(rig, /DSH_Orbit_Target/)
  assert.match(rig, /keyframe_insert/)

  const env = buildColabBlenderEnv({ gpuBackend: 'OPTIX', display: ':99' })
  assert.equal(env.CYCLES_DEVICE, 'OPTIX')
  assert.match(env.__EGL_VENDOR_LIBRARY_FILENAMES, /10_nvidia\.json/)

  const cmd = buildBlenderColabCommand({ scriptPath: 'hero.py', startFrame: 1, endFrame: 48, gpuBackend: 'CUDA' })
  assert.equal(cmd.bin, 'blender')
  assert.ok(cmd.args.includes('--factory-startup'))
  assert.equal(cmd.env.CYCLES_DEVICE, 'CUDA')

  const ae = buildAeMultiCompRenderQueueSnippet([
    { name: 'Hero_Intro', outputPath: '../../evil/../renders/hero_intro.mov' },
    { name: 'End_Card', outputPath: 'renders/end_card.mov' },
  ])
  assert.equal(ae.ok, true)
  assert.equal(ae.count, 2)
  assert.ok(!ae.entries[0].outputPath.includes('..'))
  assert.match(ae.jsx, /renderQueue\.items\.add/)

  const fxRaw = await readFile(new URL('../lib/fx-library.json', import.meta.url), 'utf8')
  const fxList = JSON.parse(fxRaw)
  assert.ok(fxList.length >= 23)
  for (const id of ['aperture-parallax', 'kinetic-datum-rule', 'tonal-curtain-wipe']) {
    assert.ok(fxList.some(c => c.id === id), `missing fx card: ${id}`)
  }
})
