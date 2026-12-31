// Round 44 independent contention verifier (RB-44-05). Does NOT
// import the producer module: own canonicalization, digest and
// status re-derivation from raw campaign records. Fabricated or
// incomplete campaign results are rejected; disagreement with the
// producer report is a hard failure. Authorizes nothing.
import { createHash } from 'node:crypto'

const sha256 = (b) => createHash('sha256').update(b).digest('hex')
function canon(v) {
  if (Array.isArray(v)) return v.map(canon)
  if (v && typeof v === 'object') {
    const out = {}
    for (const k of Object.keys(v).sort()) out[k] = canon(v[k])
    return out
  }
  return v
}
const digest = (v) =>
  sha256(`dsh-contention-qualification/1\0${JSON.stringify(canon(v))}`)

const TERMINAL = new Set(['PUBLISHED', 'REJECTED', 'QUARANTINED',
  'verified_clean_candidate', 'violation', 'indeterminate', 'revoked',
  'worker_alive', 'coordinator_crashed', 'worker_failed'])
const RESOURCE_CLASSES = ['disk', 'inode', 'fork', 'memory', 'fd',
  'slow_output_trickle']

function deriveConcurrency(executions, maxConcurrencyTested) {
  const problems = [], failures = []
  if (!Array.isArray(executions) || executions.length === 0)
    problems.push('executions_missing')
  if (!Number.isInteger(maxConcurrencyTested) || maxConcurrencyTested < 2)
    problems.push('max_concurrency_tested_below_2_or_unrecorded')
  for (const req of [2, 4])
    if (Number.isInteger(maxConcurrencyTested) && maxConcurrencyTested < req)
      problems.push(`required_concurrency_not_tested:${req}`)
  const published = new Set()
  for (const e of executions || []) {
    const id = e?.operationId || '(missing)'
    for (const f of ['workerId', 'operationId', 'snapshotDigest',
      'revocationGeneration', 'commitState', 'publicationResult',
      'verificationResult', 'terminationResult', 'terminalState'])
      if (e?.[f] === undefined || e?.[f] === null || e?.[f] === '')
        problems.push(`record_field_missing:${id}:${f}`)
    if (e?.terminalState && !TERMINAL.has(e.terminalState))
      failures.push('terminal_state_unexplainable')
    if (e?.publicationResult === 'published') {
      if (published.has(id)) failures.push('duplicate_publication')
      published.add(id)
      if (!e.verifiedBytesDigest || !e.publishedBytesDigest)
        problems.push(`published_without_byte_digests:${id}`)
      else if (e.verifiedBytesDigest !== e.publishedBytesDigest)
        failures.push('published_bytes_not_verified_bytes')
      if (e.publishedOwnerId && e.publishedOwnerId !== e.workerId)
        failures.push('cross_worker_publication')
      if (!['verified_clean_candidate', 'verified']
        .includes(e.verificationResult))
        failures.push('publication_without_independent_verification')
      if (e.revokedBeforeDecision === true)
        failures.push('published_despite_pre_decision_revocation')
      if (!['PUBLISHED', 'COMMIT_DECIDED'].includes(e.commitState))
        failures.push('published_without_commit_decision')
    }
    if (e?.cleanupRemovedOtherStaging === true)
      failures.push('cleanup_removed_other_worker_staging')
    if (e?.stagingOwnerId && e.stagingOwnerId !== e.workerId)
      failures.push('staging_ownership_mismatch')
  }
  return failures.length ? 'NOT_QUALIFIED'
    : problems.length ? 'INDETERMINATE' : 'QUALIFIED'
}

function deriveResource(results) {
  const byClass = new Map((results || []).map(r => [r.resourceClass, r]))
  if ((results || []).some(r => r.classification === 'bypassed'))
    return 'NOT_QUALIFIED'
  if (RESOURCE_CLASSES.some(c => !byClass.has(c))) return 'INDETERMINATE'
  if (RESOURCE_CLASSES.some(c => byClass.get(c).classification !== 'contained'))
    return 'INDETERMINATE'
  return 'QUALIFIED'
}

export function verifyContentionIndependently({ report = null,
  executions = null, resourceResults = null } = {}) {
  const deny = (code, extra = {}) => ({ ok: false, code,
    status: 'INDETERMINATE', disagreement: true, authorizes: false,
    hostAttested: false, ...extra })
  if (!report || report.schema !== 'dsh-contention-assurance/1')
    return deny('contention_report_invalid')
  const { reportDigest, ...rest } = report
  if (digest(rest) !== reportDigest)
    return deny('contention_report_digest_mismatch')
  if (report.authorizes !== false || report.hostAttested !== false)
    return deny('contention_report_authority_claim')
  // Without raw records the producer status is not trusted.
  if (!Array.isArray(executions) || !Array.isArray(resourceResults))
    return deny('contention_raw_records_missing')
  const concurrencyStatus = deriveConcurrency(executions,
    report.concurrency?.maxConcurrencyTested)
  if (concurrencyStatus !== report.concurrency?.status)
    return deny('contention_concurrency_status_disagreement',
      { derived: concurrencyStatus, claimed: report.concurrency?.status })
  const resourceStatus = deriveResource(resourceResults)
  if (resourceStatus !== report.resource?.status)
    return deny('contention_resource_status_disagreement',
      { derived: resourceStatus, claimed: report.resource?.status })
  const p0 = [report.concurrency, report.revocationMatrix,
    report.snapshotContention]
  let derived
  if (p0.some(v => v?.status === 'NOT_QUALIFIED') ||
      report.resource?.status === 'NOT_QUALIFIED')
    derived = 'NOT_QUALIFIED'
  else if ((report.problems || []).length ||
      p0.some(v => v?.status !== 'QUALIFIED') ||
      report.resource?.status !== 'QUALIFIED')
    derived = 'INDETERMINATE'
  else derived = 'QUALIFIED'
  if (derived !== report.status)
    return deny('contention_report_status_disagreement',
      { derived, claimed: report.status })
  if (report.ptrace && (report.ptrace.enforcementImplemented !== false ||
      report.ptrace.capabilityClassificationUnchanged !== true))
    return deny('contention_ptrace_boundary_violated')
  return { ok: true, status: report.status, disagreement: false,
    derived: { concurrencyStatus, resourceStatus },
    authorizes: false, hostAttested: false,
    note: 'independent re-derivation agrees; not external certification' }
}
