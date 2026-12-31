// Round 31 tool layer: creative_evidence_gate operations.
// Evidence envelope + shadow evaluation. Caller-supplied authorization
// booleans, divergence summaries, or host_attested claims are rejected.
import {
  createEvidenceEnvelope, verifyEnvelope, scopeCovers, checkFreshness,
  validateEvidenceForOperation,
} from './evidence-envelope.js'
import {
  createShadowRecord, verifyShadowChain, assessShadowDivergence,
} from './shadow-evaluation.js'
import {
  createRevocationRecord, verifyRevocationChain, createIssuanceRegistration,
  verifyRegistryChain, lineageClosure, revocationImpact, assessProductionTrust,
} from './revocation-lineage.js'
import { validateTrustForCommit } from './trust-gate.js'
import {
  registerPendingOperation, verifyPendingRegistry, migrateLegacyOperation,
} from './pending-operation-registry.js'
import {
  createOperationStateRecord, verifyOperationStateChain,
  assertOperationExecutable,
} from './operation-quarantine.js'
import {
  propagateTrustImpact, resumePropagation,
} from './trust-impact-propagation.js'
import {
  createImpactReport, verifyImpactReport, assertReportCurrent,
} from './impact-report.js'
import {
  createReauthorization, consumeReauthorization,
} from './reauthorization-gate.js'
import {
  recoverOperationStore, planRecovery, snapshotSideEffects,
  diffSideEffects,
} from './operation-lifecycle.js'
import {
  classifyCommitObservation, enumerateCrashPoints,
  MUTATION_INVENTORY, assertMutationFenced,
} from './commit-protocol.js'
import {
  probeDurability, durabilityClaimAllowed,
} from './durability-qualification.js'
import {
  verifyRecoveryIndependently, compareClassifications,
} from './recovery-verifier.js'
import {
  exportProductionEvidence, getRequirementProfile,
  REQUIREMENT_PROFILES, requirementProfileDigest,
} from './portable-evidence-export.js'
import { verifyPortableEvidenceBundle } from './portable-evidence-verifier.js'
import {
  compareDifferential, summarizeTopologyDifferential,
  freezeOracleManifest, verifyOracleManifest,
  MUTATION_TAXONOMY, classifyMutation, assessMutationOutcome,
  evaluateCampaign, transitionQualification, assertScopeIsolation,
  qualificationInvalidation, qualificationAge,
  appendRegistryEventFile, readRegistryFile,
  verifyRegistryChain as verifyQualificationRegistryChain,
  checkResourceContract, verifyArchiveStreaming,
  assertQualificationNotAuthority, buildQualificationReport,
} from './portable-qualification.js'
import {
  HOST_ATTESTATION_INTERFACE, assertAnchorNotAuthority,
  auditAnchorCoverage, checkAnchorClaimWording, checkAnchorConsumer,
  createAnchorManifest, createAnchorSubmission,
  evaluateHistoricalGrade, evaluateHostAttestation,
  verifyAnchorManifest, verifyTimestampProof, verifyTransparencyProof,
  verifyWitnessProof,
} from './external-anchor.js'
import {
  reconstructAnchorHistory, reconcileTrustState,
  verifyReconciliationChain, governingView, assertHistoryNotAuthority,
  evaluateProviderIndependence, evaluateCrossProvider,
  exportHistoricalClaimBundle, verifyHistoricalClaimBundle,
  checkHistoricalClaimWording, validateHostAttestationInterface,
  HOST_ATTESTATION_CONTRACT,
} from './history-audit.js'
import {
  buildExecutionSurfaceManifest, resolveExecutionSurface,
  auditConsumerBoundary, verifyAuditFreshness,
  scanCallerAuthorityFields, validateAuthorityBoundaryInput,
  verifyClaimContract, authorizeConsumerOperation,
  evaluateRaceCase, RACE_MATRIX, assertConsumerNotAuthority,
} from './consumer-boundary-audit.js'
import {
  createRootAuthority, delegateAuthority, verifyAttenuation,
  allocateChildBudgets, serializeAuthorityClaim, remintAuthority,
  evaluateEffectBoundary, transitionConsumption, assessIsolationCell,
  propagateRevocation, assertPropagationNotAuthority,
} from './authority-propagation.js'
import { verifyPropagationChainIndependently }
  from './authority-propagation-verifier.js'
import {
  probeEnforcementCapabilities, checkEnforcementClaim,
  recoverEnforcedExecution, validateOutputContract,
} from './worker-enforcement.js'
import { verifyEnforcedExecution }
  from './worker-enforcement-verifier.js'
import {
  auditKernelDependencies, validateCapabilitySnapshot,
  evaluateMandatoryRefusal, classifyAttackOutcome,
  evaluateBypassCampaign, applyCommitEvent,
  runGeneratedCommitSequences, buildAssuranceReport,
  verifyAssuranceFreshness,
  assertQualificationNotAuthority as assertEnforcementQualificationNotAuthority,
  P0_ATTACK_CATALOG,
} from './enforcement-qualification.js'
import { verifyAssuranceIndependently }
  from './enforcement-qualification-verifier.js'

const DERIVED = ['authorized', 'divergenceSummary', 'promotionStatus',
  'hostAttested', 'authorityClass', 'bindingDigest', 'classification',
  'completenessStatus', 'trustDigest', 'impactSummary',
  'unaffectedOperationIds', 'quarantineReleased', 'reauthorized',
  'isCurrent', 'executable', 'bundleIntegrity', 'evidenceCompleteness',
  'classificationReproduced', 'trustCurrent', 'reportDigest',
  'qualificationState', 'qualified', 'differentialAgreement',
  'mutationDetected', 'scopeKey', 'historicalGrade', 'anchorGrade',
  'authentic', 'isTrusted', 'anchorVerified',
  'completeness', 'divergence', 'reconciliationDigest',
  'independenceClassification', 'timeAgreement', 'bundleDigest',
  'currentQualification', 'reconstructionDigest', 'currentStatus',
  'auditDigest', 'auditVerdict', 'boundaryVerified',
  'consumerClassification', 'manifestDigest', 'effectClass',
  'propagationDigest', 'isolationClaim', 'attenuationVerified',
  'enforcementState', 'capabilityMatrix', 'terminationVerified',
  'commitAllowed', 'sandboxed', 'networkIsolated']

export function evidenceGateAction(a = {}) {
  for (const k of DERIVED) {
    if (k in a) return { ok: false, code: 'evidence_caller_supplied_derived_rejected', field: k }
  }
  switch (a.operation) {
    case 'create_envelope':
      return createEvidenceEnvelope(a.envelopeInput || {})
    case 'verify_envelope':
      return verifyEnvelope(a.envelope, { payload: a.payload })
    case 'scope_covers':
      return scopeCovers(a.evidenceScope, a.operationScope)
    case 'check_freshness':
      return checkFreshness(a.envelope, a.context || {})
    case 'validate_for_operation': {
      const r = validateEvidenceForOperation(a.envelope, a.operationBinding, a.context || {})
      if (!r.ok) return r
      // Binding itself never crosses the tool boundary as a forgeable object;
      // only its digest + evidence identity are reported.
      return { ok: true, bindingDigest: r.binding.bindingDigest,
        evidenceId: r.binding.evidenceId, authorityClass: r.binding.authorityClass,
        note: 'binding validated in-process; digest is a receipt, not a credential' }
    }
    case 'shadow_record':
      return createShadowRecord(a.shadowInput || {}, a.previousRecord || null)
    case 'verify_shadow_chain':
      return verifyShadowChain(a.records || [])
    case 'assess_shadow_divergence':
      return assessShadowDivergence(a.records || [])
    // Round 32: revocation / lineage / trust assessment. Caller
    // classification/completeness/trust assertions rejected above.
    case 'create_revocation':
      return createRevocationRecord(a.revocationInput || {}, a.previousRecord || null)
    case 'verify_revocation_chain':
      return verifyRevocationChain(a.records || [])
    case 'register_issuance':
      return createIssuanceRegistration(a.registrationInput || {}, a.previousRecord || null)
    case 'verify_registry_chain':
      return verifyRegistryChain(a.records || [])
    case 'lineage_closure':
      return lineageClosure(a.records || [], a.rootDigest)
    case 'revocation_impact':
      return revocationImpact(a.records || [], a.revocation || {})
    case 'assess_production_trust':
      return assessProductionTrust(a.assessmentInput || {}, a.previousRecord || null)
    case 'validate_trust_for_commit':
      return validateTrustForCommit(a.trustInput || {})
    // Round 33: pending registry / quarantine / propagation /
    // impact report / re-authorization. No quarantine-release
    // operation exists; reports never authorize.
    case 'register_pending_operation':
      return registerPendingOperation(a.pendingInput || {}, a.records || [])
    case 'verify_pending_registry':
      return verifyPendingRegistry(a.records || [])
    case 'migrate_legacy_operation':
      return migrateLegacyOperation(a.pendingInput || {}, a.records || [])
    case 'operation_state_record':
      return createOperationStateRecord(a.stateInput || {}, {
        previousState: a.previousState || null,
        previousLedgerRecord: a.previousRecord || null,
      })
    case 'verify_operation_state_chain':
      return verifyOperationStateChain(a.records || [])
    case 'assert_operation_executable':
      return assertOperationExecutable({ stateRecord: a.stateRecord || null })
    case 'propagate_trust_impact':
      return propagateTrustImpact(a.propagationInput || {})
    case 'resume_propagation':
      return resumePropagation(a.propagationInput || {})
    case 'create_impact_report':
      return createImpactReport(a.reportInput || {})
    case 'verify_impact_report':
      return verifyImpactReport(a.report)
    case 'assert_report_current':
      return assertReportCurrent(a.report, a.currentHeads || {})
    case 'create_reauthorization':
      return createReauthorization(a.reauthorizationInput || {})
    case 'consume_reauthorization':
      return consumeReauthorization(a.reauthorizationInput || {})
    // Round 34: production lifecycle crash recovery. Recovery
    // classification is derived from durable evidence only; caller
    // classification assertions are rejected above. Recovery never
    // resurrects authority and never claims host_attested.
    case 'lifecycle_recover': {
      const input = a.lifecycleInput || {}
      if (!input.root) return { ok: false, code: 'lifecycle_root_required' }
      return recoverOperationStore(input.root, {
        now: input.now,
        revokedEvidenceDigests: input.revokedEvidenceDigests || [],
      })
    }
    case 'lifecycle_plan_recovery': {
      const input = a.lifecycleInput || {}
      if (!input.root) return { ok: false, code: 'lifecycle_root_required' }
      return planRecovery(input.root, {
        now: input.now,
        revokedEvidenceDigests: input.revokedEvidenceDigests || [],
      })
    }
    case 'side_effect_snapshot': {
      const input = a.lifecycleInput || {}
      if (!input.root) return { ok: false, code: 'lifecycle_root_required' }
      return { ok: true, snapshot: snapshotSideEffects(input.root) }
    }
    case 'side_effect_diff':
      return { ok: true, diff: diffSideEffects(
        a.beforeSnapshot || { entries: {} },
        a.afterSnapshot || { entries: {} }) }
    // Round 35: durable publication and recovery proof. Verifier is
    // read-only and independent; durability probe qualifies, never
    // certifies; disagreement is a hard failure.
    case 'commit_classify':
      return { ok: true, ...classifyCommitObservation(a.lifecycleInput || {}) }
    case 'commit_crash_points':
      return { ok: true, crashPoints: enumerateCrashPoints() }
    case 'fencing_inventory':
      return { ok: true, mutations: MUTATION_INVENTORY }
    case 'assert_mutation_fenced': {
      const i = a.lifecycleInput || {}
      return assertMutationFenced(i.mutation, i)
    }
    case 'durability_probe': {
      const i = a.lifecycleInput || {}
      if (!i.root) return { ok: false, code: 'durability_root_required' }
      return probeDurability(i.root, i)
    }
    case 'durability_claim': {
      const i = a.lifecycleInput || {}
      return durabilityClaimAllowed(i.profile, i.claim)
    }
    case 'recovery_verify_independent': {
      const i = a.lifecycleInput || {}
      if (!i.root) return { ok: false, code: 'verifier_root_required' }
      return verifyRecoveryIndependently(i.root)
    }
    case 'recovery_compare_classifications': {
      const i = a.lifecycleInput || {}
      return compareClassifications(i.coordinatorDecisions || [],
        i.verifierReport || {})
    }
    // Round 36: portable evidence export + independent verification.
    // Export is read-only/snapshot-consistent; verification is
    // read-only, executes nothing, restores no authority, and
    // historical reproduction never implies current trust.
    case 'portable_profiles':
      return { ok: true, profiles: REQUIREMENT_PROFILES.map(p => ({
        profileId: p.profileId, profileVersion: p.profileVersion,
        profileDigest: requirementProfileDigest(p),
        requirements: p.requirements,
      })) }
    case 'portable_profile': {
      const i = a.portableInput || {}
      const p = getRequirementProfile(i.profileId, i.profileVersion)
      return p ? { ok: true, profile: p,
        profileDigest: requirementProfileDigest(p) }
        : { ok: false, code: 'requirement_profile_unknown' }
    }
    case 'portable_export': {
      const i = a.portableInput || {}
      if (!i.root || !i.outputPath) {
        return { ok: false, code: 'portable_export_root_output_required' }
      }
      const r = exportProductionEvidence(i)
      if (!r.ok) return r
      const { archiveBytes, ...rest } = r
      return rest
    }
    case 'portable_verify': {
      const i = a.portableInput || {}
      if (!i.archivePath) return { ok: false, code: 'portable_archive_required' }
      return verifyPortableEvidenceBundle({ archivePath: i.archivePath }, {
        trustedEvaluationTime: i.trustedEvaluationTime,
        expectedSubject: i.expectedSubject,
        minimumSnapshotSequences: i.minimumSnapshotSequences,
        currentRevocationRecords: i.currentRevocationRecords,
        currentPolicyInputs: i.currentPolicyInputs,
        evaluationProfiles: i.evaluationProfiles,
      })
    }
    // Round 37: portable-evidence qualification + differential
    // verification. Qualification never mints authority; caller
    // qualification/agreement/detection assertions rejected above.
    case 'portable_differential':
      return compareDifferential(a.qualificationInput || {})
    // Round 112: panel/agent-ready topology differential summary.
    case 'portable_topology_differential_summary':
      return summarizeTopologyDifferential(a.qualificationInput || {})
    case 'portable_oracle_freeze':
      return freezeOracleManifest(a.qualificationInput || {})
    case 'portable_oracle_verify': {
      const i = a.qualificationInput || {}
      return verifyOracleManifest(i.manifest, i.expectedDigest)
    }
    case 'portable_mutation_taxonomy':
      return { ok: true, mutations: MUTATION_TAXONOMY }
    case 'portable_mutation_classify':
      return classifyMutation(a.qualificationInput?.mutationId)
    case 'portable_mutation_outcome':
      return assessMutationOutcome(a.qualificationInput || {})
    case 'qualification_evaluate':
      return evaluateCampaign(a.qualificationInput || {})
    case 'qualification_transition':
      return transitionQualification(a.qualificationInput || {})
    case 'qualification_scope_check': {
      const i = a.qualificationInput || {}
      return assertScopeIsolation(i.qualifiedScope, i.requestedScope)
    }
    case 'qualification_invalidate': {
      const i = a.qualificationInput || {}
      return qualificationInvalidation(i.change, i.currentState)
    }
    case 'qualification_age':
      return qualificationAge(a.qualificationInput || {})
    case 'qualification_registry_append': {
      const i = a.qualificationInput || {}
      if (!i.registryPath) return { ok: false, code: 'registry_path_required' }
      return appendRegistryEventFile(i.registryPath, i.event || {})
    }
    case 'qualification_registry_read': {
      const i = a.qualificationInput || {}
      if (!i.registryPath) return { ok: false, code: 'registry_path_required' }
      return readRegistryFile(i.registryPath)
    }
    case 'qualification_registry_verify':
      return verifyQualificationRegistryChain(a.records || [])
    case 'portable_resource_check':
      return checkResourceContract(a.qualificationInput || {})
    case 'portable_verify_streaming': {
      const i = a.qualificationInput || {}
      if (!i.archivePath) return { ok: false, code: 'portable_archive_required' }
      return verifyArchiveStreaming(i.archivePath, { limits: i.limits })
    }
    case 'qualification_authority_check':
      return assertQualificationNotAuthority(a.qualificationInput?.action)
    case 'qualification_report':
      return buildQualificationReport(a.qualificationInput || {})
    // Round 38: external trust anchoring. Grades are derived from
    // offline proof verification only; caller grade/authenticity/
    // trust assertions rejected above. Anchoring never authorizes.
    case 'anchor_manifest':
      return createAnchorManifest(a.anchorInput || {})
    case 'anchor_manifest_verify': {
      const i = a.anchorInput || {}
      return verifyAnchorManifest(i.manifest, i.expectedBindings || {})
    }
    case 'anchor_timestamp_verify': {
      const i = a.anchorInput || {}
      return verifyTimestampProof(i.proof || {}, i.context || {})
    }
    case 'anchor_transparency_verify': {
      const i = a.anchorInput || {}
      return verifyTransparencyProof(i.proof || {}, i.context || {})
    }
    case 'anchor_witness_verify': {
      const i = a.anchorInput || {}
      return verifyWitnessProof(i.proof || {}, i.context || {})
    }
    case 'anchor_grade_evaluate':
      return evaluateHistoricalGrade(a.anchorInput || {})
    case 'anchor_coverage_audit':
      return auditAnchorCoverage(a.anchorInput || {})
    case 'anchor_consumer_check':
      return checkAnchorConsumer(a.anchorInput || {})
    case 'anchor_claim_wording':
      return checkAnchorClaimWording(a.anchorInput?.text)
    case 'anchor_submission_create':
      return createAnchorSubmission(a.anchorInput || {})
    case 'anchor_authority_check':
      return assertAnchorNotAuthority(a.anchorInput?.action)
    case 'anchor_host_interface':
      return { ok: true, interface: HOST_ATTESTATION_INTERFACE,
        evaluation: evaluateHostAttestation() }
    // Round 39: independent historical audit + trust-state
    // reconciliation. Rebuilder imports no producer classification;
    // historical passes never authorize; no trust score; B10
    // contract only, never simulated.
    case 'history_reconstruct':
      return reconstructAnchorHistory(a.auditInput || {})
    case 'trust_reconcile':
      return reconcileTrustState(a.auditInput || {})
    case 'reconciliation_verify_chain':
      return verifyReconciliationChain(a.records || [])
    case 'history_consumer_view':
      return governingView(a.auditInput?.consumer)
    case 'history_authority_check':
      return assertHistoryNotAuthority(a.auditInput?.action)
    case 'provider_independence':
      return evaluateProviderIndependence(a.auditInput?.providers || [])
    case 'cross_provider_evaluate':
      return evaluateCrossProvider(a.auditInput || {})
    case 'historical_claim_export':
      return exportHistoricalClaimBundle(a.auditInput || {})
    case 'historical_claim_verify': {
      const i = a.auditInput || {}
      return verifyHistoricalClaimBundle(i.bundle, i.context || {})
    }
    case 'historical_claim_wording':
      return checkHistoricalClaimWording(a.auditInput?.text,
        a.auditInput?.context || {})
    case 'host_attestation_contract':
      return { ok: true, contract: HOST_ATTESTATION_CONTRACT,
        evaluation: validateHostAttestationInterface(
          a.auditInput?.statement) }
    // Round 40: consumer boundary audit + operational trust
    // enforcement. Audit every path by which a historical claim
    // could cause a protected effect; audit authorizes nothing;
    // historical evidence never mints a capability; capability
    // objects never cross the tool boundary (receipt only).
    case 'consumer_manifest_build':
      return buildExecutionSurfaceManifest(a.consumerInput || {})
    case 'consumer_operation_resolve': {
      const i = a.consumerInput || {}
      return resolveExecutionSurface(i.manifest, i.executionId)
    }
    case 'consumer_audit':
      return auditConsumerBoundary(a.consumerInput || {})
    case 'consumer_audit_freshness': {
      const i = a.consumerInput || {}
      return verifyAuditFreshness(i.report || {}, i.current || {})
    }
    case 'consumer_scan_caller_authority':
      return { ok: true,
        hits: scanCallerAuthorityFields(a.consumerInput?.value) }
    case 'consumer_boundary_input_check': {
      const i = a.consumerInput || {}
      return validateAuthorityBoundaryInput(i.input || {}, i.contract || {})
    }
    case 'consumer_claim_check':
      return verifyClaimContract(a.consumerInput?.claim || {})
    case 'consumer_authorize': {
      const r = authorizeConsumerOperation(a.consumerInput || {})
      if (!r.ok) return r
      return { ok: true, receipt: r.receipt }
    }
    case 'consumer_race_matrix':
      return { ok: true, matrix: RACE_MATRIX }
    case 'consumer_race_case':
      return evaluateRaceCase(a.consumerInput || {})
    case 'consumer_authority_check':
      return assertConsumerNotAuthority(a.consumerInput || {})
    // Round 41: authority propagation + effect-boundary isolation.
    // Delegation records never authorize; consumption stays with
    // the existing capability gate (RB-41-01).
    case 'propagation_root':
      return createRootAuthority(a.propagationInput || {})
    case 'propagation_delegate':
      return delegateAuthority(a.propagationInput || {})
    case 'propagation_attenuation_verify': {
      const i = a.propagationInput || {}
      return verifyAttenuation(i.parent, i.child)
    }
    case 'propagation_budget_allocate':
      return allocateChildBudgets(a.propagationInput || {})
    case 'propagation_claim_serialize':
      return serializeAuthorityClaim(a.propagationInput?.state)
    case 'propagation_remint':
      return remintAuthority(a.propagationInput || {})
    case 'propagation_effect_boundary':
      return evaluateEffectBoundary(a.propagationInput || {})
    case 'propagation_consumption_transition':
      return transitionConsumption(a.propagationInput || {})
    case 'propagation_isolation_assess':
      return assessIsolationCell(a.propagationInput || {})
    case 'propagation_revocation_propagate':
      return propagateRevocation(a.propagationInput || {})
    case 'propagation_chain_verify':
      return verifyPropagationChainIndependently(a.propagationInput || {})
    case 'propagation_authority_check':
      return assertPropagationNotAuthority(a.propagationInput || {})
    // Round 42B/C/D: OS-level worker enforcement. The tool layer
    // exposes probe/verify/recover/claim-check only; spawning a
    // hostile worker is coordinator-internal, never tool-callable.
    // Capability labels derive from probed mechanisms; verifier
    // imports no enforcement code; recovery never authorizes.
    case 'enforcement_probe':
      return probeEnforcementCapabilities(a.enforcementInput || {})
    case 'enforcement_output_contract':
      return validateOutputContract(a.enforcementInput?.declaredOutputs || [])
    case 'enforcement_verify': {
      const i = a.enforcementInput || {}
      if (!i.recordPath) return { ok: false, code: 'enforcement_record_required' }
      return verifyEnforcedExecution({ recordPath: i.recordPath,
        selfReport: i.selfReport || null })
    }
    case 'enforcement_recover': {
      const i = a.enforcementInput || {}
      if (!i.recordPath) return { ok: false, code: 'enforcement_record_required' }
      return recoverEnforcedExecution({ recordPath: i.recordPath })
    }
    case 'enforcement_claim_check':
      return checkEnforcementClaim(a.enforcementInput?.text || '')
    // Round 43: enforcement completeness & boundary qualification.
    // Snapshot binding + mandatory refusal, P0 campaign
    // classification, commit state machine, three-state assurance
    // report. Qualification authorizes nothing; no host attestation.
    case 'qualification_audit':
      return auditKernelDependencies(a.enforcementInput || {})
    case 'qualification_snapshot_validate': {
      const i = a.enforcementInput || {}
      return validateCapabilitySnapshot(i.snapshot, i)
    }
    case 'qualification_refusal_check': {
      const i = a.enforcementInput || {}
      return evaluateMandatoryRefusal(i.snapshot, i.required || {})
    }
    case 'qualification_attack_catalog':
      return { ok: true, catalog: P0_ATTACK_CATALOG, authorizes: false }
    case 'qualification_attack_classify':
      return classifyAttackOutcome(a.enforcementInput || {})
    case 'qualification_campaign':
      return evaluateBypassCampaign(a.enforcementInput || {})
    case 'qualification_commit_event': {
      const i = a.enforcementInput || {}
      return applyCommitEvent(i.state, i.event, i)
    }
    case 'qualification_sequences':
      return runGeneratedCommitSequences(a.enforcementInput || {})
    case 'qualification_assurance_build':
      return buildAssuranceReport(a.enforcementInput || {})
    case 'qualification_assurance_verify': {
      const i = a.enforcementInput || {}
      return verifyAssuranceIndependently(i)
    }
    case 'qualification_assurance_freshness': {
      const i = a.enforcementInput || {}
      return verifyAssuranceFreshness(i.report, i)
    }
    case 'qualification_boundary_authority_check':
      return assertEnforcementQualificationNotAuthority(a.enforcementInput || {})
    default:
      return { ok: false, code: 'evidence_operation_unknown' }
  }
}
