import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import {
  buildCameraChoreographyRig,
  composeSpatial3dWorkflowHtml,
  runFull3dProductionWorkflow,
  WORKFLOW_STAGES,
} from '../lib/full-3d-workflow.js'
import { handleMcpRequestAsync, MCP_TOOLS } from '../bin/dsh-mcp-server.mjs'

test('camera choreography rig produces C2 silkEase keyframes with bank and whipBlur', () => {
  const rig = buildCameraChoreographyRig({ durationSec: 4, fps: 30, bpm: 120, beatsPerCut: 4, rigStyle: 'corridor-bank' })
  assert.equal(rig.totalFrames, 120)
  assert.equal(rig.keyframes.length, 120)
  assert.ok(rig.keyframes[0].z > rig.keyframes[119].z, 'camera should advance along -Z corridor')
  assert.ok(rig.keyframes.some(k => Math.abs(k.bank) > 0.05), 'corridor-bank should include roll/bank tilt')
  assert.ok(rig.keyframes.some(k => k.whipBlurPx > 0), 'beat cut should trigger whip-pan blur spike')
})

test('spatial 3D HTML stage embeds cutout, 3-plane depth, and renderFrame contract', () => {
  const html = composeSpatial3dWorkflowHtml({
    title: 'TEST 3D WORKFLOW',
    cutoutDataUri: 'data:image/png;base64,iVBORw0KGgo=',
    stagingMode: '3d-cutout-stage',
  })
  assert.match(html, /window\.renderFrame/)
  assert.match(html, /fg-bokeh/)
  assert.match(html, /CUTOUT_URI/)
  assert.match(html, /dsh-ae-halation/)
})

test('runFull3dProductionWorkflow executes all stages and emits HTML, Blender, AE, and Colab packet', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-3d-wf-'))
  try {
    const fakeImg = join(dir, 'hero.png')
    await writeFile(fakeImg, Buffer.from('iVBORw0KGgo=', 'base64'))
    const res = await runFull3dProductionWorkflow({
      topic: 'V12 FULL WORKFLOW',
      outputDir: dir,
      allowedRoots: [dir],
      localAssetPaths: [fakeImg],
      remoteColabSecret: 'test-secret-key-0123456',
      cutoutFn: async ({ imagePath }) => ({
        ok: true,
        outputPath: join(dir, 'hero-cutout.png'),
        imageDataUri: 'data:image/png;base64,iVBORw0KGgo=',
        qa: { qualityScore: 95, qualityVerdict: 'pass' },
        source: imagePath,
      }),
    })
    assert.equal(res.ok, true)
    assert.equal(res.stagesCompleted.length, 6)
    assert.equal(WORKFLOW_STAGES.length, 7)
    assert.equal(res.cutouts.length, 1)
    assert.equal(res.cutouts[0].ok, true)
    assert.ok(res.colabPacket?.signature)

    const html = await readFile(res.artifacts.htmlStagePath, 'utf8')
    const py = await readFile(res.artifacts.blenderScriptPath, 'utf8')
    const jsx = await readFile(res.artifacts.aeExtendScriptPath, 'utf8')
    assert.match(html, /V12 FULL WORKFLOW/)
    assert.match(py, /import bpy/)
    assert.match(jsx, /DSH_3D_Workflow_Master/)
    const proj = JSON.parse(await readFile(res.artifacts.nullProjectionPath, 'utf8'))
    assert.equal(proj.nodeName, 'NODE-A')
    assert.equal(proj.frames.length, 180)
    const pyAep = await readFile(res.artifacts.pyAepBuilderPath, 'utf8')
    assert.match(pyAep, /import py_aep/)
    const prem = JSON.parse(await readFile(res.artifacts.premationProjectPath, 'utf8'))
    assert.equal(prem.schema, 'premation-project-v1')
    const { discoverAfterEffectsBinaries } = await import('../../scripts/ae-worker-server.mjs')
    const bins = discoverAfterEffectsBinaries()
    assert.ok('aerender' in bins && 'afterFx' in bins)

    // MCP async dispatch check
    assert.ok(MCP_TOOLS.some(t => t.name === 'run_3d_production_workflow'))
    const mcpRes = await handleMcpRequestAsync({
      jsonrpc: '2.0',
      id: 99,
      method: 'tools/call',
      params: { name: 'run_3d_production_workflow', arguments: { topic: 'MCP WF', outputDir: join(dir, 'mcp-out'), allowProceduralOnly: true } },
    })
    const parsed = JSON.parse(mcpRes.result.content[0].text)
    assert.equal(parsed.ok, true)
    assert.equal(parsed.workflow, 'dsh-full-3d-production-v13')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('D01-D13 audit regressions: revisions[], narrative default cadence, genre-locked engine, CYCLES_GPU & FX library', async () => {
  const { compileSequenceTimeline } = await import('../lib/sequence-composer.js')
  const { buildMicroShotPlan } = await import('../lib/micro-shot-director.js')
  const { normalizeBlenderEngine, buildBlenderPythonScript } = await import('../lib/blender-renderer.js')
  const { recommendFxCards } = await import('../lib/full-3d-workflow.js')

  // D01: revisions[] & warnings[] exposed when diversity rewrites a duplicate shot
  const seqDup = compileSequenceTimeline({
    shots: [
      { kind: 'kinetic-3d-title', durationSec: 1.5 },
      { kind: 'kinetic-3d-title', durationSec: 1.5 },
    ],
  })
  assert.equal(seqDup.revisions.length, 1)
  assert.equal(seqDup.revisions[0].from, 'kinetic-3d-title')
  assert.ok(seqDup.warnings.length >= 1)

  // D02: default cadence is narrative (not 29 hypercut shots in 10s)
  const seqDefault = compileSequenceTimeline({ durationSec: 10, bpm: 120 })
  assert.equal(seqDefault.cadence, 'narrative')
  assert.ok(seqDefault.shots.length <= 12, `expected <= 12 narrative shots in 10s, got ${seqDefault.shots.length}`)

  // D03: architecture topic does not inject retro os-window-tunnel
  const archPlan = buildMicroShotPlan({ durationSec: 12, bpm: 120, topic: '长宁中学 建筑 宣传片' })
  assert.ok(!archPlan.shots.some(s => s.engine === 'os-window-tunnel'))

  // D12 & D13: CYCLES_GPU normalizes to CYCLES and script alias exists
  assert.equal(normalizeBlenderEngine('CYCLES_GPU'), 'CYCLES')
  const bl = buildBlenderPythonScript({ engine: 'CYCLES_GPU' })
  assert.equal(bl.code, bl.script)

  // FX Library: emotion x scene retrieval returns architectural cards
  const fx = recommendFxCards({ emotion: '庄重', scene: '建筑外观', limit: 3 })
  assert.equal(fx.length, 3)
  assert.ok(fx.some(c => c.id === 'wireframe-rise' || c.id === 'spatial-scan-band'))
})

test('v15: sculta-bridge and blender-renderer PBR/BoxUV/HDRI/GLB/DOF', async () => {
  const { buildScultaMcpServerConfig, buildScultaPipeScript } = await import('../lib/sculta-bridge.js')
  const { buildBlenderPythonScript } = await import('../lib/blender-renderer.js')

  const mcpCfg = buildScultaMcpServerConfig()
  assert.equal(mcpCfg.sculta.command, 'npx')
  assert.ok(mcpCfg.sculta.tools.includes('export'))

  const pipe = buildScultaPipeScript({
    name: 'cyber_gate',
    operations: ['box(3, 4, 0.5)', 'bevel(edges="all", radius=0.04)'],
    outputPath: 'cyber_gate.glb',
  })
  assert.equal(pipe.ok, true)
  assert.match(pipe.pipeExpr, /box\(3, 4, 0\.5\) \| bevel/)
  assert.match(pipe.cliCommand, /sculta-3d eval/)

  const bl = buildBlenderPythonScript({
    engine: 'CYCLES_GPU',
    importGlbPaths: ['/tmp/cyber_gate.glb'],
    pbrMaterials: [{
      targetName: 'DSH_Floor',
      baseColorPath: '/tmp/albedo.png',
      roughnessPath: '/tmp/rough.png',
      normalPath: '/tmp/norm.png',
      uvScale: [4, 4, 4],
    }],
    hdriPath: '/tmp/studio.exr',
    worldStrength: 1.5,
    fStop: 2.8,
  })
  assert.match(bl.script, /bpy\.ops\.import_scene\.gltf/)
  assert.match(bl.script, /ShaderNodeNormalMap/)
  assert.match(bl.script, /ShaderNodeTexEnvironment/)
  assert.match(bl.script, /projection = "BOX"/)
  assert.match(bl.script, /aperture_fstop = float\(2\.8\)/)
})

test('v16: jianying-bridge & full-3d-workflow emit sculta_pipe.json and jianying_draft transparent layers', async () => {
  const { buildJianyingDraftExport } = await import('../lib/jianying-bridge.js')
  const jy = buildJianyingDraftExport({
    draftName: 'TEST_JY_DRAFT',
    durationSec: 5,
    baseVideoPath: '/tmp/base.mp4',
    transparentOverlayPaths: ['/tmp/remotion_layer.mov', '/tmp/blender_rgba.mov'],
    subtitleText: '透明图层测试',
  })
  assert.equal(jy.ok, true)
  assert.equal(jy.overlayCount, 2)
  assert.equal(jy.draftContent.tracks.length, 4)
  assert.equal(jy.draftContent.materials.videos.filter(v => v.has_alpha).length, 2)

  const dir = await mkdtemp(join(tmpdir(), 'dsh-v16-wf-'))
  try {
    const res = await runFull3dProductionWorkflow({
      topic: 'V16 SCULTA + PBR + JIANYING',
      outputDir: dir,
      scultaOperations: ['box(3, 2, 0.4)', 'bevel(edges="all", radius=0.05)'],
      importGlbPaths: ['/tmp/sculta_hero.glb'],
      pbrMaterials: [{ targetName: 'DSH_Hero', baseColorPath: '/tmp/albedo.png', normalPath: '/tmp/norm.png' }],
      hdriPath: '/tmp/studio.exr',
      fStop: 2.8,
      transparentOverlayPaths: ['/tmp/overlay_rgba.mov'],
    })
    assert.ok(res.artifacts.scultaPipePath)
    assert.ok(res.artifacts.jianyingDraftDir)
    const scultaJson = JSON.parse(await readFile(res.artifacts.scultaPipePath, 'utf8'))
    assert.match(scultaJson.pipeExpr, /bevel/)
    const draftContent = JSON.parse(await readFile(join(res.artifacts.jianyingDraftDir, 'draft_content.json'), 'utf8'))
    assert.equal(draftContent.materials.videos.some(v => v.has_alpha === true), true)
    const draftMeta = JSON.parse(await readFile(join(res.artifacts.jianyingDraftDir, 'draft_meta_info.json'), 'utf8'))
    assert.equal(draftMeta.draft_name, 'V16 SCULTA + PBR + JIANYING')
    const py = await readFile(res.artifacts.blenderScriptPath, 'utf8')
    assert.match(py, /ShaderNodeNormalMap/)
    assert.match(py, /ShaderNodeTexEnvironment/)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('v17: MCP server exposes sculta_build_pipe, jianying_export_draft, and PBR workflow schema', async () => {
  const wfTool = MCP_TOOLS.find(t => t.name === 'run_3d_production_workflow')
  assert.ok(wfTool.inputSchema.properties.pbrMaterials)
  assert.ok(wfTool.inputSchema.properties.hdriPath)
  assert.ok(wfTool.inputSchema.properties.scultaOperations)

  const scultaRes = await handleMcpRequestAsync({
    jsonrpc: '2.0',
    id: 101,
    method: 'tools/call',
    params: { name: 'sculta_build_pipe', arguments: { operations: ['box(2,2,2)', 'bevel(edges="all", radius=0.05)'] } },
  })
  const scultaData = JSON.parse(scultaRes.result.content[0].text)
  assert.equal(scultaData.ok, true)
  assert.match(scultaData.pipeExpr, /bevel/)

  const jyRes = await handleMcpRequestAsync({
    jsonrpc: '2.0',
    id: 102,
    method: 'tools/call',
    params: { name: 'jianying_export_draft', arguments: { draftName: 'MCP_JY', transparentOverlayPaths: ['/tmp/layer.mov'] } },
  })
  const jyData = JSON.parse(jyRes.result.content[0].text)
  assert.equal(jyData.ok, true)
  assert.equal(jyData.overlayCount, 1)
})

test('v18: inspectBlenderPreviewFrame catches flat clay white-box renders and passes lit textured frames', async () => {
  const { execFile } = await import('node:child_process')
  const { promisify } = await import('node:util')
  const execFileAsync = promisify(execFile)
  const dir = await mkdtemp(join(tmpdir(), 'dsh-v18-qa-'))
  try {
    const clayPng = join(dir, 'clay.png')
    const litPng = join(dir, 'lit.png')
    await execFileAsync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=#808080:s=160x90:d=0.1', '-frames:v', '1', clayPng])
    await execFileAsync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc2=s=160x90:d=0.1', '-frames:v', '1', litPng])

    const clayRes = await handleMcpRequestAsync({
      jsonrpc: '2.0',
      id: 201,
      method: 'tools/call',
      params: { name: 'blender_inspect_frame', arguments: { framePath: clayPng } },
    })
    const clayData = JSON.parse(clayRes.result.content[0].text)
    assert.equal(clayData.ok, true)
    assert.equal(clayData.passed, false)
    assert.ok(clayData.issues.includes('flat_clay_or_untextured'))

    const litRes = await handleMcpRequestAsync({
      jsonrpc: '2.0',
      id: 202,
      method: 'tools/call',
      params: { name: 'blender_inspect_frame', arguments: { framePath: litPng } },
    })
    const litData = JSON.parse(litRes.result.content[0].text)
    assert.equal(litData.ok, true)
    assert.equal(litData.passed, true)
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('v19: procedural micro-surface PBR fallback, targetName binding, and PolyHaven CC0 URLs', async () => {
  const { buildBlenderPythonScript, buildPolyHavenAssetUrls, BLENDER_PROCEDURAL_SHADERS } = await import('../lib/blender-renderer.js')
  assert.ok(BLENDER_PROCEDURAL_SHADERS.includes('brushed-metal'))

  const hdri = buildPolyHavenAssetUrls({ slug: 'studio_small_09', type: 'hdri', resolution: '2k' })
  assert.match(hdri.exrUrl, /dl\.polyhaven\.org.*studio_small_09_2k\.exr/)
  const tex = buildPolyHavenAssetUrls({ slug: 'asphalt_02', type: 'textures', resolution: '2k' })
  assert.match(tex.normalUrl, /asphalt_02_nor_gl_2k\.jpg/)

  const bl = buildBlenderPythonScript({
    pbrMaterials: [{ targetName: 'DSH_Hero', metallic: 0.85, noiseScale: 24 }],
  })
  assert.match(bl.script, /ShaderNodeAmbientOcclusion/)
  assert.match(bl.script, /ShaderNodeBump/)
  assert.match(bl.script, /ShaderNodeValToRGB/)
  assert.match(bl.script, /_obj\.data\.materials/)
})

test('v20: Blender volumetricFog and Mantaflow explosionFx with Blackbody emission', async () => {
  const { buildBlenderPythonScript } = await import('../lib/blender-renderer.js')
  const bl = buildBlenderPythonScript({
    engine: 'CYCLES_GPU',
    volumetricFog: true,
    fogDensity: 0.04,
    explosionFx: true,
  })
  assert.match(bl.script, /ShaderNodeVolumePrincipled/)
  assert.match(bl.script, /DSH_Volumetric_Fog/)
  assert.match(bl.script, /DSH_Explosion_Domain/)
  assert.match(bl.script, /Blackbody Intensity/)
  assert.match(bl.script, /fluid_type = 'DOMAIN'/)
})
