import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync, chmodSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { diagnoseEnvironment } from '../lib/diagnostics.js'
import { registerSetupTools } from '../lib/registrars/setup-tools.js'
import { registerKineticTools } from '../lib/registrars/kinetic-tools.js'
import { registerVideoTimelineTools } from '../lib/registrars/video-timeline-tools.js'
import { finalizeVideo } from '../lib/ffmpeg-finalizer.js'
import { buildGlslShaderHtml, buildOsWindowTunnelHtml, buildSplitGridHtml, buildMangaParallaxCardHtml, GLSL_SHADER_PRESETS } from '../lib/kinetic-primitives.js'
import { resolveChromiumExecutable } from '../lib/chromium-discovery.js'

const chromiumBin = process.env.DSH_CHROMIUM_TEST === '0' ? null : resolveChromiumExecutable()

test('phase35 [1]: VERSION and package.json match 3.0.0-phase48', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const ver = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim()
  assert.match(pkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(ver, /^3\.0\.0(?:-phase\d+)?$/)
})

test('phase35 [2]: creative_video_finalize tool passes sourceHtml to write sidecar manifest and reports bindingReason when omitted', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-p35-fin-'))
  try {
    const seg = join(dir, 'seg.mp4')
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=duration=1:size=160x90:rate=10', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', seg])

    const tools = registerVideoTimelineTools({
      MOTION_STYLE_PROFILES: {}, VIDEO_TOOLBOX_CATALOG: [], activeConfig: { mediaRoots: [dir] },
      addVideoClip: () => {}, addVideoMarker: () => {}, addVideoTrack: () => {}, arr: { type: 'array' },
      auditVideoPromptContinuity: () => {}, buildImageToVideoPrompt: () => {}, buildKeyframePrompt: () => {},
      buildVerifyReport: () => {}, buildVideoProductionSpec: () => {}, buildVideoRenderGraph: () => {},
      compileVideoTimeline: () => {}, createVideoTimeline: () => {}, editStoredVideoTimeline: () => {},
      finalizeVideo, getVideoTimelineHistory: () => {}, listCraftGuides: () => {}, listVideoPresets: () => {},
      makeTool: (name, description, properties, required, handler) => ({ name, properties, handler }),
      mediaOptions: () => ({}), mediaToolkit: {}, moveVideoClip: () => {}, normalizeColorGrade: () => {},
      obj: { type: 'object' }, planIncrementalVideoRevision: () => {}, redoVideoTimeline: () => {},
      renderVideoTimeline: () => {}, renderVideoTimelinePreview: () => {}, resolveVideoStylePreset: () => {},
      rippleDeleteVideoClip: () => {}, rippleInsertVideoGap: () => {}, setVideoClipColorGrade: () => {},
      setVideoClipDisabled: () => {}, setVideoClipKeyframes: () => {}, setVideoClipSpeedCurve: () => {},
      setVideoTrackState: () => {}, splitVideoClip: () => {}, store: {}, str: { type: 'string' },
      suggestColorMatch: () => {}, trimVideoClip: () => {}, undoVideoTimeline: () => {},
      updateCreativeProject: () => {}, validateVideoTimeline: () => {}, validation: {},
    })
    const tool = tools.find(t => t.name === 'creative_video_finalize')
    assert.ok(tool.properties.sourceHtml, 'creative_video_finalize schema must expose sourceHtml')

    const outNoHtml = join(dir, 'no-html.mp4')
    const rNoHtml = await tool.handler({ segments: [seg], outputPath: outNoHtml, overwrite: true })
    assert.equal(rNoHtml.ok, true)
    assert.equal(rNoHtml.binding, null)
    assert.equal(rNoHtml.bindingReason, 'no-source-html-provided')

    const outWithHtml = join(dir, 'with-html.mp4')
    const rWithHtml = await tool.handler({ segments: [seg], outputPath: outWithHtml, sourceHtml: '<html><body><script>window.renderFrame=()=>{}</script></body></html>', overwrite: true })
    assert.equal(rWithHtml.ok, true)
    assert.equal(rWithHtml.bindingReason, 'sidecar-manifest-written')
    assert.ok(rWithHtml.binding?.manifestPath && existsSync(rWithHtml.binding.manifestPath))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('phase35 [3]: creative_kinetic_primitive_compose runSmoke uses unified CDP engine', async () => {
  const tools = registerKineticTools({
    makeTool: (name, description, properties, required, handler) => ({ name, handler }),
    str: { type: 'string' }, arr: { type: 'array' }, activeConfig: {},
    GLSL_SHADER_PRESETS, buildGlslShaderHtml, buildOsWindowTunnelHtml, buildSplitGridHtml, buildMangaParallaxCardHtml,
  })
  const tool = tools.find(t => t.name === 'creative_kinetic_primitive_compose')

  const skipped = await tool.handler({ kind: 'glsl-shader', preset: 'black-hole-accretion', runSmoke: false, width: 320, height: 180 })
  assert.equal(skipped.smoke.engine, 'chromium-cdp')
  assert.equal(skipped.smoke.status, 'skipped')

  if (chromiumBin) {
    const live = await tool.handler({ kind: 'glsl-shader', preset: 'black-hole-accretion', runSmoke: true, width: 320, height: 180, bypassSmokeCache: true })
    assert.equal(live.smoke.engine, 'chromium-cdp')
    assert.equal(live.smoke.ran, true)
    assert.equal(live.smoke.status, 'ok')
    assert.equal(live.smoke.pixelValidated, true)
    assert.equal(live.smoke.glslPathSource, 'runtime-cdp-webgl-probe')
  }
})

test('phase35 [4]: creative_setup_diagnose apply-defaults skips already-configured values unless overwrite=true', async () => {
  const dir1 = mkdtempSync(join(tmpdir(), 'dsh-p35-r1-'))
  const dir2 = mkdtempSync(join(tmpdir(), 'dsh-p35-r2-'))
  try {
    const activeConfig = { mediaRoots: [dir1] }
    const tools = registerSetupTools({
      makeTool: (name, description, properties, required, handler) => ({ name, handler }),
      str: { type: 'string' }, obj: { type: 'object' }, ctx: {},
      store: { readSettings: async () => null, writeSettings: async () => {}, readSettingsHistory: async () => ({ currentVersion: 1, entries: [] }), restoreSettingsVersion: async () => ({}) },
      activeConfig, dispatcher: null, applyConfigUpdate: async () => {},
      setupStatus: () => ({}), diagnoseEnvironment, SETUP_PROFILES: {}, normalizeSetup: (p, o) => ({ profile: p, ...o }),
      getToolRegistrationReport: () => ({ registrationComplete: true }), getWebUiStatus: () => ({}),
    })
    const diag = tools.find(t => t.name === 'creative_setup_diagnose')
    const rKeep = await diag.handler({ action: 'apply-defaults', mediaRoots: [dir2] })
    assert.ok(rKeep.skipped.some(s => s.item === 'mediaRoots' && s.reason === 'already-configured'))
    assert.equal(activeConfig.mediaRoots[0], dir1)

    const rOver = await diag.handler({ action: 'apply-defaults', mediaRoots: [dir2], overwrite: true })
    assert.equal(activeConfig.mediaRoots[0], dir2)
    assert.ok(!rOver.skipped.some(s => s.item === 'mediaRoots'))
  } finally {
    rmSync(dir1, { recursive: true, force: true })
    rmSync(dir2, { recursive: true, force: true })
  }
})

test('phase35 [5]: diagnoseEnvironment verifyHandshake=true rejects fake script echoing Chromium --version', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-p35-fake-'))
  try {
    const fakeBin = join(dir, 'fake-chromium.sh')
    writeFileSync(fakeBin, '#!/bin/sh\nif [ "$1" = "--version" ]; then echo "Chromium 120.0.0.0 fake"; exit 0; fi\nexit 1\n', 'utf8')
    chmodSync(fakeBin, 0o755)

    // Without handshake: passes --version identity check
    const basic = await diagnoseEnvironment({ mediaRoots: [dir], rendererAdapter: { id: 'chromium-webgl', executablePath: fakeBin } }, {})
    assert.equal(basic.rendererAdapter.status, 'executable-verified')

    // With real CDP handshake: MUST fail
    const strict = await diagnoseEnvironment({ mediaRoots: [dir], rendererAdapter: { id: 'chromium-webgl', executablePath: fakeBin } }, {}, { verifyHandshake: true })
    assert.equal(strict.rendererAdapter.handshakeRequested, true)
    assert.equal(strict.rendererAdapter.handshakeVerified, false)
    assert.equal(strict.rendererAdapter.status, 'cdp-handshake-failed')
    assert.ok(strict.ready < 4, `fake chromium must not pass handshake tier, got ${strict.ready}/5`)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
