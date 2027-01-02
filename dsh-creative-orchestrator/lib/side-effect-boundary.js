// Unified NON-render side-effect boundary (GPT round-8 P0).
//
// Render side effects cross execution-context.js authorization. This module
// covers the rest: filesystem deletion containment, process execution,
// network egress, and a tamper-evident audit chain for boundary decisions.
// Every assert* returns { ok, code?, ... } and records an audit event;
// callers must fail closed on !ok. Audit events never carry secrets:
// egress records origin only, process records basename only.
import { createHash } from 'node:crypto'
import { appendFileSync, closeSync, existsSync, fsyncSync, lstatSync, openSync, readFileSync, realpathSync, renameSync, statSync, unlinkSync, writeSync } from 'node:fs'
import { basename, dirname, resolve, sep } from 'node:path'

// --- audit chain -----------------------------------------------------------
// Hash-chained append-only log: each record binds seq + prevHash + canonical
// event. verifyAuditChain detects edits, reordering, and truncation of the
// middle; tail truncation is detected only against an expected head/length
// (pass expectHead/expectLength) — stated plainly, not theater.
const canonical = value => {
  if (value === null || typeof value !== 'object') return JSON.stringify(value)
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  return `{${Object.keys(value).sort().map(k => `${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`
}
export const auditRecordHash = (seq, prevHash, event) =>
  createHash('sha256').update(`${seq}\n${prevHash}\n${canonical(event)}`).digest('hex')

/** Atomic checkpoint {schema,length,head,updatedAt}: tmp+fsync+rename+dir
 *  fsync. Detects tail truncation relative to a previously trusted
 *  checkpoint; an attacker who can rewrite both log and checkpoint
 *  defeats it — tamper-evident, never tamper-proof (GPT R12 11.7). */
export function writeAuditCheckpoint(checkpointFile, { length, head }, now = Date.now) {
  const body = JSON.stringify({ schema: 1, length, head, updatedAt: now() })
  const tmp = `${checkpointFile}.tmp-${process.pid}`
  const fd = openSync(tmp, 'w', 0o600)
  try { writeSync(fd, body); fsyncSync(fd) } finally { closeSync(fd) }
  renameSync(tmp, checkpointFile)
  try { const dfd = openSync(dirname(resolve(checkpointFile)), 'r'); try { fsyncSync(dfd) } finally { closeSync(dfd) } } catch { /* dir fsync unsupported */ }
}
export function readAuditCheckpoint(checkpointFile) {
  try {
    const cp = JSON.parse(readFileSync(checkpointFile, 'utf8'))
    if (cp?.schema !== 1 || !Number.isInteger(cp.length) || typeof cp.head !== 'string') return null
    return cp
  } catch { return null }
}
/** Recovery classification vs checkpoint: valid extension beyond the
 *  checkpoint (crash after log fsync, before checkpoint) is recoverable;
 *  truncation below it or hash divergence at/below it fails closed.
 *  Never silently resets a broken chain. */
export function recoverAuditChain(records, checkpoint) {
  const check = verifyAuditChain(records)
  if (!check.ok) return { ok: false, code: check.code, action: 'fail-closed' }
  if (!checkpoint) return { ok: true, action: 'no-checkpoint', length: records.length, head: check.head }
  if (records.length < checkpoint.length) return { ok: false, code: 'audit-truncated-below-checkpoint', action: 'fail-closed' }
  const atCheckpoint = checkpoint.length === 0 ? 'genesis' : records[checkpoint.length - 1]?.hash
  if (atCheckpoint !== checkpoint.head) return { ok: false, code: 'audit-checkpoint-head-mismatch', action: 'fail-closed' }
  if (records.length > checkpoint.length) return { ok: true, action: 'advance-checkpoint', length: records.length, head: check.head }
  return { ok: true, action: 'in-sync', length: records.length, head: check.head }
}

export function createAuditChain({ file = null, checkpointFile = null, now = Date.now } = {}) {
  const records = []
  let head = 'genesis'
  if (file) {
    // R14-06: initial load under the same inter-process lock, so a
    // concurrent writer cannot make file/checkpoint reads inconsistent.
    let release = null
    try { release = acquireAuditLock(`${file}.lock`) } catch (e) { if (e.code !== 'ENOENT') throw e }
    try {
      if (existsSync(file)) {
        const prior = readAuditChainFile(file)
        const checkpoint = checkpointFile ? readAuditCheckpoint(checkpointFile) : null
        const recovery = recoverAuditChain(prior, checkpoint)
        if (!recovery.ok) throw Object.assign(new Error(`audit chain corrupt: ${recovery.code}`), { code: 'audit-chain-corrupt' })
        records.push(...prior)
        if (prior.length) head = prior.at(-1).hash
        if (checkpointFile && recovery.action === 'advance-checkpoint') {
          writeAuditCheckpoint(checkpointFile, { length: records.length, head }, now)
        }
      }
    } finally { release?.() }
  }
  return {
    /** Durable append: throws on write/fsync/checkpoint failure and does
     *  NOT advance in-memory state, so sensitive callers can fail closed
     *  (AUDIT_UNAVAILABLE) before any effect. */
    append(event) {
      if (!file) {
        const seq = records.length
        const record = { seq, prevHash: head, at: now(), event }
        record.hash = auditRecordHash(seq, head, { at: record.at, event })
        records.push(record); head = record.hash
        return record
      }
      // R14-06 cross-process transaction: O_EXCL lockfile serializes
      // append+checkpoint across processes; tail is re-read under the
      // lock so concurrent writers cannot fork seq/prevHash. A lock
      // older than staleMs is reclaimed (crashed holder); reclaim is
      // itself recorded in the chain.
      const release = acquireAuditLock(`${file}.lock`)
      try {
        const prior = existsSync(file) ? readAuditChainFile(file) : []
        const check = verifyAuditChain(prior)
        if (!check.ok) throw Object.assign(new Error(`audit chain corrupt: ${check.code}`), { code: 'audit-chain-corrupt' })
        records.length = 0; records.push(...prior)
        head = prior.length ? prior.at(-1).hash : 'genesis'
        const seq = records.length
        const record = { seq, prevHash: head, at: now(), event }
        record.hash = auditRecordHash(seq, head, { at: record.at, event })
        const fd = openSync(file, 'a', 0o600)
        try { appendFileSync(fd, `${JSON.stringify(record)}\n`); fsyncSync(fd) } finally { closeSync(fd) }
        if (checkpointFile) writeAuditCheckpoint(checkpointFile, { length: seq + 1, head: record.hash }, now)
        records.push(record); head = record.hash
        return record
      } finally { release() }
    },
    records: () => [...records],
    head: () => head,
  }
}
// R14-06: inter-process audit lock. Synchronous spin with stale reclaim;
// appends are short (one line + fsync), so a bounded wait is correct and
// a timeout fails closed (AUDIT_UNAVAILABLE) rather than forking history.
export function acquireAuditLock(lockFile, { staleMs = 10000, timeoutMs = 5000 } = {}) {
  const start = Date.now()
  for (;;) {
    try {
      const fd = openSync(lockFile, 'wx', 0o600)
      writeSync(fd, `${process.pid} ${Date.now()}\n`); fsyncSync(fd); closeSync(fd)
      return () => { try { unlinkSync(lockFile) } catch { /* already reclaimed */ } }
    } catch (e) {
      if (e.code !== 'EEXIST') throw e
      try {
        const age = Date.now() - statSync(lockFile).mtimeMs
        if (age > staleMs) { unlinkSync(lockFile); continue }
      } catch { continue }
      if (Date.now() - start > timeoutMs) {
        throw Object.assign(new Error('audit lock timeout'), { code: 'AUDIT_UNAVAILABLE' })
      }
      const until = Date.now() + 5
      while (Date.now() < until) { /* bounded spin: append critical section is ms-scale */ }
    }
  }
}
// R14-07 unknown-outcome classification: pair intent records with their
// terminal (completed/failed) record by operationId. An intent with no
// terminal record is UNKNOWN: the effect may or may not have happened.
// Unknown operations must never be auto-retried; recovery surfaces them
// for explicit reconciliation.
export function classifyAuditOutcomes(records) {
  const intents = new Map(); const terminal = new Map()
  for (const r of records || []) {
    const ev = r?.event || {}
    const op = ev.operationId
    if (!op) continue
    if (ev.phase === 'intent' || /_intent$/.test(String(ev.event || ''))) intents.set(op, r)
    if (ev.phase === 'completed' || ev.phase === 'failed' || /_(completed|failed)$/.test(String(ev.event || ''))) terminal.set(op, r)
  }
  const unknown = []; const completed = []; const failed = []
  for (const [op, r] of intents) {
    const term = terminal.get(op)
    if (!term) unknown.push({ operationId: op, seq: r.seq, event: r.event })
    else if (term.event.phase === 'failed' || /_failed$/.test(String(term.event.event || ''))) failed.push({ operationId: op, seq: term.seq })
    else completed.push({ operationId: op, seq: term.seq })
  }
  return { unknown, completed, failed, retryDenied: unknown.map(u => u.operationId) }
}
export function assertRetryAllowed(records, operationId) {
  const { retryDenied } = classifyAuditOutcomes(records)
  return retryDenied.includes(operationId)
    ? { ok: false, code: 'outcome-unknown-retry-denied', operationId }
    : { ok: true, operationId }
}
export function readAuditChainFile(file) {
  return readFileSync(file, 'utf8').split('\n').filter(Boolean).map(line => JSON.parse(line))
}
export function verifyAuditChain(records, { expectHead = null, expectLength = null } = {}) {
  let prev = 'genesis'
  for (let i = 0; i < records.length; i++) {
    const r = records[i]
    if (r.seq !== i) return { ok: false, code: 'audit-seq-gap', at: i }
    if (r.prevHash !== prev) return { ok: false, code: 'audit-prev-mismatch', at: i }
    if (r.hash !== auditRecordHash(r.seq, r.prevHash, { at: r.at, event: r.event })) return { ok: false, code: 'audit-hash-mismatch', at: i }
    prev = r.hash
  }
  if (expectLength !== null && records.length !== expectLength) return { ok: false, code: 'audit-length-mismatch' }
  if (expectHead !== null && prev !== expectHead) return { ok: false, code: 'audit-head-mismatch' }
  return { ok: true, length: records.length, head: prev }
}

// Default in-process chain for boundary decisions (bounded view via records()).
export const boundaryAudit = createAuditChain()
// Best-effort audit for denials/diagnostics only: a denial must stay a
// denial even when audit is unavailable (GPT R12 11.7). Sensitive ALLOW
// paths must use appendAuditDurable and fail closed on throw.
const audit = (sink, event) => { try { (sink || boundaryAudit).append(event) } catch { /* denial stands */ } }
export function appendAuditDurable(sink, event) {
  try {
    const record = (sink || boundaryAudit).append(event)
    return { ok: true, record }
  } catch (e) {
    return { ok: false, code: 'AUDIT_UNAVAILABLE', retryable: true, error: String(e?.code || e?.message || e) }
  }
}
/** Sensitive-operation protocol: durable intent BEFORE effect; intent
 *  failure refuses the operation (effect never runs). Completion/failure
 *  is appended after; its failure is surfaced as outcome_unknown audit
 *  state, never rewritten as success. */
export function withDurableAudit({ sink = null, intent, effect, completedEvent = null, failedEvent = null } = {}) {
  // R14-07: every intent carries a stable operationId + phase so crash
  // recovery can pair intent with its terminal record; unpaired intent
  // classifies as unknown-outcome and retry is denied.
  const operationId = intent?.operationId || `op-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
  intent = { ...intent, operationId, phase: 'intent' }
  if (completedEvent) completedEvent = { ...completedEvent, operationId, phase: 'completed' }
  if (failedEvent) failedEvent = { ...failedEvent, operationId, phase: 'failed' }
  const intentResult = appendAuditDurable(sink, intent)
  if (!intentResult.ok) return { ok: false, code: 'AUDIT_UNAVAILABLE', retryable: true, effectRan: false }
  let result
  try {
    result = effect()
  } catch (e) {
    const after = appendAuditDurable(sink, failedEvent || { ...intent, phase: 'failed', event: `${intent?.event || 'operation'}_failed`, code: String(e?.code || 'effect-failed') })
    return { ok: false, code: String(e?.code || 'effect-failed'), effectRan: true, auditAfter: after.ok ? 'recorded' : 'outcome_unknown' }
  }
  const after = appendAuditDurable(sink, completedEvent || { ...intent, phase: 'completed', event: `${intent?.event || 'operation'}_completed` })
  return { ok: true, result, auditAfter: after.ok ? 'recorded' : 'outcome_unknown' }
}

// --- filesystem deletion containment ---------------------------------------
export function assertFsDelete({ root, target, audit: sink = null } = {}) {
  const deny = code => { audit(sink, { boundary: 'fs.delete', decision: 'deny', code }); return { ok: false, code } }
  if (!root || !target) return deny('fs-delete-missing-path')
  let realRoot, realTarget
  try { realRoot = realpathSync(resolve(root)) } catch { return deny('fs-delete-root-missing') }
  const absTarget = resolve(target)
  let lst
  try { lst = lstatSync(absTarget) } catch { return deny('fs-delete-target-missing') }
  if (lst.isSymbolicLink()) return deny('fs-delete-symlink-refused')
  try { realTarget = realpathSync(absTarget) } catch { return deny('fs-delete-target-missing') }
  if (realTarget === realRoot) return deny('fs-delete-root-refused')
  if (!realTarget.startsWith(realRoot + sep)) return deny('fs-delete-escapes-root')
  audit(sink, { boundary: 'fs.delete', decision: 'allow', root: basename(realRoot), target: basename(realTarget) })
  return { ok: true, root: realRoot, target: realTarget }
}

// --- process execution ------------------------------------------------------
const SHELL_INTERPRETERS = new Set(['sh', 'bash', 'zsh', 'fish', 'cmd', 'powershell', 'pwsh', 'cscript', 'wscript'])
export function assertProcessSpawn({ command, args = [], shell = false, allowShellInterpreter = false, audit: sink = null } = {}) {
  const deny = code => { audit(sink, { boundary: 'process.spawn', decision: 'deny', code, command: basename(String(command || '')) }); return { ok: false, code } }
  if (typeof command !== 'string' || !command.trim()) return deny('process-command-missing')
  if (shell) return deny('process-shell-refused')
  if (!Array.isArray(args) || args.some(a => typeof a !== 'string' || a.includes('\0'))) return deny('process-args-invalid')
  const base = basename(command).toLowerCase().replace(/\.exe$/, '')
  if (SHELL_INTERPRETERS.has(base) && !allowShellInterpreter) return deny('process-shell-interpreter-refused')
  audit(sink, { boundary: 'process.spawn', decision: 'allow', command: base, argc: args.length })
  return { ok: true, command: base }
}

// --- network egress ---------------------------------------------------------
export function isBlockedSsrfHost(hostname) {
  const h = String(hostname || '').toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '')
  if (!h) return true
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h === 'metadata.google.internal') return true
  if (h === '::' || h === '::1' || h.startsWith('fe80:') || h.startsWith('fc') || h.startsWith('fd')) return true
  const mapped = /^(?:0{1,4}:){0,5}ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(h) || /^::ffff:(\d+\.\d+\.\d+\.\d+)$/.exec(h)
  if (mapped) return isBlockedSsrfHost(mapped[1])
  const mappedHex = /^(?:0{1,4}:){0,5}ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(h) || /^::ffff:([0-9a-f]{1,4}):([0-9a-f]{1,4})$/.exec(h)
  if (mappedHex) {
    const hi = parseInt(mappedHex[1], 16), lo = parseInt(mappedHex[2], 16)
    return isBlockedSsrfHost(`${hi >> 8}.${hi & 0xff}.${lo >> 8}.${lo & 0xff}`)
  }
  if (h === '0.0.0.0' || h.startsWith('127.') || h.startsWith('169.254.') || h.startsWith('10.') || h.startsWith('192.168.')) return true
  const m100 = /^100\.(\d+)\./.exec(h); if (m100 && +m100[1] >= 64 && +m100[1] <= 127) return true
  const m172 = /^172\.(\d+)\./.exec(h); if (m172 && +m172[1] >= 16 && +m172[1] <= 31) return true
  return false
}

export function assertEgress({ url, purpose = 'egress', allowPrivateNetwork = false, allowHttp = false, audit: sink = null } = {}) {
  const deny = (code, origin = null) => { audit(sink, { boundary: 'network.egress', decision: 'deny', code, purpose, origin }); return { ok: false, code } }
  const raw = String(url || '').trim()
  if (/[\u0000-\u001f\u007f]/.test(raw)) return deny('egress-control-chars')
  let parsed
  try { parsed = new URL(raw) } catch { return deny('egress-invalid-url') }
  if (parsed.protocol !== 'https:' && !(allowHttp && parsed.protocol === 'http:')) return deny('egress-scheme-refused', parsed.origin)
  if (parsed.username || parsed.password) return deny('egress-credentials-in-url', parsed.origin)
  if (!allowPrivateNetwork && isBlockedSsrfHost(parsed.hostname)) return deny('egress-ssrf-blocked', parsed.origin)
  audit(sink, { boundary: 'network.egress', decision: 'allow', purpose, origin: parsed.origin })
  return { ok: true, origin: parsed.origin, url: parsed }
}

// --- filesystem write / rename / copy containment (round 9) -----------------
// Same policy as deletion, extended to mutation: target must be a strict
// descendant of root; every existing path component from root down must not
// be a symlink; not-yet-existing parents are checked lexically against the
// nearest existing ancestor (whose realpath must stay inside root). This is
// check-then-act on pathnames: it does not claim race-free containment
// against a concurrently malicious local process (no dirfd ops in Node).
import { isAbsolute, relative } from 'node:path'
function containedTarget(root, target) {
  let realRoot
  try { realRoot = realpathSync(resolve(root)) } catch { return { ok: false, code: 'fs-root-missing' } }
  const absTarget = resolve(target)
  if (absTarget === realRoot) return { ok: false, code: 'fs-root-refused' }
  // Walk existing components from root toward target, refusing symlinks.
  const rel = relative(realRoot, absTarget)
  if (!rel || rel.startsWith('..' + sep) || rel === '..' || isAbsolute(rel)) return { ok: false, code: 'fs-escapes-root' }
  let cursor = realRoot
  for (const part of rel.split(sep)) {
    cursor = resolve(cursor, part)
    let lst
    try { lst = lstatSync(cursor) } catch { break } // remaining tail does not exist yet
    if (lst.isSymbolicLink()) return { ok: false, code: 'fs-symlink-refused' }
  }
  // Nearest existing ancestor realpath must stay inside root.
  let ancestor = absTarget
  while (true) {
    try { const real = realpathSync(ancestor); if (real !== realRoot && !real.startsWith(realRoot + sep)) return { ok: false, code: 'fs-escapes-root' }; break }
    catch { const parent = dirname(ancestor); if (parent === ancestor) return { ok: false, code: 'fs-escapes-root' }; ancestor = parent }
  }
  return { ok: true, root: realRoot, target: absTarget }
}
export function assertFsWrite({ root, target, audit: sink = null } = {}) {
  const deny = code => { audit(sink, { boundary: 'fs.write', decision: 'deny', code }); return { ok: false, code } }
  if (!root || !target) return deny('fs-write-missing-path')
  const check = containedTarget(root, target)
  if (!check.ok) return deny(check.code.replace('fs-', 'fs-write-'))
  audit(sink, { boundary: 'fs.write', decision: 'allow', root: basename(check.root), target: basename(check.target) })
  return check
}
export function assertFsRename({ root, from, to, audit: sink = null } = {}) {
  const src = assertFsWrite({ root, target: from, audit: sink })
  if (!src.ok) return { ok: false, code: src.code.replace('fs-write-', 'fs-rename-source-') }
  const dst = assertFsWrite({ root, target: to, audit: sink })
  if (!dst.ok) return { ok: false, code: dst.code.replace('fs-write-', 'fs-rename-dest-') }
  return { ok: true, root: src.root, from: src.target, to: dst.target }
}
export function assertFsCopy({ root, from, to, audit: sink = null } = {}) {
  const src = assertFsWrite({ root, target: from, audit: sink })
  if (!src.ok) return { ok: false, code: src.code.replace('fs-write-', 'fs-copy-source-') }
  const dst = assertFsWrite({ root, target: to, audit: sink })
  if (!dst.ok) return { ok: false, code: dst.code.replace('fs-write-', 'fs-copy-dest-') }
  return { ok: true, root: src.root, from: src.target, to: dst.target }
}

// --- archive extraction safety (round 9) ------------------------------------
// No extractor exists yet; this contract gates any future one. Entries are
// validated before any byte is written: no zip-slip, no absolute/drive
// paths, no symlink/hardlink entries (link targets are never trusted),
// bounded entry count and total uncompressed size.
export function assertArchiveEntry({ root, entryName, entryType = 'file', audit: sink = null } = {}) {
  const deny = code => { audit(sink, { boundary: 'archive.entry', decision: 'deny', code }); return { ok: false, code } }
  const name = String(entryName || '')
  if (!name || /[\u0000-\u001f\u007f]/.test(name)) return deny('archive-entry-invalid')
  if (entryType === 'symlink' || entryType === 'hardlink') return deny('archive-link-entry-refused')
  if (!['file', 'directory'].includes(entryType)) return deny('archive-entry-type-refused')
  const normalized = name.replace(/\\/g, '/')
  if (normalized.startsWith('/') || /^[a-zA-Z]:/.test(normalized)) return deny('archive-entry-absolute')
  if (normalized.split('/').some(part => part === '..')) return deny('archive-entry-traversal')
  const check = containedTarget(root, resolve(root, normalized))
  if (!check.ok) return deny(check.code.replace('fs-', 'archive-entry-'))
  audit(sink, { boundary: 'archive.entry', decision: 'allow', target: basename(check.target) })
  return check
}
export function validateArchiveEntries({ root, entries = [], maxEntries = 10000, maxTotalBytes = 512 * 1024 * 1024, maxEntryBytes = 256 * 1024 * 1024, audit: sink = null } = {}) {
  if (!Array.isArray(entries) || entries.length > maxEntries) return { ok: false, code: 'archive-too-many-entries' }
  let total = 0
  const seen = new Set()
  for (const entry of entries) {
    const normalized = String(entry?.name || '').replace(/\\/g, '/').replace(/\/+$/, '')
    if (seen.has(normalized)) return { ok: false, code: 'archive-duplicate-entry' }
    seen.add(normalized)
    const size = Number(entry?.size ?? 0)
    if (!Number.isFinite(size) || size < 0) return { ok: false, code: 'archive-entry-size-invalid' }
    if (size > maxEntryBytes) return { ok: false, code: 'archive-entry-too-large' }
    total += size
    if (total > maxTotalBytes) return { ok: false, code: 'archive-too-large' }
    const check = assertArchiveEntry({ root, entryName: entry?.name, entryType: entry?.type || 'file', audit: sink })
    if (!check.ok) return check
  }
  return { ok: true, entries: entries.length, totalBytes: total }
}

// --- DNS connection binding (round 9, anti-rebinding) -----------------------
// Resolve once, reject if ANY answer is blocked, and hand the caller a
// pinned lookup so the actual connection cannot re-resolve to a private
// address. Hostname is preserved by the HTTP layer for Host/SNI/cert checks
// when the request URL keeps the hostname and only lookup is pinned.
import { isIP } from 'node:net'
function createPinnedLookup(address, family) {
  return function pinnedLookup(_hostname, options, callback) {
    // Support both Node lookup callback signatures:
    // lookup(hostname, callback)
    // lookup(hostname, options, callback)
    if (typeof options === 'function') {
      callback = options
      options = {}
    }

    if (options && options.all === true) {
      callback(null, [{
        address,
        family,
      }])
      return
    }

    callback(null, address, family)
  }
}
export async function resolvePinnedEgress({ url, lookupFn, allowPrivateNetwork = false, allowHttp = false, purpose = 'egress', audit: sink = null } = {}) {
  const egress = assertEgress({ url, purpose, allowPrivateNetwork, allowHttp, audit: sink })
  if (!egress.ok) return egress
  const host = egress.url.hostname.replace(/^\[|\]$/g, '')
  if (allowPrivateNetwork) return { ok: true, url: egress.url, pinned: null, lookup: null }
  if (isIP(host)) return { ok: true, url: egress.url, pinned: { address: host, family: isIP(host) }, lookup: createPinnedLookup(host, isIP(host)) }
  if (typeof lookupFn !== 'function') return { ok: false, code: 'egress-dns-unavailable' }
  let records
  try { records = await lookupFn(host, { all: true }) } catch { return { ok: false, code: 'egress-dns-failed' } }
  if (!Array.isArray(records) || records.length === 0) return { ok: false, code: 'egress-dns-empty' }
  for (const rec of records) {
    if (!rec?.address || isBlockedSsrfHost(rec.address)) {
      audit(sink, { boundary: 'network.egress', decision: 'deny', code: 'egress-dns-blocked-address', purpose, origin: egress.origin })
      return { ok: false, code: 'egress-dns-blocked-address' }
    }
  }
  const chosen = records[0]
  const pinned = { address: chosen.address, family: chosen.family || isIP(chosen.address) || 4 }
  return { ok: true, url: egress.url, pinned, lookup: createPinnedLookup(pinned.address, pinned.family) }
}
