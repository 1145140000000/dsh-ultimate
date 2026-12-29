import test from 'node:test'
import assert from 'node:assert/strict'
import { classifyTool, buildToolTaxonomy, exposurePlan, createToolAccessGate } from '../lib/tool-taxonomy.js'
import { ANIMATION_PRINCIPLES_12, RULE_OF_SIX, defaultThinkingFlow, createThinkingGate, hashThinkingInputs } from '../lib/thinking-flow.js'
import { analyzeMusicEmotion, segmentEmotion } from '../lib/music-emotion.js'

const TOOLS = [
  { name: 'text_animation', description: 'animation' },
  { name: 'kazumi_search', description: 'anime search' },
  { name: 'colab_render', description: 'remote render' },
  { name: 'mystery_tool', description: '???' },
]
test('v385 unmatched tools are denied, never resident or exposed', () => {
  assert.equal(classifyTool({ name: 'mystery_tool' }).system, 'disabled')
  const tax = buildToolTaxonomy(TOOLS)
  assert.deepEqual(tax.denied, ['mystery_tool'])
  assert.ok(!exposurePlan(tax, { activeGroups: ['parse', 'external', 'disabled'] }).visible.includes('mystery_tool'))
  const gate = createToolAccessGate(TOOLS)
  assert.equal(gate.authorize('s1', 'mystery_tool').ok, false)
  assert.equal(gate.authorize('s1', 'nonexistent').code, 'unknown-tool')
})
test('v385 lazy dispatch needs activation; alias cannot bypass; expiry denies', () => {
  let t = 1000
  const gate = createToolAccessGate(TOOLS, { now: () => t })
  assert.equal(gate.authorize('s1', 'kazumi-search').code, 'activation-required')
  const act = gate.activate('s1', 'parse', { actor: 'planner', reason: 'anime lookup', ttlMs: 5000 })
  assert.equal(act.ok, true)
  assert.equal(gate.authorize('s1', 'kazumi-search').ok, true)
  assert.equal(gate.authorize('s2', 'kazumi_search').ok, false)
  t += 6000
  assert.equal(gate.authorize('s1', 'kazumi_search', { activationId: act.activation.activationId }).code, 'stale-activation')
  assert.ok(gate.audit.some(e => e.action === 'dispatch_denied'))
  assert.ok(gate.audit.every(e => !('args' in e)))
})
test('v385 activation budget overflow rejects atomically, no partial exposure', () => {
  const gate = createToolAccessGate(TOOLS, { budgetTokens: 96, tokensPerTool: 48 })
  const r = gate.activate('s1', 'external', {})
  assert.equal(r.ok, true) // resident 1 + external 1 = 96 exactly
  const r2 = gate.activate('s1', 'parse', {})
  assert.equal(r2.ok, false)
  assert.equal(r2.code, 'budget-overflow')
  assert.ok(!gate.listVisible('s1').visible.includes('kazumi_search'))
})

const full = {
  references: ['ref'], musicEmotion: 'warm->euphoric', storyboard: ['s1'],
  principles: ANIMATION_PRINCIPLES_12, ruleOfSix: RULE_OF_SIX,
  plainSlideRatio: 0.1, reusedPresets: ['kinetic-text'],
}
test('v385 thinking gate: incomplete blocks, disabled never implicitly approves', () => {
  const g = createThinkingGate({})
  g.submitPlan({}, { storyboard: 'a' })
  assert.equal(g.approve().ok, false)
  assert.equal(g.authorizeRender('job1').ok, false)
  const off = createThinkingGate({ flow: { ...defaultThinkingFlow(), enabled: false } })
  off.submitPlan({}, {})
  assert.equal(off.approve().code, 'disabled-no-implicit-approval')
})
test('v385 thinking gate: approve, hash-bound render, stale on input change, waiver rules', () => {
  let t = 1000
  const g = createThinkingGate({ now: () => t })
  const sub = g.submitPlan(full, { storyboard: 'v1', music: 'm1' })
  assert.equal(g.approve().ok, true)
  assert.equal(g.updateInputs({ storyboard: 'v2', music: 'm1' }).stale, true)
  assert.equal(g.authorizeRender('job1').ok, false)
  const g2 = createThinkingGate({ now: () => t })
  const sub2 = g2.submitPlan({}, { storyboard: 'v1' })
  assert.equal(g2.approve({ waiver: { actor: 'planner', reason: 'x', planHash: sub2.planHash, expiresAt: t + 1000 } }).ok, false)
  assert.equal(g2.approve({ waiver: { actor: 'user', reason: 'deadline', planHash: sub2.planHash, expiresAt: t + 1000 } }).ok, true)
  t += 2000
  assert.equal(g2.authorizeRender('job2').code, 'waiver-expired')
  const g3 = createThinkingGate({})
  g3.submitPlan(full, { storyboard: 'v1' })
  g3.approve()
  assert.equal(g3.authorizeRender('job3', { storyboard: 'v1' }).ok, true)
  assert.equal(g3.finishRender(true).state, 'completed')
  assert.notEqual(hashThinkingInputs({ a: 1, b: 2 }), hashThinkingInputs({ a: 1, b: 3 }))
  assert.equal(hashThinkingInputs({ b: 2, a: 1 }), hashThinkingInputs({ a: 1, b: 2 }))
})

test('v385 music evidence: no silent imputation, coverage and provenance', () => {
  const seg = segmentEmotion({ startSec: 0, endSec: 10, energy: 0.9, source: 'librosa' })
  assert.equal(seg.features.density.value, null)
  assert.deepEqual(seg.imputedFields, [])
  assert.equal(seg.featureCoverage, 0.333)
  assert.equal(seg.status, 'partially_evaluated')
  assert.equal(seg.features.energy.source, 'librosa')
  assert.equal(seg.confidence, null)
  assert.equal(seg.arousalScoreType, 'heuristic')
})
test('v385 music evidence: timing errors, partial arc, cue snap safety', () => {
  const bad = analyzeMusicEmotion([
    { startSec: 10, endSec: 5, energy: 0.5, density: 0.5, bpm: 120 },
    { startSec: 0, endSec: 10, energy: 0.5, density: 0.5, bpm: 120 },
  ])
  assert.equal(bad.arc[0].label, 'not_evaluated')
  const partial = analyzeMusicEmotion([
    { startSec: 0, endSec: 10, energy: 0.1 },
    { startSec: 10, endSec: 20, energy: 0.95 },
  ])
  assert.equal(partial.status, 'partially_evaluated')
  assert.equal(partial.transitions.length, 1)
  assert.equal(partial.transitions[0].automaticSnapAllowed, false)
  assert.equal(partial.transitions[0].manualReviewRequired, true)
  assert.equal(partial.transitions[0].evidenceRefs.length, 2)
  const fullArc = analyzeMusicEmotion([
    { startSec: 0, endSec: 10, bpm: 80, energy: 0.2, density: 0.2 },
    { startSec: 10, endSec: 20, bpm: 150, energy: 0.95, density: 0.9 },
  ])
  assert.equal(fullArc.status, 'evaluated')
  assert.equal(fullArc.transitions[0].automaticSnapAllowed, false) // coverage is not confidence
})
