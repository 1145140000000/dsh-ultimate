import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { validateTimeline } from '../lib/timeline.js'
import { buildBeatGrid } from '../lib/audio-analysis.js'
import { _recordAudioAnalyzerEvidence } from '../lib/internal/evidence-seal.js'
import { buildDirectorPlan, validateDirectorPlan } from '../lib/director.js'
import { auditHtmlSceneLayout } from '../lib/pre-render-audit.js'
import { buildShotsFromLyricsOrDuration, compileSequenceTimeline } from '../lib/sequence-composer.js'
import { TRANSITION_BRIDGE_CONTRACTS, evaluateTransitionBridge } from '../lib/kinetic-primitives.js'
import { buildExrToMp4FilterArgs, createBlenderRendererAdapter, detectFfmpegZscaleSupport } from '../lib/blender-renderer.js'
import { apply } from '../index.js'

test('phase23 [1]: VERSION matches phase23', async () => {
  const v = (await readFile(join(import.meta.dirname || new URL('.', import.meta.url).pathname, '..', 'VERSION'), 'utf8')).trim()
  const pkg = JSON.parse(await readFile(join(import.meta.dirname || new URL('.', import.meta.url).pathname, '..', 'package.json'), 'utf8')); assert.equal(v, pkg.version)
})

test('phase23 [2]: lyricCues {text, at} alias preserves total duration instead of collapsing to 3.8s', () => {
  const cues = [
    { text: 'First beat drop', at: 0 },
    { text: 'Second flash frame', at: 2 },
    { text: 'Final logo lock', at: 4 },
  ]
  const shots = buildShotsFromLyricsOrDuration({ topic: 'Test', durationSec: 6, lyricCues: cues })
  assert.equal(shots.length, 3)
  const total = shots.reduce((s, x) => s + x.durationSec, 0)
  assert.ok(total >= 5.9 && total <= 6.1, `expected ~6s total, got ${total}`)
  assert.ok(shots.warnings.some(w => w.includes('at') && w.includes('startSec')))
})

test('phase23 [3]: compileSequenceTimeline unifies directorShots with explicit shotSource', () => {
  const directorShots = [
    { id: 'd1', mode: 'hero-typography', startFrame: 0, endFrame: 60, fps: 30, purpose: 'Hook' },
    { id: 'd2', mode: 'macro-object', startFrame: 60, endFrame: 180, fps: 30, purpose: 'Payoff' },
  ]
  const seq = compileSequenceTimeline({ directorShots, fps: 30, durationSec: 6 })
  assert.equal(seq.shotSource, 'director-shots')
  assert.equal(seq.totalDurationSec, 6)
  assert.equal(seq.shots.length, 2)
})

test('phase23 [4]: audioPlan.mode=undecided fails validateDirectorPlan and blocks P2', () => {
  const plan = buildDirectorPlan({ topic: 'Silent Test', durationSec: 6, fps: 30, audioPlan: { mode: 'undecided' } })
  const val = validateDirectorPlan(plan)
  assert.equal(val.ok, false)
  assert.ok(val.errors.some(e => e.code === 'AUDIO_GATE_UNDECIDED'))
  const p2 = plan.productionGates.gates.find(g => g.id === 'P2')
  assert.equal(p2.status, 'blocked')

  const muted = buildDirectorPlan({ topic: 'Explicit Mute', durationSec: 6, fps: 30, audioPlan: { mode: 'none' } })
  const p6 = muted.productionGates.gates.find(g => g.id === 'P6')
  assert.equal(p6.status, 'explicit-mute')
  assert.equal(p6.explicitMute, true)
  assert.equal(p6.audioGatePassed, false)
})

test('phase23 [5]: sequence-composer flags full-bleed-footage without imageDataUri as degraded and exposes overlapCheckpoints', () => {
  const seq = compileSequenceTimeline({
    shots: [
      { kind: 'full-bleed-footage', title: 'City', durationSec: 2 },
      { kind: 'kinetic-type', title: 'Title', durationSec: 2 },
    ],
    enforceDiversity: false,
  })
  assert.equal(seq.degradedShots.length, 1)
  assert.equal(seq.shots[0].degraded, true)
  assert.equal(seq.shots[0].degradedReason, 'missing-media-for-full-bleed-footage')
  assert.equal(seq.overlapCheckpoints.length, 1)
  assert.ok(Number.isFinite(seq.overlapCheckpoints[0].overlapStartFrame))
})

test('phase23 [6]: EXR filter chain probes zscale and falls back to eq=gamma=2.2 when libzimg is absent', async () => {
  const fakeNoZscale = async () => ({ stdout: 'Filters:\n ... eq V->V\n', stderr: '' })
  const has = await detectFfmpegZscaleSupport('/usr/bin/fake-no-zscale-ffmpeg', fakeNoZscale)
  assert.equal(has, false)
  const fb = buildExrToMp4FilterArgs({ hasZscale: false })
  assert.equal(fb.tonemapChain, 'fallback-eq-gamma')
  assert.match(fb.args.join(' '), /eq=gamma=2\.2/)

  const dir = await mkdtemp(join(tmpdir(), 'dsh-p23-exr-'))
  try {
    const adapter = createBlenderRendererAdapter({
      blenderPath: 'blender',
      ffmpegPath: '/usr/bin/fake-no-zscale-ffmpeg',
      processRunner: async (bin, args) => {
        if (bin === '/usr/bin/fake-no-zscale-ffmpeg' && args.includes('-filters')) {
          return { stdout: 'eq V->V', stderr: '' }
        }
        if (bin === '/usr/bin/fake-no-zscale-ffmpeg') {
          await writeFile(args[args.length - 1], Buffer.from('mp4'))
        }
        return { stdout: '', stderr: '' }
      },
    })
    const out = await adapter.renderSegment(
      { id: 's1', startFrame: 0, endFrame: 2 },
      { project: { width: 320, height: 180, fps: 24, outputFormat: 'OPEN_EXR' }, outputPath: join(dir, 'out.mp4') },
    )
    assert.equal(out.tonemapChain, 'fallback-eq-gamma')
  } finally {
    await rm(dir, { recursive: true, force: true })
  }
})

test('phase23 [7]: kinetic-primitives contracts (irisZoom 122.5%, rgbSplitFlash 0.85, unknown throws, htmlLength)', async t => {
  assert.equal(evaluateTransitionBridge('irisZoom', 0.5).radiusPct, TRANSITION_BRIDGE_CONTRACTS.irisZoom.expectedRadiusPct)
  assert.equal(evaluateTransitionBridge('rgbSplitFlash', 0.5).flashOpacity, TRANSITION_BRIDGE_CONTRACTS.rgbSplitFlash.expectedFlashOpacity)
  assert.throws(() => evaluateTransitionBridge('doesNotExist', 0.5), /unknown transition bridge/)

  const dir = await mkdtemp(join(tmpdir(), 'dsh-p23-kp-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const out = apply({}, { dataRoot: dir, enableWebUI: false, toolSurface: 'full' })
  t.after(() => out.dispose())
  const kpTool = out.tools.find(x => x.name === 'creative_kinetic_primitive_compose')
  const res = await kpTool.execute({ kind: 'split-grid', title: 'TEST' })
  assert.equal(res.htmlLength, res.html.length)
  assert.ok(res.htmlLength > 100)
})

test('phase23 [8]: pre-render-audit catches legacy {"0":[{"id":"title",x:-40,...}]} overflow instead of silent pass', () => {
  const html = '<script>window.renderFrame=()=>{ctx.globalCompositeOperation="screen";}</script>'
  const audit = auditHtmlSceneLayout({
    html,
    width: 1280,
    height: 720,
    fgHex: '#ffffff',
    bgHex: '#000000',
    sampledStates: ['a', 'b', 'c', 'd'],
    domBoxesByCheckpoint: {
      '0': [{ id: 'title', x: -40, y: 100, width: 300, height: 60 }],
    },
  })
  assert.equal(audit.passed, false)
  assert.ok(audit.domBoxesReceived === 1)
  assert.ok(audit.domBoxesApplied === 1)
  assert.ok(audit.safeAreaOverflowCount >= 1)
  assert.ok(Array.isArray(audit.checkpointsRequested) && Array.isArray(audit.checkpointsUsed))
})

test('phase23 [9]: creative_timeline_validate sorts before overlap check, flags GAP & OUT_OF_RANGE structurally', () => {
  // Unsorted non-overlapping: 4-6, 0-2, 2-4 -> ok: true
  const unsorted = validateTimeline({
    tracks: [{
      id: 'v1',
      clips: [
        { id: 'c3', startSec: 4, endSec: 6, purpose: 'outro' },
        { id: 'c1', startSec: 0, endSec: 2, purpose: 'intro' },
        { id: 'c2', startSec: 2, endSec: 4, purpose: 'body' },
      ],
    }],
  })
  assert.equal(unsorted.ok, true)
  assert.equal(unsorted.issues.filter(i => i.code === 'OVERLAP').length, 0)

  // Gap + tail overflow: 0-2, 4-99 with durationSec=6 -> GAP + OUT_OF_RANGE
  const gapped = validateTimeline({
    durationSec: 6,
    tracks: [{
      id: 'v1',
      clips: [
        { id: 'a', startSec: 0, endSec: 2, purpose: 'intro' },
        { id: 'b', startSec: 4, endSec: 99, purpose: 'tail' },
      ],
    }],
  })
  assert.equal(gapped.ok, false)
  assert.equal(gapped.durationSec, 6)
  assert.ok(gapped.issues.some(i => i.code === 'GAP' && i.startSec === 2 && i.endSec === 4))
  assert.ok(gapped.issues.some(i => i.code === 'OUT_OF_RANGE' && i.clipIds.includes('b')))
})

test('phase23 [10]: beat_grid exposes bpmSource/measured honestly and silence_detect reports missing mediaRoots structurally', async t => {
  const userGrid = buildBeatGrid({ bpm: 120, durationSec: 4 })
  assert.equal(userGrid.ok, true)
  assert.equal(userGrid.bpmSource, 'user-supplied')
  assert.equal(userGrid.measured, false)
  assert.equal(userGrid.status, 'user-supplied')

  const measuredGrid = buildBeatGrid({ bpm: 119.6, durationSec: 4, analyzeEvidence: { bpm: 119.6, method: 'ffmpeg-onset', durationSec: 4, evidenceToken: _recordAudioAnalyzerEvidence({ bpm: 119.6, source: 'ffmpeg-onset', durationSec: 4, contentHash: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' }) } })
  assert.equal(measuredGrid.measured, true)
  assert.equal(measuredGrid.bpmSource, 'ffmpeg-onset')
  assert.equal(measuredGrid.status, 'measured')

  const dir = await mkdtemp(join(tmpdir(), 'dsh-p23-sd-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const out = apply({}, { dataRoot: dir, enableWebUI: false, toolSurface: 'full', mediaRoots: [] })
  t.after(() => out.dispose())
  const sdTool = out.tools.find(x => x.name === 'creative_audio_silence_detect')
  const sdRes = await sdTool.execute({ inputPath: '/tmp/test.wav' })
  assert.equal(sdRes.ok, false)
  assert.equal(sdRes.error, 'MEDIA_ROOTS_NOT_CONFIGURED')
})
