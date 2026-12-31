// Round 41: authority propagation + effect-boundary isolation
// (GPT RB-41-01..10). One continuous authority chain from the
// original operation authorization to the final protected effect.
// This module records delegation relationships and attenuation; it
// is NOT a second capability authority system (RB-41-01): a
// propagation record never authorizes an effect by itself, and a
// capability rejected by the existing consumer-boundary gate stays
// rejected regardless of any propagation record. Pure deterministic
// offline: no fs, no egress, no clock reads (times are inputs).
// Automatic repair / reauthorization / trust upgrade / capability
// restoration remain forbidden; B10 host attestation is not
// simulated (hostAttested is always false here).
import { createHash } from 'node:crypto'

const HEX64 = /^[0-9a-f]{64}$/
const isStr = (v) => typeof v === 'string' && v.length > 0
const isArr = (v) => Array.isArray(v)
const uniqSorted = (a) => [...new Set(a)].sort()
const subset = (a, b) => a.every((x) => b.includes(x))
const intersect = (a, b) => uniqSorted(a.filter((x) => b.includes(x)))

function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  return '{' + Object.keys(v).sort()
    .map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
}
const digestOf = (domain, v) => createHash('sha256')
  .update(domain + '\0' + canon(v)).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })

function stateDigest(s) {
  const { authorityDigest, ...rest } = s
  return digestOf('dsh.authority-state/1', rest)
}
function seal(s) { return { ...s, authorityDigest: stateDigest(s) } }
function validState(s) {
  return s && typeof s === 'object' && isStr(s.originOperationId) &&
    isStr(s.operationId) && isArr(s.scope) && isArr(s.effects) &&
    Number.isFinite(s.expiresAt) && Number.isInteger(s.budget) &&
    s.budget >= 0 && isArr(s.lineage) && HEX64.test(s.authorityDigest || '') &&
    stateDigest(s) === s.authorityDigest
}

// RB-41-02: authority state A=(O,S,E,T,C,L). Root issuance is a
// record of the existing authorization, not a new mint.
export function createRootAuthority(input = {}) {
  const { originOperationId, operationId, scope, effects, expiresAt,
    budget, evidenceDigest, policyDigest, revocationEpoch } = input
  if (!isStr(originOperationId) || !isStr(operationId) ||
      !isArr(scope) || !scope.length || !scope.every(isStr) ||
      !isArr(effects) || !effects.length || !effects.every(isStr) ||
      !Number.isFinite(expiresAt) || !Number.isInteger(budget) ||
      budget < 1 || !HEX64.test(evidenceDigest || '') ||
      !HEX64.test(policyDigest || '') ||
      !Number.isInteger(revocationEpoch) || revocationEpoch < 0) {
    return fail('propagation_root_input_invalid')
  }
  if ('authorized' in input || 'hostAttested' in input) {
    return fail('propagation_caller_authority_rejected')
  }
  const s = seal({
    schema: 'authority-state/1', originOperationId, operationId,
    scope: uniqSorted(scope), effects: uniqSorted(effects), expiresAt,
    budget, consumptionSemantics: 'single_use_budget',
    evidenceDigest, policyDigest, revocationEpoch,
    parentDigest: null, lineage: [], depth: 0,
    authorizes: false, hostAttested: false,
    note: 'delegation record only; effect authorization remains with the existing capability gate',
  })
  return { ok: true, state: s }
}

// RB-41-02 monotonic delegation + RB-41-08 confused-deputy guard:
// child effect must be within BOTH delegated authority and the
// child's own declared contract. Scope is intersection, never union;
// empty intersection denies, never falls back to parent.
export function delegateAuthority(input = {}) {
  const { parent, childOperationId, requestedScope, requestedEffects,
    expiresAt, budget, childContract } = input
  if (!validState(parent)) return fail('propagation_parent_invalid')
  if (!isStr(childOperationId) || childOperationId === parent.operationId ||
      !isArr(requestedScope) || !isArr(requestedEffects) ||
      !Number.isFinite(expiresAt) || !Number.isInteger(budget) || budget < 1) {
    return fail('propagation_delegate_input_invalid')
  }
  if (!childContract || childContract.operationId !== childOperationId ||
      !isArr(childContract.scope) || !isArr(childContract.effects) ||
      !isStr(childContract.purpose)) {
    return fail('propagation_child_contract_missing',
      { reason: 'parent authorization is necessary but not sufficient (RB-41-08)' })
  }
  const scope = intersect(parent.scope, requestedScope)
  const effects = intersect(parent.effects, requestedEffects)
  if (!scope.length || !effects.length) {
    return fail('propagation_empty_intersection_denied',
      { scope, effects })
  }
  if (!subset(effects, childContract.effects) ||
      !subset(scope, childContract.scope)) {
    return fail('propagation_confused_deputy_denied',
      { reason: 'effect exceeds child operation contract' })
  }
  if (expiresAt > parent.expiresAt) {
    return fail('propagation_expiry_amplification_denied')
  }
  if (budget > parent.budget) {
    return fail('propagation_budget_amplification_denied')
  }
  const s = seal({
    schema: 'authority-state/1',
    originOperationId: parent.originOperationId,
    operationId: childOperationId, scope, effects,
    expiresAt, budget, consumptionSemantics: parent.consumptionSemantics,
    evidenceDigest: parent.evidenceDigest,
    policyDigest: parent.policyDigest,
    revocationEpoch: parent.revocationEpoch,
    parentDigest: parent.authorityDigest,
    lineage: [...parent.lineage, parent.authorityDigest],
    depth: parent.depth + 1, authorizes: false, hostAttested: false,
    note: 'delegation record only; effect authorization remains with the existing capability gate',
  })
  return { ok: true, state: s }
}

export function verifyAttenuation(parent, child) {
  const violations = []
  if (!validState(parent) || !validState(child)) {
    return { ok: false, code: 'propagation_state_invalid', violations: ['invalid_state'] }
  }
  if (child.originOperationId !== parent.originOperationId) violations.push('origin_changed')
  if (!subset(child.scope, parent.scope)) violations.push('scope_amplified')
  if (!subset(child.effects, parent.effects)) violations.push('effects_amplified')
  if (child.expiresAt > parent.expiresAt) violations.push('expiry_extended')
  if (child.budget > parent.budget) violations.push('budget_increased')
  if (child.consumptionSemantics !== parent.consumptionSemantics) violations.push('consumption_semantics_changed')
  if (child.parentDigest !== parent.authorityDigest) violations.push('parent_link_mismatch')
  const expectedLineage = [...parent.lineage, parent.authorityDigest]
  if (canon(child.lineage) !== canon(expectedLineage)) violations.push('lineage_ancestor_removed_or_altered')
  return { ok: violations.length === 0, violations,
    code: violations.length ? 'propagation_attenuation_violated' : undefined }
}

// RB-41-03: diamond / double-spend. Single-use budget is never
// delegated as independent copies; sum of child budgets must not
// exceed the parent budget. Consumption itself stays with the
// existing atomic durable capability mechanism.
export function allocateChildBudgets(input = {}) {
  const { parent, children } = input
  if (!validState(parent) || !isArr(children) || !children.length) {
    return fail('propagation_budget_input_invalid')
  }
  let total = 0
  const seen = new Set()
  for (const c of children) {
    if (!validState(c) || c.parentDigest !== parent.authorityDigest) {
      return fail('propagation_budget_child_not_descendant')
    }
    if (seen.has(c.authorityDigest)) {
      return fail('propagation_budget_duplicate_child')
    }
    seen.add(c.authorityDigest)
    total += c.budget
  }
  if (total > parent.budget) {
    return fail('propagation_budget_double_spend_denied',
      { total, parentBudget: parent.budget })
  }
  return { ok: true, total, parentBudget: parent.budget,
    remaining: parent.budget - total, authorizes: false }
}

// RB-41-04: serialized claim is assertion, not authorization. It
// carries no authorized flag and cannot cross a process boundary
// as live authority.
export function serializeAuthorityClaim(state) {
  if (!validState(state)) return fail('propagation_state_invalid')
  return { ok: true, claim: {
    schema: 'authority-claim/1',
    originOperationId: state.originOperationId,
    operationId: state.operationId,
    predecessorDigest: state.authorityDigest,
    scope: state.scope, effects: state.effects,
    expiresAt: state.expiresAt, budget: state.budget,
    evidenceDigest: state.evidenceDigest,
    policyDigest: state.policyDigest,
    revocationEpoch: state.revocationEpoch,
    lineage: state.lineage,
    claimClass: 'untrusted_assertion_not_authorization',
  } }
}

// RB-41-04 + RB-41-09: re-minting ceremony at the receiving
// boundary. New authority must attenuate against the IMMEDIATE
// predecessor, never merely the original root; ancestor references
// cannot escape a more restrictive descendant. Fresh evidence,
// policy and revocation epoch are required inputs.
export function remintAuthority(input = {}) {
  const { claim, predecessor, childOperationId, requestedScope,
    requestedEffects, expiresAt, budget, childContract,
    freshEvidenceDigest, policyDigest, currentRevocationEpoch } = input
  if (!claim || typeof claim !== 'object') return fail('propagation_claim_missing')
  if ('authorized' in claim || 'hostAttested' in claim ||
      claim.authorized === true) {
    return fail('propagation_serialized_authority_rejected')
  }
  if (!validState(predecessor)) return fail('propagation_predecessor_invalid')
  if (claim.predecessorDigest !== predecessor.authorityDigest) {
    return fail('propagation_remint_predecessor_mismatch',
      { reason: 're-mint must resolve the immediate predecessor (RB-41-09)' })
  }
  if (!HEX64.test(freshEvidenceDigest || '') ||
      !HEX64.test(policyDigest || '') ||
      !Number.isInteger(currentRevocationEpoch)) {
    return fail('propagation_remint_freshness_inputs_missing')
  }
  if (currentRevocationEpoch !== predecessor.revocationEpoch) {
    return fail('propagation_remint_revocation_epoch_stale',
      { claimEpoch: predecessor.revocationEpoch, currentRevocationEpoch })
  }
  if (policyDigest !== predecessor.policyDigest) {
    return fail('propagation_remint_policy_drift_denied')
  }
  const r = delegateAuthority({ parent: predecessor, childOperationId,
    requestedScope, requestedEffects, expiresAt, budget, childContract })
  if (!r.ok) return r
  const s = seal({ ...r.state, evidenceDigest: freshEvidenceDigest,
    authorityDigest: undefined })
  return { ok: true, state: s, decayedAcrossProcess: true,
    note: 're-minted at receiving boundary, attenuated vs immediate predecessor' }
}

// RB-41-06: revocation checked at the actual effect boundary, not
// at serialization. Consumption is the linearization point; if
// revocation wins before effect commit, execution is denied; an
// already-committed effect is not retroactively erased but future
// authority is invalidated and reconciliation is required.
export function evaluateEffectBoundary(input = {}) {
  const { authority, effect, resource, revokedDigests,
    currentRevocationEpoch, consumptionState, effectCommitted } = input
  if (!validState(authority) || !isStr(effect) || !isStr(resource)) {
    return fail('propagation_effect_input_invalid')
  }
  if (!authority.effects.includes(effect) ||
      !authority.scope.includes(resource)) {
    return fail('propagation_effect_outside_authority')
  }
  const revoked = isArr(revokedDigests) ? revokedDigests : []
  const ancestorRevoked = [...authority.lineage, authority.authorityDigest]
    .some((d) => revoked.includes(d))
  const epochStale = Number.isInteger(currentRevocationEpoch) &&
    currentRevocationEpoch !== authority.revocationEpoch
  if (ancestorRevoked || epochStale) {
    if (effectCommitted === true) {
      return { ok: false, code: 'propagation_revoked_after_commit',
        disposition: 'effect_stands_future_authority_invalidated_reconciliation_required' }
    }
    return fail('propagation_revoked_before_effect_denied',
      { ancestorRevoked, epochStale })
  }
  if (consumptionState === 'INDETERMINATE' ||
      consumptionState === 'CONSUMED') {
    return fail('propagation_consumption_unavailable',
      { consumptionState })
  }
  return { ok: true, disposition: 'may_proceed_to_existing_capability_gate',
    authorizes: false,
    note: 'boundary check passed; consumption remains with the existing gate' }
}

// RB-41-07: crash-recovery consumption states. Missing records
// never mean permission to retry; indeterminate is permanently
// unusable; no automatic restoration.
const CONSUMPTION_TRANSITIONS = {
  ISSUED: { reserve: 'CONSUMPTION_RESERVED', deny: 'DENIED' },
  CONSUMPTION_RESERVED: { consume: 'CONSUMED', durable_failure: 'DENIED',
    crash: 'INDETERMINATE' },
  CONSUMED: { effect_started: 'EFFECT_STARTED', crash: 'INDETERMINATE' },
  EFFECT_STARTED: { effect_verified: 'EFFECT_VERIFIED',
    crash: 'INDETERMINATE', uncertain: 'INDETERMINATE' },
  EFFECT_VERIFIED: {}, DENIED: {}, INDETERMINATE: {},
}
export function transitionConsumption(input = {}) {
  const { state, event } = input
  const table = CONSUMPTION_TRANSITIONS[state]
  if (!table) return fail('propagation_consumption_state_unknown', { state })
  const next = table[event]
  if (!next) {
    return fail('propagation_consumption_transition_illegal',
      { state, event,
        permanentlyUnusable: state === 'INDETERMINATE' })
  }
  return { ok: true, state: next,
    permanentlyUnusable: next === 'INDETERMINATE',
    automaticRetryAllowed: false, automaticRestorationAllowed: false }
}

// RB-41-05: isolation cells. Identity binding is not isolation.
// Logical / enforced / observed are distinct; if a boundary cannot
// be constrained or reliably observed, the claim is unproven —
// never an isolation attestation.
const ISOLATION_CONTROLS = ['filesystemAllowlist', 'envProjection',
  'cwdControlled', 'subprocessPolicy', 'privateTmp',
  'cachePartitioned', 'egressControlled', 'stagedOutputVerified']
export function assessIsolationCell(input = {}) {
  const { operationId, effectClass, resourceDigest, controls,
    observedAccessDigest } = input
  if (!isStr(operationId) || !isStr(effectClass) ||
      !HEX64.test(resourceDigest || '')) {
    return fail('propagation_isolation_input_invalid')
  }
  const c = controls && typeof controls === 'object' ? controls : {}
  const missing = ISOLATION_CONTROLS.filter((k) => c[k] !== true)
  const enforced = missing.length === 0
  const observed = HEX64.test(observedAccessDigest || '')
  return { ok: true,
    cell: { operationId, effectClass, resourceDigest },
    logicalIsolation: true,
    enforcedIsolation: enforced,
    observedIsolation: observed,
    missingControls: missing,
    isolationClaim: enforced && observed ? 'enforced_and_observed'
      : enforced ? 'enforced_not_observed'
      : 'unproven',
    attested: false, hostAttested: false,
    note: enforced ? undefined
      : 'unconstrained boundaries present; isolation must not be claimed' }
}

// Revocation propagation bookkeeping (gate at effect is barrier):
// every descendant whose lineage contains a revoked digest is
// invalidated; partition is complete over the input states.
export function propagateRevocation(input = {}) {
  const { states, revokedDigests } = input
  if (!isArr(states) || !isArr(revokedDigests)) {
    return fail('propagation_revocation_input_invalid')
  }
  const invalidated = [], unaffected = [], invalid = []
  for (const s of states) {
    if (!validState(s)) { invalid.push(s?.operationId ?? null); continue }
    const hit = [...s.lineage, s.authorityDigest]
      .some((d) => revokedDigests.includes(d))
    ;(hit ? invalidated : unaffected).push(s.operationId)
  }
  return { ok: invalid.length === 0,
    code: invalid.length ? 'propagation_revocation_invalid_states' : undefined,
    invalidated, unaffected, invalid,
    authorizes: false,
    note: 'propagation is bookkeeping; the effect-boundary gate is the barrier' }
}

export function assertPropagationNotAuthority(input = {}) {
  const claims = ['authorizes', 'authorized', 'hostAttested',
    'capabilityRestored', 'trustUpgraded', 'autoRepaired',
    'autoReauthorized']
  const hits = claims.filter((k) => input[k] === true)
  if (hits.length) {
    return fail('propagation_authority_claim_rejected', { hits })
  }
  return { ok: true, authorizes: false, hostAttested: false,
    note: 'propagation records never authorize, restore, upgrade, repair, or reauthorize' }
}
