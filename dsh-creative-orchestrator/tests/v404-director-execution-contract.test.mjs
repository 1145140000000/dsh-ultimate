import test from 'node:test'
import assert from 'node:assert/strict'
import { buildDirectorPlan } from '../lib/director.js'
import {
  compileEffectiveDirectorPlan, verifyDirectorRealization,
  isRealizationEvidenceCurrent, SEMANTIC_REGISTRY,
} from '../lib/director-execution-contract.js'

const ALL_CAPS = { version: 'test-renderer-1', semantics: Object.keys(SEMANTIC_REGISTRY) }

function basePlan() {
  return buildDirectorPlan({
    topic: '宜宾城市宣传', durationSec: 30, fps: 30,
    audioPlan: { mode: 'music', source: 'bgm.mp3' },
  })
}

/** Minimal honest renderer fixture: emits per-shot sections from the plan. */
function renderHtml(plan) {
  return plan.shots.map(shot => `
<section data-shot-id="${shot.id}" data-transition="${shot.transition}"
  data-mode="${shot.visualGrammar.mode}" data-layout-zone="${shot.infoHierarchy.layoutZone}">
  <style>@keyframes move-${shot.id}{from{transform:scale(1)}to{transform:scale(1.2)}}</style>
  <div style="animation:move-${shot.id} 2s ease"></div>
</section>`).join('\n')
}

test('R18-1 override red-line bypass rejected on effective plan', () => {
  const out = compileEffectiveDirectorPlan({
    plan: basePlan(), rendererCapabilities: ALL_CAPS,
    overrideLayers: [{ rendererContract: { deterministic: false } }],
  })
  assert.equal(out.status, 'rejected')
  assert.ok(out.diagnostics.some(d => d.code === 'HARD_NONDETERMINISTIC_RENDERER'))
})

test('R18-2 late-merge bypass in last layer still rejected', () => {
  const out = compileEffectiveDirectorPlan({
    plan: basePlan(), rendererCapabilities: ALL_CAPS,
    overrideLayers: [
      { title: 'ok' },
      { audioPlan: { mode: 'undecided' } },
    ],
  })
  assert.equal(out.status, 'rejected')
  assert.ok(out.diagnostics.some(d => d.code === 'HARD_AUDIO_GATE_UNDECIDED'))
})

test('R18-3 unsupported required semantic rejected before render', () => {
  const plan = basePlan()
  plan.shots[0].parameters = { morphScale: 1.4 }
  const caps = { version: 'r1', semantics: Object.keys(SEMANTIC_REGISTRY).filter(s => s !== 'beat.morphScale') }
  const out = compileEffectiveDirectorPlan({ plan, rendererCapabilities: caps })
  assert.equal(out.status, 'rejected')
  assert.ok(out.diagnostics.some(d => d.code === 'REQUIRED_SEMANTIC_UNSUPPORTED' && d.semanticId === 'beat.morphScale'))
})

test('R18-4 optional unsupported semantic omitted explicitly, not silently', () => {
  const plan = basePlan()
  plan.shots[0].parameters = { morphScale: 1.4, morphScaleRequired: false }
  const caps = { version: 'r1', semantics: Object.keys(SEMANTIC_REGISTRY).filter(s => s !== 'beat.morphScale') }
  const out = compileEffectiveDirectorPlan({ plan, rendererCapabilities: caps })
  assert.equal(out.status, 'ready')
  assert.ok(out.diagnostics.some(d => d.code === 'OPTIONAL_SEMANTIC_OMITTED'))
  assert.equal(out.contract.omittedSemantics.length, 1)
})

test('R18-5 renderer theater: claimedSemantics is not evidence', () => {
  const compiled = compileEffectiveDirectorPlan({ plan: basePlan(), rendererCapabilities: ALL_CAPS })
  assert.equal(compiled.status, 'ready')
  const verdict = verifyDirectorRealization({
    contract: compiled.contract,
    artifactHtml: '<div class="shot">Static frame</div>',
    claimedSemantics: compiled.contract.requiredSemantics.map(s => s.semanticId),
  })
  assert.equal(verdict.status, 'realization_failed')
  assert.equal(verdict.semanticRealizationRate, 0)
  assert.ok(verdict.diagnostics.some(d => d.code === 'CLAIMED_SEMANTICS_IGNORED_AS_EVIDENCE'))
})

test('R18-6 temporal theater: identical samples mark motion unrealized', () => {
  const compiled = compileEffectiveDirectorPlan({ plan: basePlan(), rendererCapabilities: ALL_CAPS })
  const html = renderHtml(compiled.effectivePlan)
  const shotId = compiled.effectivePlan.shots[0].id
  const verdict = verifyDirectorRealization({
    contract: compiled.contract, artifactHtml: html,
    samples: [
      { shotId, t: 0, property: 'scale', value: 1 },
      { shotId, t: 1, property: 'scale', value: 1 },
    ],
  })
  assert.equal(verdict.status, 'realization_failed')
  assert.ok(verdict.missingSemantics.some(m => m.shotId === shotId && m.reason === 'temporal-samples-identical'))
})

test('R18-7 cross-shot confusion: evidence cannot migrate between shots', () => {
  const compiled = compileEffectiveDirectorPlan({ plan: basePlan(), rendererCapabilities: ALL_CAPS })
  const shots = compiled.effectivePlan.shots
  assert.ok(shots.length >= 2)
  // Only first shot rendered; second shot requirements must stay missing.
  const html = renderHtml({ shots: [shots[0]] })
  const verdict = verifyDirectorRealization({ contract: compiled.contract, artifactHtml: html })
  assert.equal(verdict.status, 'realization_failed')
  assert.ok(verdict.missingSemantics.every(m => m.shotId !== shots[0].id))
  assert.ok(verdict.missingSemantics.some(m => m.shotId === shots[1].id))
})

test('R18-8 determinism + artifact binding: mutation invalidates evidence', () => {
  const a = compileEffectiveDirectorPlan({ plan: basePlan(), rendererCapabilities: ALL_CAPS })
  const b = compileEffectiveDirectorPlan({ plan: basePlan(), rendererCapabilities: ALL_CAPS })
  assert.equal(a.contract.planHash, b.contract.planHash)
  const html = renderHtml(a.effectivePlan)
  const verdict = verifyDirectorRealization({ contract: a.contract, artifactHtml: html })
  assert.equal(verdict.status, 'verified')
  assert.equal(verdict.semanticRealizationRate, 1)
  assert.equal(isRealizationEvidenceCurrent(verdict, html), true)
  assert.equal(isRealizationEvidenceCurrent(verdict, html.replace('scale(1.2)', 'scale(1)')), false)
})

test('R18-9 decisive experiment: real plan artifact passes, corrupted fails', () => {
  const compiled = compileEffectiveDirectorPlan({ plan: basePlan(), rendererCapabilities: ALL_CAPS })
  assert.equal(compiled.status, 'ready')
  const html = renderHtml(compiled.effectivePlan)
  assert.equal(verifyDirectorRealization({ contract: compiled.contract, artifactHtml: html }).status, 'verified')
  const first = compiled.effectivePlan.shots[0]
  const corrupted = html.replace(`data-transition="${first.transition}"`, 'data-transition="none"')
  const verdict = verifyDirectorRealization({ contract: compiled.contract, artifactHtml: corrupted })
  assert.equal(verdict.status, 'realization_failed')
  assert.ok(verdict.missingSemantics.some(m => m.shotId === first.id && m.semanticId === 'shot.transition'))
})

test('R18-10 uninspectable artifact is not_evaluated, never verified', () => {
  const compiled = compileEffectiveDirectorPlan({ plan: basePlan(), rendererCapabilities: ALL_CAPS })
  const verdict = verifyDirectorRealization({ contract: compiled.contract, artifactHtml: null })
  assert.equal(verdict.status, 'not_evaluated')
  assert.equal(verdict.semanticRealizationRate, null)
})

test('R18-11 unknown transition and function overrides rejected', () => {
  const plan = basePlan()
  plan.shots[0].transition = 'invented-transition'
  assert.equal(compileEffectiveDirectorPlan({ plan, rendererCapabilities: ALL_CAPS }).status, 'rejected')
  const out = compileEffectiveDirectorPlan({
    plan: basePlan(), rendererCapabilities: ALL_CAPS,
    overrideLayers: [{ title: () => 'x' }],
  })
  assert.equal(out.status, 'rejected')
})
