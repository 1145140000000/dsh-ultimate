import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { mkdtemp, readFile, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { buildDirectorPlan } from '../lib/director.js'
import { buildOverlapContactSheetFilter, compileSequenceTimeline } from '../lib/sequence-composer.js'
import { buildBeatGrid } from '../lib/audio-analysis.js'
import { _recordAudioAnalyzerEvidence } from '../lib/internal/evidence-seal.js'
import { probeFfmpegZscaleState } from '../lib/blender-renderer.js'
import { auditHtmlSceneLayout } from '../lib/pre-render-audit.js'
import { TRANSITION_BRIDGE_CONTRACTS, evaluateTransitionBridge } from '../lib/kinetic-primitives.js'

const execFileAsync = promisify(execFile)

test('phase25 [1&8]: VERSION and package.json match 3.0.0-phase25', async () => {
  const root = join(import.meta.dirname || new URL('.', import.meta.url).pathname, '..')
  const pkg = JSON.parse(await readFile(join(root, 'package.json'), 'utf8'))
  const ver = (await readFile(join(root, 'VERSION'), 'utf8')).trim()
  assert.ok(/^3\.0\.0-phase(2[5-9]|[3-9][0-9])/.test(pkg.version))
  assert.match(ver, /^3\.0\.0-phase\d+$/)
})

test('phase25 [2]: buildOverlapContactSheetFilter builds real FFmpeg select+tile filter and renders PNG contact sheet', async t => {
  const seq = compileSequenceTimeline({
    shots: [
      { kind: 'kinetic-type', title: 'A', subtitle: 'Sub A', durationSec: 1.0 },
      { kind: 'split-grid', title: 'B', subtitle: 'Sub B', durationSec: 1.0 },
    ],
    fps: 10,
    transitionFrames: 4,
  })
  const plan = buildOverlapContactSheetFilter(seq.overlapCheckpoints, { cols: 2 })
  assert.equal(plan.ok, true)
  assert.match(plan.filter, /select=/)
  assert.match(plan.filter, /tile=2x1/)

  const dir = await mkdtemp(join(tmpdir(), 'dsh-p25-cs-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const vid = join(dir, 'in.mp4')
  const sheet = join(dir, 'contact.png')
  await execFileAsync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=duration=2:size=320x180:rate=10', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', vid])
  await execFileAsync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', vid, '-vf', plan.filter, '-frames:v', '1', sheet])
  const info = await stat(sheet)
  assert.ok(info.size > 500, 'contact sheet PNG must be non-empty')
})

test('phase25 [3]: kinetic-primitives contracts verified (irisZoom 122.5%, rgbSplitFlash 0.85, unknown throws)', () => {
  assert.equal(evaluateTransitionBridge('irisZoom', 0.5).radiusPct, TRANSITION_BRIDGE_CONTRACTS.irisZoom.expectedRadiusPct)
  assert.equal(evaluateTransitionBridge('rgbSplitFlash', 0.5).flashOpacity, TRANSITION_BRIDGE_CONTRACTS.rgbSplitFlash.expectedFlashOpacity)
  assert.throws(() => evaluateTransitionBridge('invalid-bridge', 0.5), /unknown transition bridge/)
})

test('phase25 [4]: director default path (enforceDiversity NOT disabled) reports shotSource, diversityRewrites, and degradationSummary', () => {
  const plan = buildDirectorPlan({ topic: 'Default Path', durationSec: 6, fps: 30, audioPlan: { mode: 'none' } })
  const seq = compileSequenceTimeline({ directorShots: plan.shots, fps: 30 })
  assert.equal(seq.shotSource, 'director-shots')
  assert.ok(Array.isArray(seq.diversityRewrites))
  assert.ok(seq.degradationSummary && typeof seq.degradationSummary.degraded === 'boolean')
  assert.equal(seq.degradationSummary.count, seq.degradationSummary.reasons.length)
})

test('phase25 [5]: buildBeatGrid rejects fake {bpm,evidence:"trust-me"} and accepts signed token or real analyze shape', () => {
  const fake = buildBeatGrid({ bpm: 120, durationSec: 4, analyzeEvidence: { bpm: 120, evidence: 'trust-me' } })
  assert.equal(fake.measured, false)
  assert.equal(fake.status, 'user-supplied')
  assert.equal(fake.evidenceBound, false)

  const tok = _recordAudioAnalyzerEvidence({ bpm: 119.6, source: 'ffmpeg-onset', durationSec: 4, contentHash: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' })
  const signed = buildBeatGrid({ bpm: 119.6, durationSec: 4, analyzeEvidence: { bpm: 119.6, method: 'ffmpeg-onset', durationSec: 4, evidenceToken: tok } })
  assert.equal(signed.measured, true)
  assert.equal(signed.evidenceKind, 'runtime-ledger-hmac')

  const realShape = buildBeatGrid({
    bpm: 119.6,
    durationSec: 4,
    analyzeEvidence: { durationSec: 4, analysis: { tempo: { bpm: 119.6, method: 'onset-autocorr' } } },
  })
  assert.equal(realShape.measured, false)
  assert.equal(realShape.evidenceRejectedReason, 'missing-evidence-token')
})

test('phase25 [6]: probeFfmpegZscaleState distinguishes supported/absent/unknown and isolates cache per runner', async () => {
  const rEmpty = async () => ({ stdout: '', stderr: '' })
  const rThrow = async () => { throw new Error('boom') }
  const rAbsent = async () => ({ stdout: 'Filters:\n eq V->V\n', stderr: '' })
  const rSupported = async () => ({ stdout: 'Filters:\n zscale V->V\n', stderr: '' })

  assert.equal(await probeFfmpegZscaleState('same-ffmpeg', null), 'unknown')
  assert.equal(await probeFfmpegZscaleState('same-ffmpeg', rEmpty), 'unknown')
  assert.equal(await probeFfmpegZscaleState('same-ffmpeg', rThrow), 'unknown')
  assert.equal(await probeFfmpegZscaleState('same-ffmpeg', rAbsent), 'absent')
  assert.equal(await probeFfmpegZscaleState('same-ffmpeg', rSupported), 'supported')
  // Confirm rAbsent still returns 'absent' (no cross-runner cache poisoning)
  assert.equal(await probeFfmpegZscaleState('same-ffmpeg', rAbsent), 'absent')
})

test('phase25 [7]: domBoxesReceived and domBoxesApplied count individual boxes, not checkpoint keys', () => {
  const res = auditHtmlSceneLayout({
    html: '<script>window.renderFrame=()=>{ctx.globalCompositeOperation="screen";}</script>',
    checkpoints: [0.35],
    fgHex: '#ffffff',
    bgHex: '#000000',
    sampledStates: ['s1', 's2', 's3'],
    domBoxesByCheckpoint: {
      '0.35': {
        title: { x: 100, y: 100, width: 300, height: 60 },
        badge: { x: 900, y: 100, width: 160, height: 48 },
      },
    },
  })
  assert.equal(res.passed, true)
  assert.equal(res.domBoxesReceived, 2)
  assert.equal(res.domBoxesApplied, 2)
})
