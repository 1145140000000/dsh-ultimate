import assert from 'node:assert/strict'
import { judgeCraftEvidence, judgePostFxEvidence } from '../quality-gate.js'

const baseline = {
  shotCount: 8, cameraTargetCoverage: 1, lyricsCollisions: 0, geometrySceneCount: 0,
  storyboardTransitionRatio: 0.9, hardCutRatio: 0.1,
}
const pass = judgeCraftEvidence(baseline)
assert.equal(pass.verdict, 'pass')
assert.deepEqual(pass.missing, [])
assert.equal(pass.metrics.find((x) => x.key === 'geometryAxisCoverage').value, '不适用')

const geometry = judgeCraftEvidence({ ...baseline, geometrySceneCount: 2, geometryAxisCoverage: 1, geometryTickCoverage: 1, geometryAnimatedMeasureCoverage: 1 })
assert.equal(geometry.verdict, 'pass')

const noLyrics = judgeCraftEvidence({ ...baseline, lyricsCollisions: 1 })
assert.equal(noLyrics.verdict, 'fail')
assert.ok(noLyrics.failed.includes('lyricsCollisions'))

const weakCamera = judgeCraftEvidence({ ...baseline, cameraTargetCoverage: 0.98 })
assert.equal(weakCamera.verdict, 'fail')

const missing = judgeCraftEvidence({ shotCount: 4, geometrySceneCount: 0 })
assert.equal(missing.verdict, 'incomplete')
assert.ok(missing.missing.includes('cameraTargetCoverage'))

const stringInput = judgeCraftEvidence({ ...baseline, cameraTargetCoverage: '1' })
assert.equal(stringInput.verdict, 'incomplete')

const badTransition = judgeCraftEvidence({ ...baseline, storyboardTransitionRatio: 0.7, hardCutRatio: 0.3 })
assert.equal(badTransition.verdict, 'fail')
assert.ok(badTransition.failed.includes('storyboardTransitionRatio'))
assert.ok(badTransition.failed.includes('hardCutRatio'))

console.log('quality gate tests: 10 assertions passed')

const postFxRows = [
  { key: 'bloomDelta', group: 'hard', value: 1.8, pass: true },
  { key: 'chromaSplit', group: 'hard', value: 0.6, pass: true },
  { key: 'grainDelta', group: 'hard', value: 0.2, pass: false },
  { key: 'dofRatio', group: 'hard', value: 1.2, pass: false },
  { key: 'lumaMean', group: 'dark', value: 35, pass: true },
  { key: 'textCollisions', group: 'text', value: 0, pass: true },
]
assert.equal(judgePostFxEvidence(postFxRows).verdict, 'pass')
assert.equal(judgePostFxEvidence(postFxRows.slice(0, 4)).verdict, 'incomplete')
assert.equal(judgePostFxEvidence(postFxRows.map((x) => x.key === 'textCollisions' ? { ...x, value: 1, pass: false } : x)).verdict, 'fail')
assert.equal(judgePostFxEvidence(postFxRows.map((x) => x.key === 'bloomDelta' || x.key === 'chromaSplit' ? { ...x, pass: false } : x)).verdict, 'fail')
assert.equal(judgePostFxEvidence(postFxRows.map((x) => x.key === 'lumaMean' ? { ...x, pass: false } : x)).verdict, 'fail')
console.log('post-FX gate tests: 5 assertions passed')
