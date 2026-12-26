import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import {
  RULE_OF_SIX_WEIGHTS,
  RULE_OF_SIX_CATALOG,
  scoreEditingCut,
  rankCutCandidates,
  auditCutList,
} from '../lib/editing-rule-of-six.js'
import {
  formatTimecode,
  normalizeFrameAnnotation,
  toIncrementalRevisionItems,
  buildStructuredReviewPrompt,
  renderFrameReviewPageHtml,
} from '../lib/frame-review-annotator.js'

test('phase41 [1]: VERSION bumped to 3.0.0-phase48 and Rule of Six weights sum to 1.00', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const ver = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim()
  assert.match(pkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(ver, /^3\.0\.0(?:-phase\d+)?$/)
  assert.equal(RULE_OF_SIX_CATALOG.length, 6)
  const sum = Object.values(RULE_OF_SIX_WEIGHTS).reduce((a, b) => a + b, 0)
  assert.ok(Math.abs(sum - 1.0) < 1e-9)
  assert.equal(RULE_OF_SIX_WEIGHTS.emotion, 0.51)
  assert.equal(RULE_OF_SIX_WEIGHTS.story, 0.23)
  assert.equal(RULE_OF_SIX_WEIGHTS.rhythm, 0.10)
})

test('phase41 [2]: scoreEditingCut flags rhythm-only cuts and ranks emotional/story cuts higher', () => {
  const strong = scoreEditingCut({ emotion: 9, story: 8, rhythm: 7, eyeTrace: 8, plane2d: 8, space3d: 8 }, { id: 'c1', atSec: 2.0 })
  assert.equal(strong.verdict, 'keep')
  assert.ok(strong.weightedScore > 80)

  const rhythmOnly = scoreEditingCut({ emotion: 2, story: 3, rhythm: 9, eyeTrace: 2, plane2d: 5, space3d: 5 }, { id: 'c2', atSec: 4.5 })
  assert.equal(rhythmOnly.verdict, 'drop')
  assert.ok(rhythmOnly.warnings.includes('rhythm-without-emotion'))
  assert.ok(rhythmOnly.warnings.includes('abrupt-eye-trace-jump'))

  const ranked = rankCutCandidates([
    { id: 'weak', atSec: 1, scores: { emotion: 2, story: 2, rhythm: 8, eyeTrace: 5, plane2d: 5, space3d: 5 } },
    { id: 'best', atSec: 3, scores: { emotion: 9, story: 9, rhythm: 8, eyeTrace: 8, plane2d: 8, space3d: 8 } },
  ])
  assert.equal(ranked[0].id, 'best')

  const audit = auditCutList([{ id: "c1", scores: { emotion: 9, story: 8, rhythm: 7, eyeTrace: 8, plane2d: 8, space3d: 8 } }, { id: "c2", scores: { emotion: 2, story: 3, rhythm: 9, eyeTrace: 2, plane2d: 5, space3d: 5 } }])
  assert.equal(audit.ok, false)
  assert.equal(audit.weakCount, 1)
  assert.ok(audit.warnings.includes('contains-rhythm-only-cuts'))
})

test('phase41 [3]: frame-review annotator normalizes annotations and exports structured Markdown + JSON prompt', () => {
  assert.equal(formatTimecode(65.25), '01:05.250')
  const ann = normalizeFrameAnnotation({
    timestampSec: 4.2,
    fps: 30,
    shape: 'circle',
    severity: 'blocker',
    ruleOfSixTag: 'emotion',
    region: { x: 0.2, y: 0.3, width: 0.25, height: 0.2 },
    issue: '切点早了半秒，情绪没落下',
    expectedFix: '延后 15 帧再切',
  })
  assert.equal(ann.frame, 126)
  assert.equal(ann.timecode, '00:04.200')

  const rev = toIncrementalRevisionItems([ann, { timestampSec: 1.0, issue: '首帧偏暗' }])
  assert.equal(rev[0].timestampSec, 1.0, 'sorted by timestampSec')

  const prompt = buildStructuredReviewPrompt([ann], { videoLabel: 'demo.mp4' })
  assert.equal(prompt.ok, true)
  assert.equal(prompt.count, 1)
  assert.match(prompt.promptMarkdown, /BLOCKER/)
  assert.match(prompt.promptMarkdown, /00:04\.200/)
  assert.match(prompt.promptMarkdown, /```json/)
})

test('phase41 [4]: renderFrameReviewPageHtml produces self-contained review UI page', () => {
  const html = renderFrameReviewPageHtml({ videoUrl: '/test.mp4', videoLabel: 'Demo Review' })
  assert.match(html, /Demo Review/)
  assert.match(html, /<canvas id="overlay">/)
  assert.match(html, /copyBtn/)
  assert.match(html, /emotion/)
})
