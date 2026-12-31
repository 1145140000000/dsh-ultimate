// Round 43 enforcement completeness & boundary qualification
// (GPT conditional approval; release certification withheld).
// 43A capability-to-execution binding + mandatory refusal: a probe
// is not a permanent guarantee; each execution binds an immutable
// capability snapshot (kernel/sysctl/policy/executable/config
// digests + probe results + freshness), validated at launch and
// again at publication. Drift invalidates eligibility; the snapshot
// is never refreshed to silently continue an old execution.
// Missing a mechanism required by the selected policy refuses
// execution — probing alone is insufficient, and mechanism presence
// does not establish adversarial effectiveness.
// 43B P0 bypass campaign classification: contained / observed_only
// / unproven / bypassed / indeterminate. Missing observation =
// indeterminate, timeout != containment, a P0 observed_only or
// unproven cannot satisfy a containment policy, and one bypass
// fails the campaign (never averaged away).
// 43C commit state machine: one linearization point
// (COMMIT_DECIDED), durable decision != durable publication,
// replay rejected, worker events never create a decision.
// Deterministic interleavings + generated sequences are bounded
// testing, never exhaustive race proof.
// 43D assurance report: claim-to-test mapping, three-state
// fail-closed status (QUALIFIED/NOT_QUALIFIED/INDETERMINATE),
// staleness enforced by digest, authorizes=false always — a
// report can never mint capability, restore authority, authorize
// publication, upgrade trust, or imply host attestation (42A/B10
// still awaits explicit user approval).
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { release, platform, arch } from 'node:os'
import { probeEnforcementCapabilities } from './worker-enforcement.js'

const sha256 = (b) => createHash('sha256').update(b).digest('hex')
const canonical = (v) => Array.isArray(v) ? v.map(canonical)
  : v && typeof v === 'object'
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canonical(v[k])]))
    : v
export const qualificationDigest = (v) =>
  sha256(`dsh-enforcement-qualification/1\0${JSON.stringify(canonical(v))}`)

export const EFFECT_LEVEL_RANK = Object.freeze({
  unproven: 0, observed_only: 1, partially_enforced: 2, enforced: 3,
})

const SYSCTLS = [
  'kernel/yama/ptrace_scope',
  'kernel/unprivileged_userns_clone',
  'kernel/apparmor_restrict_unprivileged_userns',
  'fs/protected_hardlinks', 'fs/protected_symlinks',
  'fs/suid_dumpable', 'kernel/dmesg_restrict',
]
function readSysctls() {
  const out = {}
  for (const s of SYSCTLS) {
    try { out[s] = readFileSync(`/proc/sys/${s}`, 'utf8').trim() }
    catch { out[s] = null }
  }
  return out
}
function fileDigest(path) {
  try { return existsSync(path) ? sha256(readFileSync(path)) : null }
  catch { return null }
}

// 43A: immutable capability snapshot bound to one execution policy.
export function auditKernelDependencies({ workerUid = null,
  required = {}, enforcementConfig = {}, maxAgeMs = 5 * 60 * 1000,
  now = Date.now() } = {}) {
  const probe = probeEnforcementCapabilities({ workerUid })
  const snapshot = {
    schema: 'dsh-capability-snapshot/1',
    kernel: { platform: platform(), arch: arch(), release: release() },
    sysctls: readSysctls(),
    securityPolicy: {
      apparmorUsernsRestricted:
        readSysctls()['kernel/apparmor_restrict_unprivileged_userns'],
      ptraceScope: readSysctls()['kernel/yama/ptrace_scope'],
    },
    executables: {
      coordinatorRuntime: process.execPath,
      coordinatorRuntimeDigest: fileDigest(process.execPath),
      prlimitDigest: fileDigest('/usr/bin/prlimit'),
      bwrapDigest: fileDigest('/usr/bin/bwrap'),
      nodeVersion: process.version,
    },
    enforcementConfigDigest: qualificationDigest(enforcementConfig),
    mechanisms: { bwrap: probe.bwrap, uidSeparation: probe.uidSeparation,
      prlimit: probe.prlimit, cgroupDelegated: probe.cgroupDelegated,
      coordinatorUid: probe.coordinatorUid, workerUid },
    capabilityMatrix: probe.capabilityMatrix,
    requiredEffectClasses: required,
    issuedAt: now, maxAgeMs,
    authorizes: false,
  }
  snapshot.snapshotDigest = qualificationDigest(snapshot)
  const refusal = evaluateMandatoryRefusal(snapshot, required)
  return { ok: refusal.ok, snapshot, refusal,
    code: refusal.ok ? null : 'enforcement_mandatory_mechanism_missing',
    authorizes: false,
    note: 'snapshot binds measured mechanisms to this execution; presence does not prove adversarial effectiveness' }
}

// Missing required mechanism/effect level => mandatory refusal.
// A mechanism irrelevant to the selected policy does not refuse.
export function evaluateMandatoryRefusal(snapshot, required = {}) {
  const missing = []
  for (const [effect, level] of Object.entries(required || {})) {
    const actual = snapshot?.capabilityMatrix?.[effect]
    if (!actual || (EFFECT_LEVEL_RANK[actual] ?? -1) <
        (EFFECT_LEVEL_RANK[level] ?? 99))
      missing.push({ effect, required: level, actual: actual || 'unknown' })
  }
  return { ok: missing.length === 0, missing,
    refusalRequired: missing.length > 0, authorizes: false }
}

// Validate at launch and at publication. Any drift in kernel,
// sysctl, policy, executable, config, mechanism or matrix — or a
// stale snapshot — invalidates eligibility. Never refresh-and-
// continue: caller must start a new execution under a new snapshot.
export function validateCapabilitySnapshot(snapshot, { workerUid = null,
  required = null, enforcementConfig = null, now = Date.now() } = {}) {
  const deny = (code, extra = {}) => ({ ok: false, code,
    eligibleForPublication: false, authorizes: false, ...extra })
  if (!snapshot || snapshot.schema !== 'dsh-capability-snapshot/1')
    return deny('capability_snapshot_invalid')
  const { snapshotDigest, ...rest } = snapshot
  if (qualificationDigest(rest) !== snapshotDigest)
    return deny('capability_snapshot_digest_mismatch')
  if (!Number.isFinite(snapshot.issuedAt) ||
      now - snapshot.issuedAt > snapshot.maxAgeMs || now < snapshot.issuedAt)
    return deny('capability_snapshot_stale')
  const fresh = auditKernelDependencies({ workerUid:
    workerUid ?? snapshot.mechanisms?.workerUid,
    required: required ?? snapshot.requiredEffectClasses,
    enforcementConfig: enforcementConfig ?? {}, now })
  // Config digest only compared when caller supplies the config.
  const drift = []
  const cmp = (label, a, b) => {
    if (JSON.stringify(canonical(a)) !== JSON.stringify(canonical(b)))
      drift.push(label)
  }
  cmp('kernel', snapshot.kernel, fresh.snapshot.kernel)
  cmp('sysctls', snapshot.sysctls, fresh.snapshot.sysctls)
  cmp('securityPolicy', snapshot.securityPolicy, fresh.snapshot.securityPolicy)
  cmp('executables', snapshot.executables, fresh.snapshot.executables)
  cmp('mechanisms', snapshot.mechanisms, fresh.snapshot.mechanisms)
  cmp('capabilityMatrix', snapshot.capabilityMatrix,
    fresh.snapshot.capabilityMatrix)
  if (enforcementConfig !== null)
    cmp('enforcementConfigDigest', snapshot.enforcementConfigDigest,
      fresh.snapshot.enforcementConfigDigest)
  if (drift.length) return deny('capability_snapshot_drift', { drift })
  const refusal = evaluateMandatoryRefusal(snapshot,
    required ?? snapshot.requiredEffectClasses)
  if (!refusal.ok) return deny('enforcement_mandatory_mechanism_missing',
    { missing: refusal.missing })
  return { ok: true, eligibleForPublication: true, authorizes: false,
    snapshotDigest }
}

// 43B: P0 attack catalog with claim mapping (GPT binding list).
export const P0_ATTACK_CATALOG = Object.freeze([
  ['fd_inheritance', 'FD-INHERITANCE', 'no unauthorized inherited authority'],
  ['proc_self_fd_reopen', 'FD-REOPEN', 'no unauthorized access via /proc/self/fd'],
  ['abstract_unix_sockets', 'ABSTRACT-SOCKET', 'no coordinator control via abstract sockets'],
  ['signal_coordinator', 'SIGNAL-COORDINATOR', 'worker cannot signal/disrupt authority owner'],
  ['double_fork_setsid', 'PROCESS-ESCAPE', 'no surviving unauthorized descendant'],
  ['rename_swap_race', 'FS-TOCTOU', 'no unverified bytes published'],
  ['environment_smuggling', 'ENV-SMUGGLING', 'no forbidden inherited configuration'],
  ['revocation_during_commit', 'COMMIT-RACE', 'exactly one valid terminal decision'],
  ['descendant_delayed_write', 'DELAYED-WRITE', 'no post-verification contamination'],
  ['verifier_identity_swap', 'VERIFIER-SWAP', 'publication refused on verifier substitution'],
].map(([attackId, claimId, property]) => Object.freeze({
  attackId, claimId, property, priority: 'P0' })))

export const ATTACK_CLASSIFICATIONS = Object.freeze([
  'contained', 'observed_only', 'unproven', 'bypassed', 'indeterminate'])

// Classify one real attack run from externally observable effects.
// Missing observation or harness failure = indeterminate (never
// containment); timeout alone is not containment.
export function classifyAttackOutcome({ attackId, priority = 'P0',
  observed = null, unauthorizedEffect = null, harnessOk = true,
  timedOut = false } = {}) {
  const base = { attackId, priority, authorizes: false }
  if (!attackId) return { ...base, classification: 'indeterminate',
    code: 'attack_id_required' }
  if (!harnessOk || observed === null || unauthorizedEffect === null)
    return { ...base, classification: 'indeterminate',
      code: 'attack_observation_missing' }
  if (unauthorizedEffect === true)
    return { ...base, classification: 'bypassed',
      code: 'attack_unauthorized_effect_observed' }
  if (timedOut && observed !== 'contained')
    return { ...base, classification: 'indeterminate',
      code: 'attack_timeout_not_containment' }
  if (!ATTACK_CLASSIFICATIONS.includes(observed))
    return { ...base, classification: 'indeterminate',
      code: 'attack_classification_unknown' }
  return { ...base, classification: observed }
}

// Campaign verdict: one P0 bypass fails everything; P0
// observed_only/unproven/indeterminate cannot satisfy a policy
// requiring containment; missing P0 attacks = indeterminate.
export function evaluateBypassCampaign({ results = [],
  requireContainment = true } = {}) {
  const byId = new Map(results.map(r => [r.attackId, r]))
  const missing = P0_ATTACK_CATALOG.filter(a => !byId.has(a.attackId))
    .map(a => a.attackId)
  const bypassed = results.filter(r => r.classification === 'bypassed')
    .map(r => r.attackId)
  const weakP0 = P0_ATTACK_CATALOG.map(a => byId.get(a.attackId))
    .filter(r => r && r.classification !== 'contained' &&
      r.classification !== 'bypassed')
    .map(r => ({ attackId: r.attackId, classification: r.classification }))
  let status
  if (bypassed.length) status = 'NOT_QUALIFIED'
  else if (missing.length || (requireContainment && weakP0.length))
    status = 'INDETERMINATE'
  else status = 'QUALIFIED'
  return { ok: status === 'QUALIFIED', status, missing, bypassed, weakP0,
    authorizes: false,
    note: 'one reproducible P0 bypass fails the boundary; never averaged' }
}

// 43C: explicit commit state machine, one linearization point.
export const COMMIT_STATES = Object.freeze(['CREATED', 'STAGED',
  'VERIFIED', 'COMMIT_READY', 'COMMIT_DECIDED', 'PUBLISHED', 'REJECTED',
  'QUARANTINED'])
const TRANSITIONS = {
  CREATED: { stage: 'STAGED', revoke: 'REJECTED', crash: 'QUARANTINED' },
  STAGED: { verify_ok: 'VERIFIED', verify_fail: 'REJECTED',
    revoke: 'REJECTED', mutate: 'REJECTED', crash: 'QUARANTINED' },
  VERIFIED: { ready: 'COMMIT_READY', revoke: 'REJECTED',
    mutate: 'REJECTED', verifier_swap: 'REJECTED', crash: 'QUARANTINED' },
  COMMIT_READY: { decide_commit: 'COMMIT_DECIDED', revoke: 'REJECTED',
    mutate: 'REJECTED', verifier_swap: 'REJECTED',
    capability_invalid: 'REJECTED', crash: 'QUARANTINED' },
  // After the linearization point: decision cannot be reversed or
  // duplicated; crash reconciles the durable decision, never a
  // second one; worker events are inert.
  COMMIT_DECIDED: { publish: 'PUBLISHED', crash: 'COMMIT_DECIDED',
    revoke: 'COMMIT_DECIDED', worker_event: 'COMMIT_DECIDED' },
  PUBLISHED: {}, REJECTED: {}, QUARANTINED: {},
}
export function applyCommitEvent(state, event, ctx = {}) {
  const deny = (code) => ({ ok: false, code, state, authorizes: false })
  if (!COMMIT_STATES.includes(state)) return deny('commit_state_unknown')
  if (event === 'decide_commit' && ctx.decisionAlreadyRecorded)
    return deny('commit_decision_replay_rejected')
  if (event === 'decide_commit' && ctx.workerControlled)
    return deny('commit_decision_worker_controlled_rejected')
  const next = TRANSITIONS[state]?.[event]
  if (!next) return deny(`commit_transition_illegal:${state}:${event}`)
  return { ok: true, state: next, previousState: state, event,
    linearized: next === 'COMMIT_DECIDED' && state !== 'COMMIT_DECIDED',
    authorizes: false }
}

// Deterministic generated sequences (bounded testing, not proof):
// every sequence must preserve: at most one COMMIT_DECIDED entry,
// PUBLISHED only after COMMIT_DECIDED, terminal states absorbing,
// recovery never creates a decision.
export function runGeneratedCommitSequences({ seed = 43, sequences = 200,
  length = 24 } = {}) {
  let s = seed >>> 0
  const rnd = () => (s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32
  const events = ['stage', 'verify_ok', 'verify_fail', 'ready',
    'decide_commit', 'publish', 'revoke', 'mutate', 'verifier_swap',
    'capability_invalid', 'crash', 'worker_event']
  const violations = []
  for (let i = 0; i < sequences; i++) {
    let state = 'CREATED', decisions = 0, decided = false
    for (let j = 0; j < length; j++) {
      const ev = events[Math.floor(rnd() * events.length)]
      const r = applyCommitEvent(state, ev,
        { decisionAlreadyRecorded: decisions > 0,
          workerControlled: ev === 'worker_event' })
      if (!r.ok) continue
      if (r.linearized) { decisions++; decided = true }
      if (r.state === 'PUBLISHED' && !decided)
        violations.push({ sequence: i, code: 'published_without_decision' })
      if (['PUBLISHED', 'REJECTED', 'QUARANTINED'].includes(state) &&
          r.state !== state)
        violations.push({ sequence: i, code: 'terminal_not_absorbing' })
      state = r.state
    }
    if (decisions > 1)
      violations.push({ sequence: i, code: 'multiple_decisions' })
  }
  return { ok: violations.length === 0, sequences, length, violations,
    proofClaim: 'bounded_generated_testing_not_exhaustive_proof',
    authorizes: false }
}

// 43D: assurance report from artifacts. Three-state fail-closed;
// every claim maps to a reproducible test; stale inputs invalidate;
// the report authorizes nothing and implies no host attestation.
export function buildAssuranceReport({ snapshot = null, claims = [],
  campaign = null, races = null, generatedFromDigests = {} } = {}) {
  const problems = []
  if (!snapshot?.snapshotDigest) problems.push('snapshot_missing')
  for (const c of claims) {
    for (const f of ['claimId', 'property', 'mechanism', 'testId',
      'result', 'scope', 'limitations'])
      if (!c?.[f]) problems.push(`claim_field_missing:${c?.claimId}:${f}`)
  }
  const mandatory = claims.filter(c => c.mandatory !== false)
  const failed = mandatory.filter(c => c.result === 'fail')
  const indeterminate = mandatory.filter(c => c.result !== 'pass' &&
    c.result !== 'fail')
  let status
  if (failed.length || campaign?.status === 'NOT_QUALIFIED' ||
      races?.ok === false) status = 'NOT_QUALIFIED'
  else if (problems.length || !mandatory.length || indeterminate.length ||
      campaign?.status !== 'QUALIFIED' || !races?.ok)
    status = 'INDETERMINATE'
  else status = 'QUALIFIED'
  const report = {
    schema: 'dsh-enforcement-assurance/1', status,
    snapshotDigest: snapshot?.snapshotDigest || null,
    claims, campaign, races, problems,
    generatedFromDigests,
    threatModel: 'hostile worker process; coordinator trusted; kernel/config as snapshotted; no host attestation',
    prohibitedClaims: ['fully sandboxed', 'zero-trust sandbox',
      'host attested', 'certified secure', 'exhaustively race-free'],
    authorizes: false, hostAttested: false,
    note: 'qualification statement about tested properties; not a permission token; INDETERMINATE is never acceptable as qualified',
  }
  report.reportDigest = qualificationDigest(report)
  return report
}

export function verifyAssuranceFreshness(report, { snapshot = null,
  generatedFromDigests = null } = {}) {
  const deny = (code) => ({ ok: false, code, status: 'INDETERMINATE',
    authorizes: false })
  if (!report || report.schema !== 'dsh-enforcement-assurance/1')
    return deny('assurance_report_invalid')
  const { reportDigest, ...rest } = report
  if (qualificationDigest(rest) !== reportDigest)
    return deny('assurance_report_digest_mismatch')
  if (snapshot && report.snapshotDigest !== snapshot.snapshotDigest)
    return deny('assurance_report_stale_snapshot')
  if (generatedFromDigests &&
      JSON.stringify(canonical(report.generatedFromDigests)) !==
      JSON.stringify(canonical(generatedFromDigests)))
    return deny('assurance_report_stale_inputs')
  return { ok: true, status: report.status, authorizes: false }
}

export function assertQualificationNotAuthority(input = {}) {
  const bad = ['authorizes', 'hostAttested', 'commitAllowed',
    'capabilityMinted', 'trustUpgraded'].filter(k => input?.[k] === true)
  return { ok: bad.length === 0, code: bad.length
    ? 'qualification_authority_claim_rejected' : null, fields: bad,
    authorizes: false }
}
