// Round 40 consumer boundary audit (GPT RB-40-01..09).
import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import {
  buildExecutionSurfaceManifest, resolveExecutionSurface,
  auditConsumerBoundary, verifyAuditFreshness,
  scanCallerAuthorityFields, validateAuthorityBoundaryInput,
  buildAuthorityContext, verifyClaimContract,
  authorizeConsumerOperation, consumeConsumerCapability,
  evaluateRaceCase, assertConsumerNotAuthority,
} from '../lib/consumer-boundary-audit.js'
import { evidenceGateAction } from '../lib/evidence-gate-tool.js'

const dig = (s) => createHash('sha256').update(s).digest('hex')
const surface = (over = {}) => ({
  executionId: 'tool_a', surfaceType: 'harness_tool',
  handlerDigest: dig('handler-a'), schemaDigest: dig('schema-a'),
  declaredEffects: ['read'], reachableEffects: ['read'],
  boundaryLocation: 'dispatcher', verificationState: 'path_verified',
  inputFields: ['query'], ...over,
})
const authInput = (over = {}) => ({
  operationId: 'op-1', parameterDigest: dig('params'),
  currentEvidenceDigest: dig('evidence'), policyDigest: dig('policy'),
  revocationEpoch: 7, freshRevocation: true,
  capabilityId: 'cap-1', effect: 'publish', lifecycleId: 'lc-1',
  ...over,
})

test('RB01/07 manifest expands multiplexed children, parent inherits union, unknown op refuses, unsealed dynamic incomplete', () => {
  const m = buildExecutionSurfaceManifest({
    dynamicRegistrationSealed: true,
    surfaces: [surface({
      executionId: 'creative_tool_invoke', surfaceType: 'multiplexed_tool',
      declaredEffects: ['read'], reachableEffects: ['read'],
      childOperations: [
        surface({ executionId: 'child_render',
          surfaceType: 'dispatcher_operation',
          declaredEffects: ['production'],
          reachableEffects: ['production'],
          currentTrustGate: true }),
        surface({ executionId: 'child_publish',
          surfaceType: 'dispatcher_operation',
          declaredEffects: ['publish'], reachableEffects: ['publish'],
          currentTrustGate: true }),
      ],
    })],
  })
  assert.equal(m.surfaceCount, 3)
  const parent = m.entries.find(e => e.executionId === 'creative_tool_invoke')
  assert.deepEqual(parent.reachableEffects,
    ['production', 'publish', 'read'])
  assert.equal(resolveExecutionSurface(m, 'nope').ok, false)
  assert.equal(resolveExecutionSurface(m, 'child_render').ok, true)
  const unsealed = buildExecutionSurfaceManifest({ surfaces: [surface()] })
  assert.equal(unsealed.complete, false)
  assert.ok(unsealed.findings.some(
    f => f.code === 'dynamic_registration_unsealed'))
  const dup = buildExecutionSurfaceManifest({
    dynamicRegistrationSealed: true, surfaces: [surface(), surface()] })
  assert.equal(dup.complete, false)
})

test('RB02/03 audit: historical+authority ungated critical, reachable>declared, unverified path incomplete, clean scoped verdict', () => {
  const bad = buildExecutionSurfaceManifest({
    dynamicRegistrationSealed: true,
    surfaces: [surface({
      declaredEffects: ['read'], reachableEffects: ['publish'],
      historicalInputs: ['historicalGrade'], currentTrustGate: false,
      verificationState: 'unverified', boundaryLocation: null,
    })],
  })
  const r = auditConsumerBoundary({ manifest: bad })
  assert.equal(r.verdict, 'findings_critical')
  assert.equal(r.authorizes, false)
  for (const code of ['reachable_effect_exceeds_declared',
    'historical_input_authority_effect_ungated',
    'authority_effect_without_boundary',
    'authority_path_unverified']) {
    assert.ok(r.findings.some(f => f.code === code), code)
  }
  const good = buildExecutionSurfaceManifest({
    dynamicRegistrationSealed: true,
    surfaces: [surface({ declaredEffects: ['publish'],
      reachableEffects: ['publish'], currentTrustGate: true,
      historicalInputs: ['historicalGrade'] })],
  })
  const g = auditConsumerBoundary({ manifest: good,
    policyDigest: dig('policy') })
  assert.equal(g.verdict, 'no_findings_within_manifest')
  assert.equal(g.authorizes, false)
  assert.equal(g.hostAttested, false)
  // RB09 staleness
  assert.equal(verifyAuditFreshness(g,
    { manifestDigest: good.manifestDigest }).ok, true)
  assert.equal(verifyAuditFreshness(g,
    { manifestDigest: dig('changed') }).ok, false)
  assert.equal(verifyAuditFreshness(g,
    { manifestDigest: good.manifestDigest,
      policyDigest: dig('other') }).ok, false)
})

test('RB04 recursive caller authority: nested, arrays, case variants, embedded JSON, strict unknown fields', () => {
  const hits = scanCallerAuthorityFields({
    a: [{ Host_Attested: true }],
    b: JSON.stringify({ nested: { isTrusted: true } }),
    c: 'plain',
  })
  assert.ok(hits.length >= 2)
  assert.equal(validateAuthorityBoundaryInput(
    { authorized: true }, {}).ok, false)
  assert.equal(validateAuthorityBoundaryInput(
    { query: 'x', sneaky: 1 },
    { strictFields: true, allowedFields: ['query'] }).ok, false)
  assert.equal(validateAuthorityBoundaryInput(
    { query: 'x' },
    { strictFields: true, allowedFields: ['query'] }).ok, true)
  const ctx = buildAuthorityContext({ policyDigest: dig('p'),
    revocationEpoch: 3, hostAttested: true })
  assert.equal(ctx.hostAttested, false)
  assert.equal(ctx.source, 'trusted_internal')
})

test('RB03/05/06 capability: conjunction, historical never mints, single-use, revocation/policy recheck at effect, forgery', () => {
  assert.equal(authorizeConsumerOperation(
    authInput({ historicalEvidenceOnly: true })).code,
    'historical_evidence_not_authority')
  const missing = authorizeConsumerOperation(
    authInput({ freshRevocation: false, capabilityId: '' }))
  assert.equal(missing.ok, false)
  assert.ok(missing.missing.includes('freshRevocation'))
  assert.ok(missing.missing.includes('validCapability'))
  const { capability } = authorizeConsumerOperation(authInput())
  const at = { operationId: 'op-1', parameterDigest: dig('params'),
    effect: 'publish', lifecycleId: 'lc-1', revocationEpoch: 7,
    policyDigest: dig('policy') }
  assert.equal(consumeConsumerCapability(
    { ...capability }, at).ok, false) // serialized copy is forged
  assert.equal(consumeConsumerCapability(capability,
    { ...at, revocationEpoch: 8 }).code,
    'revocation_changed_before_effect')
  assert.equal(consumeConsumerCapability(capability, at).ok, true)
  assert.equal(consumeConsumerCapability(capability, at).code,
    'capability_already_consumed')
  const second = authorizeConsumerOperation(authInput()).capability
  assert.equal(consumeConsumerCapability(second,
    { ...at, effect: 'production' }).code,
    'capability_binding_mismatch')
})

test('RB08 claim contracts: strength semantic, historical cannot assert current, host_attested unavailable', () => {
  const base = { subject: 'prod-1', temporalScope: 'historical',
    evidenceClass: 'historical_record_integrity',
    verificationMethod: 'independent_rebuild',
    authorityClass: 'non_authoritative',
    claimClass: 'historical_record_integrity',
    parentEvidenceRefs: [dig('e')] }
  assert.equal(verifyClaimContract(base).ok, true)
  assert.equal(verifyClaimContract({ ...base,
    claimClass: 'current_authorization' }).code,
    'claim_strength_exceeds_evidence')
  assert.equal(verifyClaimContract({ ...base,
    evidenceClass: 'current_authorization',
    claimClass: 'current_qualification' }).code,
    'historical_claim_asserts_current')
  assert.equal(verifyClaimContract({ ...base,
    authorityClass: 'host_attested' }).ok, false)
  assert.equal(verifyClaimContract({}).ok, false)
})

test('RB06 race matrix required outcomes incl commit-first ordering', () => {
  assert.equal(evaluateRaceCase({ operation: 'publication',
    observedOutcome: 'refuse' }).ok, true)
  assert.equal(evaluateRaceCase({ operation: 'publication',
    observedOutcome: 'permit' }).ok, false)
  assert.equal(evaluateRaceCase({
    operation: 'evidence_export_historical',
    observedOutcome: 'permit_non_authoritative_only' }).ok, true)
  assert.equal(evaluateRaceCase({ operation: 'commit_then_revocation',
    observedOutcome: 'history_unchanged_later_operations_bound' }).ok,
    true)
  assert.equal(evaluateRaceCase({ operation: 'nope' }).ok, false)
})

test('tool layer: ops wired, derived assertions rejected, capability receipt only', () => {
  const m = evidenceGateAction({ operation: 'consumer_manifest_build',
    consumerInput: { dynamicRegistrationSealed: true,
      surfaces: [surface()] } })
  assert.equal(m.surfaceCount, 1)
  const a = evidenceGateAction({ operation: 'consumer_audit',
    consumerInput: { manifest: m } })
  assert.equal(a.authorizes, false)
  const auth = evidenceGateAction({ operation: 'consumer_authorize',
    consumerInput: authInput() })
  assert.equal(auth.ok, true)
  assert.equal(auth.capability, undefined)
  assert.ok(auth.receipt.capabilityDigest)
  assert.equal(evidenceGateAction({ operation: 'consumer_audit',
    auditVerdict: 'pass', consumerInput: {} }).code,
    'evidence_caller_supplied_derived_rejected')
  assert.equal(assertConsumerNotAuthority(
    { authorizes: true }).ok, false)
  assert.equal(evidenceGateAction(
    { operation: 'consumer_race_matrix' }).matrix.length, 9)
})
