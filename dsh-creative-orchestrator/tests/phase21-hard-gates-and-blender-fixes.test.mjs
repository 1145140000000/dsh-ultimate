import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  ASSET_TOKEN_ERRORS,
  createAssetTokenRegistry,
} from '../lib/asset-token-gate.js'
import { handleMcpRequestAsync } from '../bin/dsh-mcp-server.mjs'
import { buildBlenderPythonScript } from '../lib/blender-renderer.js'

test('MCP run_3d_production_workflow enforces asset_token gate BY DEFAULT (no opt-in bypass)', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-p21-'))
  try {
    const res = await handleMcpRequestAsync({
      jsonrpc: '2.0',
      id: 2101,
      method: 'tools/call',
      params: {
        name: 'run_3d_production_workflow',
        arguments: { topic: 'Bypass Attempt', outputDir: join(dir, 'out') },
      },
    })
    assert.equal(res.result.isError, true)
    const payload = JSON.parse(res.result.content[0].text)
    assert.equal(payload.error, ASSET_TOKEN_ERRORS.REQUIRED)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('asset_token_register rejects missing sourceUrl and persists tokens across reload', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-p21-tok-'))
  try {
    const imgPath = join(dir, 'logo.png')
    await writeFile(imgPath, Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a,0x00,0x00,0x00,0x0d,0x49,0x48,0x44,0x52]))
    const storePath = join(dir, 'tokens.json')

    const reg1 = createAssetTokenRegistry({ persistPath: storePath })
    const bad = await reg1.issue({ assetPath: imgPath, kind: 'logo' })
    assert.equal(bad.ok, false)
    assert.equal(bad.error, ASSET_TOKEN_ERRORS.SOURCE_URL_REQUIRED)

    const good = await reg1.issue({
      assetPath: imgPath,
      sourceUrl: 'https://example.com/logo.png',
      kind: 'logo',
    })
    assert.equal(good.ok, true)

    // Simulate process restart
    const reg2 = createAssetTokenRegistry({ persistPath: storePath })
    const verified = await reg2.verify(good.token)
    assert.equal(verified.ok, true)

    // Strict entity without valid token -> FALLBACK_ICON_BLOCKED
    const blocked = await reg2.assertNoFallbackIcons([{ name: 'docker_logo', kind: 'logo' }])
    assert.equal(blocked.ok, false)
    assert.equal(blocked.error, ASSET_TOKEN_ERRORS.FALLBACK_BLOCKED)

    // MCP rejects asset_token_register without valid http(s) sourceUrl
    const mcpBad = await handleMcpRequestAsync({
      jsonrpc: '2.0',
      id: 2102,
      method: 'tools/call',
      params: { name: 'asset_token_register', arguments: { assetPath: imgPath, sourceUrl: '' } },
    })
    assert.equal(mcpBad.result.isError, true)
    assert.equal(JSON.parse(mcpBad.result.content[0].text).error, ASSET_TOKEN_ERRORS.SOURCE_URL_REQUIRED)

    // MCP blocks strictEntities even when allowProceduralOnly=true
    const mcpFb = await handleMcpRequestAsync({
      jsonrpc: '2.0',
      id: 2103,
      method: 'tools/call',
      params: {
        name: 'run_3d_production_workflow',
        arguments: {
          topic: 'Fake Logo Test',
          outputDir: join(dir, 'out2'),
          allowProceduralOnly: true,
          strictEntities: [{ name: 'docker_logo', kind: 'logo' }],
        },
      },
    })
    assert.equal(mcpFb.result.isError, true)
    assert.equal(JSON.parse(mcpFb.result.content[0].text).error, ASSET_TOKEN_ERRORS.FALLBACK_BLOCKED)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('buildBlenderPythonScript fixes BSDF locale lookup, white-clay AO, dynamic explosionFx, and VDB import', () => {
  const res = buildBlenderPythonScript({
    preset: 'chrome-orb-studio',
    engine: 'CYCLES',
    pbrMaterials: [{ name: 'TestMat', targetName: 'Hero' }],
    explosionFx: true,
    vdbVolumes: [{ vdbPath: '/tmp/fire.vdb', name: 'HeroFire', densityScale: 2.0, emissionStrength: 1.5 }],
  })
  const s = res.script
  assert.match(s, /def _dsh_get_bsdf\(/)
  assert.match(s, /BSDF_PRINCIPLED/)
  assert.match(s, /elif "Emission" in/)
  // Must NOT wire raw AO directly to Base Color
  assert.doesNotMatch(s, /_nt\.links\.new\(_ao\.outputs\["Color"\],\s*_bsdf\.inputs\["Base Color"\]\)/)
  assert.match(s, /ShaderNodeMix/)
  assert.match(s, /MULTIPLY/)
  // Dynamic Mantaflow volume info + forced bake when explosionFx=true
  assert.match(s, /ShaderNodeVolumeInfo/)
  assert.match(s, /ShaderNodeMapRange/)
  assert.match(s, /bpy\.ops\.fluid\.bake_all\(\)/)
  // Direct OpenVDB import loop
  assert.match(s, /bpy\.ops\.object\.volume_import/)
  assert.match(s, /HeroFire/)
})
