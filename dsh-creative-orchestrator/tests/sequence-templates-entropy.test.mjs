import { compileVideoWorkflow, listVideoPresets } from '../lib/video-presets.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { compileSequenceTimeline, buildSequenceTimelineHtml, enforceShotDiversity, evaluateSequenceEntropy } from '../lib/sequence-composer.js'
import { buildMatterDropHtml, buildRoughSketchHtml, buildAnimeMorphHtml } from '../lib/library-templates.js'
import { evaluateMotionEntropy, auditHtmlSceneLayout } from '../lib/pre-render-audit.js'

test('sequence-composer: compiles multi-shot frames and overlapping transition windows', () => {
  const seq = compileSequenceTimeline({ fps: 30, transitionFrames: 5 })
  assert.equal(seq.ok, true)
  assert.equal(seq.shots.length, 4)
  assert.equal(seq.shots[0].fromFrame, 0)
  assert.ok(seq.shots[0].overlapStartFrame < seq.shots[0].endFrame)

  const html = buildSequenceTimelineHtml({ palette: 'klein-paper' })
  assert.ok(html.includes('whipPanBlur'))
  assert.ok(html.includes('clip-path'))
  assert.ok(html.includes('window.renderFrame'))
})

test('library-templates: Matter.js drop, Rough.js sketch, and Anime.js morph templates', () => {
  const m = buildMatterDropHtml({ words: ['ONE', 'TWO', 'THREE'] })
  assert.ok(m.includes('window.renderFrame'))
  assert.ok(m.includes('ONE'))

  const r = buildRoughSketchHtml({ title: 'COPERNICUS' })
  assert.ok(r.includes('stroke-dashoffset'))
  assert.ok(r.includes('COPERNICUS'))

  const a = buildAnimeMorphHtml({ title: 'INTERTWINE' })
  assert.ok(a.includes('mandala'))
  assert.ok(a.includes('INTERTWINE'))
})

test('pre-render-audit: detects static-dead-frame when motionEntropy is 0', () => {
  const dead = evaluateMotionEntropy(['hashA', 'hashA', 'hashA'])
  assert.equal(dead.motionEntropy, 0)
  assert.equal(dead.isStaticDeadFrame, true)

  const alive = evaluateMotionEntropy(['hashA', 'hashB', 'hashC'])
  assert.equal(alive.motionEntropy, 1)
  assert.equal(alive.isStaticDeadFrame, false)

  const audit = auditHtmlSceneLayout({
    html: '<script>window.renderFrame=()=>{}</script>',
    sampledStates: ['same', 'same', 'same'],
  })
  assert.equal(audit.passed, false)
  assert.ok(audit.issues.some(i => i.code === 'static-dead-frame'))
})

test('anti-PPT & audioBar gates + lyricCues auto-expansion', () => {
  const expanded = compileSequenceTimeline({
    topic: 'CREEPIN UP ON YOU',
    durationSec: 20,
    bpm: 120,
  })
  assert.ok(expanded.shots.length >= 9)

  const badAudit = auditHtmlSceneLayout({
    html: '<script>window.renderFrame=()=>{}</script>',
    durationSec: 180,
    sceneCutCount: 4,
    domBoxesByCheckpoint: {
      '0.35': {
        audioBar: { x: 80, y: 400, width: 1120, height: 220 },
      },
    },
  })
  assert.equal(badAudit.passed, false)
  assert.ok(badAudit.issues.some(i => i.code === 'ppt-pacing-too-slow'))
  assert.ok(badAudit.issues.some(i => i.code === 'audio-bar-too-dominant'))
})

test('video-presets: includes distilled ae-distilled-hypercut AE workflow & aeHypercut style', () => {
  const catalog = listVideoPresets()
  assert.ok(catalog.styles.some(s => s.id === 'aeHypercut'))
  assert.ok(catalog.workflows.some(w => w.id === 'ae-distilled-hypercut'))
  const compiled = compileVideoWorkflow('ae-distilled-hypercut')
  assert.equal(compiled.ok, true)
  assert.equal(compiled.steps.length, 9)
})

test('sequence-composer: evaluateSequenceEntropy computes Shannon entropy and flags ping-pong/repeat violations', () => {
  const empty = evaluateSequenceEntropy([])
  assert.equal(empty.passed, true)
  assert.equal(empty.shotCount, 0)
  assert.equal(empty.kindEntropy, 0)

  const bad = evaluateSequenceEntropy([
    { kind: 'split-grid', dimension: '2d', transitionOut: 'whipPanBlur' },
    { kind: 'clock-radar', dimension: '2d', transitionOut: 'whipPanBlur' },
    { kind: 'split-grid', dimension: '2d', transitionOut: 'irisZoom' },
    { kind: 'clock-radar', dimension: '2d', transitionOut: 'sliceWipe' },
  ])
  assert.equal(bad.passed, false)
  assert.equal(bad.pingPongKindLoops, 1)
  assert.equal(bad.consecutiveTransitionRepeats, 1)
  assert.ok(bad.issues.includes('ping-pong-kind-loop'))
  assert.ok(bad.issues.includes('consecutive-transition-repeat'))
  assert.ok(bad.issues.includes('monotonous-dimension-streak'))
  const skewed = evaluateSequenceEntropy([
    { kind: 'split-grid', dimension: '2d', transitionOut: 'whipPanBlur' },
    { kind: 'clock-radar', dimension: '2d', transitionOut: 'irisZoom' },
    { kind: 'split-grid', dimension: '2d', transitionOut: 'sliceWipe' },
    { kind: 'split-grid', dimension: '2d', transitionOut: 'matchCutZoom' },
    { kind: 'split-grid', dimension: '2d', transitionOut: 'rgbSplitFlash' },
  ])
  assert.ok(skewed.issues.includes('low-kind-entropy'))
})

test('sequence-composer: enforceShotDiversity breaks A-B-A-B ping-pong loops and repeated transitionOut', () => {
  const pingPong = [
    { kind: 'split-grid', transitionOut: 'whipPanBlur', title: '1' },
    { kind: 'clock-radar', transitionOut: 'whipPanBlur', title: '2' },
    { kind: 'split-grid', transitionOut: 'whipPanBlur', title: '3' },
    { kind: 'clock-radar', transitionOut: 'whipPanBlur', title: '4' },
  ]
  const fixed = enforceShotDiversity(pingPong)
  const report = evaluateSequenceEntropy(fixed)
  assert.equal(report.passed, true)
  assert.equal(report.pingPongKindLoops, 0)
  assert.equal(report.consecutiveKindRepeats, 0)
  assert.equal(report.consecutiveTransitionRepeats, 0)
  assert.ok(report.normalizedKindEntropy >= 0.9)
})

test('sequence-composer: compileSequenceTimeline attaches entropyReport, antiRouletteGate, and deterministic seed', () => {
  const opts = { topic: 'ENTROPY_GATE', durationSec: 18, bpm: 132, cadence: 'hypercut', seed: 'seq-seed-9' }
  const seqA = compileSequenceTimeline(opts)
  const seqB = compileSequenceTimeline(opts)
  const seqC = compileSequenceTimeline({ ...opts, seed: 'seq-seed-10' })

  assert.deepEqual(seqA, seqB)
  assert.notDeepEqual(
    seqA.shots.map(s => `${s.kind}:${s.transitionOut}`),
    seqC.shots.map(s => `${s.kind}:${s.transitionOut}`),
  )
  assert.equal(seqA.antiRouletteGate.passed, true)
  assert.equal(seqA.entropyReport.consecutiveKindRepeats, 0)
  assert.equal(seqA.entropyReport.consecutiveTransitionRepeats, 0)
  assert.equal(seqA.entropyReport.pingPongKindLoops, 0)
  assert.ok(seqA.entropyReport.kindEntropy > 2.0)
  assert.ok(seqA.entropyReport.normalizedKindEntropy >= 0.9)
})
