import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runStudioDoctor } from '../lib/studio-doctor.js'
import { startCreativeWebUiServer } from '../lib/webui-server.js'
import { REFERENCE_DESIGN_SOURCES } from '../lib/aesthetic-search-guide.js'

test('studio-doctor reports GLSL ES 3.00 shaderEnv and blenderQa metadata', async () => {
  const report = await runStudioDoctor({ mediaRoots: [] })
  assert.ok(report.shaderEnv)
  assert.equal(report.shaderEnv.glslEsTarget, '300 es')
  assert.equal(typeof report.shaderEnv.webglReady, 'boolean')
  assert.ok(report.blenderQa)
  assert.equal(report.blenderQa.coordinateSystem, 'Z-up')
  assert.equal(report.blenderQa.unit, 'meters')
})

test('Web UI serves /api/studio/blender-qa and renders card in /tools', async () => {
  const dataRoot = mkdtempSync(join(tmpdir(), 'dsh-p16-'))
  const srv = await startCreativeWebUiServer({ dataRoot, port: 0, createDashboardBridge: () => ({}) })
  try {
    const qaRes = await fetch(`${srv.url}api/studio/blender-qa?arcStartDeg=-15&arcEndDeg=75&views=5&ungrounded=1`)
    assert.equal(qaRes.status, 200)
    const qa = await qaRes.json()
    assert.equal(qa.ok, true)
    assert.equal(qa.sampleValidation.verificationStatus, 'UNVERIFIED')
    assert.equal(qa.arcPlan.viewCount, 5)
    assert.equal(qa.arcPlan.checkpointPolicy.overwriteUserBlend, false)

    const toolsHtml = await (await fetch(`${srv.url}tools`)).text()
    assert.ok(toolsHtml.includes('Blender 3D 场景 QA 与机位弧度审片'))
    assert.ok(toolsHtml.includes('/api/studio/blender-qa'))
  } finally {
    await srv.close()
    rmSync(dataRoot, { recursive: true, force: true })
  }
})

test('aesthetic-search-guide registers Phase 16 shader and kinetic typography repos', () => {
  for (const domain of [
    'github.com/sirdath/frontendmaxxing',
    'github.com/calesthio/generative-media-skills',
    'github.com/Codeptor/ascii-dither-shader',
    'github.com/freshtechbro/claudedesignskills',
    'github.com/JularDepick/Agent-Video-Driver',
  ]) {
    assert.ok(REFERENCE_DESIGN_SOURCES.some(r => r.domain === domain), domain)
  }
})
