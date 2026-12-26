import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { AE_SMOOTH_TRANSITIONS, AE_SMOOTH_TRANSITION_IDS, evaluateAeSmoothTransition } from '../lib/ae-smooth-transitions.js'
import { buildSequenceTimelineHtml } from '../lib/sequence-composer.js'
import { listSynthesizerInstruments, MOOD_BGM_PRESETS, synthesizeBeatAudio } from '../lib/procedural-beat-synth.js'
import { buildMcpQuickConfig } from '../lib/remote-mcp-config.js'

test('AE smooth transitions: 6 curve/3D transitions evaluate cleanly and never collide with KIRO IDs', () => {
  assert.ok(AE_SMOOTH_TRANSITIONS.length >= 6 && AE_SMOOTH_TRANSITIONS.length === 9)
  const kiroIds = new Set(['glitch-slice', 'whip-pan', 'chromatic-burst', 'pixel-trail'])
  for (const id of AE_SMOOTH_TRANSITION_IDS) {
    assert.equal(kiroIds.has(id), false, `${id} must not collide with KIRO transition IDs`)
    const outMid = evaluateAeSmoothTransition(id, 0.5, 'outgoing')
    const inMid = evaluateAeSmoothTransition(id, 0.5, 'incoming')
    assert.ok(Number.isFinite(outMid.blur) && Number.isFinite(inMid.scale))
  }
})

test('sequence-composer defaults to smooth AE 3D/filmstrip transitions instead of hard cuts', () => {
  const html = buildSequenceTimelineHtml({ topic: 'VOCALOID AE', durationSec: 8, bpm: 150 })
  assert.equal(typeof html, 'string')
  assert.ok(html.includes('ae3dCameraWhip') || html.includes('aeFilmstripRoll') || html.includes('aeSplineFlowFollow'))
})

test('procedural-beat-synth: supports 14 instruments (windchime, shakuhachi, epiano) and Galgame guzheng / high-BPM presets', () => {
  const instruments = listSynthesizerInstruments()
  assert.equal(instruments.length, 14)
  assert.ok(instruments.some(i => i.id === 'windchime'))
  assert.ok(instruments.some(i => i.id === 'shakuhachi'))
  assert.ok(instruments.some(i => i.id === 'epiano'))
  assert.ok(MOOD_BGM_PRESETS['gal-guzheng'])
  assert.ok(MOOD_BGM_PRESETS['gal-romance'])
  assert.ok(MOOD_BGM_PRESETS['vocaloid-rock'])

  const galWav = synthesizeBeatAudio({ durationSec: 2.0, bpm: 92, mood: 'gal-guzheng' })
  assert.equal(Buffer.isBuffer(galWav.wavBuffer), true)
  assert.equal(galWav.bpm, 92)
  assert.ok(galWav.wavBuffer.length > 44)

  const rockWav = synthesizeBeatAudio({ durationSec: 2.0, bpm: 168, mood: 'vocaloid-rock' })
  assert.equal(Buffer.isBuffer(rockWav.wavBuffer), true)
  assert.equal(rockWav.bpm, 168)
})

test('remote MCP quick config, remote Colab setup script, and ATTRIBUTIONS.md exist and are valid', () => {
  const cfg = buildMcpQuickConfig({ renderWorkers: 4 })
  assert.ok(cfg.mcpServers['after-effects-mcp'])
  assert.ok(cfg.mcpServers['blender-mcp'])
  assert.equal(cfg.remoteColab.renderWorkers, 4)

  const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
  assert.equal(existsSync(join(root, 'scripts/setup-remote-render.sh')), true)
  assert.equal(existsSync(join(root, 'ATTRIBUTIONS.md')), true)
  const attr = readFileSync(join(root, 'ATTRIBUTIONS.md'), 'utf8')
  assert.ok(attr.includes('Shouzhuo03/Shouzhuo-Video-Projects'))
  assert.ok(attr.includes('Motion Canvas'))
})

test('P0-1..P0-5: Range/206 streaming, semantic asset matching, video metadata, zero fake %, and UNSUPPORTED_VISUAL_GRAMMAR', async t => {
  const { mkdtemp, rm, writeFile } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { startLocalAssetServer } = await import('../lib/local-asset-server.js')
  const { prepareShotMediaBindings } = await import('../lib/asset-pipeline.js')
  const { composeVisualNarrativeHtml, SUPPORTED_VISUAL_MODES } = await import('../lib/visual-narrative-composer.js')
  const { buildDirectorPlan } = await import('../lib/director.js')

  const dir = await mkdtemp(join(tmpdir(), 'dsh-p0-audit-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  // P0-4: Range 206, HEAD, Referrer-Policy, and revoke()
  await writeFile(join(dir, 'clip.mp4'), Buffer.from('0123456789abcdef'), 'utf8')
  const srv = await startLocalAssetServer({ roots: { media: dir } })
  t.after(() => srv.close())

  const headRes = await fetch(`${srv.baseUrl}/media/clip.mp4`, { method: 'HEAD' })
  assert.equal(headRes.status, 200)
  assert.equal(headRes.headers.get('accept-ranges'), 'bytes')
  assert.equal(headRes.headers.get('referrer-policy'), 'no-referrer')

  const rangeRes = await fetch(`${srv.baseUrl}/media/clip.mp4`, { headers: { range: 'bytes=4-9' } })
  assert.equal(rangeRes.status, 206)
  assert.equal(rangeRes.headers.get('content-range'), 'bytes 4-9/16')
  assert.equal(await rangeRes.text(), '456789')

  srv.revoke()
  const revokedRes = await fetch(`${srv.baseUrl}/media/clip.mp4`)
  assert.equal(revokedRes.status, 401)

  // P0-1 & P0-2: Semantic matching binds matching video/image instead of blind round-robin
  const plan = buildDirectorPlan({
    topic: 'semantic match test',
    durationSec: 8,
    fps: 24,
    beats: [
      { name: '城市夜景实拍', ratio: 0.5, job: '展示城市夜景街道', visualGrammar: { mode: 'full-bleed-footage' } },
      { name: '耳机产品微距', ratio: 0.5, job: '特写耳机金属质感', visualGrammar: { mode: 'macro-object' } },
    ],
  })
  const bound = await prepareShotMediaBindings({
    plan,
    mediaRoots: [dir],
    assetServerBaseUrl: srv.baseUrl,
    allowUnmatchedFallback: false,
    assetMetadata: [
      { id: 'a1', path: join(dir, 'clip.mp4'), title: '城市夜景街道实拍', tags: ['城市', '夜景', '街道'] },
      { id: 'a2', path: join(dir, 'earbuds.png'), title: '耳机金属微距图', tags: ['耳机', '金属', '质感'], imageDataUri: 'data:image/png;base64,AAAA' },
    ],
  })
  assert.equal(bound.boundAssetCount, 2)
  assert.equal(bound.shotContent.SC01.mediaType, 'video')
  assert.ok(bound.shotContent.SC01.mediaUri.endsWith('/media/clip.mp4'))
  assert.equal(bound.shotContent.SC01.sourceOut, 4)

  // P0-5 & 13.2: Zero fabricated % metrics + explicit 12-mode registry error
  assert.equal(SUPPORTED_VISUAL_MODES.length, 12)
  const noMetricsHtml = composeVisualNarrativeHtml({
    title: 'No Fake Metrics',
    rendererContract: { fps: 24, frames: 48 },
    shots: [
      { id: 'S1', title: 'Data', purpose: 'Qualitative', visualMetaphor: 'bars', startFrame: 0, endFrameExclusive: 24, visualGrammar: { mode: 'data-visualization' } },
      { id: 'S2', title: 'Contrast', purpose: 'Compare', visualMetaphor: 'wipe', startFrame: 24, endFrameExclusive: 48, visualGrammar: { mode: 'contrast-before-after' } },
    ],
  }).html
  assert.doesNotMatch(noMetricsHtml, /94%|82%/)

  assert.throws(
    () => composeVisualNarrativeHtml({
      title: 'Bad Mode',
      rendererContract: { fps: 24, frames: 24 },
      shots: [{ id: 'S1', title: 'X', startFrame: 0, endFrameExclusive: 24, visualGrammar: { mode: 'nonexistent-mode' } }],
    }),
    err => err.code === 'UNSUPPORTED_VISUAL_GRAMMAR',
  )
})

test('graphic-ae-distillation: resolves semantic motion verbs and distilled graphic design systems', async () => {
  const { DISTILLED_GRAPHIC_SYSTEMS, resolveDistilledTypeMotion } = await import('../lib/graphic-ae-distillation.js')
  assert.equal(DISTILLED_GRAPHIC_SYSTEMS.length, 6)
  const { AE_EXPRESSION_MATH, IBM_MOTION_DUALITY, checkVariationMatrixOverlap } = await import('../lib/graphic-ae-distillation.js')
  assert.ok(IBM_MOTION_DUALITY.productive && IBM_MOTION_DUALITY.expressive)
  assert.ok(Math.abs(AE_EXPRESSION_MATH.inertialBounce(0.08, 1)) > 0)
  assert.equal(AE_EXPRESSION_MATH.loopPingPong(1.5, 1.0), 0.5)
  assert.equal(checkVariationMatrixOverlap({ world: 'cyber', palette: 'neon', shape: 'hex', typography: 'mono' }, { world: 'cyber', palette: 'neon', shape: 'hex', typography: 'mono' }).ok, false)
  const burst = resolveDistilledTypeMotion('高燃爆发瞬间', 0.5)
  assert.equal(burst.verbKey, 'explosion')
  assert.ok(burst.secondaryCounterOffsetPx < 0)
  const drift = resolveDistilledTypeMotion('Atmospheric drift', 0.5)
  assert.equal(drift.verbKey, 'drift')
})

test('Shouzhuo assets & linear-sRGB DOF postprocess: 12 pixel props bundled and DOF runs on real PNG', async t => {
  const { mkdtemp, readdir, rm } = await import('node:fs/promises')
  const { execFileSync } = await import('node:child_process')
  const { tmpdir } = await import('node:os')
  const { applyLinearDofPostprocess } = await import('../lib/linear-dof-postprocess.js')

  const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
  const props = (await readdir(join(root, 'dsh-creative-orchestrator/assets/props'))).filter(f => f.endsWith('.png'))
  assert.equal(props.length, 12)

  const dir = await mkdtemp(join(tmpdir(), 'dsh-dof-test-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const inDir = join(dir, 'in')
  const outDir = join(dir, 'out')
  await import('node:fs/promises').then(fs => fs.mkdir(inDir, { recursive: true }))
  execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=size=160x90:rate=1', '-frames:v', '1', join(inDir, 'f001.png')])
  const res = await applyLinearDofPostprocess({ inputPatternOrDir: inDir, outputDir: outDir })
  assert.equal(res.ok, true)
  assert.equal(existsSync(join(outDir, 'f001.png')), true)
})
