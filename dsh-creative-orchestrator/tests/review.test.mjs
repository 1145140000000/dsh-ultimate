import test from 'node:test'
import assert from 'node:assert/strict'
import { validateReviewRecord, rangesCover } from '../lib/review.js'

const digest = 'a'.repeat(64)
function evidence(role, state = 'viewed') {
  return { role, state, path: `evidence/${role}.json`, sha256: digest }
}
function makeRound(number, version = 'render-v4') {
  return {
    number,
    status: 'passed',
    outputVersion: version,
    referenceInvocation: `video-watch --round ${number}`,
    referenceViewedRanges: [[0, 50], [50, 100]],
    outputViewedRanges: [[0, 40]],
    shotIds: ['S001', 'S002'],
    issues: [],
    evidence: [evidence('reference'), evidence('output'), evidence('manifest', 'measured'), evidence('technical', 'measured')],
  }
}
function validRecord() {
  return {
    schemaVersion: 1,
    referenceRange: [0, 100],
    segmentRange: [0, 40],
    latestRender: { version: 'render-v4', sha256: digest },
    shotIds: ['S001', 'S002'],
    rounds: [makeRound(1), makeRound(2), makeRound(3)],
    userAcceptance: { status: 'accepted', renderVersion: 'render-v4', quote: '这一版通过' },
  }
}

test('review validator accepts complete version-bound declarations without claiming visual truth', () => {
  const result = validateReviewRecord(validRecord())
  assert.equal(result.declarationConsistent, true)
  assert.equal(result.releaseEligible, true)
  assert.match(result.disclaimer, /不能证明真实观看/)
})

test('review validator requires all three rounds and the current output version', () => {
  const record = validRecord()
  record.rounds[2].outputVersion = 'render-v3'
  const result = validateReviewRecord(record)
  assert.equal(result.declarationConsistent, false)
  assert.ok(result.errors.includes('round-3:stale-output-version'))
  record.rounds.pop()
  assert.ok(validateReviewRecord(record).errors.includes('exactly-three-review-rounds-required'))
})

test('review validator detects gaps, missing shots, and duplicate shot IDs', () => {
  const record = validRecord()
  record.rounds[0].referenceViewedRanges = [[0, 49], [50, 100]]
  record.rounds[1].shotIds = ['S001']
  record.rounds[2].shotIds = ['S001', 'S001']
  const errors = validateReviewRecord(record).errors
  assert.ok(errors.includes('round-1:reference-coverage-gap'))
  assert.ok(errors.includes('round-2:shot-coverage-incomplete-or-duplicate'))
  assert.ok(errors.includes('round-3:shot-coverage-incomplete-or-duplicate'))
})

test('review validator requires issues closed and authorizes retained differences', () => {
  const record = validRecord()
  record.rounds[0].issues = [{ id: 'I-01', status: 'open' }]
  assert.ok(validateReviewRecord(record).errors.includes('round-1:unresolved-issue:I-01'))
  record.rounds[0].issues[0] = { id: 'I-01', status: 'accepted_difference' }
  record.rounds[0].regressionEvidence = evidence('output')
  assert.ok(validateReviewRecord(record).errors.includes('round-1:accepted-difference-without-authorization:I-01'))
  record.rounds[0].issues[0].authorization = '用户明确要求保留'
  assert.equal(validateReviewRecord(record).declarationConsistent, true)
})

test('review validator rejects generated-only evidence and unsafe paths', () => {
  const record = validRecord()
  record.rounds[0].evidence[0].state = 'generated'
  record.rounds[1].evidence[1].path = '../../outside.png'
  const errors = validateReviewRecord(record).errors
  assert.ok(errors.includes('round-1:evidence-role-missing:reference'))
  assert.ok(errors.includes('round-2:evidence-1-unsafe-path'))
  record.rounds[1].evidence[1].path = 'C:outside.png'
  assert.ok(validateReviewRecord(record).errors.includes('round-2:evidence-1-unsafe-path'))
})

test('user acceptance is required and must bind to the latest render', () => {
  const record = validRecord()
  record.userAcceptance.status = 'pending'
  let result = validateReviewRecord(record)
  assert.equal(result.declarationConsistent, true)
  assert.equal(result.releaseEligible, false)
  record.userAcceptance = { status: 'accepted', renderVersion: 'old-render', quote: '通过' }
  result = validateReviewRecord(record)
  assert.equal(result.releaseEligible, false)
  assert.ok(result.errors.includes('user-acceptance-not-bound-to-latest-render'))
})

test('range coverage merges adjacent half-open intervals and rejects gaps', () => {
  assert.equal(rangesCover([[0, 10], [10, 20], [18, 30]], [0, 30]), true)
  assert.equal(rangesCover([[0, 10], [11, 30]], [0, 30]), false)
  assert.equal(rangesCover([[0, Infinity]], [0, 30]), false)
})
