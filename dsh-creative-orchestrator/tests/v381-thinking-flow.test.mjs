import test from 'node:test'
import assert from 'node:assert/strict'
import { ANIMATION_PRINCIPLES_12, RULE_OF_SIX, defaultThinkingFlow, validateThinkingPlan } from '../lib/thinking-flow.js'

const full = {
  references: ['ref'], musicEmotion: 'warm->euphoric', storyboard: ['s1'],
  principles: ANIMATION_PRINCIPLES_12, ruleOfSix: RULE_OF_SIX,
  plainSlideRatio: 0.1, reusedPresets: ['kinetic-text'],
}
test('v81 complete plan passes, empty plan names every missing item', () => {
  assert.equal(validateThinkingPlan(full).ok, true)
  const bad = validateThinkingPlan({})
  assert.equal(bad.ok, false)
  assert.ok(bad.missing.some(m => m.includes('references')))
  assert.ok(bad.missing.some(m => m.includes('animationPrinciples')))
  assert.ok(bad.missing.some(m => m.includes('reusePresetsFirst')))
})
test('v81 anti-PPT and external-tool gates; toggle off is explicit', () => {
  assert.equal(validateThinkingPlan({ ...full, plainSlideRatio: 0.9 }).ok, false)
  assert.equal(validateThinkingPlan({ ...full, needsExternalTool: true }).ok, false)
  assert.equal(validateThinkingPlan({}, { ...defaultThinkingFlow(), enabled: false }).status, 'disabled')
})
