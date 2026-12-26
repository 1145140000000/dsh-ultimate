import test from 'node:test'
import assert from 'node:assert/strict'
import { auditStoryboardRewriteTrace } from '../quality-gate.js'

test('v25 auditStoryboardRewriteTrace validates traceable storyboard rewrites', () => {
  const ok = auditStoryboardRewriteTrace({
    revisions: [
      { index: 1, from: 'kinetic-type', to: 'split-grid', reason: 'diversity-gate' },
      { index: 3, from: 'split-grid', to: 'shader-glsl', reason: 'climax-accent' },
    ],
  })
  assert.equal(ok.ok, true)
  assert.equal(ok.verdict, 'pass')
  assert.equal(ok.revisionCount, 2)

  const bad = auditStoryboardRewriteTrace({
    revisions: [{ index: 0, from: 'kinetic-type', to: '', reason: '' }],
  })
  assert.equal(bad.ok, false)
  assert.equal(bad.verdict, 'fail')
  assert.deepEqual(bad.untraceable[0].missing, ['to', 'reason'])
})
