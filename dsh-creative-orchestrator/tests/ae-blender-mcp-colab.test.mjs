import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { buildAeEditTimelineScript, buildAeExtendScript, buildAeHybridPostFilter, buildAeRenderCommand } from '../lib/ae-extendscript.js'
import { BLENDER_HERO_PRESETS, buildBlenderPythonScript } from '../lib/blender-renderer.js'
import { buildColabSetupNotebook, buildMcpQuickConfig } from '../lib/remote-mcp-config.js'
import { createRemoteJobPacket, signRemotePacket } from '../lib/remote-worker-protocol.js'
import { handleMcpRequest, handleMcpRequestAsync, MCP_TOOLS } from '../bin/dsh-mcp-server.mjs'
import { startAeWorkerServer } from '../../scripts/ae-worker-server.mjs'
import { createColabWorkerServer } from '../../scripts/colab-worker-server.mjs'

test('AE ExtendScript generator outputs valid .jsx, aerender CLI, and FFmpeg fallback', () => {
  const res = buildAeExtendScript({
    compName: 'Hero_Test',
    width: 1920,
    height: 1080,
    fps: 60,
    durationSec: 5,
    title: 'AE + MCP',
    footagePaths: ['/tmp/cutout.png'],
    postFx: 'cyber-rgb',
  })
  assert.equal(res.ok, true)
  assert.equal(res.extension, 'jsx')
  assert.ok(res.jsx.includes('app.project.items.addComp("Hero_Test", 1920, 1080, 1.0, 5, 60)'))
  assert.ok(res.jsx.includes('ADBE Glo2'))
  assert.ok(res.jsx.includes('KeyframeEase'))
  assert.ok(res.jsx.includes('renderQueue'))

  const cli = buildAeRenderCommand({ projectPath: 'demo.aep', compName: 'Hero_Test', outputPath: 'out.mp4' })
  assert.ok(cli.command.includes('-comp Hero_Test'))
  assert.ok(cli.command.includes('-mfr ON 100'))

  const ff = buildAeHybridPostFilter({ preset: 'halation' })
  assert.ok(ff.ffmpegFilter.includes('gblur'))
})

test('Blender renderer supports all 5 presets, OPTIX/CUDA GPU block, compositor, and transparent RGBA', () => {
  assert.equal(BLENDER_HERO_PRESETS.length, 5)
  for (const preset of BLENDER_HERO_PRESETS) {
    const out = buildBlenderPythonScript({
      preset,
      engine: 'CYCLES',
      gpuDevice: 'AUTO',
      enableCompositor: true,
      transparentBg: preset === 'cutout-stage-3d',
      cutoutImagePath: '/tmp/subject.png',
      title: 'DSH 3D',
      subtitle: 'TEST',
    })
    assert.equal(out.ok, true)
    assert.equal(out.preset, preset)
    assert.ok(out.code.includes("scene.cycles.device = 'GPU'"))
    assert.ok(out.code.includes('CompositorNodeGlare'))
    if (preset === 'cutout-stage-3d') {
      assert.ok(out.code.includes('/tmp/subject.png'))
      assert.ok(out.code.includes('scene.render.film_transparent = True'))
    }
  }
})

test('MCP stdio server handles initialize, tools/list, and tools/call for AE, Blender, and Colab', () => {
  const init = handleMcpRequest({ jsonrpc: '2.0', id: 1, method: 'initialize' })
  assert.equal(init.result.serverInfo.name, 'dsh-ae-blender-mcp')

  const list = handleMcpRequest({ jsonrpc: '2.0', id: 2, method: 'tools/list' })
  assert.equal(list.result.tools.length, MCP_TOOLS.length)

  const aeCall = handleMcpRequest({
    jsonrpc: '2.0',
    id: 3,
    method: 'tools/call',
    params: { name: 'ae_generate_extendscript', arguments: { title: 'MCP Test' } },
  })
  const aeParsed = JSON.parse(aeCall.result.content[0].text)
  assert.equal(aeParsed.ok, true)
  assert.ok(aeParsed.jsx.includes('MCP Test'))

  const colabCall = handleMcpRequest({
    jsonrpc: '2.0',
    id: 4,
    method: 'tools/call',
    params: { name: 'colab_generate_setup', arguments: { renderWorkers: 6 } },
  })
  const colabParsed = JSON.parse(colabCall.result.content[0].text)
  assert.equal(colabParsed.config.remoteColab.renderWorkers, 6)
  assert.equal(colabParsed.notebook.nbformat, 4)
})

test('remote-mcp-config and colab-worker-server execute signed jobs and stream SHA-256 verified MP4', async t => {
  const cfg = buildMcpQuickConfig({ renderWorkers: 4 })
  assert.ok(cfg.mcpServers['after-effects-mcp'].args[0].endsWith('dsh-mcp-server.mjs'))
  assert.equal(cfg.remoteColab.chromiumPathHint, 'chrome-linux64/chrome')

  const nb = buildColabSetupNotebook({ includeBlender: true })
  assert.equal(nb.nbformat, 4)
  assert.ok(nb.cells.some(c => c.source.join('').includes('--with-blender')))

  const secret = 'super-secret-colab-key-12345'
  const fakeMp4 = Buffer.from('00000018ftypmp4200000000mp42isom', 'utf8')
  const srv = createColabWorkerServer({
    secret,
    executeJob: async ({ outFile }) => {
      await writeFile(outFile, fakeMp4)
    },
  })
  await new Promise(resolve => srv.listen(0, '127.0.0.1', resolve))
  t.after(() => srv.close())
  const { port } = srv.address()
  const base = `http://127.0.0.1:${port}`

  const health = await (await fetch(`${base}/health`)).json()
  assert.equal(health.ok, true)

  const pkt = createRemoteJobPacket({ projectId: 'colab-demo', manifestHash: 'abc123' })
  const signed = signRemotePacket(pkt, secret)
  const submitRes = await fetch(`${base}/jobs`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ ...signed, html: '<html></html>' }),
  })
  assert.equal(submitRes.status, 202)
  const { jobId } = await submitRes.json()

  let jobState
  for (let i = 0; i < 30; i++) {
    jobState = await (await fetch(`${base}/jobs/${jobId}`)).json()
    if (jobState.state === 'completed' || jobState.state === 'failed') break
    await new Promise(r => setTimeout(r, 25))
  }
  assert.equal(jobState.state, 'completed')
  const expectedHash = createHash('sha256').update(fakeMp4).digest('hex')
  assert.equal(jobState.sha256, expectedHash)

  const artRes = await fetch(`${base}/jobs/${jobId}/artifact`)
  assert.equal(artRes.status, 200)
  assert.equal(artRes.headers.get('x-artifact-sha256'), expectedHash)
  const downloaded = Buffer.from(await artRes.arrayBuffer())
  assert.deepEqual(downloaded, fakeMp4)
})

test('AE multi-clip timeline editor generates beat markers, Time-Remap speed ramps, and whip-pan transitions', () => {
  const res = buildAeEditTimelineScript({
    compName: 'MV_Edit_Comp',
    clips: [
      { path: '/tmp/clip1.mp4', inSec: 0, durationSec: 2.0, speedRamp: 'ae-whip' },
      { path: '/tmp/clip2.mp4', inSec: 1.5, durationSec: 2.5, speedRamp: 'slow-mo-drop' },
    ],
    audioPath: '/tmp/bgm.mp3',
    bpm: 140,
    transition: 'whip-pan',
    postFx: 'cyber-rgb',
  })
  assert.equal(res.ok, true)
  assert.equal(res.clipCount, 2)
  assert.ok(res.jsx.includes('BEAT_'))
  assert.ok(res.jsx.includes('timeRemapEnabled = true'))
  assert.ok(res.jsx.includes('ADBE Motion Blur'))
  assert.ok(res.jsx.includes('/tmp/bgm.mp3'))

  const mcpRes = handleMcpRequest({
    jsonrpc: '2.0',
    id: 5,
    method: 'tools/call',
    params: {
      name: 'ae_edit_timeline',
      arguments: { clips: [{ path: '/tmp/a.mp4', durationSec: 2 }, { path: '/tmp/b.mp4', durationSec: 2 }], transition: 'zoom-burst' },
    },
  })
  const parsed = JSON.parse(mcpRes.result.content[0].text)
  assert.equal(parsed.ok, true)
  assert.equal(parsed.transition, 'zoom-burst')
})

test('AE ExtendScript supports saveProjectPath, outputModuleTemplate, H.264 fallback, and safe timeRemap cleanup', () => {
  const res = buildAeExtendScript({
    compName: 'Save_Test',
    outputPath: 'out.mp4',
    saveProjectPath: '/tmp/save_test.aep',
    outputModuleTemplate: 'H.264 - Custom',
  })
  assert.equal(res.ok, true)
  assert.equal(res.saveProjectPath, '/tmp/save_test.aep')
  assert.ok(res.jsx.includes('app.project.save(_saveFile);'))
  assert.ok(res.jsx.includes('om.applyTemplate("H.264 - Custom")'))

  const autoMp4 = buildAeEditTimelineScript({
    compName: 'Auto_MP4_Test',
    clips: [{ path: '/tmp/a.mp4', durationSec: 2, speedRamp: 'ae-whip' }],
    outputPath: 'auto.mp4',
    saveProjectPath: '/tmp/edit.aep',
  })
  assert.equal(autoMp4.ok, true)
  assert.ok(autoMp4.jsx.includes('H.264 - Match Render Settings - 15 Mbps'))
  assert.ok(autoMp4.jsx.includes('tr.removeKey(_k)'))
  assert.ok(autoMp4.jsx.includes('tr.nearestKeyIndex(midT)'))
  assert.ok(autoMp4.jsx.includes('app.project.save(_saveFile);'))
})

test('AE worker server + MCP ae_dispatch_remote_render closes jsx -> aep -> mp4 loop and rejects missing outputs', async t => {
  const secret = 'ae-worker-test-secret-123456'
  const fakeMp4 = Buffer.from('00000018ftypmp42ae-mock-render', 'utf8')
  const captured = { jsxInjectedSave: false }

  const srvOk = await startAeWorkerServer({
    port: 0,
    secret,
    discoverBinaries: () => ({ platform: 'win32', afterFx: '/mock/AfterFX.exe', aerender: '/mock/aerender.exe' }),
    execRunner: async (bin, args) => {
      if (bin.endsWith('AfterFX.exe')) {
        const jsxPath = args[args.indexOf('-r') + 1]
        const jsxContent = await readFile(jsxPath, 'utf8')
        captured.jsxInjectedSave = /app\.project\.save\s*\(/.test(jsxContent)
        const aepOut = join(jsxPath, '..', 'ae_project.aep')
        await writeFile(aepOut, Buffer.from('MOCK_AEP_DATA'))
      } else if (bin.endsWith('aerender.exe')) {
        const mp4Out = args[args.indexOf('-output') + 1]
        await writeFile(mp4Out, fakeMp4)
      }
      return { stdout: '', stderr: '' }
    },
  })
  t.after(() => srvOk.server.close())
  const okUrl = `http://127.0.0.1:${srvOk.server.address().port}`

  const mcpOk = await handleMcpRequestAsync({
    jsonrpc: '2.0',
    id: 10,
    method: 'tools/call',
    params: {
      name: 'ae_dispatch_remote_render',
      arguments: {
        workerUrl: okUrl,
        secret,
        projectId: 'ae-demo',
        manifestHash: 'hash123',
        compName: 'Hero_Comp',
        jsx: '// raw jsx without save',
      },
    },
  })
  assert.equal(mcpOk.result.isError, false)
  const parsedOk = JSON.parse(mcpOk.result.content[0].text)
  assert.equal(parsedOk.status, 200)
  assert.equal(parsedOk.ok, true)
  assert.equal(parsedOk.aepExists, true)
  assert.equal(parsedOk.mp4Exists, true)
  assert.equal(captured.jsxInjectedSave, true)
  assert.deepEqual(Buffer.from(parsedOk.mp4Base64, 'base64'), fakeMp4)

  const srvFail = await startAeWorkerServer({
    port: 0,
    secret,
    discoverBinaries: () => ({ platform: 'win32', afterFx: '/mock/AfterFX.exe', aerender: '/mock/aerender.exe' }),
    execRunner: async () => ({ stdout: '', stderr: '' }),
  })
  t.after(() => srvFail.server.close())
  const failUrl = `http://127.0.0.1:${srvFail.server.address().port}`

  const mcpFail = await handleMcpRequestAsync({
    jsonrpc: '2.0',
    id: 11,
    method: 'tools/call',
    params: {
      name: 'ae_dispatch_remote_render',
      arguments: {
        workerUrl: failUrl,
        secret,
        projectId: 'ae-fail',
        manifestHash: 'hash456',
        jsx: '// does not save aep',
      },
    },
  })
  assert.equal(mcpFail.result.isError, true)
  const parsedFail = JSON.parse(mcpFail.result.content[0].text)
  assert.equal(parsedFail.status, 500)
  assert.equal(parsedFail.ok, false)
  assert.equal(parsedFail.aepExists, false)
})
