import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import * as kineticMod from '../lib/kinetic-primitives.js'
import { diagnoseEnvironment } from '../lib/diagnostics.js'
import { registerSetupTools } from '../lib/registrars/setup-tools.js'
import { registerVideoTimelineTools } from '../lib/registrars/video-timeline-tools.js'
import { finalizeVideo } from '../lib/ffmpeg-finalizer.js'
import { inspectHostLlm, createMockHostLlm, HOST_LLM_CONTRACT } from '../lib/host-llm-contract.js'
import { resolveChromiumExecutable } from '../lib/chromium-discovery.js'

const chromiumBin = process.env.DSH_CHROMIUM_TEST === '0' ? null : resolveChromiumExecutable()

test('phase36 [1]: VERSION, package.json host:check script, and dead CLI smoke removal', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const ver = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim()
  assert.match(pkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(ver, /^3\.0\.0(?:-phase\d+)?$/)
  assert.equal(pkg.scripts?.['host:check'], 'node scripts/host-acceptance-check.mjs')
  assert.equal('runKineticPrimitiveSmoke' in kineticMod, false, 'legacy CLI runKineticPrimitiveSmoke must be removed')
  assert.equal(typeof kineticMod.runKineticPrimitiveSmokeCdp, 'function')
})

test('phase36 [2]: apply-defaults overwrite=true keeps existing rendererAdapter/mediaRoots when no replacement exists', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-p36-keep-'))
  try {
    const existingExec = '/custom/existing/chromium'
    const activeConfig = {
      mediaRoots: [dir],
      rendererAdapter: { id: 'chromium-webgl', executablePath: existingExec },
    }
    const tools = registerSetupTools({
      makeTool: (name, description, properties, required, handler) => ({ name, handler }),
      str: { type: 'string' }, obj: { type: 'object' }, ctx: {},
      store: { readSettings: async () => null, writeSettings: async () => {}, readSettingsHistory: async () => ({ currentVersion: 1, entries: [] }), restoreSettingsVersion: async () => ({}) },
      activeConfig, dispatcher: null, applyConfigUpdate: async () => {},
      setupStatus: () => ({}),
      // Simulate environment with NO detected chromium binary
      diagnoseEnvironment: async (cfg) => ({
        ready: 2, total: 5,
        binaries: { ffmpeg: { available: true }, ffprobe: { available: true }, chromium: { available: false, reason: 'not-found' } },
        mediaRoots: [], rendererAdapter: { configured: Boolean(cfg.rendererAdapter), status: 'unverified' },
        routingSummary: { configured: 0, total: 5 },
      }),
      SETUP_PROFILES: {}, normalizeSetup: (p, o) => ({ profile: p, ...o }),
      getToolRegistrationReport: () => ({ registrationComplete: true }), getWebUiStatus: () => ({}),
    })
    const diag = tools.find(t => t.name === 'creative_setup_diagnose')
    const out = await diag.handler({ action: 'apply-defaults', overwrite: true })
    assert.equal(activeConfig.rendererAdapter?.executablePath, existingExec, 'must NOT wipe existing rendererAdapter when chromium is not detected')
    assert.deepEqual(activeConfig.mediaRoots, [dir], 'must NOT wipe existing mediaRoots when no new mediaRoots are provided')
    assert.ok(out.skipped.some(s => s.item === 'rendererAdapter' && s.reason === 'chromium-not-found-kept-existing'))
    assert.ok(out.skipped.some(s => s.item === 'mediaRoots' && s.reason === 'no-new-mediaRoots-kept-existing'))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('phase36 [3]: diagnoseEnvironment exposes explicit verificationLevel', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-p36-lvl-'))
  try {
    const empty = await diagnoseEnvironment({ mediaRoots: [dir], rendererAdapter: {} }, {})
    assert.equal(empty.rendererAdapter.verificationLevel, 'unverified')
    if (chromiumBin) {
      const idOnly = await diagnoseEnvironment({ mediaRoots: [dir], rendererAdapter: { id: 'chromium-webgl', executablePath: chromiumBin } }, {})
      assert.equal(idOnly.rendererAdapter.verificationLevel, 'binary-identity-only')
      const full = await diagnoseEnvironment({ mediaRoots: [dir], rendererAdapter: { id: 'chromium-webgl', executablePath: chromiumBin } }, {}, { verifyHandshake: true })
      assert.equal(full.rendererAdapter.verificationLevel, 'cdp-handshake-verified')
    }
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('phase36 [4]: creative_video_finalize accepts sourceHtmlPath inside allowedRoots and auto-writes manifest', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-p36-htmlpath-'))
  try {
    const seg = join(dir, 'seg.mp4')
    const htmlFile = join(dir, 'scene.html')
    const outMp4 = join(dir, 'final.mp4')
    writeFileSync(htmlFile, '<!doctype html><html><body><script>window.renderFrame=()=>({})</script></body></html>', 'utf8')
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
    assert.ok(tool.properties.sourceHtmlPath)
    const res = await tool.handler({ segments: [seg], outputPath: outMp4, sourceHtmlPath: htmlFile, overwrite: true })
    assert.equal(res.ok, true)
    assert.equal(res.bindingReason, 'sidecar-manifest-written')
    assert.ok(res.binding?.manifestPath && existsSync(res.binding.manifestPath))
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('phase36 [5]: ctx.llm.stream contract distinguishes degraded vs live and tolerates throwing getter', async () => {
  const noHost = inspectHostLlm({})
  assert.equal(noHost.available, false)
  assert.equal(noHost.mode, HOST_LLM_CONTRACT.degradedMode)

  const throwingCtx = Object.defineProperty({}, 'llm', { get() { throw new Error('Cordis not injected') } })
  const badGetter = inspectHostLlm(throwingCtx)
  assert.equal(badGetter.available, false)
  assert.equal(badGetter.status, 'not-injected')
  assert.equal(badGetter.mode, HOST_LLM_CONTRACT.degradedMode)

  const mock = createMockHostLlm(() => '{"plan":"ok"}')
  const live = inspectHostLlm({ llm: mock })
  assert.equal(live.available, true)
  assert.equal(live.mode, HOST_LLM_CONTRACT.liveMode)
  const chunks = []
  for await (const c of mock.stream({ messages: [] })) chunks.push(c.text)
  assert.equal(chunks.join(''), '{"plan":"ok"}')
})
