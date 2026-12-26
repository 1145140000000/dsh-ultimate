import test from 'node:test'
import assert from 'node:assert/strict'
import {
  computeSegmentFingerprint,
  diffSegmentRenderPlan,
  formatTimecodeMmSsFf,
  createFrameReviewNote,
  summarizeReviewNotes,
  validatePrecisionDesignSpec,
} from '../lib/segment-cache-and-review.js'

test('segment fingerprint cache reuses unchanged segments and marks only edited ones dirty', () => {
  const segA = { id: 's1', startSec: 0, durationSec: 2, fps: 30, html: '<h1>Hello</h1>', props: { a: 1, b: 2 } }
  const segB = { id: 's2', startSec: 2, durationSec: 2, fps: 30, html: '<h1>World</h1>', props: { b: 2, a: 1 } }

  // Key order invariance
  assert.equal(
    computeSegmentFingerprint({ id: 'x', props: { a: 1, b: 2 } }),
    computeSegmentFingerprint({ id: 'x', props: { b: 2, a: 1 } }),
  )

  const plan1 = diffSegmentRenderPlan([segA, segB], {})
  assert.equal(plan1.dirtyCount, 2)
  assert.equal(plan1.reusableCount, 0)

  const segBEdited = { ...segB, html: '<h1>World v2</h1>' }
  const plan2 = diffSegmentRenderPlan([segA, segBEdited], plan1.nextFingerprints)
  assert.equal(plan2.reusableCount, 1)
  assert.equal(plan2.dirtyCount, 1)
  assert.equal(plan2.reusable[0].id, 's1')
  assert.equal(plan2.dirty[0].id, 's2')
  assert.equal(plan2.savedRatio, 0.5)
})

test('frame-exact review notes compute mm:ss:ff timecodes and summarize blockers', () => {
  assert.equal(formatTimecodeMmSsFf(0, 30), '00:00:00')
  assert.equal(formatTimecodeMmSsFf(65, 30), '00:02:05')

  const bad = createFrameReviewNote({ comment: '   ' })
  assert.equal(bad.ok, false)

  const n1 = createFrameReviewNote({
    frame: 95,
    fps: 30,
    x: 640,
    y: 120,
    elementSelector: 'h1.hero-title',
    sourceHint: 'scene.html:42',
    severity: 'blocker',
    comment: '标题边缘裁切',
  })
  assert.equal(n1.ok, true)
  assert.equal(n1.note.timecode, '00:03:05')
  assert.equal(n1.note.elementSelector, 'h1.hero-title')

  const summary = summarizeReviewNotes([n1.note])
  assert.equal(summary.openCount, 1)
  assert.equal(summary.blockerCount, 1)
  assert.equal(summary.earliestFrame, 95)
})

test('precision design taste validator catches vague tokens, white flash risk, and emoji icons', () => {
  const pass = validatePrecisionDesignSpec({
    moodWords: ['冷静', '克制', '夜间感'],
    signature: '标题从 3D 人物背后Z轴穿出',
    specText: 'bg #0c1018, title clamp(48px,6vw,96px), cubic-bezier(0.22,1,0.36,1) 420ms',
    cssText: 'html, body { background: #0c1018; color: #eef2f7; }',
    uiCopy: '开始渲染',
  })
  assert.equal(pass.ok, true)

  const fail = validatePrecisionDesignSpec({
    moodWords: ['高级'],
    signature: '',
    specText: 'Use a nice gradient and smooth animation with lorem ipsum',
    cssText: '.hero { color: white; }',
    uiCopy: '点击播放',
  })
  assert.equal(fail.ok, false)
  assert.ok(fail.issues.includes('mood-should-be-exactly-3-words'))
  assert.ok(fail.issues.includes('missing-signature-moment'))
  assert.ok(fail.issues.some(i => i.startsWith('vague-spec-terms:')))
  assert.ok(fail.issues.includes('first-css-rule-missing-root-background'))
})
