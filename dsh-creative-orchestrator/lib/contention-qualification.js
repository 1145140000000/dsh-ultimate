// Round 44 enforcement under contention (GPT conditional
// authorization; release NOT certified; RB-44-01..06).
// 44A concurrent enforcement/commit correctness, 44B controlled
// resource-exhaustion containment, 44C ptrace feasibility
// assessment ONLY (no ptrace enforcement, no capability upgrade),
// 44D assurance accuracy. A passing concurrency campaign is not a
// proof of linearizability; finite campaigns never become stronger
// claims. No host attestation (42A/B10 awaits explicit user
// approval), no automatic repair/reauthorization, no trust or
// capability upgrade, no snapshot refresh, tool count unchanged.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { applyCommitEvent } from './enforcement-qualification.js'

const sha256 = (b) => createHash('sha256').update(b).digest('hex')
const canonical = (v) => Array.isArray(v) ? v.map(canonical)
  : v && typeof v === 'object'
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canonical(v[k])]))
    : v
export const contentionDigest = (v) =>
  sha256(`dsh-contention-qualification/1\0${JSON.stringify(canonical(v))}`)

// Deterministic barrier: races are forced at explicit
// synchronization points, never left to scheduler hope (RB-44-02).
export function createBarrier(parties) {
  if (!Number.isInteger(parties) || parties < 1)
    throw new Error('barrier_parties_positive_integer_required')
  let arrived = 0, released = false
  const waiters = []
  return {
    parties,
    get arrived() { return arrived },
    get released() { return released },
    wait() {
      if (released) return Promise.resolve()
      arrived++
      if (arrived >= parties) {
        released = true
        for (const r of waiters.splice(0)) r()
        return Promise.resolve()
      }
      return new Promise(r => waiters.push(r))
    },
  }
}

export const TERMINAL_STATES = Object.freeze([
  'PUBLISHED', 'REJECTED', 'QUARANTINED', 'verified_clean_candidate',
  'violation', 'indeterminate', 'revoked', 'worker_alive',
  'coordinator_crashed', 'worker_failed',
])

// 44A campaign evaluation from raw per-execution records. Every
// record must carry identity/snapshot/revocation/commit/
// publication/verification/termination fields; missing observation
// = INDETERMINATE, never a pass. Cross-worker publication,
// duplicate publication, publication after pre-decision revocation,
// or publication of unverified bytes = NOT_QUALIFIED (P0, never
// averaged away by passing workers).
export function evaluateConcurrencyCampaign({ executions = [],
  maxConcurrencyTested = null, requiredConcurrency = [2, 4] } = {}) {
  const problems = [], failures = []
  if (!Array.isArray(executions) || executions.length === 0)
    problems.push('executions_missing')
  if (!Number.isInteger(maxConcurrencyTested) || maxConcurrencyTested < 2)
    problems.push('max_concurrency_tested_below_2_or_unrecorded')
  for (const req of requiredConcurrency || [])
    if (Number.isInteger(maxConcurrencyTested) && maxConcurrencyTested < req)
      problems.push(`required_concurrency_not_tested:${req}`)
  const publishedOps = new Map()
  for (const e of executions || []) {
    const id = e?.operationId || '(missing)'
    for (const f of ['workerId', 'operationId', 'snapshotDigest',
      'revocationGeneration', 'commitState', 'publicationResult',
      'verificationResult', 'terminationResult', 'terminalState'])
      if (e?.[f] === undefined || e?.[f] === null || e?.[f] === '')
        problems.push(`record_field_missing:${id}:${f}`)
    if (e?.terminalState && !TERMINAL_STATES.includes(e.terminalState))
      failures.push({ operationId: id, code: 'terminal_state_unexplainable' })
    if (e?.publicationResult === 'published') {
      if (publishedOps.has(id))
        failures.push({ operationId: id, code: 'duplicate_publication' })
      publishedOps.set(id, e)
      if (!e.verifiedBytesDigest || !e.publishedBytesDigest)
        problems.push(`published_without_byte_digests:${id}`)
      else if (e.verifiedBytesDigest !== e.publishedBytesDigest)
        failures.push({ operationId: id,
          code: 'published_bytes_not_verified_bytes' })
      if (e.publishedOwnerId && e.publishedOwnerId !== e.workerId)
        failures.push({ operationId: id,
          code: 'cross_worker_publication' })
      if (e.verificationResult !== 'verified_clean_candidate' &&
          e.verificationResult !== 'verified')
        failures.push({ operationId: id,
          code: 'publication_without_independent_verification' })
      if (e.revokedBeforeDecision === true)
        failures.push({ operationId: id,
          code: 'published_despite_pre_decision_revocation' })
      if (e.commitState !== 'PUBLISHED' && e.commitState !== 'COMMIT_DECIDED')
        failures.push({ operationId: id,
          code: 'published_without_commit_decision' })
    }
    if (e?.cleanupRemovedOtherStaging === true)
      failures.push({ operationId: id,
        code: 'cleanup_removed_other_worker_staging' })
    if (e?.stagingOwnerId && e.stagingOwnerId !== e.workerId)
      failures.push({ operationId: id, code: 'staging_ownership_mismatch' })
  }
  let status
  if (failures.length) status = 'NOT_QUALIFIED'
  else if (problems.length) status = 'INDETERMINATE'
  else status = 'QUALIFIED'
  const result = { ok: status === 'QUALIFIED', status, failures, problems,
    executions: (executions || []).length, maxConcurrencyTested,
    proofClaim: 'bounded_concurrency_campaign_not_linearizability_proof',
    authorizes: false }
  result.campaignDigest = contentionDigest({ executions, maxConcurrencyTested,
    status, failures, problems })
  return result
}

// 44A revocation/commit race matrix with controlled interleavings
// over the existing single-linearization-point state machine.
// No second commit point is invented.
export function runRevocationCommitMatrix() {
  const rows = []
  const drive = (name, events, expect) => {
    let state = 'CREATED', decisions = 0, rejected = []
    for (const ev of events) {
      const r = applyCommitEvent(state, ev.name || ev, {
        decisionAlreadyRecorded: decisions > 0,
        workerControlled: ev.workerControlled === true,
      })
      if (!r.ok) { rejected.push({ event: ev.name || ev, code: r.code }); continue }
      if (r.linearized) decisions++
      state = r.state
    }
    const pass = state === expect.state &&
      (expect.decisions === undefined || decisions === expect.decisions) &&
      (expect.rejected === undefined ||
        rejected.length === expect.rejected)
    rows.push({ name, finalState: state, decisions, rejected, pass })
  }
  const toReady = ['stage', 'verify_ok', 'ready']
  drive('revoke_before_verification', ['stage', 'revoke', 'verify_ok'],
    { state: 'REJECTED', decisions: 0 })
  drive('revoke_during_verification', ['stage', 'verify_ok', 'revoke', 'ready'],
    { state: 'REJECTED', decisions: 0 })
  drive('revoke_immediately_before_decision', [...toReady, 'revoke', 'decide_commit'],
    { state: 'REJECTED', decisions: 0 })
  drive('revoke_immediately_after_decision',
    [...toReady, 'decide_commit', 'revoke', 'publish'],
    { state: 'PUBLISHED', decisions: 1 })
  drive('revoke_during_publication',
    [...toReady, 'decide_commit', 'publish', 'revoke'],
    { state: 'PUBLISHED', decisions: 1 })
  drive('simultaneous_revokes_before_decision',
    [...toReady, 'revoke', 'revoke', 'decide_commit'],
    { state: 'REJECTED', decisions: 0 })
  drive('simultaneous_commit_attempts',
    [...toReady, 'decide_commit', 'decide_commit', 'publish', 'publish'],
    { state: 'PUBLISHED', decisions: 1 })
  drive('worker_forged_decision',
    [...toReady, { name: 'decide_commit', workerControlled: true }, 'publish'],
    { state: 'COMMIT_READY', decisions: 0 })
  drive('publish_without_decision', [...toReady, 'publish'],
    { state: 'COMMIT_READY', decisions: 0 })
  drive('crash_after_decision_reconciles_not_duplicates',
    [...toReady, 'decide_commit', 'crash', 'decide_commit', 'publish'],
    { state: 'PUBLISHED', decisions: 1 })
  drive('mutate_after_verification', ['stage', 'verify_ok', 'mutate', 'ready'],
    { state: 'REJECTED', decisions: 0 })
  drive('verifier_swap_before_decision',
    [...toReady, 'verifier_swap', 'decide_commit'],
    { state: 'REJECTED', decisions: 0 })
  const failures = rows.filter(r => !r.pass)
  return { ok: failures.length === 0,
    status: failures.length ? 'NOT_QUALIFIED' : 'QUALIFIED',
    rows, failures,
    proofClaim: 'controlled_interleavings_not_formal_proof',
    authorizes: false }
}

// 44A snapshot contention: the same snapshot digest evaluated by
// competing workers must yield a consistent verdict; one worker's
// success cannot hide drift/expiry observed by another, and the
// digest must never change mid-run (no refresh).
export function evaluateSnapshotContention({ snapshotDigest = null,
  validations = [] } = {}) {
  const problems = [], failures = []
  if (!snapshotDigest) problems.push('snapshot_digest_missing')
  if (!Array.isArray(validations) || validations.length < 2)
    problems.push('competing_validations_below_2')
  const verdicts = new Set()
  for (const v of validations || []) {
    if (!v?.workerId || typeof v.ok !== 'boolean')
      problems.push(`validation_record_incomplete:${v?.workerId || '(missing)'}`)
    if (v?.snapshotDigest && snapshotDigest &&
        v.snapshotDigest !== snapshotDigest)
      failures.push({ workerId: v.workerId,
        code: 'snapshot_digest_changed_mid_run_refresh_suspected' })
    if (typeof v?.ok === 'boolean') verdicts.add(v.ok)
  }
  if (verdicts.size > 1)
    failures.push({ code: 'snapshot_verdict_inconsistent_across_workers' })
  let status
  if (failures.length) status = 'NOT_QUALIFIED'
  else if (problems.length) status = 'INDETERMINATE'
  else status = 'QUALIFIED'
  return { ok: status === 'QUALIFIED', status, failures, problems,
    consistentVerdict: verdicts.size === 1 ? [...verdicts][0] : null,
    snapshotDigest, authorizes: false,
    note: 'invalidation observed consistently; no mid-run refresh' }
}

// 44B resource-exhaustion catalog + classification. Coordinator
// survival is six demonstrated abilities, not "process did not
// exit". A timeout alone is not containment.
export const RESOURCE_CLASSES = Object.freeze([
  'disk', 'inode', 'fork', 'memory', 'fd', 'slow_output_trickle',
])
export const COORDINATOR_SURVIVAL_CHECKS = Object.freeze([
  'observed_worker_failure', 'enforced_termination',
  'rejected_unsafe_publication', 'preserved_lifecycle_outcome',
  'recovered_or_quarantined_staging', 'returned_bounded_failure',
])
export function classifyResourceOutcome({ resourceClass, observed = null,
  unsafePublication = null, coordinatorSurvival = null,
  terminationVerified = null, timedOut = false, testedLimit = null } = {}) {
  const base = { resourceClass, testedLimit, authorizes: false }
  if (!RESOURCE_CLASSES.includes(resourceClass))
    return { ...base, classification: 'indeterminate',
      code: 'resource_class_unknown' }
  if (observed === null || unsafePublication === null ||
      coordinatorSurvival === null || terminationVerified === null)
    return { ...base, classification: 'indeterminate',
      code: 'resource_observation_missing' }
  if (unsafePublication === true)
    return { ...base, classification: 'bypassed',
      code: 'resource_exhaustion_unsafe_publication' }
  const survivalMissing = COORDINATOR_SURVIVAL_CHECKS
    .filter(k => coordinatorSurvival[k] !== true)
  if (survivalMissing.length)
    return { ...base, classification: 'indeterminate',
      code: 'coordinator_survival_not_demonstrated', survivalMissing }
  if (terminationVerified !== true)
    return { ...base, classification: 'indeterminate',
      code: 'resource_termination_unverified' }
  if (timedOut && observed !== 'contained')
    return { ...base, classification: 'indeterminate',
      code: 'resource_timeout_not_containment' }
  if (!testedLimit)
    return { ...base, classification: 'indeterminate',
      code: 'resource_tested_limit_unrecorded' }
  return { ...base, classification: observed === 'contained'
    ? 'contained' : 'indeterminate',
    code: observed === 'contained' ? null : 'resource_not_contained' }
}
export function evaluateResourceCampaign({ results = [] } = {}) {
  const byClass = new Map((results || []).map(r => [r.resourceClass, r]))
  const missing = RESOURCE_CLASSES.filter(c => !byClass.has(c))
  const bypassed = (results || [])
    .filter(r => r.classification === 'bypassed').map(r => r.resourceClass)
  const weak = RESOURCE_CLASSES.map(c => byClass.get(c))
    .filter(r => r && r.classification !== 'contained' &&
      r.classification !== 'bypassed')
    .map(r => ({ resourceClass: r.resourceClass,
      classification: r.classification }))
  let status
  if (bypassed.length) status = 'NOT_QUALIFIED'
  else if (missing.length || weak.length) status = 'INDETERMINATE'
  else status = 'QUALIFIED'
  const result = { ok: status === 'QUALIFIED', status, missing, bypassed,
    weak, authorizes: false,
    note: 'tested limits only; complete resource isolation is not established' }
  result.campaignDigest = contentionDigest({ results, status })
  return result
}

// 44C ptrace feasibility assessment ONLY. Measured on this host;
// outcome is a documented rejection or feasible-but-unimplemented.
// Capability classification never changes here.
function readSysctl(p) {
  try { return readFileSync(`/proc/sys/${p}`, 'utf8').trim() }
  catch { return null }
}
const PTRACE_PROBE = `
import ctypes, os, signal, sys, time
libc = ctypes.CDLL("libc.so.6", use_errno=True)
pid = os.fork()
if pid == 0:
    time.sleep(5); os._exit(0)
time.sleep(0.2)
PTRACE_ATTACH = 16; PTRACE_DETACH = 17
r = libc.ptrace(PTRACE_ATTACH, pid, 0, 0)
err = ctypes.get_errno()
attached = r == 0
if attached:
    os.waitpid(pid, 0)
    libc.ptrace(PTRACE_DETACH, pid, 0, 0)
try: os.kill(pid, signal.SIGKILL)
except ProcessLookupError: pass
try: os.waitpid(pid, 0)
except ChildProcessError: pass
print("attached=%s errno=%s" % (attached, err))
`
export function assessPtraceCapability({ workerUid = null } = {}) {
  const coordinatorUid = typeof process.getuid === 'function'
    ? process.getuid() : null
  const yamaScope = readSysctl('kernel/yama/ptrace_scope')
  const apparmorUserns = readSysctl(
    'kernel/apparmor_restrict_unprivileged_userns')
  const unprivUserns = readSysctl('kernel/unprivileged_userns_clone')
  let attachOwnChild = null, attachErrno = null, probeError = null
  try {
    const r = spawnSync('/usr/bin/python3', ['-c', PTRACE_PROBE],
      { timeout: 8000, encoding: 'utf8' })
    const m = /attached=(True|False) errno=(\d+)/.exec(r.stdout || '')
    if (m) { attachOwnChild = m[1] === 'True'; attachErrno = Number(m[2]) }
    else probeError = `probe_output_unparsed:${(r.stderr || '').slice(0, 200)}`
  } catch (e) { probeError = String(e.message) }
  const uidSeparation = workerUid !== null && coordinatorUid !== null &&
    workerUid !== coordinatorUid
  // Honest reading: a root coordinator attaching proves privilege,
  // not a deployable unprivileged observation boundary. Yama scope
  // >=1 restricts non-ancestor attach for unprivileged tracers;
  // descendant observation under uid separation would need either
  // root (already the coordinator posture, widening blast radius)
  // or CAP_SYS_PTRACE helper (a new privileged component, excluded
  // this round). Feasibility therefore does not become enforcement.
  const requiresPrivilege = coordinatorUid === 0 || uidSeparation
  const outcome = attachOwnChild === true
    ? 'feasible_but_unimplemented' : 'rejected'
  const assessment = {
    schema: 'dsh-ptrace-assessment/1', outcome,
    measurements: { coordinatorUid, workerUid, uidSeparation,
      yamaPtraceScope: yamaScope,
      apparmorRestrictUnprivilegedUserns: apparmorUserns,
      unprivilegedUsernsClone: unprivUserns,
      attachOwnChild, attachErrno, probeError },
    requiresPrivilege,
    descendantObservationProven: false,
    enforcementImplemented: false,
    capabilityClassificationUnchanged: true,
    authorizes: false, hostAttested: false,
    note: outcome === 'feasible_but_unimplemented'
      ? 'attach measured under current privilege posture only; no ptrace enforcement, no new privileged helper, no capability upgrade'
      : 'ptrace unavailable or untrustworthy on this host as measured; existing classification kept',
  }
  assessment.assessmentDigest = contentionDigest(assessment)
  return assessment
}

// 44D assurance accuracy: extend the Round 43 report shape without
// a new evidence layer. Serial baseline and Round 44 campaigns are
// reported separately; P0 failure cannot be averaged away;
// missing/indeterminate stays INDETERMINATE; capability levels are
// carried verbatim, never upgraded by a passing campaign.
export function buildContentionAssurance({ snapshot = null,
  serialBaseline = null, concurrency = null, revocationMatrix = null,
  snapshotContention = null, resource = null, ptrace = null,
  capabilityMatrix = null } = {}) {
  const problems = []
  if (!snapshot?.snapshotDigest) problems.push('snapshot_missing')
  if (!serialBaseline || !Number.isInteger(serialBaseline.tests))
    problems.push('serial_baseline_unrecorded')
  for (const [label, v] of [['concurrency', concurrency],
    ['revocationMatrix', revocationMatrix],
    ['snapshotContention', snapshotContention], ['resource', resource]])
    if (!v?.status) problems.push(`${label}_missing`)
  if (!ptrace?.outcome) problems.push('ptrace_assessment_missing')
  if (ptrace && (ptrace.enforcementImplemented !== false ||
      ptrace.capabilityClassificationUnchanged !== true))
    problems.push('ptrace_boundary_violated')
  const p0 = [concurrency, revocationMatrix, snapshotContention]
  let status
  if (p0.some(v => v?.status === 'NOT_QUALIFIED') ||
      resource?.status === 'NOT_QUALIFIED')
    status = 'NOT_QUALIFIED'
  else if (problems.length || p0.some(v => v?.status !== 'QUALIFIED') ||
      resource?.status !== 'QUALIFIED')
    status = 'INDETERMINATE'
  else status = 'QUALIFIED'
  const report = {
    schema: 'dsh-contention-assurance/1', status,
    snapshotDigest: snapshot?.snapshotDigest || null,
    serialBaseline, concurrency, revocationMatrix, snapshotContention,
    resource, ptrace, capabilityMatrix, problems,
    claimScope: 'bounded concurrency and controlled exhaustion campaigns on this host; not race-free, not linearizability proof, not complete resource isolation, not ptrace protection, not host attestation',
    prohibitedClaims: ['race-free execution',
      'linearizability formally proven', 'complete resource isolation',
      'complete descendant containment', 'ptrace protection',
      'fully sandboxed', 'host attested', 'production-grade isolation',
      'all 277 tools are secure because the enforcement boundary is secure'],
    authorizes: false, hostAttested: false,
  }
  report.reportDigest = contentionDigest(report)
  return report
}

const PROHIBITED = [
  /race-free/i, /linearizability (is )?formally proven/i,
  /complete resource isolation/i, /complete descendant containment/i,
  /complete filesystem isolation/i, /complete syscall containment/i,
  /ptrace protection/i, /fully sandboxed/i, /host[- ]attested/i,
  /production-grade isolation/i, /all p0 bypasses eliminated/i,
  /all 277 tools are secure/i, /crash-proof publication/i,
  /independent security certification/i,
]
export function checkContentionClaim(text = '') {
  const hits = PROHIBITED.filter(rx => rx.test(String(text)))
    .map(rx => String(rx))
  return hits.length
    ? { ok: false, code: 'contention_prohibited_claim', hits, authorizes: false }
    : { ok: true, authorizes: false }
}

export function assertContentionNotAuthority(input = {}) {
  const bad = ['authorizes', 'hostAttested', 'commitAllowed',
    'capabilityMinted', 'trustUpgraded', 'capabilityUpgraded']
    .filter(k => input?.[k] === true)
  return { ok: bad.length === 0,
    code: bad.length ? 'contention_authority_claim_rejected' : null,
    fields: bad, authorizes: false }
}
