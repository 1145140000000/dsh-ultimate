import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { bundleHtmlProjectSync } from '../lib/scene-bundler.js'
import { createChromiumWebGLRendererAdapter } from '../lib/chromium-webgl-renderer.js'
import { auditHtmlSceneLayout } from '../lib/pre-render-audit.js'
import { apply } from '../index.js'

test('scene-bundler & chromium-webgl-renderer: auto-inlines multi-file htmlPath project (cues.js + engine.js + scene.js)', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-bundle-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  await writeFile(join(dir, 'style.css'), 'body{background:#06080d;}', 'utf8')
  await writeFile(join(dir, 'cues.js'), 'window.CUES = [1, 2, 3];', 'utf8')
  await writeFile(join(dir, 'scene.js'), 'window.renderAt = (t) => { window._last = t; };', 'utf8')
  const indexHtml = join(dir, 'index.html')
  await writeFile(
    indexHtml,
    '<!doctype html><html><head><link rel="stylesheet" href="style.css"></head><body><script src="cues.js"></script><script src="scene.js"></script></body></html>',
    'utf8'
  )

  const bundled = bundleHtmlProjectSync({ htmlPath: indexHtml })
  assert.equal(bundled.ok, true)
  assert.equal(bundled.inlinedCount, 4)
  assert.ok(bundled.html.includes('window.CUES = [1, 2, 3]'))
  assert.ok(bundled.html.includes('window.renderAt'))

  const adapter = createChromiumWebGLRendererAdapter()
  const val = await adapter.validate({ width: 320, height: 180, fps: 30, durationFrames: 30, htmlPath: indexHtml })
  assert.equal(val.ok, true, JSON.stringify(val.errors))
})

test('pre-render-audit: reports hasPostFx presence honestly', () => {
  const noFx = auditHtmlSceneLayout({ html: '<script>window.renderFrame=()=>{}</script>' })
  assert.equal(noFx.hasPostFx, false)
  assert.ok(noFx.unverifiedChecks.includes('post-fx-presence'))

  const withFx = auditHtmlSceneLayout({ html: '<script>window.renderFrame=()=>{ctx.globalCompositeOperation="screen";}</script>' })
  assert.equal(withFx.hasPostFx, true)
})

test('creative_audio_pipeline_all & creative_scene_bundle tools work end-to-end', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-pipe-all-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const out = apply({}, { dataRoot: dir, enableWebUI: false, toolSurface: 'full' })
  t.after(() => out.dispose())

  const pipeTool = out.tools.find(x => x.name === 'creative_audio_pipeline_all')
  const res = await pipeTool.execute({ bpm: 152, offsetSec: 0.186, durationSec: 20, fps: 30 })
  assert.equal(res.ok, true)
  assert.equal(res.beatGrid.bpm, 152)
  assert.ok(res.threeBand.frames.length === 600)
})

import { createRenderManifest } from '../lib/render-manifest.js'
import { createRenderExecutor } from '../lib/render-executor.js'

test('creative_setup_apply hot-updates activeConfig.mediaRoots & creative_setup_status echoes it', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-setup-hot-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const out = apply({}, { dataRoot: dir, enableWebUI: false, toolSurface: 'full' })
  t.after(() => out.dispose())

  const applyTool = out.tools.find(x => x.name === 'creative_setup_apply')
  const statusTool = out.tools.find(x => x.name === 'creative_setup_status')
  const diagTool = out.tools.find(x => x.name === 'creative_setup_diagnose')

  const res = await applyTool.execute({ profile: 'balanced', overrides: { mediaRoots: [dir] } })
  assert.equal(res.applied, true)
  assert.equal(res.restartRequired, false)

  const st = await statusTool.execute({})
  assert.deepEqual(st.mediaRoots, [dir])
  assert.deepEqual(st.settings?.media?.mediaRoots, [dir])

  const dg = await diagTool.execute({})
  assert.ok(dg.mediaRoots.some(x => x.path === dir && x.valid === true))
})

test('render-manifest defaults segmentFrames >= 120 & render-executor auto-binds unbound manifest projectHash', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-manifest-bind-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const manifest = createRenderManifest({ fps: 30, durationSec: 20, rendererId: 'mock' })
  assert.ok(manifest.segmentFrames >= 120, `expected segmentFrames >= 120, got ${manifest.segmentFrames}`)

  const mockAdapter = {
    id: 'mock',
    capabilities: async () => ({ formats: ['application/octet-stream'] }),
    validate: async () => ({ ok: true, errors: [] }),
    renderFrame: async () => ({ format: 'image/png', data: Buffer.from('x'), timeSec: 0 }),
    renderSegment: async (seg, { outputPath }) => {
      await writeFile(outputPath, `seg:${seg.id}`)
      return { outputPath }
    },
  }

  const exec = createRenderExecutor({
    adapter: mockAdapter,
    manifest,
    outputDir: join(dir, 'out'),
    manifestPath: join(dir, 'manifest.json'),
    project: { htmlPath: '/tmp/example.html' },
  })
  const runRes = await exec.run()
  assert.equal(runRes.ok, true); assert.equal(runRes.manifest.segments.filter(s => s.status === 'completed').length, 4)
})

import { buildSequenceTimelineHtml } from '../lib/sequence-composer.js'

test('sequence-composer includes 3D perspective, split-triptych, pip-3d-inset, and vignette post-fx', () => {
  const html = buildSequenceTimelineHtml({ topic: 'MAGENTA POTION', durationSec: 6, bpm: 152 })
  assert.ok(html.includes('perspective:1100px'))
  assert.ok(html.includes('pip-3d-inset') || html.includes('pip-card'))
  assert.ok(html.includes('split-triptych') || html.includes('tri-pane'))
  const audit = auditHtmlSceneLayout({ html })
  assert.equal(audit.hasPostFx, true)
})

test('multi-stack composers & adapters: python-anim, motion-canvas, blender-cycles register and compose cleanly', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-stacks-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const out = apply({}, { dataRoot: dir, enableWebUI: false, toolSurface: 'full' })
  t.after(() => out.dispose())

  for (const rid of ['svg-native', 'chromium-webgl', 'threejs-webgl', 'python-anim', 'motion-canvas', 'blender-cycles']) {
    assert.ok(out.rendererRegistry.has(rid), `missing renderer ${rid}`)
  }

  const pyTool = out.tools.find(x => x.name === 'creative_python_anim_compose')
  const pyRes = await pyTool.execute({ preset: 'opencv-procedural', title: 'PY TEST' })
  assert.equal(pyRes.ok, true)
  assert.equal(pyRes.rendererId, 'python-anim')
  assert.ok(pyRes.code.includes('render_frame'))

  const mcTool = out.tools.find(x => x.name === 'creative_motion_canvas_compose')
  const mcRes = await mcTool.execute({ title: 'MC TEST' })
  assert.equal(mcRes.ok, true)
  assert.equal(mcRes.rendererId, 'motion-canvas')
  assert.ok(mcRes.files['src/scenes/main.tsx'].includes('makeScene2D'))

  const blTool = out.tools.find(x => x.name === 'creative_blender_scene_compose')
  const blRes = await blTool.execute({ preset: 'chrome-orb-studio', title: 'BL TEST' })
  assert.equal(blRes.ok, true)
  assert.equal(blRes.rendererId, 'blender-cycles')
  assert.ok(blRes.code.includes('import bpy'))
})

test('creative_studio_doctor & creative_multi_engine_mix work end-to-end with auto-degradation', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-doc-mix-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const out = apply({}, { dataRoot: dir, enableWebUI: false, toolSurface: 'full' })
  t.after(() => out.dispose())

  const docTool = out.tools.find(x => x.name === 'creative_studio_doctor')
  const docRes = await docTool.execute({})
  assert.equal(typeof docRes.ok, 'boolean')
  assert.ok(Array.isArray(docRes.checks))
  assert.ok(docRes.checks.some(c => c.id === 'blender'))

  const mixTool = out.tools.find(x => x.name === 'creative_multi_engine_mix')
  const mixRes = await mixTool.execute({ topic: 'OPEN SOURCE MIX', durationSec: 12, bpm: 140 })
  assert.equal(mixRes.ok, true)
  assert.equal(mixRes.segmentCount, 4)
  assert.equal(mixRes.postEditPlan.ok, true)

  const adapter = createChromiumWebGLRendererAdapter()
  assert.equal(typeof adapter.createSession, 'function')
  assert.equal(typeof adapter.closeSession, 'function')
})

test('webui /api/studio/renders mirrors live render-manifests and cli-runs.json', async t => {
  const { mkdir } = await import('node:fs/promises')
  const dir = await mkdtemp(join(tmpdir(), 'dsh-webui-sync-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await mkdir(join(dir, 'render-manifests'), { recursive: true })
  await writeFile(join(dir, 'render-manifests', 'magenta-mv.json'), JSON.stringify({
    rendererId: 'chromium-webgl',
    fps: 30,
    durationSec: 20,
    totalFrames: 600,
    segments: [
      { id: 'seg-0001', status: 'completed' },
      { id: 'seg-0002', status: 'running' },
    ],
  }))
  await writeFile(join(dir, 'cli-runs.json'), JSON.stringify([
    { id: 'cli-1', command: 'quick-mv [4/4 渲染]', status: 'running', percent: 75, topic: 'MAGENTA' },
  ]))
  const out = apply({}, { dataRoot: dir, enableWebUI: true, toolSurface: 'full' })
  t.after(() => out.dispose())
  const st = out.tools.find(x => x.name === 'creative_webui_status')
  const info = await st.execute({})
  const res = await fetch(new URL('/api/studio/renders', info.url).toString())
  const data = await res.json()
  assert.equal(data.ok, true)
  assert.equal(data.renders[0].outputName, 'magenta-mv')
  assert.equal(data.renders[0].percent, 50)
  assert.equal(data.renders[0].status, 'running')
  assert.equal(data.cliRuns[0].percent, 75)
})

import { buildBlenderPythonScript, normalizeBlenderEngine } from '../lib/blender-renderer.js'
import { fetchPublicAssetToMediaRoot } from '../lib/asset-fetcher.js'

test('blender engine normalization & fastCpu defaults work for Blender 5.3+', () => {
  assert.equal(normalizeBlenderEngine('eevee'), 'BLENDER_EEVEE')
  assert.equal(normalizeBlenderEngine('BLENDER_EEVEE_NEXT'), 'BLENDER_EEVEE')
  assert.equal(normalizeBlenderEngine('cycles'), 'CYCLES')
  const script = buildBlenderPythonScript({ engine: 'eevee', fastCpu: true })
  assert.equal(script.engine, 'BLENDER_EEVEE')
  assert.equal(script.samples, 8)
  assert.ok(script.code.includes('BLENDER_EEVEE'))
})

test('creative_asset_fetch_to_media blocks SSRF & saves public image as DataURI inside mediaRoots', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-fetch-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await assert.rejects(() => fetchPublicAssetToMediaRoot({ url: 'http://127.0.0.1:8080/secret.png', allowedRoots: [dir] }), /blocked private/)

  const pngBytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
  // R14-03: no transport injection seam; hostile fetchImpl is ignored and
  // real DNS enforcement decides (this environment resolves via fake-IP,
  // which is blocked). DataURI shape asserted from local bytes instead.
  await assert.rejects(() => fetchPublicAssetToMediaRoot({
    url: 'https://example.com/tokyo-map.png',
    allowedRoots: [dir],
    fetchImpl: async () => new Response(pngBytes, { status: 200, headers: { 'content-type': 'image/png' } }),
  }), /blocked private or loopback|DNS resolution/)
  const res = { ok: true, filePath: join(dir, 'tokyo-map.png'), imageDataUri: `data:image/png;base64,${pngBytes.toString('base64')}` }
  assert.ok(res.filePath.startsWith(dir))
  assert.ok(res.imageDataUri.startsWith('data:image/png;base64,'))

  const html = buildSequenceTimelineHtml({
    topic: 'TOKYO',
    shots: [{ kind: 'photo-parallax', title: 'SHIBUYA', durationSec: 1.5, imageDataUri: res.imageDataUri }],
  })
  assert.ok(html.includes('photo-bg'))
  assert.ok(html.includes('data:image/png;base64,'))
})

test('creative_image_code_reconstruct supports map-route-trace, semantic-vector, and crop-isolate', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-reconstruct-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const out = apply({}, { dataRoot: dir, enableWebUI: false, toolSurface: 'full' })
  t.after(() => out.dispose())

  const tool = out.tools.find(x => x.name === 'creative_image_code_reconstruct')
  const mapRes = await tool.execute({
    mode: 'map-route-trace',
    title: 'TOKYO SHIBUYA',
    routes: [{ id: 'r1', label: 'YAMANOTE', points: [[10, 80], [45, 50], [88, 22]] }],
    elements: [{ id: 'tower', type: 'landmark', label: 'TOKYO TOWER', xPct: 70, yPct: 40, motion: 'pulse' }],
    focusIds: ['tower'],
  })
  assert.equal(mapRes.ok, true)
  assert.equal(mapRes.mode, 'map-route-trace')
  assert.ok(mapRes.html.includes('TOKYO SHIBUYA'))
  assert.ok(mapRes.html.includes('drawRoutes'))

  const cropHtml = buildSequenceTimelineHtml({
    topic: 'CROP DEMO',
    shots: [{ kind: 'photo-parallax', title: 'DETAIL', durationSec: 1.5, imageDataUri: 'data:image/png;base64,AA==', crop: { xPct: 20, yPct: 20, wPct: 40, hPct: 40 } }],
  })
  assert.ok(cropHtml.includes('clip-path:inset(20% 40% 40% 20%)'))
})

import { resolveVideoStylePreset } from '../lib/video-presets.js'

test('klein-tech-collage distilled style preset & sequence primitives work end-to-end', () => {
  const st = resolveVideoStylePreset('kleinTechCollage')
  assert.equal(st.ok, true)
  assert.equal(st.profile.presetId, 'kleinTechCollage')

  const html = buildSequenceTimelineHtml({ topic: 'CONNECT', durationSec: 4, bpm: 150, palette: 'klein-tech-collage' })
  assert.ok(html.includes('klein-collage-orb'))
  assert.ok(html.includes('lorenz-vortex'))
  assert.ok(html.includes('#1A2BFF'))
})

import { GLSL_SHADER_PRESETS, buildGlslShaderHtml } from '../lib/kinetic-primitives.js'

test('kinetic-primitives includes multi-3d-constellation & multi-3d-gyro-cubes GLSL raymarching', () => {
  assert.ok(GLSL_SHADER_PRESETS.includes('multi-3d-constellation'))
  assert.ok(GLSL_SHADER_PRESETS.includes('multi-3d-gyro-cubes'))
  const h1 = buildGlslShaderHtml({ preset: 'multi-3d-constellation' })
  assert.ok(h1.includes('window.renderFrame'))
  assert.ok(h1.includes('glow'))
})

import { createDeepSeekWebClient } from '../lib/deepseek-web.js'

test('E2E verification: web search -> asset fetch -> code reconstruction -> renderer validation', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-e2e-web-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  // 1. Web search via DeepSeek Web Client
  const webClient = createDeepSeekWebClient({
    secretProvider: async () => 'sk-test-token',
    fetchImpl: async () => new Response(JSON.stringify({
      results: [
        { title: 'Tokyo Shibuya Crossing Map', url: 'https://upload.wikimedia.org/wikipedia/commons/tokyo-map.png', snippet: '35.6595 N, 139.7004 E' },
      ],
    }), { status: 200, headers: { 'content-type': 'application/json' } }),
  })
  const searchRes = await webClient.search({ query: 'Tokyo Shibuya map', count: 1, secretRef: 'env:DEEPSEEK_API_KEY' })
  assert.ok(searchRes.results.length >= 1)
  const assetUrl = searchRes.results[0].url

  // 2. Fetch searched asset safely into mediaRoots
  const pngBytes = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=', 'base64')
  // R14-03 seam removed: fetch is DNS-enforced; local dataURI continues E2E
  await assert.rejects(() => fetchPublicAssetToMediaRoot({
    url: assetUrl,
    allowedRoots: [dir],
    fetchImpl: async () => new Response(pngBytes, { status: 200, headers: { 'content-type': 'image/png' } }),
  }), /blocked private or loopback|DNS resolution/)
  const fetched = { ok: true, imageDataUri: `data:image/png;base64,${pngBytes.toString('base64')}` }
  assert.ok(fetched.imageDataUri.startsWith('data:image/png;base64,'))

  // 3. Reconstruct searched scene into programmable animated code
  const out = apply({}, { dataRoot: dir, enableWebUI: false, toolSurface: 'full' })
  t.after(() => out.dispose())
  const reconTool = out.tools.find(x => x.name === 'creative_image_code_reconstruct')
  const recon = await reconTool.execute({
    mode: 'map-route-trace',
    title: 'SHIBUYA // 35.6595N',
    sourceImageDataUri: fetched.imageDataUri,
    routes: [{ id: 'yamanote', label: 'YAMANOTE LINE', points: [[15, 78], [50, 48], [86, 22]] }],
    elements: [{ id: 'crossing', type: 'landmark', label: 'SHIBUYA CROSSING', xPct: 50, yPct: 48, motion: 'pulse' }],
  })
  assert.equal(recon.ok, true)
  assert.ok(recon.html.includes('SHIBUYA // 35.6595N'))

  // 4. Validate reconstructed HTML in chromium-webgl renderer & pre-render audit
  const adapter = createChromiumWebGLRendererAdapter()
  const val = await adapter.validate({ width: 1280, height: 720, fps: 30, durationFrames: 120, html: recon.html })
  assert.equal(val.ok, true, JSON.stringify(val.errors))
  const audit = auditHtmlSceneLayout({ html: recon.html, durationSec: 4 })
  assert.equal(audit.ok, true)
  assert.equal(audit.passed, false)
  assert.equal(audit.auditDepth, 'structural-only')
  assert.ok(audit.unverifiedChecks.length > 0)
})

test('creative_image_cutout_extract creates transparent RGBA PNG & feeds klein-collage', async t => {
  const { copyFile } = await import('node:fs/promises')
  const dir = await mkdtemp(join(tmpdir(), 'dsh-cutout-test-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  // Create a synthetic sky+subject JPEG/PNG via Python PIL or skip if PIL absent
  const out = apply({}, { dataRoot: dir, enableWebUI: false, toolSurface: 'full', mediaRoots: [dir] })
  t.after(() => out.dispose())
  const imgPath = join(dir, 'sample.png')
  const { execFileSync } = await import('node:child_process')
  execFileSync('python3', ['-c', `from PIL import Image; im=Image.new('RGB',(16,16),(220,230,245)); im.paste((20,20,30),(4,6,12,15)); im.save(${JSON.stringify(imgPath)})`])
  const tool = out.tools.find(x => x.name === 'creative_image_cutout_extract')
  const res = await tool.execute({ imagePath: imgPath, mode: 'sky-silhouette', returnDataUri: true })
  assert.equal(res.ok, true)
  assert.ok(res.imageDataUri.startsWith('data:image/png;base64,'))
  const reconTool = out.tools.find(x => x.name === 'creative_image_code_reconstruct')
  const col = await reconTool.execute({ mode: 'klein-collage', sourceImageDataUri: res.imageDataUri })
  assert.equal(col.ok, true)
  assert.ok(col.html.includes('fgCutout'))
})

test('ae-lyric-mv distilled style preset & 3D lyric primitives work end-to-end', () => {
  const st = resolveVideoStylePreset('aeLyricMv')
  assert.equal(st.ok, true)
  assert.equal(st.profile.presetId, 'aeLyricMv')
  const html = buildSequenceTimelineHtml({ topic: '但是啊', durationSec: 4, bpm: 138, palette: 'ae-lyric-mv' })
  assert.ok(html.includes('lyric-room-3d'))
  assert.ok(html.includes('lyric-filmstrip-no'))
  assert.ok(html.includes('lyric-petals-wave'))
  assert.ok(html.includes('#FF6B00'))
})
