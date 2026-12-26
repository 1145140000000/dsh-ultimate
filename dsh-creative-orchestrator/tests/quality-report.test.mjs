import test from 'node:test'
import assert from 'node:assert/strict'
import { buildMediaQualityReport, buildQualityRepairPlan } from '../lib/quality.js'

test('media quality report retains measured evidence and exposes missing semantic checks', () => {
  const report = buildMediaQualityReport({
    media: { durationSec: 10, video: { width: 1920, height: 1080, fps: 30, frameCount: 300 }, audio: { codec: 'aac' } },
    integrity: { metrics: { blackFrameRatio: 0.05, freezeFrameRatio: 0.02 }, evidence: 'ffmpeg-blackdetect-freezedetect' },
    signal: { metrics: { meanLuma: 80 }, evidence: 'ffmpeg-signalstats' },
    scenes: { shots: [{}, {}], cutCandidatesSec: [5] },
    audioLoudness: { measurement: { integratedLufs: -20, truePeakDbtp: -0.5 }, evidenceSource: 'ffmpeg-loudnorm-measure-only' },
    audioSafety: { metrics: { peakDbfs: -0.5 }, warnings: [] },
  })
  assert.equal(report.verdict, 'fail')
  assert.ok(report.issues.some(issue => issue.code === 'BLACK_FRAMES'))
  assert.ok(report.issues.some(issue => issue.code === 'AUDIO_LOUDNESS'))
  assert.ok(report.coverageGaps.includes('subtitle-ocr-collision-check-not-performed'))
  assert.equal(report.claims.semanticVisionPerformed, false)
})

test('repair plan proposes approval-gated actions and never executes them', () => {
  const plan = buildQualityRepairPlan({ verdict: 'fail', issues: [{ code: 'BLACK_FRAMES', severity: 'high' }, { code: 'AUDIO_LOUDNESS', value: -21 }], coverageGaps: ['semantic-visual-review-not-performed'] })
  assert.equal(plan.tasks.length, 2)
  assert.ok(plan.tasks.every(task => task.requiresApproval && task.status === 'proposed'))
  assert.equal(plan.execution.automatic, false)
  assert.equal(plan.coverageTasks[0].status, 'not-checked')
})

test('shot rhythm analysis reports measurable fast and slow pacing without semantic claims', async () => {
  const { analyzeShotRhythm } = await import('../lib/quality.js')
  const fast = analyzeShotRhythm([{ durationSec: 0.2 }, { durationSec: 0.3 }, { durationSec: 0.4 }, { durationSec: 0.5 }])
  assert.equal(fast.available, true)
  assert.equal(fast.shortShotRatio, 1)
  assert.equal(fast.medianSec, 0.3)
  const unavailable = analyzeShotRhythm([{ durationSec: 2 }, { durationSec: 3 }])
  assert.equal(unavailable.available, false)
})

test('media quality report flags fast shot pacing as review, not automatic failure', () => {
  const report = buildMediaQualityReport({
    media: { durationSec: 2, video: { width: 1920, height: 1080, fps: 30, frameCount: 60 } },
    integrity: { metrics: { blackFrameRatio: 0, freezeFrameRatio: 0 } },
    signal: { metrics: { meanLuma: 80 } },
    scenes: { shots: [{ durationSec: 0.2 }, { durationSec: 0.3 }, { durationSec: 0.4 }, { durationSec: 0.5 }] },
  })
  assert.equal(report.verdict, 'review-required')
  assert.ok(report.issues.some(issue => issue.code === 'SHOT_PACING_TOO_FAST'))
})

test('subtitle layout collision analysis requires explicit normalized geometry and temporal overlap', async () => {
  const { analyzeSubtitleLayoutCollisions, buildMediaQualityReport } = await import('../lib/quality.js')
  const cues = [
    { id: 'a', startSec: 1, endSec: 3, box: { x: 0.1, y: 0.7, width: 0.5, height: 0.1 } },
    { id: 'b', startSec: 2, endSec: 4, settings: { box: { x: 0.3, y: 0.72, width: 0.4, height: 0.1 } } },
    { id: 'c', startSec: 3, endSec: 4, box: { x: 0.1, y: 0.1, width: 0.2, height: 0.1 } },
  ]
  const result = analyzeSubtitleLayoutCollisions(cues)
  assert.equal(result.available, true)
  assert.equal(result.checkedCueCount, 3)
  assert.equal(result.collisions.length, 1)
  assert.deepEqual(result.collisions[0].cueIds, ['a', 'b'])
  const report = buildMediaQualityReport({ subtitles: { cues } })
  assert.ok(report.issues.some(issue => issue.code === 'SUBTITLE_BOX_COLLISION'))
  assert.ok(report.evidence.some(item => item.type === 'subtitle-layout-geometry'))
})

test('subtitle layout collision analysis does not infer geometry when boxes are absent or invalid', async () => {
  const { analyzeSubtitleLayoutCollisions } = await import('../lib/quality.js')
  assert.equal(analyzeSubtitleLayoutCollisions([{ startSec: 0, endSec: 1, text: 'hello' }]).available, false)
  assert.equal(analyzeSubtitleLayoutCollisions([{ startSec: 0, endSec: 1, box: { x: 0.9, y: 0.9, width: 0.2, height: 0.2 } }]).checkedCueCount, 0)
})


test('audio-visual sync compares measured cut points to a supplied beat grid and reports evidence', async () => {
  const { analyzeAudioVisualSync, buildMediaQualityReport } = await import('../lib/quality.js')
  const beatGrid = { ok: true, beatSec: 0.5, offsetSec: 0, bpm: 120, source: 'test-measurement' }
  const sync = analyzeAudioVisualSync([0.01, 0.51, 1.18, 1.76], beatGrid, { toleranceSec: 0.08 })
  assert.equal(sync.available, true)
  assert.equal(sync.alignedCount, 2)
  assert.equal(sync.offBeatCount, 2)
  assert.ok(Math.abs(sync.meanAbsoluteErrorSec - 0.11) < 0.001)
  const report = buildMediaQualityReport({ scenes: { shots: [{ durationSec: 1 }, { durationSec: 1 }, { durationSec: 1 }], cutCandidatesSec: [0.51, 1.18, 1.76] }, beatGrid })
  assert.ok(report.evidence.some(item => item.type === 'audio-video-cut-sync'))
  assert.ok(report.issues.some(issue => issue.code === 'AUDIO_VIDEO_CUT_SYNC'))
  assert.ok(!report.coverageGaps.includes('audio-video-sync-check-not-performed'))
})

test('audio-visual sync remains unavailable without measured beat evidence', async () => {
  const { analyzeAudioVisualSync } = await import('../lib/quality.js')
  assert.equal(analyzeAudioVisualSync([1, 2], { ok: false }).available, false)
  assert.throws(() => analyzeAudioVisualSync([1, 2], { ok: true, beatSec: 0.5 }, { toleranceSec: 1 }), /toleranceSec/)
})

test('visual narrative variety analysis flags monotonous 3-minute text-card plans and passes 12-mode plans', async () => {
  const { analyzeVisualNarrativeVariety, buildMediaQualityReport, buildQualityRepairPlan } = await import('../lib/quality.js')
  const { buildDirectorPlan } = await import('../lib/director.js')
  const goodPlan = buildDirectorPlan({ topic: '3-min rich narrative', durationSec: 180, fps: 24 })
  const goodCheck = analyzeVisualNarrativeVariety(goodPlan.shots)
  assert.equal(goodCheck.available, true)
  assert.equal(goodCheck.monotonous, false)
  assert.equal(goodCheck.distinctModeCount, 12)

  const badShots = Array.from({ length: 5 }, (_, i) => ({
    id: `S${i + 1}`, startSec: i * 36, endSec: (i + 1) * 36,
    visualGrammar: { mode: 'hero-typography', backgroundFamily: 'graphic-field', subjectTreatment: 'type-as-subject' },
    infoHierarchy: { layoutZone: 'center-anchor' },
  }))
  const report = buildMediaQualityReport({ directorPlan: { shots: badShots } })
  assert.ok(report.issues.some(issue => issue.code === 'VISUAL_NARRATIVE_MONOTONY'))
  const repair = buildQualityRepairPlan(report)
  assert.ok(repair.tasks.some(task => task.issueCode === 'VISUAL_NARRATIVE_MONOTONY'))
})
