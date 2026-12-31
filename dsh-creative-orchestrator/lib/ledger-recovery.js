// Round 32: cross-ledger failure recovery. GPT binding decisions:
// ambiguous recovery never restores authority; a torn revocation tail
// is quarantined, never silently truncated; an indeterminate
// single-use consumption is permanently unusable; clock rollback
// blocks irreversible operations; recovery is idempotent (verifying
// twice yields the same report digest and writes nothing).
import { canonicalize } from './evidence-envelope.js'
import { createHash } from 'node:crypto'
import {
  existsSync, readFileSync, writeFileSync, appendFileSync, openSync,
  closeSync, fsyncSync, unlinkSync, mkdirSync,
} from 'node:fs'
import { dirname, join } from 'node:path'

const H = (domain, v) => 'sha256:' + createHash('sha256')
  .update(domain + '\n' + canonicalize(v)).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })
export const RECOVERY_STATUSES = ['clean', 'quarantined', 'forked',
  'corrupt', 'indeterminate']

// Durable JSONL append: write + fsync before returning. Callers hold
// the writer lock; sequence/chain fields come from the record itself.
export function appendLedgerRecord(path, record) {
  mkdirSync(dirname(path), { recursive: true, mode: 0o700 })
  const fd = openSync(path, 'a', 0o600)
  try {
    writeFileSync(fd, JSON.stringify(record) + '\n')
    fsyncSync(fd)
  } finally { closeSync(fd) }
  return { ok: true }
}

// Verify one JSONL ledger file. Distinguishes: torn final append
// (quarantined tail, never truncated), historical corruption,
// fork (same sequence, different digest / two children of one head),
// replay (exact duplicate record), sequence gaps (deleted record).
export function verifyLedgerFile(path, { ledgerType, verifyChain } = {}) {
  const base = { ledgerType, verifiedHead: null, verifiedSequence: 0,
    quarantinedTail: false, forkDetected: false, duplicateRecords: 0,
    replayDetected: false, indeterminateTransactions: [] }
  if (!existsSync(path)) {
    return finish({ ...base, recoveryStatus: 'clean', missing: true })
  }
  const raw = readFileSync(path, 'utf8')
  const lines = raw.split('\n')
  const records = []
  let tornTail = false
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line === '') {
      if (i !== lines.length - 1) {
        return finish({ ...base, recoveryStatus: 'corrupt',
          reason: 'blank_line_in_ledger', atLine: i + 1 })
      }
      continue
    }
    try { records.push(JSON.parse(line)) } catch {
      // Unparseable final line = torn append. Anything earlier is
      // historical corruption. Neither is silently discarded.
      const isTail = lines.slice(i + 1).every(l => l === '')
      if (isTail) { tornTail = true; break }
      return finish({ ...base, recoveryStatus: 'corrupt',
        reason: 'historical_record_unparseable', atLine: i + 1 })
    }
  }
  // Fork / replay / gap analysis over parsed records.
  const bySeq = new Map()
  let duplicates = 0
  for (const r of records) {
    const seq = r.recordedSequence
    if (!Number.isInteger(seq)) {
      return finish({ ...base, recoveryStatus: 'corrupt',
        reason: 'record_sequence_missing' })
    }
    if (bySeq.has(seq)) {
      if (bySeq.get(seq).recordDigest === r.recordDigest) duplicates++
      else return finish({ ...base, recoveryStatus: 'forked',
        forkDetected: true, reason: 'same_sequence_different_digest', atSequence: seq })
    } else bySeq.set(seq, r)
  }
  const seqs = [...bySeq.keys()].sort((a, b) => a - b)
  for (let i = 0; i < seqs.length; i++) {
    if (seqs[i] !== i + 1) {
      return finish({ ...base, recoveryStatus: 'corrupt',
        reason: 'sequence_gap_deleted_record', atSequence: i + 1 })
    }
  }
  const ordered = seqs.map(s => bySeq.get(s))
  if (typeof verifyChain === 'function' && ordered.length) {
    const v = verifyChain(ordered)
    if (!v.ok) {
      return finish({ ...base, recoveryStatus: 'corrupt', reason: v.code })
    }
  }
  const head = ordered.length ? ordered[ordered.length - 1] : null
  return finish({
    ...base,
    verifiedHead: head ? head.recordDigest : null,
    verifiedSequence: head ? head.recordedSequence : 0,
    quarantinedTail: tornTail,
    duplicateRecords: duplicates,
    replayDetected: duplicates > 0,
    // A torn tail on any authoritative ledger quarantines it: the
    // possibly-durable intent (revocation / consumption) is unknown.
    recoveryStatus: tornTail ? 'quarantined' : 'clean',
    records: ordered,
  })
}

function finish(report) {
  const { records, ...rest } = report
  rest.authoritativeOperationsAllowed = rest.recoveryStatus === 'clean'
  rest.recoveryDigest = H('DSH:RECOVERY-REPORT:V1', rest)
  return { ok: rest.recoveryStatus === 'clean', ...rest,
    ...(records ? { records } : {}) }
}

// --- Single-use authorization consumption (durable, monotonic) ---
// States: unused (no intent record) / consumed (intent+completion) /
// consumption_indeterminate (intent without completion, or torn tail
// after intent). Indeterminate is permanently unusable: absence of a
// completion record never proves non-consumption.
export function consumptionState(records = [], authorizationDigest, { tornTail = false } = {}) {
  let intent = false, completed = false
  for (const r of records) {
    if (r.authorizationDigest !== authorizationDigest) continue
    if (r.event === 'consumption_intent') intent = true
    if (r.event === 'consumption_completed') completed = true
  }
  if (completed) return { state: 'consumed', usable: false }
  if (intent) return { state: 'consumption_indeterminate', usable: false,
    detail: 'intent durable without completion; require a new authorization' }
  if (tornTail) return { state: 'consumption_indeterminate', usable: false,
    detail: 'torn ledger tail may hide a consumption intent' }
  return { state: 'unused', usable: true }
}

// --- Trusted-time high-water mark (clock rollback blocks) ---
export function checkTrustedTime(hwmPath, trustedNow, { toleranceMs = 0 } = {}) {
  if (!Number.isFinite(trustedNow)) return fail('trusted_now_required')
  let hwm = null
  if (existsSync(hwmPath)) {
    try { hwm = JSON.parse(readFileSync(hwmPath, 'utf8')).highWaterMark } catch {
      return fail('trusted_time_unavailable', { reason: 'high_water_mark_unreadable' })
    }
  }
  if (Number.isFinite(hwm) && trustedNow < hwm - toleranceMs) {
    return fail('trusted_time_unavailable',
      { reason: 'clock_rollback', highWaterMark: hwm, trustedNow })
  }
  // Advance durably before authorizing the irreversible operation.
  if (!Number.isFinite(hwm) || trustedNow > hwm) {
    mkdirSync(dirname(hwmPath), { recursive: true, mode: 0o700 })
    const fd = openSync(hwmPath, 'w', 0o600)
    try {
      writeFileSync(fd, JSON.stringify({ highWaterMark: trustedNow }) + '\n')
      fsyncSync(fd)
    } finally { closeSync(fd) }
  }
  return { ok: true, highWaterMark: Math.max(hwm ?? trustedNow, trustedNow) }
}

// --- Single-writer lock (OS-backed O_EXCL lockfile) ---
export function acquireWriterLock(dir, owner) {
  mkdirSync(dir, { recursive: true, mode: 0o700 })
  const lockPath = join(dir, '.writer-lock')
  try {
    const fd = openSync(lockPath, 'wx', 0o600)
    writeFileSync(fd, JSON.stringify({ owner, pid: process.pid }) + '\n')
    fsyncSync(fd); closeSync(fd)
  } catch {
    let holder = null
    try { holder = JSON.parse(readFileSync(lockPath, 'utf8')) } catch {}
    return fail('writer_lock_held', { holder })
  }
  let released = false
  return { ok: true, lockPath, release() {
    if (released) return
    released = true
    try {
      const cur = JSON.parse(readFileSync(lockPath, 'utf8'))
      if (cur.owner === owner && cur.pid === process.pid) unlinkSync(lockPath)
    } catch {}
  } }
}

// Cross-ledger recovery: verify each ledger, aggregate honestly.
// Only all-clean permits authoritative operations. Idempotent:
// pure verification, no writes, same input -> same digest.
export function recoverLedgers(specs = []) {
  const reports = specs.map(s => {
    const { records, ...r } = verifyLedgerFile(s.path, s)
    return r
  })
  const worst = reports.some(r => r.recoveryStatus === 'forked') ? 'forked'
    : reports.some(r => r.recoveryStatus === 'corrupt') ? 'corrupt'
    : reports.some(r => r.recoveryStatus === 'indeterminate') ? 'indeterminate'
    : reports.some(r => r.recoveryStatus === 'quarantined') ? 'quarantined'
    : 'clean'
  const body = {
    schemaVersion: 'dsh-ledger-recovery/1',
    recoveryStatus: worst,
    authoritativeOperationsAllowed: worst === 'clean',
    ledgers: reports,
    label: worst === 'clean' ? 'recovery_clean' : 'recovery_not_clean',
  }
  body.recoveryDigest = H('DSH:CROSS-LEDGER-RECOVERY:V1', body)
  return { ok: worst === 'clean', ...body }
}
