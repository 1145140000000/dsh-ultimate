// Round 19: agent-facing thinking-manifest lifecycle.
// Validation is not approval. Approval is never self-certification:
// an agent confirm flag is only a request. Authority comes from an
// operator-provisioned delegation policy in host config
// (delegatedApprovalPolicy), default disabled = human-only approval.
// Approval binds exact immutable revision + planDigest +
// executionInputsHash + policyDigest; any drift denies.
import { createHash } from 'node:crypto'
import { hashThinkingInputs, loadThinkingManifest, saveThinkingManifest, validateThinkingPlan, defaultThinkingFlow } from './thinking-flow.js'
import { compileEffectiveDirectorPlan } from './director-execution-contract.js'
import { createExecutionPermit } from './execution-integrity.js'

const sha = (v) => createHash('sha256').update(typeof v === 'string' ? v : JSON.stringify(v)).digest('hex')
const SAFE_ID = /^[A-Za-z0-9][A-Za-z0-9._-]{0,79}$/

export function policyDigestOf(policy) {
  if (!policy || typeof policy !== 'object') return null
  const { enabled, projectIds, rendererIds, maxDurationSec, maxWidth, maxHeight, expiresAt, version } = policy
  return sha({ enabled: enabled === true, projectIds: projectIds || [], rendererIds: rendererIds || [],
    maxDurationSec: maxDurationSec ?? null, maxWidth: maxWidth ?? null, maxHeight: maxHeight ?? null,
    expiresAt: expiresAt ?? null, version: version ?? 1 })
}

// Evaluate operator delegation policy against a manifest revision.
// Returns {ok} or {ok:false, code, violations[]}. Agent-supplied
// actor/confirm fields are never consulted here.
export function evaluateDelegationPolicy(policy, manifest, now = Date.now()) {
  if (!policy || policy.enabled !== true) return { ok: false, code: 'human-approval-required', violations: ['delegatedApprovalPolicy not enabled by operator'] }
  const violations = []
  if (policy.expiresAt && Number(policy.expiresAt) <= now) violations.push('policy expired')
  if (Array.isArray(policy.projectIds) && policy.projectIds.length && !policy.projectIds.includes(manifest.projectId)) violations.push(`project ${manifest.projectId} not in policy projectIds`)
  const req = manifest.renderRequest || {}
  if (Array.isArray(policy.rendererIds) && policy.rendererIds.length && !policy.rendererIds.includes(req.rendererId)) violations.push(`renderer ${req.rendererId} not in policy rendererIds`)
  if (policy.maxDurationSec != null && Number(req.durationSec) > Number(policy.maxDurationSec)) violations.push(`durationSec ${req.durationSec} > policy max ${policy.maxDurationSec}`)
  if (policy.maxWidth != null && Number(req.width) > Number(policy.maxWidth)) violations.push(`width ${req.width} > policy max ${policy.maxWidth}`)
  if (policy.maxHeight != null && Number(req.height) > Number(policy.maxHeight)) violations.push(`height ${req.height} > policy max ${policy.maxHeight}`)
  if (manifest.contractStatus === 'rejected') violations.push('director execution contract rejected')
  if (manifest.audioDecision === 'undecided' || !manifest.audioDecision) violations.push('audio decision unresolved')
  return violations.length ? { ok: false, code: 'delegation-policy-violation', violations } : { ok: true }
}

function deriveHashes({ plan, renderRequest, audioDecision }) {
  const planDigest = hashThinkingInputs({ plan })
  const executionInputsHash = hashThinkingInputs({ planDigest, renderRequest, audioDecision })
  return { planDigest, executionInputsHash, inputsHash: executionInputsHash }
}

export async function thinkingManifestAction({ dir, policy = null, now = () => Date.now() } = {}, args = {}) {
  const action = String(args.action || 'status')
  const projectId = String(args.projectId || '')
  if (!SAFE_ID.test(projectId)) return { ok: false, code: 'invalid-project-id' }
  if (!dir) return { ok: false, code: 'no-manifest-dir' }

  if (action === 'create') {
    const plan = args.plan && typeof args.plan === 'object' ? args.plan : null
    if (!plan || !Array.isArray(plan.shots)) return { ok: false, code: 'plan-required', hint: 'pass the director plan object (with shots) from creative_director_plan' }
    const audioDecision = String(args.audioDecision || plan.audioPlan?.mode || 'undecided')
    const renderRequest = {
      rendererId: String(args.rendererId || 'svg-native'),
      durationSec: Number(args.durationSec ?? plan.durationSec ?? 0),
      fps: Number(args.fps ?? plan.fps ?? 0),
      width: Number(args.width ?? 640), height: Number(args.height ?? 360),
      outputName: String(args.outputName || projectId),
    }
    const compiled = compileEffectiveDirectorPlan({ plan })
    const hashes = deriveHashes({ plan, renderRequest, audioDecision })
    const existing = await loadThinkingManifest(dir, projectId)
    const prevRevision = existing.ok ? Number(existing.manifest.revision || 0) : 0
    // Round 104: persist the director contract's shot table with
    // the manifest revision, so status/validate/approve bind the
    // exact digest the renderer will consume (null + loud
    // diagnostic when timing was underivable, never guessed).
    const shotTable = compiled.contract?.shotTable || null
    const manifest = {
      projectId, state: 'review_required', revision: prevRevision + 1,
      ...hashes, plan, renderRequest, audioDecision,
      contractStatus: compiled.status,
      contractDiagnostics: compiled.diagnostics || [],
      shotTable,
      approval: null, waiver: null, approvedAt: null,
      history: [...(existing.ok ? (existing.manifest.history || []) : []),
        { from: existing.ok ? existing.manifest.state : null, to: 'review_required', at: now(), reason: 'lifecycle-create', revision: prevRevision + 1 }],
      createdAt: now(),
    }
    const saved = await saveThinkingManifest(dir, manifest, existing.ok ? prevRevision : undefined)
    if (!saved.ok) return { ok: false, code: saved.code, currentRevision: saved.currentRevision }
    return { ok: true, action, projectId, state: manifest.state, revision: manifest.revision,
      planDigest: hashes.planDigest, executionInputsHash: hashes.executionInputsHash,
      contractStatus: compiled.status, diagnostics: compiled.diagnostics || [],
      shotTableDigest: shotTable?.digest || null,
      shotTable: shotTable ? { digest: shotTable.digest,
        shotCount: shotTable.shotCount, durationSec: shotTable.durationSec,
        totalFrames: shotTable.totalFrames, fps: shotTable.fps } : null,
      note: 'draft revision created; validation is not approval' }
  }

  const loaded = await loadThinkingManifest(dir, projectId)
  if (!loaded.ok) return { ok: false, code: 'manifest-missing', projectId }
  const m = loaded.manifest

  if (action === 'status') {
    return { ok: true, action, projectId, state: m.state, revision: m.revision,
      planDigest: m.planDigest, executionInputsHash: m.executionInputsHash,
      contractStatus: m.contractStatus, audioDecision: m.audioDecision,
      shotTableDigest: m.shotTable?.digest || null,
      shotTableBound: Boolean(m.shotTable?.digest),
      approval: m.approval || null, approvedAt: m.approvedAt || null }
  }

  if (action === 'validate') {
    // Recompute hashes from stored plan/request; never trust stored hash.
    const hashes = deriveHashes({ plan: m.plan, renderRequest: m.renderRequest, audioDecision: m.audioDecision })
    const hashOk = hashes.planDigest === m.planDigest && hashes.executionInputsHash === m.executionInputsHash
    const compiled = compileEffectiveDirectorPlan({ plan: m.plan })
    const thinking = validateThinkingPlan({
      references: m.plan.references || ['director-plan'], musicEmotion: m.audioDecision !== 'undecided' ? m.audioDecision : null,
      storyboard: m.plan.shots, principles: m.plan.principles, ruleOfSix: m.plan.ruleOfSix,
      reusedPresets: m.plan.reusedPresets || ['director-plan'],
    }, defaultThinkingFlow())
    // Round 104: a persisted shot table must still match the table
    // re-derived from the stored plan; drift is loud and fails
    // validation. Legacy manifests without a bound table report
    // shotTableBound:false instead of silently passing as bound.
    const boundDigest = m.shotTable?.digest || null
    const derivedDigest = compiled.contract?.shotTable?.digest || null
    const shotTableDrift = boundDigest !== null && boundDigest !== derivedDigest
    const ok = hashOk && compiled.status !== 'rejected' && m.audioDecision !== 'undecided'
      && !shotTableDrift
    return { ok, action, projectId, revision: m.revision, state: m.state, hashOk,
      contractStatus: compiled.status, diagnostics: compiled.diagnostics || [],
      thinkingMissing: thinking.missing || [],
      shotTableBound: boundDigest !== null, shotTableDigest: boundDigest,
      derivedShotTableDigest: derivedDigest, shotTableDrift,
      ...(shotTableDrift ? { code: 'shot-table-drift',
        hint: 'persisted shotTable digest no longer matches the stored plan; create a new revision' } : {}),
      note: 'validation is not approval' }
  }

  if (action === 'approve') {
    if (m.state !== 'review_required') return { ok: false, code: 'not-review-required', state: m.state, revision: m.revision }
    if (args.revision != null && Number(args.revision) !== Number(m.revision)) {
      return { ok: false, code: 'stale-revision', currentRevision: m.revision }
    }
    // Recompute + revalidate at approval time (TOCTOU guard).
    const hashes = deriveHashes({ plan: m.plan, renderRequest: m.renderRequest, audioDecision: m.audioDecision })
    if (hashes.planDigest !== m.planDigest || hashes.executionInputsHash !== m.executionInputsHash) {
      return { ok: false, code: 'hash-mismatch', revision: m.revision }
    }
    const compiled = compileEffectiveDirectorPlan({ plan: m.plan })
    if (compiled.status === 'rejected') return { ok: false, code: 'contract-rejected', diagnostics: compiled.diagnostics || [] }
    // Round 104: approval binds the persisted shot-table digest;
    // a drifted table is refused, never re-approved silently.
    const boundDigest = m.shotTable?.digest || null
    const derivedDigest = compiled.contract?.shotTable?.digest || null
    if (boundDigest !== null && boundDigest !== derivedDigest) {
      return { ok: false, code: 'shot-table-drift', revision: m.revision,
        shotTableDigest: boundDigest, derivedShotTableDigest: derivedDigest }
    }
    const verdict = evaluateDelegationPolicy(policy, m, now())
    if (!verdict.ok) return { ok: false, code: verdict.code, violations: verdict.violations,
      hint: 'operator must provision delegatedApprovalPolicy in host config, or a human approves out of band; agent confirm/actor fields carry no authority' }
    const approval = {
      kind: 'delegated-policy', policyDigest: policyDigestOf(policy),
      revision: m.revision, planDigest: m.planDigest, executionInputsHash: m.executionInputsHash,
      shotTableDigest: boundDigest,
      reason: String(args.reason || 'delegated policy approval').slice(0, 500), approvedAt: now(),
    }
    const next = { ...m, state: 'approved', approval, approvedAt: approval.approvedAt,
      history: [...(m.history || []), { from: m.state, to: 'approved', at: now(), reason: 'delegated-policy-approval', revision: m.revision }] }
    const saved = await saveThinkingManifest(dir, next, m.revision)
    if (!saved.ok) return { ok: false, code: saved.code, currentRevision: saved.currentRevision }
    return { ok: true, action, projectId, state: 'approved', revision: m.revision, approval,
      note: 'approval authorizes this exact revision only; render still requires execution permit' }
  }

  if (action === 'execution-permit') {
    // Round 105: the single-use execution permit carries the exact
    // shot-table digest approval bound. Only an approved revision
    // mints one; drift between approval, manifest and re-derived
    // table refuses instead of minting against a stale table.
    if (m.state !== 'approved') return { ok: false, code: 'not-approved', state: m.state, revision: m.revision }
    if (args.revision != null && Number(args.revision) !== Number(m.revision)) {
      return { ok: false, code: 'stale-revision', currentRevision: m.revision }
    }
    const boundDigest = m.shotTable?.digest || null
    const approvedDigest = m.approval?.shotTableDigest ?? null
    if (boundDigest !== approvedDigest) {
      return { ok: false, code: 'shot-table-drift', revision: m.revision,
        shotTableDigest: boundDigest, approvedShotTableDigest: approvedDigest }
    }
    const compiled = compileEffectiveDirectorPlan({ plan: m.plan })
    const derivedDigest = compiled.contract?.shotTable?.digest || null
    if (boundDigest !== null && boundDigest !== derivedDigest) {
      return { ok: false, code: 'shot-table-drift', revision: m.revision,
        shotTableDigest: boundDigest, derivedShotTableDigest: derivedDigest }
    }
    if (!boundDigest && args.requireShotTable) {
      return { ok: false, code: 'shot-table-not-bound', revision: m.revision,
        hint: 'approved revision has no bound shot table; create a revision with derivable shot timing' }
    }
    const issued = createExecutionPermit({
      authorizationId: `thinking:${projectId}:${m.revision}`,
      purpose: String(args.purpose || 'render'),
      shotTableDigest: boundDigest,
      ttlMs: Number(args.ttlMs) > 0 ? Number(args.ttlMs) : 60000,
    })
    if (!issued.ok) return { ok: false, code: issued.code, revision: m.revision }
    return { ok: true, action, projectId, revision: m.revision,
      permitId: issued.permit.permitId, purpose: issued.permit.purpose,
      shotTableDigest: boundDigest, shotTableBound: Boolean(boundDigest),
      expiresAt: issued.permit.expiresAt,
      note: 'single-use permit; commit revalidates the bound shotTableDigest' }
  }

  return { ok: false, code: 'unknown-action', action, actions: ['create', 'validate', 'status', 'approve', 'execution-permit'] }
}
