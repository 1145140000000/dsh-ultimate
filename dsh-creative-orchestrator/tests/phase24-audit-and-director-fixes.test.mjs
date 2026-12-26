import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { buildDirectorPlan } from '../lib/director.js'
import { compileSequenceTimeline } from '../lib/sequence-composer.js'
import { auditHtmlSceneLayout } from '../lib/pre-render-audit.js'
import { clearZscaleSupportCache, detectFfmpegZscaleSupport } from '../lib/blender-renderer.js'
import { buildBeatGrid } from '../lib/audio-analysis.js'
import { _recordAudioAnalyzerEvidence } from '../lib/internal/evidence-seal.js'
import { createMediaToolkit } from '../lib/media-toolkit.js'
import { apply } from '../index.js'

test('phase24 [1&8]: package.json version and VERSION match 3.0.0-phase24', async () => {
  const pkg = JSON.parse(await readFile(join(import.meta.dirname || new URL('.', import.meta.url).pathname, '..', 'package.json'), 'utf8'))
  const ver = (await readFile(join(import.meta.dirname || new URL('.', import.meta.url).pathname, '..', 'VERSION'), 'utf8')).trim()
  assert.equal(pkg.version, ver)
})

test('phase24 [2]: pre-render-audit fails when evidence is missing or DOM coverage is only partial', () => {
  const html = '<script>window.renderFrame=()=>{ctx.globalCompositeOperation="screen";}</script>'
  const noEvidence = auditHtmlSceneLayout({ html })
  assert.equal(noEvidence.passed, false)
  assert.equal(noEvidence.auditDepth, 'structural-only')
  assert.ok(noEvidence.unverifiedChecks.length > 0)

  const partial = auditHtmlSceneLayout({
    html,
    width: 1280,
    height: 720,
    checkpoints: [0, 0.5],
    fgHex: '#ffffff',
    bgHex: '#000000',
    sampledStates: ['a', 'b', 'c', 'd'],
    domBoxesByCheckpoint: {
      '0': { title: { x: 100, y: 100, width: 200, height: 60 } },
    },
  })
  assert.equal(partial.passed, false)
  assert.ok(partial.unverifiedChecks.includes('partial-dom-coverage'))
  assert.deepEqual(partial.checkpointsUsed, [0])
  assert.deepEqual(partial.unverifiedCheckpoints, [0.5])
  assert.ok(partial.score <= 85)
})

test('phase24 [3]: REAL buildDirectorPlan shots preserve exact 26/43/50/36/25 frame boundaries and visualGrammar.mode in sequence', async t => {
  const plan = buildDirectorPlan({ topic: 'Demo', durationSec: 6, fps: 30, audioPlan: { mode: 'none' } })
  const expectedDurs = plan.shots.map(s => s.endFrameExclusive - s.startFrame)
  assert.deepEqual(expectedDurs, [26, 43, 50, 36, 25])

  // Both direct shots: and directorShots: must preserve exact frame boundaries & shotSource
  const seqA = compileSequenceTimeline({ directorShots: plan.shots, fps: 30, enforceDiversity: false })
  assert.equal(seqA.shotSource, 'director-shots')
  assert.deepEqual(seqA.shots.map(s => s.durationInFrames), expectedDurs)
  assert.equal(seqA.shots[0].sourceMode, 'hero-typography')
  assert.equal(seqA.shots[1].sourceMode, 'full-bleed-footage')

  const seqB = compileSequenceTimeline({ shots: plan.shots, fps: 30, enforceDiversity: false })
  assert.equal(seqB.shotSource, 'director-shots')
  assert.deepEqual(seqB.shots.map(s => s.durationInFrames), expectedDurs)

  // Schema exposes directorShots on creative_sequence_compose
  const dir = await mkdtemp(join(tmpdir(), 'dsh-p24-seq-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const out = apply({}, { dataRoot: dir, enableWebUI: false, toolSurface: 'full' })
  t.after(() => out.dispose())
  const tool = out.tools.find(x => x.name === 'creative_sequence_compose')
  const props = tool.parameters?.properties || tool.inputSchema?.properties || {}
  assert.ok('directorShots' in props, 'directorShots must be exposed in creative_sequence_compose schema')
})

test('phase24 [4]: transitionOverlapAudit detects subtitle ghosting risk during overlap window', () => {
  const seq = compileSequenceTimeline({
    shots: [
      { kind: 'kinetic-type', title: 'A', subtitle: 'Line 1', durationSec: 2 },
      { kind: 'split-grid', title: 'B', subtitle: 'Line 2', durationSec: 2 },
    ],
    transitionFrames: 10,
    enforceDiversity: false,
  })
  assert.equal(seq.transitionOverlapAudit.ok, false)
  assert.equal(seq.transitionOverlapAudit.ghostingRisks.length, 1)
  assert.ok(seq.warnings.some(w => w.includes('TRANSITION_SUBTITLE_GHOSTING_RISK')))
})

test('phase24 [5]: detectFfmpegZscaleSupport returns false without processRunner and supports cache invalidation', async () => {
  clearZscaleSupportCache()
  assert.equal(await detectFfmpegZscaleSupport('/usr/bin/ffmpeg', null), false)

  let calls = 0
  const runner = async () => {
    calls++
    return { stdout: calls === 1 ? 'Filters:\n eq V->V\n' : 'Filters:\n zscale V->V\n', stderr: '' }
  }
  const first = await detectFfmpegZscaleSupport('virtual-ff', runner)
  assert.equal(first, false)
  clearZscaleSupportCache()
  const second = await detectFfmpegZscaleSupport('virtual-ff', runner)
  assert.equal(second, true)
})

test('phase24 [7]: beat_grid requires analyzeEvidence for measured=true and mediaToolkit.detectSilence returns structured error on empty allowedRoots', async () => {
  const selfClaimed = buildBeatGrid({ bpm: 120, durationSec: 4, measured: true })
  assert.equal(selfClaimed.measured, false)
  assert.equal(selfClaimed.status, 'user-supplied')
  assert.equal(selfClaimed.bpmSource, 'user-supplied')

  const evidenced = buildBeatGrid({
    bpm: 119.6,
    durationSec: 4,
    analyzeEvidence: { bpm: 119.6, method: 'ffmpeg-onset', durationSec: 4, evidenceToken: _recordAudioAnalyzerEvidence({ bpm: 119.6, source: 'ffmpeg-onset', durationSec: 4, contentHash: 'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa' }) },
  })
  assert.equal(evidenced.measured, true)
  assert.equal(evidenced.status, 'measured')
  assert.equal(evidenced.evidenceBound, true)

  const tk = createMediaToolkit()
  const res = await tk.detectSilence('/tmp/nonexistent.wav', { allowedRoots: [] })
  assert.equal(res.ok, false)
  assert.equal(res.error, 'MEDIA_ROOTS_NOT_CONFIGURED')
  assert.match(res.howToFix, /creative_setup_apply/)
  assert.match(res.howToFix, /profile/)
  assert.match(res.howToFix, /overrides/)
})
