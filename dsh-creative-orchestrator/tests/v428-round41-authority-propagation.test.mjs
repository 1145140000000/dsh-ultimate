// Round 41 authority propagation (GPT RB-41-01..10).
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import {
  createRootAuthority, delegateAuthority, verifyAttenuation,
  allocateChildBudgets, serializeAuthorityClaim, remintAuthority,
  evaluateEffectBoundary, transitionConsumption, assessIsolationCell,
  propagateRevocation, assertPropagationNotAuthority,
} from '../lib/authority-propagation.js'
import { verifyPropagationChainIndependently }
  from '../lib/authority-propagation-verifier.js'
import { evidenceGateAction } from '../lib/evidence-gate-tool.js'

const dig = (s) => createHash('sha256').update(s).digest('hex')
const root = () => createRootAuthority({
  originOperationId: 'op-root', operationId: 'op-root',
  scope: ['project-A', 'project-B'], effects: ['render', 'publish'],
  expiresAt: 1000, budget: 2, evidenceDigest: dig('ev'),
  policyDigest: dig('pol'), revocationEpoch: 3 }).state
const contract = (id, scope, effects) =>
  ({ operationId: id, purpose: 'work', scope, effects })
const child = (parent, over = {}) => delegateAuthority({
  parent, childOperationId: 'op-child',
  requestedScope: ['project-A'], requestedEffects: ['render'],
  expiresAt: 900, budget: 1,
  childContract: contract('op-child', ['project-A'], ['render']),
  ...over })

test('RB02 monotonic delegation: intersection not union, empty denies, amplification denies', () => {
  const r = root()
  const c = child(r, { requestedScope: ['project-B', 'project-C'],
    childContract: contract('op-child', ['project-B'], ['render']) })
  assert.equal(c.ok, true)
  assert.deepEqual(c.state.scope, ['project-B'])
  assert.equal(child(r, { requestedScope: ['project-C'] }).code,
    'propagation_empty_intersection_denied')
  assert.equal(child(r, { expiresAt: 1001 }).code,
    'propagation_expiry_amplification_denied')
  assert.equal(child(r, { budget: 3 }).code,
    'propagation_budget_amplification_denied')
  assert.equal(verifyAttenuation(r, c.state).ok, true)
  const forged = { ...c.state, effects: ['publish', 'render'] }
  assert.equal(verifyAttenuation(r, forged).ok, false)
})

test('RB03 diamond double-spend: child budgets sum bounded by parent', () => {
  const r = root()
  const a = child(r).state
  const b = child(r, { childOperationId: 'op-child2',
    childContract: contract('op-child2', ['project-A'], ['render']) }).state
  assert.equal(allocateChildBudgets({ parent: r, children: [a, b] }).ok, true)
  const c = child(r, { childOperationId: 'op-child3',
    childContract: contract('op-child3', ['project-A'], ['render']) }).state
  assert.equal(allocateChildBudgets({ parent: r, children: [a, b, c] }).code,
    'propagation_budget_double_spend_denied')
  assert.equal(allocateChildBudgets({ parent: r, children: [a, a] }).code,
    'propagation_budget_duplicate_child')
})

test('RB04/09 serialized claim is not authority; remint attenuates vs immediate predecessor', () => {
  const r = root(); const c = child(r).state
  const claim = serializeAuthorityClaim(c).claim
  assert.equal('authorized' in claim, false)
  const base = { claim, predecessor: c, childOperationId: 'op-worker',
    requestedScope: ['project-A'], requestedEffects: ['render'],
    expiresAt: 800, budget: 1,
    childContract: contract('op-worker', ['project-A'], ['render']),
    freshEvidenceDigest: dig('ev2'), policyDigest: dig('pol'),
    currentRevocationEpoch: 3 }
  assert.equal(remintAuthority(base).ok, true)
  // attenuation bypass: ask publish back after crossing boundary
  const bypass = remintAuthority({ ...base,
    requestedEffects: ['publish'],
    childContract: contract('op-worker', ['project-A'], ['publish']) })
  assert.equal(bypass.ok, false)
  // ancestor reference cannot escape restrictive descendant
  assert.equal(remintAuthority({ ...base, predecessor: r }).code,
    'propagation_remint_predecessor_mismatch')
  assert.equal(remintAuthority({ ...base,
    claim: { ...claim, authorized: true } }).code,
    'propagation_serialized_authority_rejected')
  assert.equal(remintAuthority({ ...base,
    currentRevocationEpoch: 4 }).code,
    'propagation_remint_revocation_epoch_stale')
})

test('RB08 confused deputy: parent authority cannot exceed child contract', () => {
  const r = root()
  const r2 = delegateAuthority({ parent: r, childOperationId: 'op-preview',
    requestedScope: ['project-A'], requestedEffects: ['publish'],
    expiresAt: 900, budget: 1,
    childContract: contract('op-preview', ['project-A'], ['render']) })
  assert.equal(r2.code, 'propagation_confused_deputy_denied')
  assert.equal(delegateAuthority({ parent: r,
    childOperationId: 'op-x', requestedScope: ['project-A'],
    requestedEffects: ['render'], expiresAt: 900, budget: 1 }).code,
    'propagation_child_contract_missing')
})

test('RB06 revocation at effect boundary; RB07 crash states fail closed', () => {
  const r = root(); const c = child(r).state
  const ok = evaluateEffectBoundary({ authority: c, effect: 'render',
    resource: 'project-A', revokedDigests: [], currentRevocationEpoch: 3,
    consumptionState: 'ISSUED' })
  assert.equal(ok.ok, true); assert.equal(ok.authorizes, false)
  assert.equal(evaluateEffectBoundary({ authority: c, effect: 'render',
    resource: 'project-A', revokedDigests: [r.authorityDigest],
    currentRevocationEpoch: 3 }).code,
    'propagation_revoked_before_effect_denied')
  assert.equal(evaluateEffectBoundary({ authority: c, effect: 'render',
    resource: 'project-A', revokedDigests: [r.authorityDigest],
    currentRevocationEpoch: 3, effectCommitted: true }).disposition,
    'effect_stands_future_authority_invalidated_reconciliation_required')
  assert.equal(evaluateEffectBoundary({ authority: c, effect: 'publish',
    resource: 'project-A', revokedDigests: [],
    currentRevocationEpoch: 3 }).code,
    'propagation_effect_outside_authority')
  assert.equal(transitionConsumption({ state: 'EFFECT_STARTED',
    event: 'crash' }).state, 'INDETERMINATE')
  const ind = transitionConsumption({ state: 'INDETERMINATE',
    event: 'reserve' })
  assert.equal(ind.ok, false); assert.equal(ind.permanentlyUnusable, true)
  const prop = propagateRevocation({ states: [r, c],
    revokedDigests: [r.authorityDigest] })
  assert.deepEqual(prop.invalidated.sort(), ['op-child', 'op-root'])
})

test('RB05 isolation: identity binding is not isolation, unproven when unconstrained', () => {
  const bare = assessIsolationCell({ operationId: 'op-1',
    effectClass: 'publish', resourceDigest: dig('res'), controls: {} })
  assert.equal(bare.logicalIsolation, true)
  assert.equal(bare.enforcedIsolation, false)
  assert.equal(bare.isolationClaim, 'unproven')
  assert.equal(bare.attested, false)
  const full = Object.fromEntries(['filesystemAllowlist', 'envProjection',
    'cwdControlled', 'subprocessPolicy', 'privateTmp',
    'cachePartitioned', 'egressControlled', 'stagedOutputVerified']
    .map((k) => [k, true]))
  const cell = assessIsolationCell({ operationId: 'op-1',
    effectClass: 'publish', resourceDigest: dig('res'), controls: full,
    observedAccessDigest: dig('obs') })
  assert.equal(cell.isolationClaim, 'enforced_and_observed')
  assert.equal(cell.hostAttested, false)
})

test('RB01/10 independent verifier, tool ops, no authority claims', () => {
  const r = root(); const c = child(r).state
  const w = remintAuthority({ claim: serializeAuthorityClaim(c).claim,
    predecessor: c, childOperationId: 'op-worker',
    requestedScope: ['project-A'], requestedEffects: ['render'],
    expiresAt: 800, budget: 1,
    childContract: contract('op-worker', ['project-A'], ['render']),
    freshEvidenceDigest: dig('ev2'), policyDigest: dig('pol'),
    currentRevocationEpoch: 3 }).state
  const v = verifyPropagationChainIndependently({ states: [r, c, w] })
  assert.equal(v.ok, true, JSON.stringify(v.findings))
  assert.equal(v.isolationEnforcementProven, false)
  const tampered = verifyPropagationChainIndependently({
    states: [r, { ...c, budget: 99 }, w] })
  assert.equal(tampered.ok, false)
  const src = readFileSync(new URL(
    '../lib/authority-propagation-verifier.js', import.meta.url), 'utf8')
  assert.equal(src.includes("from './authority-propagation.js'"), false)
  assert.equal(assertPropagationNotAuthority({ authorized: true }).ok, false)
  assert.equal(evidenceGateAction({ operation: 'propagation_authority_check',
    propagationInput: {} }).ok, true)
  assert.equal(evidenceGateAction({ operation: 'propagation_chain_verify',
    propagationInput: { states: [r, c, w] } }).ok, true)
  assert.equal(evidenceGateAction({ operation: 'propagation_root',
    propagationInput: {}, authorized: true }).code,
    'evidence_caller_supplied_derived_rejected')
})
