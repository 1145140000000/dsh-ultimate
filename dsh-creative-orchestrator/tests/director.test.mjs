import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildDirectorPlan,
  validateDirectorInput,
  validateDirectorPlan,
  computeDirectorPlanDigest,
  auditDirectorVisualDiversity,
} from '../lib/director.js'

test('director emits exact contiguous frame ranges with the requested total frame count', () => {
  const plan = buildDirectorPlan({ topic: 'demo', durationSec: 95, fps: 30 })
  assert.equal(plan.schemaVersion, 2)
  assert.equal(plan.rendererContract.frames, 2850)
  assert.equal(plan.shots[0].startFrame, 0)
  assert.equal(plan.shots.at(-1).endFrameExclusive, 2850)
  for (let index = 1; index < plan.shots.length; index++) {
    assert.equal(plan.shots[index - 1].endFrameExclusive, plan.shots[index].startFrame)
  }
  assert.equal(plan.shots.reduce((sum, shot) => sum + shot.endFrameExclusive - shot.startFrame, 0), 2850)
})

test('work segments prefer natural boundaries but never become editorial cuts', () => {
  const plan = buildDirectorPlan({ durationSec: 83, fps: 30, naturalBoundariesSec: [19.4, 40.1, 60.2] })
  assert.equal(plan.workSegments[0].boundaryType, 'natural')
  assert.equal(plan.workSegments[0].endFrameExclusive, 582)
  for (const segment of plan.workSegments) {
    assert.equal(segment.editorialCut, false)
    assert.equal(segment.workOnly, true)
    assert.ok(segment.endFrameExclusive - segment.startFrame <= 25 * 30)
  }
})


test('natural boundary may be selected after an internal checkpoint without exceeding the maximum work span', () => {
  const plan = buildDirectorPlan({ durationSec: 55, fps: 30, naturalBoundariesSec: [30] })
  assert.equal(plan.workSegments[0].boundaryType, 'checkpoint')
  assert.equal(plan.workSegments[1].boundaryType, 'natural')
  assert.equal(plan.workSegments[1].endFrameExclusive, 900)
  assert.equal(plan.workSegments[1].boundarySource, 'caller-provided-candidate-not-verified')
  assert.equal(plan.workSegments[1].editorialCut, false)
})

test('long continuous material gets internal checkpoints and carries global timing', () => {
  const plan = buildDirectorPlan({ durationSec: 61, fps: 30 })
  assert.equal(plan.workSegments[0].boundaryType, 'checkpoint')
  assert.equal(plan.workSegments[0].checkpointRequired, true)
  assert.equal(plan.workSegments[0].continuity.globalMusicPhaseOriginFrame, 0)
  assert.match(plan.workSegments[0].continuity.localFrameFormula, /globalFrame - segment.startFrame/)
})

test('music chapter type stays unknown without evidence; supplied chapters get priority', () => {
  const unknown = buildDirectorPlan({ durationSec: 12 }).musicSections[0]
  assert.equal(unknown.type, 'unknown')
  assert.equal(unknown.verification, 'not-reviewed')
  const supplied = buildDirectorPlan({ durationSec: 12, fps: 30, musicSections: [
    { id: 'intro', type: 'intro', startSec: 0, endSec: 3, confidence: 0.9, verification: 'listened', evidence: '旋律与编配变化' },
    { id: 'vocal', type: 'verse', startSec: 3, endSec: 12, confidence: 0.8, verification: 'listened', evidence: '唱词结构' },
  ] })
  assert.equal(supplied.musicSections[0].qualityPriority, 'enhanced')
  assert.equal(supplied.musicSections[1].qualityPriority, 'normal')
})

test('audio choice is a pre-storyboard gate and silence is never inferred', () => {
  const undecided = buildDirectorPlan({ durationSec: 10 })
  assert.equal(undecided.audioPlan.mode, 'undecided')
  assert.match(undecided.audioPlan.note, /不代表静音/)
  assert.equal(undecided.productionGates.gates.find(gate => gate.id === 'P2').status, 'blocked')
  assert.equal(undecided.productionGates.gates.find(gate => gate.id === 'P4').requiredEvidence, 'version-bound-user-approval')
  assert.equal(buildDirectorPlan({ durationSec: 10, audioPlan: { mode: 'none' } }).audioPlan.mode, 'none')
})

test('director guards beat count and duration while retaining deterministic render rules', () => {
  const plan = buildDirectorPlan({ durationSec: 1, fps: 1, beats: Array.from({ length: 24 }, (_, index) => ({ name: `B${index}`, ratio: 1 })) })
  assert.equal(plan.shots.length, 1)
  assert.deepEqual(plan.rendererContract.forbidden, ['Math.random()', 'Date.now()'])
  assert.equal(plan.performancePlan.backpressureRequired, true)
})

test('director routes visual grammar semantically by genre and asset availability instead of index cycling', () => {
  const mv = buildDirectorPlan({ topic: '赛博朋克歌词 MV', genre: 'lyric-mv', durationSec: 60, fps: 30, hasFootage: false })
  assert.equal(mv.genre, 'lyric-mv')
  assert.ok(!mv.shots.some(s => s.visualGrammar.mode === 'full-bleed-footage'), 'should not pick full-bleed-footage when no footage is bound')
  assert.ok(!mv.shots.some(s => s.visualGrammar.mode === 'data-visualization'), 'lyric-mv without metrics should avoid data-visualization')

  const productWithFootage = buildDirectorPlan({
    topic: '旗舰无线耳机产品发布会',
    genre: 'product',
    durationSec: 60,
    fps: 30,
    hasFootage: true,
    beats: [
      { name: '质感微距特写', ratio: 0.34, job: '展示金属材质细节与拆解标注' },
      { name: '实景佩戴对比', ratio: 0.33, job: '前后对比降噪前后差异', hasFootage: true },
      { name: '性能指标实测', ratio: 0.33, job: '展示续航与延迟数据趋势', metrics: [40, 75, 96] },
    ],
  })
  assert.equal(productWithFootage.shots[0].visualGrammar.mode, 'macro-object')
  assert.equal(productWithFootage.shots[2].visualGrammar.mode, 'data-visualization')
  assert.ok(productWithFootage.shots.every(s => typeof s.visualGrammar.selectionReason === 'string' && s.visualGrammar.selectionReason.length > 0))
})

test('director plan digest is deterministic for identical inputs and seeds', () => {
  const opts = { topic: 'ASTRAL_ENGINE', genre: 'code-demo', durationSec: 120, fps: 30, seed: 'seed-2026' }
  const planA = buildDirectorPlan(opts)
  const planB = buildDirectorPlan(opts)
  assert.match(planA.planDigest, /^[0-9a-f]{8}$/)
  assert.equal(planA.planDigest, planB.planDigest)
  assert.equal(planA.determinism.seed, 'seed-2026')
  assert.equal(computeDirectorPlanDigest(planA), planA.planDigest)
  assert.deepEqual(planA, planB)
})

test('director anti-roulette gate prevents consecutive mode/transition repeats and A-B-A-B ping-pong loops on long plans', () => {
  const plan = buildDirectorPlan({ topic: '未来城市长片', genre: 'explainer', durationSec: 150, fps: 30, seed: 'long-77' })
  assert.equal(plan.antiRouletteGate.verdict, 'pass')
  assert.equal(plan.antiRouletteGate.longestConsecutiveModeRun, 1)
  assert.equal(plan.antiRouletteGate.pingPongModeLoops, 0)
  for (let i = 1; i < plan.shots.length; i++) {
    assert.notEqual(plan.shots[i].visualGrammar.mode, plan.shots[i - 1].visualGrammar.mode)
    assert.notEqual(plan.shots[i].transition, plan.shots[i - 1].transition)
  }
})

test('auditDirectorVisualDiversity detects A-B-A-B ping-pong roulette loops', () => {
  const makeShot = (id, mode, layoutZone) => ({
    id,
    startSec: 0,
    endSec: 5,
    visualTask: 'task',
    visualGrammar: { mode, backgroundFamily: `${mode}-bg`, composition: `${mode}-comp`, layoutZone },
    infoHierarchy: { layoutZone },
    visualChangePlan: [{ atRatio: 0.3, action: 'a', reason: 'r' }, { atRatio: 0.7, action: 'b', reason: 'r' }],
  })
  const audit = auditDirectorVisualDiversity([
    makeShot('S1', 'hero-typography', 'left-heavy'),
    makeShot('S2', 'macro-object', 'right-heavy'),
    makeShot('S3', 'hero-typography', 'left-heavy'),
    makeShot('S4', 'macro-object', 'right-heavy'),
  ])
  assert.equal(audit.pingPongModeLoops, 1)
  assert.equal(audit.verdict, 'fail')
  assert.ok(audit.issues.some(i => i.code === 'PING_PONG_ROULETTE_LOOP'))
})

test('validateDirectorInput reports explicit errors and warnings for invalid inputs', () => {
  const badObj = validateDirectorInput(null)
  assert.equal(badObj.ok, false)
  assert.ok(badObj.failureModes.includes('INVALID_INPUT_OBJECT'))

  const badParams = validateDirectorInput({
    durationSec: -10,
    fps: 0,
    beats: [{ name: 'zero', ratio: 0 }],
    naturalBoundariesSec: [999],
    musicSections: [{ startSec: 10, endSec: 5 }],
    audioPlan: { mode: 'invalid-audio-mode' },
  })
  assert.equal(badParams.ok, false)
  assert.ok(badParams.failureModes.includes('INVALID_DURATION'))
  assert.ok(badParams.failureModes.includes('INVALID_FPS'))
  assert.ok(badParams.failureModes.includes('ZERO_WEIGHT_BEATS'))
  assert.ok(badParams.failureModes.includes('OUT_OF_RANGE_BOUNDARY'))
  assert.ok(badParams.failureModes.includes('INVALID_MUSIC_SECTION_RANGE'))
  assert.ok(badParams.failureModes.includes('UNKNOWN_AUDIO_MODE'))
})

test('buildDirectorPlan strict mode fails explicitly on invalid constraints without silent degradation', () => {
  const failed = buildDirectorPlan({ strict: true, durationSec: -5, fps: 30 })
  assert.equal(failed.ok, false)
  assert.equal(failed.status, 'failed')
  assert.equal(failed.errorCode, 'INVALID_DURATION')
  assert.equal(failed.planDigest, null)

  const emptyBeatsFailed = buildDirectorPlan({ strict: true, durationSec: 30, fps: 30, beats: [] })
  assert.equal(emptyBeatsFailed.ok, false)
  assert.equal(emptyBeatsFailed.errorCode, 'EMPTY_BEATS')
})

test('buildDirectorPlan non-strict mode marks degraded flag while validateDirectorPlan catches broken frames', () => {
  const degraded = buildDirectorPlan({ durationSec: 20, fps: 30, beats: [{ name: 'zero', ratio: 0 }] })
  assert.equal(degraded.validation.degraded, true)
  assert.ok(degraded.validation.failureModes.includes('ZERO_WEIGHT_BEATS'))

  const brokenPlan = {
    rendererContract: { deterministic: false, frames: 300 },
    shots: [
      { id: 'S1', startFrame: 5, endFrameExclusive: 100 },
      { id: 'S2', startFrame: 120, endFrameExclusive: 250 },
    ],
    workSegments: [{ id: 'P01', editorialCut: true, workOnly: false }],
    audioPlan: { mode: 'undecided' },
  }
  const checked = validateDirectorPlan(brokenPlan)
  assert.equal(checked.ok, false)
  assert.ok(checked.failureModes.includes('FRAME_START_NONZERO'))
  assert.ok(checked.failureModes.includes('FRAME_CONTINUITY_BROKEN'))
  assert.ok(checked.failureModes.includes('FRAME_END_MISMATCH'))
  assert.ok(checked.failureModes.includes('WORK_SEGMENT_CONTRACT_VIOLATION'))
  assert.ok(checked.failureModes.includes('NONDETERMINISTIC_RENDERER_CONTRACT'))
  assert.ok(checked.failureModes.includes('AUDIO_GATE_UNDECIDED'))
})
