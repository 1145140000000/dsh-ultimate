import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  ASSET_TOKEN_ERRORS,
  buildBlenderVdbVolumeSnippet,
  createAssetTokenRegistry,
} from '../lib/asset-token-gate.js'
import { handleMcpRequestAsync } from '../bin/dsh-mcp-server.mjs'

test('asset_token registry issues SHA-256 bound tokens and catches missing or tampered files', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-tok-'))
  try {
    const file = join(dir, 'hero.png')
    await writeFile(file, Buffer.from('original-image-bytes'))

    const reg = createAssetTokenRegistry()
    const issued = await reg.issue({ assetPath: file, sourceUrl: 'https://example.com/hero.png', kind: 'image' })
    assert.equal(issued.ok, true)
    assert.ok(issued.token.startsWith('ast_'))

    const ok = await reg.verify(issued.token)
    assert.equal(ok.ok, true)
    assert.equal(ok.sha256, issued.sha256)

    const notFound = await reg.verify('ast_does_not_exist')
    assert.equal(notFound.ok, false)
    assert.equal(notFound.error, ASSET_TOKEN_ERRORS.NOT_FOUND)

    const reqErr = await reg.verifyAll([], { requireAtLeastOne: true })
    assert.equal(reqErr.ok, false)
    assert.equal(reqErr.error, ASSET_TOKEN_ERRORS.REQUIRED)

    await writeFile(file, Buffer.from('tampered-image-bytes'))
    const mismatch = await reg.verify(issued.token)
    assert.equal(mismatch.ok, false)
    assert.equal(mismatch.error, ASSET_TOKEN_ERRORS.HASH_MISMATCH)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('MCP run_3d_production_workflow blocks when requireAssetToken=true and token is missing or invalid', async () => {
  const blocked = await handleMcpRequestAsync({
    jsonrpc: '2.0',
    id: 99,
    method: 'tools/call',
    params: {
      name: 'run_3d_production_workflow',
      arguments: {
        outputDir: '/tmp/dsh-should-not-run',
        requireAssetToken: true,
        assetTokens: [],
      },
    },
  })
  assert.equal(blocked.result.isError, true)
  const payload = JSON.parse(blocked.result.content[0].text)
  assert.equal(payload.error, ASSET_TOKEN_ERRORS.REQUIRED)
})

test('buildBlenderVdbVolumeSnippet generates valid OpenVDB volume import bpy code', () => {
  const vdb = buildBlenderVdbVolumeSnippet({
    vdbPath: '/tmp/smoke.vdb',
    name: 'HeroSmoke',
    densityScale: 2.0,
    emissionStrength: 0.5,
  })
  assert.equal(vdb.ok, true)
  assert.ok(vdb.code.includes('bpy.ops.object.volume_import'))
  assert.ok(vdb.code.includes('ShaderNodeVolumePrincipled'))
})
