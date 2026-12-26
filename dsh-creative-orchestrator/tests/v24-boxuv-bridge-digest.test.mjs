import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

import { buildBoxUvProjectionBlock } from '../lib/blender-renderer.js'
import { buildAeWorkerBridgePayload } from '../lib/ae-extendscript.js'
import { computeUploadManifestDigest } from '../lib/remote-worker-protocol.js'

test('v24 Box-UV projection block generates valid cube_project script', () => {
  const block = buildBoxUvProjectionBlock({ objectNames: ['Wall_A', 'Roof'], cubeSize: 2.5 })
  assert.match(block, /uv\.cube_project/)
  assert.match(block, /"Wall_A"/)
  assert.match(block, /_dsh_uv_size = 2\.5/)
})

test('v24 AE worker bridge payload sanitizes paths and validates endpoint protocol', () => {
  const p = buildAeWorkerBridgePayload({
    compName: 'Intro_Main',
    jsxPath: '../../evil/../scripts/run.jsx',
    outputPath: '../out/final.mov',
    remoteEndpoint: 'javascript:alert(1)',
    timeoutSec: 99999,
  })
  assert.equal(p.schemaVersion, 1)
  assert.equal(p.engine, 'after-effects-jsx')
  assert.equal(p.jsxPath, 'evil/scripts/run.jsx')
  assert.equal(p.outputPath, 'out/final.mov')
  assert.equal(p.remoteEndpoint, '')
  assert.equal(p.timeoutSec, 14400)
})

test('v24 computeUploadManifestDigest is deterministic regardless of input order', () => {
  const d1 = computeUploadManifestDigest([
    { path: 'b.png', sha256: 'AABB', bytes: 20 },
    { path: 'a.png', sha256: 'ccdd', bytes: 10 },
  ])
  const d2 = computeUploadManifestDigest([
    { path: 'a.png', sha256: 'CCDD', bytes: 10 },
    { path: 'b.png', sha256: 'aabb', bytes: 20 },
  ])
  assert.equal(d1, d2)
  assert.equal(d1.length, 64)
})

test('v24 fx-library expands to 27 cards with light-leak-bridge and micro-zoom-punch', async () => {
  const raw = await readFile(new URL('../lib/fx-library.json', import.meta.url), 'utf8')
  const list = JSON.parse(raw)
  assert.ok(list.length >= 27)
  for (const id of ['light-leak-bridge', 'micro-zoom-punch']) {
    assert.ok(list.some(c => c.id === id), `missing fx card: ${id}`)
  }
})
