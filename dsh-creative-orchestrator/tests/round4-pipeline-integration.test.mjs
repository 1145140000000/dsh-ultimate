import test from 'node:test'
import assert from 'node:assert/strict'
import { runPreflightQualityPipeline } from '../lib/quality-pipeline.js'
import {
  compileSequenceTimeline,
  AE_SMOOTH_TRANSITION_IDS,
  aeAnchorMatchCut,
  aeContourLineToMask,
  aeMosaicBlockShatter,
  aeFilmstripRollWithSprockets,
} from '../lib/sequence-composer.js'
import { buildBehindSubjectTextLayer } from '../lib/caption-style-presets.js'

test('round4 E2E: noir-magenta-lyric at 24fps flows through composer & pipeline without fallback to 30fps', () => {
  const seq = compileSequenceTimeline({
    topic: 'Is this lovely',
    durationSec: 4,
    fps: 24,
    bpm: 92,
    shots: [
      { id: 's1', durationSec: 2, label: 'Opening Slit' },
      { id: 's2', durationSec: 2, label: 'Magenta Accent' },
    ],
  })
  assert.equal(seq.fps, 24)
  assert.equal(seq.totalFrames, 96)

  const preflight = runPreflightQualityPipeline({
    pipelineMode: 'guided',
    project: {
      styleId: 'noir-magenta-lyric',
      fps: 24,
      texts: ['Is this lovely', 'Night Bloom'],
      heroTextBoxes: [{ x: 120, y: 120, w: 400, h: 90 }],
      obstructionBoxes: [{ x: 900, y: 120, w: 120, h: 40, label: 'pill' }],
    },
  })
  assert.equal(preflight.ok, true)
  assert.equal(preflight.checks.productionReadiness.checks.fpsCadence.fps, 24)
  assert.equal(preflight.checks.productionReadiness.checks.typographyNegativeSpace.ok, true)
})

test('round4 E2E: guided pipeline blocks deliberate VIDEO PLACEHOLDER defect, studio warns, previs allows', () => {
  const project = {
    styleId: 'white-cutout-mv',
    fps: 60,
    texts: ['Hero Shot', 'VIDEO PLACEHOLDER - replace before export'],
    heroTextVisibleRatio: 0.78,
  }
  const guided = runPreflightQualityPipeline({ pipelineMode: 'guided', project })
  assert.equal(guided.ok, false)
  assert.equal(guided.blocking, true)
  assert.ok(guided.errors.some(e => e.includes('UNRESOLVED_PLACEHOLDER_CARD')))
  assert.equal(guided.checks.creativeContinuity.checks.cutoutReadability.ok, true)

  const studio = runPreflightQualityPipeline({ pipelineMode: 'studio', project })
  assert.equal(studio.ok, true)
  assert.equal(studio.blocking, false)
  assert.ok(studio.warnings.some(w => w.includes('UNRESOLVED_PLACEHOLDER_CARD')))

  const previs = runPreflightQualityPipeline({
    pipelineMode: 'guided',
    project: { ...project, readinessMode: 'previs' },
  })
  assert.equal(previs.ok, true)
  assert.equal(previs.checks.productionReadiness.checks.unresolvedPlaceholders.bypassed, true)
})

test('round4 E2E: behindSubject occlusion feeds live quality-pipeline and blocks over-occluded text', () => {
  const layer = buildBehindSubjectTextLayer({
    text: 'HIDDEN',
    textBox: { x: 500, y: 200, w: 400, h: 200 },
    subjectBox: { x: 450, y: 100, w: 500, h: 600 },
  })
  const res = runPreflightQualityPipeline({
    pipelineMode: 'guided',
    project: {
      styleId: 'white-cutout-mv',
      behindSubject: true,
      heroTextVisibleRatio: layer.metrics.heroTextVisibleRatio,
    },
  })
  assert.equal(res.ok, false)
  assert.ok(res.errors.some(e => e.includes('HERO_TEXT_OVER_OCCLUDED')))
})

test('round4 E2E: R2/R3 transition helpers are directly exported from sequence-composer.js', () => {
  assert.ok(AE_SMOOTH_TRANSITION_IDS.includes('aeAnchorMatchCut'))
  assert.ok(AE_SMOOTH_TRANSITION_IDS.includes('aeContourLineToMask'))
  assert.ok(AE_SMOOTH_TRANSITION_IDS.includes('aeMosaicBlockShatter'))
  assert.equal(aeAnchorMatchCut(0.5, { angleRad: Math.PI / 4 }).angleDeg, 45)
  assert.equal(aeContourLineToMask(0.9).contourClosed, true)
  assert.equal(aeMosaicBlockShatter(0.5, { durationFrames: 6 }).durationFrames, 6)
  assert.equal(aeFilmstripRollWithSprockets(0.5, { fps: 24 }).timecodeStamp.fps, 24)
})
