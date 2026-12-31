// Round 28 tool layer for creative_repair_gate: filesystem evidence
// resolution + ledger persistence around the pure repair-execution
// module. Baseline/candidate evidence is resolved from committed
// productions and re-verified here; caller-supplied grades, outcomes,
// diagnostics, baselines and policies are rejected (GPT A).
import { existsSync, readFileSync, writeFileSync, renameSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import {
  compileRepairProposal, authorizeRepairProposal, consumeAuthorization,
  validateAppliedEvidence, compareRepairOutcome, appendLedgerEvent,
  repairEffectiveness, repairDomainHash, verifyProposalDigest,
} from './repair-execution.js'
import { runProductionVerification } from './timeline-realization.js'
import { verifyCommittedProduction } from './production-commit.js'
import { feedbackPolicyDigest } from './quality-feedback.js'

const fail = (code, extra = {}) => ({ ok: false, code, ...extra })
const CALLER_CONCLUSIONS = ['diagnostics', 'baseline', 'grades', 'outcome', 'effective',
  'repairApplied', 'trustedPolicyDigest', 'effectivenessRate', 'productionVerified']

function resolveProduction(dir, verificationInputs) {
  const committed = verifyCommittedProduction(dir)
  if (!committed.ok) return fail('production_not_committed', { reason: committed.code })
  const verification = runProductionVerification({
    ...verificationInputs, productionDir: dir, writeAttestation: false,
  })
  if (!verification.attestationV3) return fail('production_verification_failed', { reason: verification.code || null })
  return { ok: true, manifest: committed.manifest, verification }
}
function baselineOf({ manifest, verification }) {
  const a = verification.attestationV3
  return {
    attestationDigest: a.attestationDigest, artifactDigest: a.artifactDigest,
    manifestDigest: a.productionManifestDigest, effectivePlanDigest: a.effectivePlanDigest,
    visualContractDigest: a.visualContractDigest, timelineContractDigest: a.timelineContractDigest,
    transitionContractDigest: a.transitionContractDigest,
    rendererContractDigest: repairDomainHash('DSH-RENDERER-CONTRACT-V1',
      { rendererIdentity: manifest.segments?.[0]?.rendererIdentity ?? null }),
    verificationPolicyDigest: feedbackPolicyDigest(),
    packetDigest: manifest.packetDigest, bindingDigest: manifest.bindingDigest,
  }
}
function reportOf({ manifest, verification }, inputs) {
  const a = verification.attestationV3
  const grades = {
    pixel: verification.grades.pixel, timeline: verification.grades.timeline,
    beat: verification.grades.beat, continuity: verification.grades.continuity,
    transition: verification.grades.transition, temporal: verification.grades.temporalContinuity,
  }
  return {
    grades,
    findings: verification.diagnostics,
    evidenceComplete: !Object.values(grades).includes('not_evaluated'),
    comparability: {
      effectivePlanDigest: a.effectivePlanDigest,
      visualContractDigest: a.visualContractDigest,
      timelineContractDigest: a.timelineContractDigest,
      transitionContractDigest: a.transitionContractDigest,
      rendererContractDigest: baselineOf({ manifest, verification }).rendererContractDigest,
      rendererIdentity: manifest.segments?.[0]?.rendererIdentity ?? null,
      fps: inputs.fps ?? manifest.segments?.[0]?.fps ?? null,
      resolution: inputs.outputSpec ? `${inputs.outputSpec.width}x${inputs.outputSpec.height}` : null,
      colorPipeline: inputs.colorPipeline ?? 'declared-default',
      audioContractDigest: repairDomainHash('DSH-AUDIO-CONTRACT-V1', inputs.beatEvidence ?? null),
      licenseContractDigest: repairDomainHash('DSH-LICENSE-CONTRACT-V1', inputs.licenseContract ?? null),
      consentContractDigest: repairDomainHash('DSH-CONSENT-CONTRACT-V1', inputs.consentContract ?? null),
      verificationPolicyDigest: feedbackPolicyDigest(),
      findingIdentityVersion: 1,
    },
    comparabilityBasis: 'committed_manifest+attestation+declared_inputs',
  }
}

function readLedger(path) {
  if (!existsSync(path)) return []
  const parsed = JSON.parse(readFileSync(path, 'utf8'))
  return Array.isArray(parsed.events) ? parsed.events : null
}
function withLedgerLock(path, fn) {
  const lockPath = `${path}.lock`
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      writeFileSync(lockPath, String(process.pid), { flag: 'wx', mode: 0o600 })
    } catch {
      const until = Date.now() + 20
      while (Date.now() < until) { /* brief spin; ledger ops are sync */ }
      continue
    }
    try { return fn() } finally { rmSync(lockPath, { force: true }) }
  }
  return fail('ledger_lock_unavailable')
}

export function repairGateAction(args = {}, { trustedPolicyDigest = null, now = () => Date.now() } = {}) {
  const { operation, ...rest } = args
  for (const k of CALLER_CONCLUSIONS) {
    if (k in rest && !(operation === 'record_event' && k === 'outcome')) {
      return fail('caller_conclusion_rejected', { field: k })
    }
  }
  const verificationInputs = {
    effectivePlan: rest.effectivePlan, effectivePlanDigest: rest.effectivePlanDigest,
    declaredVisuals: rest.declaredVisuals || [], outputSpec: rest.outputSpec || null,
    fps: rest.fps ?? null, beatEvidence: rest.beatEvidence || null,
    continuityAnchors: rest.continuityAnchors || [],
    committedAudioDigest: rest.committedAudioDigest || null,
    declaredTransitions: rest.declaredTransitions || [],
    continuityChecks: rest.continuityChecks || [],
  }
  switch (operation) {
    case 'compile_proposal': {
      const resolved = resolveProduction(rest.baselineProductionDir, verificationInputs)
      if (!resolved.ok) return resolved
      return compileRepairProposal({
        diagnostics: resolved.verification.diagnostics,
        feedbackDigest: resolved.verification.feedbackDigest,
        baseline: baselineOf(resolved), changes: rest.changes || [],
        neighborConstraints: rest.neighborConstraints || {},
      })
    }
    case 'authorize_proposal':
      return authorizeRepairProposal({
        proposal: rest.proposal, changeIds: rest.changeIds || [],
        authority: rest.authority || {}, trustedPolicyDigest,
        authorizationId: rest.authorizationId, nonce: rest.nonce,
        issuedAt: rest.issuedAt, expiresAt: rest.expiresAt,
        now: now(), revocations: rest.revocations || [],
      })
    case 'consume_authorization': {
      const resolved = resolveProduction(rest.baselineProductionDir, verificationInputs)
      if (!resolved.ok) return resolved
      return consumeAuthorization({
        authorization: rest.authorization, currentBaseline: baselineOf(resolved),
        revocations: rest.revocations || [], consumedNonces: rest.consumedNonces || [],
        now: now(),
      })
    }
    case 'validate_execution': {
      const committed = verifyCommittedProduction(rest.candidateProductionDir || '')
      if (!committed.ok) return fail('candidate_not_committed', { reason: committed.code })
      let attestation = null
      try {
        attestation = JSON.parse(readFileSync(
          join(rest.candidateProductionDir, 'production-attestation-v3.json'), 'utf8'))
      } catch { return fail('candidate_attestation_missing') }
      return validateAppliedEvidence({
        authorization: rest.authorization,
        candidate: {
          packetDigest: committed.manifest.packetDigest,
          bindingDigest: committed.manifest.bindingDigest,
          artifactDigest: committed.manifest.outputDigest,
          manifestDigest: committed.manifest.manifestDigest,
          attestationDigest: attestation.attestationDigest,
          attestationArtifactDigest: attestation.artifactDigest,
        },
        executionPacket: rest.executionPacket || {},
      })
    }
    case 'compare_outcome': {
      const v = verifyProposalDigest(rest.proposal); if (!v.ok) return v
      const base = resolveProduction(rest.baselineProductionDir, verificationInputs)
      if (!base.ok) return base
      const cand = resolveProduction(rest.candidateProductionDir, verificationInputs)
      if (!cand.ok) return cand
      return compareRepairOutcome({
        proposal: rest.proposal,
        baselineReport: reportOf(base, rest), candidateReport: reportOf(cand, rest),
      })
    }
    case 'record_event': {
      if (!rest.ledgerPath || !rest.event) return fail('ledger_path_and_event_required')
      if (rest.event.type === 'REVERIFIED' && !rest.event.outcomeDigest) {
        return fail('reverified_event_requires_outcome_digest')
      }
      return withLedgerLock(rest.ledgerPath, () => {
        const events = readLedger(rest.ledgerPath)
        if (events === null) return fail('ledger_malformed')
        const appended = appendLedgerEvent(events, rest.event)
        if (!appended.ok) return appended
        const tmp = `${rest.ledgerPath}.tmp-${process.pid}`
        writeFileSync(tmp, JSON.stringify({ events: appended.events }, null, 2), { mode: 0o600 })
        renameSync(tmp, rest.ledgerPath)
        return { ok: true, event: appended.event, ledgerLength: appended.events.length }
      })
    }
    case 'get_effectiveness': {
      if (!rest.ledgerPath) return fail('ledger_path_required')
      const events = readLedger(rest.ledgerPath)
      if (events === null) return fail('ledger_malformed')
      return repairEffectiveness(events, { expectedHeadDigest: rest.expectedHeadDigest ?? null })
    }
    default:
      return fail('unknown_repair_operation', { operation: operation ?? null })
  }
}
