// Round 34 (GPT backend review): production operation lifecycle
// coordinator + crash-recovery verification. GPT binding decision:
// production lifecycle semantics must exist in production code; the
// harness may control WHEN the process dies, never what the system
// concludes happened. This module is the single production transition
// authority over the Round 33 pending registry + quarantine state
// machine, the Round 24 atomic production commit, and the Round 32
// ledger recovery rules. No new trust features; automatic repair and
// automatic re-authorization remain prohibited; local recovery never
// claims host_attested (B10 still OPEN).
//
// Durability assumptions (documented, not universal): local POSIX
// filesystem where fsync(file) persists contents, rename within one
// directory is atomic, and fsync(directory) persists namespace
// entries. Every ledger/journal append is write+fsync(file)+
// fsync(parent dir). Publication is the Round 24 single directory
// rename of a complete bundle (output + provenance manifest inside);
// the authoritative commit point is bundle publication PLUS the
// durable commit receipt journal record. Published bundle without a
// receipt is indeterminate, never committed (GPT case 20).
import { createHash } from 'node:crypto'
import {
  existsSync, mkdirSync, openSync, closeSync, fsyncSync, readFileSync,
  readdirSync, lstatSync, statSync, writeFileSync, constants,
} from 'node:fs'
import { dirname, join, resolve, relative, sep } from 'node:path'
import { canonicalize } from './evidence-envelope.js'
import {
  registerPendingOperation, verifyPendingRegistry,
} from './pending-operation-registry.js'
import {
  createOperationStateRecord, verifyOperationStateChain,
  assertOperationExecutable, TERMINAL_STATES,
} from './operation-quarantine.js'
import {
  appendLedgerRecord, verifyLedgerFile,
} from './ledger-recovery.js'
import {
  stageBoundInputs, resolveStagedHandle, verifyStagedInputs,
  recordSegmentProvenance, verifySegmentForAssembly,
  commitProduction, verifyCommittedProduction, recoverProductions,
  hashFileByFd, productionIdentity, summarizeShotTableBinding,
  summarizeSegmentProvenanceReceipt, verifySegmentProvenanceReceipt,
} from './production-commit.js'
import { commitExecutionPermit } from './execution-integrity.js'

const H = (domain, v) => 'sha256:' + createHash('sha256')
  .update(domain + '\n' + canonicalize(v)).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })

export const LIFECYCLE_BOUNDARIES = [
  'registered', 'authorized', 'staging_started', 'staging_finalized',
  'render_started', 'render_completed', 'assembly_completed',
  'commit_intent', 'commit_published', 'commit_receipt',
  'terminal_classification',
]
export const DURABILITY_ASSUMPTIONS = Object.freeze({
  filesystem: 'local POSIX; fsync(file)=contents, rename(same dir)=atomic, fsync(dir)=namespace',
  commitPoint: 'complete bundle rename + durable commit receipt journal record',
  publishedWithoutReceipt: 'indeterminate',
  timestampsAreProof: false,
  hostAttested: false,
})

// --- durable helpers ---
function fsyncDir(dir) {
  try {
    const fd = openSync(dir, constants.O_RDONLY)
    try { fsyncSync(fd) } finally { closeSync(fd) }
  } catch {}
}
function appendDurable(path, record) {
  const r = appendLedgerRecord(path, record)
  if (r.ok) fsyncDir(dirname(path))
  return r
}
function readRecords(path) {
  if (!existsSync(path)) return []
  return readFileSync(path, 'utf8').split('\n').filter(Boolean)
    .map(l => { try { return JSON.parse(l) } catch { return null } })
    .filter(Boolean)
}

// Coordinator journal: hash-chained lifecycle events (authorization
// binding, staging/render/assembly evidence, commit intent/receipt,
// ownership generations, recovery decisions). Journal records are
// evidence, never capabilities.
export function verifyJournalChain(records = []) {
  let prev = null
  for (const r of records) {
    if (r.schemaVersion !== 'dsh-operation-journal/1') {
      return fail('journal_schema_unknown')
    }
    const { recordDigest, ...rest } = r
    if (H('DSH:OPERATION-JOURNAL:V1', rest) !== recordDigest) {
      return fail('journal_integrity_mismatch')
    }
    if (prev && (r.recordedSequence !== prev.recordedSequence + 1 ||
        r.previousRecordDigest !== prev.recordDigest)) {
      return fail('journal_chain_broken')
    }
    if (!prev && r.recordedSequence !== 1) return fail('journal_chain_broken')
    prev = r
  }
  return { ok: true, count: records.length,
    head: prev ? prev.recordDigest : null }
}
function journalRecord(event, fields, previous) {
  const body = {
    schemaVersion: 'dsh-operation-journal/1',
    ledgerType: 'operation_journal',
    event, ...fields,
    recordedSequence: previous ? previous.recordedSequence + 1 : 1,
    previousRecordDigest: previous ? previous.recordDigest : null,
  }
  body.recordDigest = H('DSH:OPERATION-JOURNAL:V1', body)
  return body
}

function storePaths(root) {
  const r = resolve(root)
  return {
    root: r,
    ledgers: join(r, 'ledgers'),
    pending: join(r, 'ledgers', 'pending-operation.jsonl'),
    state: join(r, 'ledgers', 'operation-state.jsonl'),
    journal: join(r, 'ledgers', 'operation-journal.jsonl'),
    productions: join(r, 'productions'),
    staging: join(r, 'staging'),
    work: join(r, 'work'),
  }
}

function loadStore(root) {
  const p = storePaths(root)
  mkdirSync(p.ledgers, { recursive: true, mode: 0o700 })
  mkdirSync(p.productions, { recursive: true, mode: 0o700 })
  const pendingReport = verifyLedgerFile(p.pending, {
    ledgerType: 'pending_operation', verifyChain: verifyPendingRegistry,
  })
  const stateReport = verifyLedgerFile(p.state, {
    ledgerType: 'operation_state', verifyChain: verifyOperationStateChain,
  })
  const journalReport = verifyLedgerFile(p.journal, {
    ledgerType: 'operation_journal', verifyChain: verifyJournalChain,
  })
  return {
    paths: p,
    pending: pendingReport.records ?? [],
    states: stateReport.records ?? [],
    journal: journalReport.records ?? [],
    reports: { pendingReport, stateReport, journalReport },
    clean: pendingReport.recoveryStatus === 'clean' &&
      stateReport.recoveryStatus === 'clean' &&
      journalReport.recoveryStatus === 'clean',
  }
}
const latestState = (store, operationId) =>
  [...store.states].reverse().find(s => s.operationId === operationId) ?? null
const journalFor = (store, operationId) =>
  store.journal.filter(j => j.operationId === operationId)

// Ownership generations derived from journal ownership records.
// Fencing: mutation boundaries require the capability's generation
// to equal the current generation for every artifact digest.
function ownershipGenerations(store) {
  const gens = new Map()
  for (const j of store.journal) {
    if (j.event === 'ownership_acquired') {
      for (const d of j.artifactDigests ?? []) {
        gens.set(d, { generation: j.generation, operationId: j.operationId })
      }
    }
  }
  return gens
}

// Capabilities are process-local WeakSet objects (GPT B34-04). A
// serialized form (JSON token, env var, argv, file, ledger record)
// identifies an operation at most; it never authorizes one. A
// capability minted by a previous process cannot be presented here.
const liveCapabilities = new WeakSet()
const capabilityData = new WeakMap()
export function assertLifecycleCapability(capability, { operationId } = {}) {
  if (!capability || typeof capability !== 'object' ||
      !liveCapabilities.has(capability)) {
    return fail('capability_not_live_in_this_process', { executable: false })
  }
  const data = capabilityData.get(capability)
  if (operationId && data.operationId !== operationId) {
    return fail('capability_operation_mismatch', { executable: false })
  }
  return { ok: true, operationId: data.operationId,
    authorizationDigest: data.authorizationDigest }
}

// Production lifecycle coordinator. `isRevoked(evidenceDigests)` is a
// synchronous revalidation callback consulted at every boundary;
// revocation serializing before a boundary quarantines/invalidates
// the operation durably before any further side effect.
export function createOperationLifecycle({ root, isRevoked = null } = {}) {
  if (!root) return fail('lifecycle_root_required')
  let store = loadStore(root)
  const reload = () => { store = loadStore(root); return store }

  function appendState(operationId, lifecycle, fields = {}) {
    const prevState = latestState(store, operationId)
    const prevLedger = store.states.length
      ? store.states[store.states.length - 1] : null
    const r = createOperationStateRecord(
      { operationId, lifecycle, ...fields },
      { previousState: prevState, previousLedgerRecord: prevLedger })
    if (!r.ok) return r
    appendDurable(store.paths.state, r.record)
    store.states.push(r.record)
    return r
  }
  function appendJournal(event, fields) {
    const prev = store.journal.length
      ? store.journal[store.journal.length - 1] : null
    const record = journalRecord(event, fields, prev)
    appendDurable(store.paths.journal, record)
    store.journal.push(record)
    return record
  }
  // Boundary gate: live capability + executable state + ownership
  // fencing + revocation revalidation, in that order, before effects.
  function gate(capability, operationId, boundary) {
    const cap = assertLifecycleCapability(capability, { operationId })
    if (!cap.ok) return cap
    const data = capabilityData.get(capability)
    const state = latestState(store, operationId)
    const exec = assertOperationExecutable({ stateRecord: state })
    if (!exec.ok) return { ...exec, boundary }
    const gens = ownershipGenerations(store)
    for (const [digest, generation] of Object.entries(data.ownership)) {
      const cur = gens.get(digest)
      if (!cur || cur.generation !== generation ||
          cur.operationId !== operationId) {
        return fail('ownership_fenced_stale_generation',
          { boundary, artifactDigest: digest })
      }
    }
    const pending = store.pending.find(p => p.operationId === operationId)
    if (typeof isRevoked === 'function' &&
        isRevoked(pending?.evidenceDigests ?? [])) {
      appendState(operationId, 'INVALIDATED', {
        causeClass: 'revocation_observed_at_boundary',
        causeDigest: H('DSH:REVOCATION-OBSERVED:V1',
          { operationId, boundary }),
        recordedAt: data.now(),
      })
      return fail('revocation_observed_at_boundary', { boundary })
    }
    return { ok: true, state, pending, data }
  }

  return {
    paths: store.paths,
    reload,
    register({ operationId, operationType = 'production_commit',
      artifactDigests = [], evidenceDigests = [],
      externalDependencies = [], authorizationDigest = null,
      supersedesOperationId = null, sharedOwnershipDigests = [], now }) {
      reload()
      if (!store.clean) return fail('lifecycle_store_not_clean')
      const r = registerPendingOperation({
        operationId, operationType, artifactDigests, evidenceDigests,
        externalDependencies, authorizationDigest, supersedesOperationId,
        sharedOwnershipDigests,
        registeredAt: now,
      }, store.pending)
      if (!r.ok) return r
      appendDurable(store.paths.pending, r.record)
      store.pending.push(r.record)
      const s = appendState(operationId, 'REGISTERED', { recordedAt: now })
      if (!s.ok) return s
      return { ok: true, operationId, boundary: 'registered',
        registryHead: r.record.recordDigest }
    },
    authorize({ operationId, authorizationDigest, now }) {
      reload()
      const state = latestState(store, operationId)
      if (!state || state.lifecycle !== 'REGISTERED') {
        return fail('operation_not_registered', { operationId })
      }
      const pending = store.pending.find(p => p.operationId === operationId)
      if (typeof isRevoked === 'function' &&
          isRevoked(pending?.evidenceDigests ?? [])) {
        appendState(operationId, 'INVALIDATED', {
          causeClass: 'revocation_observed_at_boundary',
          causeDigest: H('DSH:REVOCATION-OBSERVED:V1',
            { operationId, boundary: 'authorized' }),
          recordedAt: now,
        })
        return fail('revocation_observed_at_boundary',
          { boundary: 'authorized' })
      }
      // Ownership acquisition: no blind stealing (GPT B34-05). A live
      // nonterminal owner blocks; transfer requires the previous
      // owner to be terminal-classified by recovery first.
      const gens = ownershipGenerations(store)
      const ownership = {}
      for (const d of pending?.artifactDigests ?? []) {
        const cur = gens.get(d)
        if (cur && cur.operationId !== operationId) {
          const ownerState = latestState(store, cur.operationId)
          if (ownerState && !TERMINAL_STATES.includes(ownerState.lifecycle) &&
              ownerState.lifecycle !== 'QUARANTINED' &&
              ownerState.lifecycle !== 'INDETERMINATE') {
            return fail('artifact_owned_by_live_operation',
              { artifactDigest: d, ownerOperationId: cur.operationId })
          }
        }
        ownership[d] = (cur?.generation ?? 0) + 1
      }
      const generation = Math.max(0, ...Object.values(ownership))
      appendJournal('ownership_acquired', {
        operationId, artifactDigests: pending?.artifactDigests ?? [],
        generation, recordedAt: now,
      })
      // Normalize per-artifact generation to the journal record value.
      for (const d of Object.keys(ownership)) ownership[d] = generation
      appendJournal('authorization_bound', {
        operationId, authorizationDigest, recordedAt: now,
      })
      const s = appendState(operationId, 'AUTHORIZED', { recordedAt: now })
      if (!s.ok) return s
      const capability = Object.freeze({ operationId })
      liveCapabilities.add(capability)
      capabilityData.set(capability, {
        operationId, authorizationDigest, ownership,
        now: () => now,
      })
      return { ok: true, operationId, boundary: 'authorized', capability,
        ownershipGeneration: generation }
    },
    stage({ capability, operationId, bindingRecord, assetsById, now }) {
      const g = gate(capability, operationId, 'staging_started')
      if (!g.ok) return g
      if (g.state.lifecycle === 'AUTHORIZED') {
        const s = appendState(operationId, 'EXECUTING', { recordedAt: now })
        if (!s.ok) return s
      }
      appendJournal('staging_started', { operationId, recordedAt: now })
      const staged = stageBoundInputs({
        bindingRecord, assetsById, stagingRoot: store.paths.staging,
      })
      if (!staged.ok) return staged
      fsyncDir(staged.stagingDir); fsyncDir(store.paths.staging)
      appendJournal('staging_finalized', {
        operationId, stagingDir: relative(store.paths.root, staged.stagingDir),
        stagedDigests: staged.staged.map(s => s.sourceEvidence.consumedDigest),
        handles: staged.staged.map(s => s.handle),
        recordedAt: now,
      })
      return { ok: true, boundary: 'staging_finalized', ...staged }
    },
    // Render via caller-supplied renderer receiving executor-issued
    // staged handles only. Output bytes are hashed into provenance
    // before they may be consumed by assembly.
    render({ capability, operationId, bindingRecord, staged,
      renderer, segmentDir, now, executionPermitId = null,
      shotTable = null, expectedShotTableDigest = null,
      requireShotTablePermit = false }) {
      const g = gate(capability, operationId, 'render_started')
      if (!g.ok) return g
      // Round 106: permit shot-table revalidation is the render
      // default. Supplying a shot table (or its digest) requires a
      // single-use execution permit bound to that exact digest;
      // the permit commits at the same point the renderer starts,
      // so drift/unbound/replay denies with the renderer never run
      // and no render_started journal entry. Legacy callers with
      // neither table nor permit are unchanged.
      let expectedDigest = null
      if (shotTable !== null && shotTable !== undefined) {
        const summary = summarizeShotTableBinding(shotTable)
        if (!summary.ok) return summary
        expectedDigest = summary.shotTable?.digest || null
        if (!expectedDigest) return fail('shot_table_digest_missing')
      }
      if (expectedShotTableDigest !== null
          && expectedShotTableDigest !== undefined) {
        if (!/^[0-9a-f]{64}$/i.test(String(expectedShotTableDigest))) {
          return fail('shot-table-digest-invalid')
        }
        const claimed = String(expectedShotTableDigest).toLowerCase()
        if (expectedDigest && expectedDigest !== claimed) {
          return fail('shot-table-digest-mismatch',
            { shotTableDigest: expectedDigest, expectedShotTableDigest: claimed })
        }
        expectedDigest = claimed
      }
      if ((expectedDigest || requireShotTablePermit) && !executionPermitId) {
        return fail('execution_permit_required_for_render',
          { shotTableDigest: expectedDigest })
      }
      const runRender = () => {
      appendJournal('render_started', { operationId, recordedAt: now })
      mkdirSync(segmentDir, { recursive: true, mode: 0o700 })
      const segmentRecords = []
      for (const rec of staged) {
        const resolved = resolveStagedHandle(rec.handle)
        if (!resolved.ok) return resolved
        const segmentPath = join(segmentDir, `${rec.shotId}.segment`)
        const out = renderer({ stagedPath: resolved.path, segmentPath,
          shotId: rec.shotId })
        if (out?.ok === false) return out
        const prov = recordSegmentProvenance({
          bindingRecord, shotId: rec.shotId, segmentPath,
          consumedDigest: rec.sourceEvidence.consumedDigest,
          rendererIdentity: 'lifecycle-renderer',
        })
        if (!prov.ok) return prov
        segmentRecords.push({ ...prov.record, segmentPath })
      }
      const rehash = verifyStagedInputs(staged)
      if (!rehash.ok) return fail('staged_inputs_mutated_during_render',
        { violations: rehash.violations })
      // Round 107: seal permit + shot table + segment provenance
      // into one receipt; the journal carries its digest so the
      // binding survives even if the caller drops the receipt.
      const segmentProvenanceReceipt = summarizeSegmentProvenanceReceipt(
        segmentRecords, { operationId, shotTableDigest: expectedDigest,
          executionPermitId })
      appendJournal('render_completed', {
        operationId,
        segmentDigests: segmentRecords.map(s => s.segmentOutputDigest),
        segmentProvenanceDigests:
          segmentRecords.map(s => s.segmentProvenanceDigest),
        segmentProvenanceReceiptDigest:
          segmentProvenanceReceipt.receiptDigest,
        shotTableDigest: expectedDigest,
        permitConsumed: Boolean(executionPermitId),
        recordedAt: now,
      })
      return { ok: true, boundary: 'render_completed', segmentRecords,
        shotTableDigest: expectedDigest,
        segmentProvenanceReceipt,
        permitConsumed: Boolean(executionPermitId) }
      }
      if (!executionPermitId) return runRender()
      const committed = commitExecutionPermit(executionPermitId, {
        expectedShotTableDigest: expectedDigest ?? undefined,
        verifyShotTable: requireShotTablePermit && !expectedDigest
          ? (permit) => permit.shotTableDigest
            ? { ok: true, digest: permit.shotTableDigest }
            : { ok: false, code: 'shot-table-not-bound' }
          : undefined,
        effect: runRender,
      })
      if (!committed.ok) {
        return fail(committed.code, { boundary: 'render_started',
          permitDenied: true, shotTableDigest: expectedDigest })
      }
      return committed.result
    },
    assemble({ capability, operationId, bindingRecord, segmentRecords,
      assembler, finalOutputPath, now,
      segmentProvenanceReceipt = null,
      requireSegmentProvenanceReceipt = false,
      expectedShotTableDigest = undefined }) {
      const g = gate(capability, operationId, 'assembly_completed')
      if (!g.ok) return g
      // Round 107: when a receipt is supplied (or required), the
      // segments presented must be exactly the receipt's segments
      // under the same shot table -- swapped/re-rendered segments
      // refuse before the assembler runs.
      if (requireSegmentProvenanceReceipt && !segmentProvenanceReceipt) {
        return fail('segment_provenance_receipt_required')
      }
      if (segmentProvenanceReceipt) {
        const v = verifySegmentProvenanceReceipt(
          segmentProvenanceReceipt,
          { segmentRecords, shotTableDigest: expectedShotTableDigest })
        if (!v.ok) return v
      }
      for (const rec of segmentRecords) {
        const { segmentPath, ...record } = rec
        const v = verifySegmentForAssembly({
          record, segmentPath, bindingRecord,
          authorizationRevalidated: true,
        })
        if (!v.ok) return v
      }
      mkdirSync(dirname(finalOutputPath), { recursive: true, mode: 0o700 })
      const out = assembler({ segmentRecords, finalOutputPath })
      if (out?.ok === false) return out
      let hashed
      try { hashed = hashFileByFd(finalOutputPath) } catch {
        return fail('assembly_output_unreadable')
      }
      appendJournal('assembly_completed', {
        operationId, outputDigest: hashed.sha256,
        segmentProvenanceReceiptDigest:
          segmentProvenanceReceipt?.receiptDigest ?? null,
        recordedAt: now,
      })
      const s = appendState(operationId, 'READY_TO_COMMIT',
        { recordedAt: now })
      if (!s.ok) return s
      return { ok: true, boundary: 'assembly_completed',
        outputDigest: hashed.sha256 }
    },
    // Two-phase commit (GPT section 6 sequence): durable intent,
    // atomic bundle publication, durable receipt. Each phase is a
    // real production step; recovery interprets every prefix.
    prepareCommit({ capability, operationId, bindingRecord,
      finalOutputPath, now }) {
      const g = gate(capability, operationId, 'commit_intent')
      if (!g.ok) return g
      const outputDigest = hashFileByFd(finalOutputPath).sha256
      const identity = productionIdentity({
        packetDigest: bindingRecord.packetDigest,
        bindingDigest: bindingRecord.bindingDigest, outputDigest,
      })
      appendJournal('commit_intent', {
        operationId, identity, outputDigest,
        packetDigest: bindingRecord.packetDigest,
        bindingDigest: bindingRecord.bindingDigest, recordedAt: now,
      })
      return { ok: true, boundary: 'commit_intent', identity, outputDigest }
    },
    publishCommit({ capability, operationId, packet, bindingRecord,
      segmentRecords, finalOutputPath, now, trustCheck = null,
      trustEvidence = null, deliverable = null, shotTable = null }) {
      const g = gate(capability, operationId, 'commit_published')
      if (!g.ok) return g
      const committed = commitProduction({
        destRoot: store.paths.productions, packet, bindingRecord,
        segmentRecords: segmentRecords.map(({ segmentPath, ...r }) => r),
        finalOutputPath, now, trustCheck, trustEvidence, deliverable, shotTable,
        authorize: () => {
          const again = gate(capability, operationId, 'commit_published')
          return again.ok
            ? { ok: true, generation: g.data.ownership }
            : { ok: false }
        },
      })
      if (!committed.ok) return committed
      return { ok: true, boundary: 'commit_published', ...committed }
    },
    finalizeCommit({ capability, operationId, identity, now }) {
      const g = gate(capability, operationId, 'commit_receipt')
      if (!g.ok) return g
      appendJournal('commit_receipt', { operationId, identity, recordedAt: now })
      const s = appendState(operationId, 'COMMITTED', { recordedAt: now })
      if (!s.ok) return s
      return { ok: true, boundary: 'terminal_classification',
        classification: 'committed', identity }
    },
    commit(args) {
      const prep = this.prepareCommit(args)
      if (!prep.ok) return prep
      const pub = this.publishCommit(args)
      if (!pub.ok) return pub
      return this.finalizeCommit({ ...args, identity: pub.identity })
    },
  }
}

// --- Recovery (GPT B34-02/03/05) ---
// planRecovery persists one deterministic decision per operation
// BEFORE any effect; applyRecovery applies decisions monotonically
// and persists terminal markers. Crashing between plan and apply,
// or during apply, converges: the persisted decision is resumed,
// never recomputed differently. Recovery never resurrects authority:
// nonterminal interrupted operations are quarantined (or invalidated
// on revocation evidence, or indeterminate on ambiguity), and only a
// complete bundle + durable receipt confirms committed.
export function planRecovery(root, { now, revokedEvidenceDigests = [] } = {}) {
  const store = loadStore(root)
  const revoked = new Set(revokedEvidenceDigests)
  const heads = {
    pendingHead: store.reports.pendingReport.verifiedHead,
    stateHead: store.reports.stateReport.verifiedHead,
    journalHead: store.reports.journalReport.verifiedHead,
  }
  const decisions = []
  const existing = store.journal.filter(j => j.event === 'recovery_decision')
  const terminal = new Set(store.journal
    .filter(j => j.event === 'recovery_terminal')
    .map(j => j.operationId))
  for (const pending of store.pending) {
    const operationId = pending.operationId
    if (terminal.has(operationId)) {
      const d = existing.find(j => j.operationId === operationId)
      decisions.push({ operationId, classification: d?.classification,
        recoveryId: d?.recoveryId, alreadyTerminal: true })
      continue
    }
    const prior = existing.find(j => j.operationId === operationId)
    if (prior) {
      decisions.push({ operationId, classification: prior.classification,
        recoveryId: prior.recoveryId, resumed: true })
      continue
    }
    const state = latestState(store, operationId)
    const events = journalFor(store, operationId)
    const intent = events.find(j => j.event === 'commit_intent')
    const receipt = events.find(j => j.event === 'commit_receipt')
    let classification
    let reason
    if (!store.clean) {
      classification = 'indeterminate'; reason = 'ledger_not_clean'
    } else if (state?.lifecycle === 'COMMITTED') {
      const dir = intent
        ? join(store.paths.productions,
            `production-${intent.bindingDigest.slice(0, 16)}`)
        : null
      const v = dir && existsSync(dir)
        ? verifyCommittedProduction(dir) : { ok: false }
      classification = v.ok && receipt ? 'committed' : 'indeterminate'
      reason = v.ok && receipt ? 'receipt_and_bundle_verified'
        : 'committed_state_without_verifiable_bundle_or_receipt'
    } else if (intent) {
      const dir = join(store.paths.productions,
        `production-${intent.bindingDigest.slice(0, 16)}`)
      const published = existsSync(dir)
      const v = published ? verifyCommittedProduction(dir) : { ok: false }
      if (published && v.ok && receipt) {
        classification = 'committed'; reason = 'receipt_and_bundle_verified'
      } else if (published) {
        // Published without complete receipt/provenance: never
        // committed, never silently uncommitted (GPT case 20).
        classification = 'indeterminate'
        reason = 'published_without_complete_receipt'
      } else if ((pending.evidenceDigests ?? [])
          .some(d => revoked.has(d))) {
        classification = 'invalidated'; reason = 'revocation_evidence'
      } else {
        classification = 'quarantined'; reason = 'intent_without_publication'
      }
    } else if ((pending.evidenceDigests ?? []).some(d => revoked.has(d))) {
      classification = 'invalidated'; reason = 'revocation_evidence'
    } else if (state && TERMINAL_STATES.includes(state.lifecycle)) {
      classification = state.lifecycle.toLowerCase()
      reason = 'already_terminal'
    } else if (state?.lifecycle === 'INDETERMINATE') {
      classification = 'indeterminate'; reason = 'indeterminate_is_terminal_authority'
    } else if (state?.lifecycle === 'REGISTERED') {
      // Registered but never authorized: no authority exists to
      // resurrect or quarantine (GPT case 1). Not a recovery
      // decision; a later crash after authorization is still
      // recoverable because no terminal marker is persisted.
      decisions.push({ operationId, classification: 'registered',
        recoveryId: null, reason: 'registered_without_authority' })
      continue
    } else if (state?.lifecycle === 'QUARANTINED') {
      classification = 'quarantined'; reason = 'already_quarantined'
    } else {
      classification = 'quarantined'; reason = 'interrupted_nonterminal'
    }
    const recoveryId = H('DSH:RECOVERY-ID:V1',
      { operationId, heads, classification })
    const decision = { operationId, classification, reason, recoveryId,
      observedHeads: heads }
    if (store.clean) {
      const prev = store.journal.length
        ? store.journal[store.journal.length - 1] : null
      const record = journalRecord('recovery_decision',
        { ...decision, recordedAt: now }, prev)
      appendDurable(store.paths.journal, record)
      store.journal.push(record)
    }
    decisions.push(decision)
  }
  return { ok: store.clean, decisions, heads,
    authoritativeOperationsAllowed: store.clean }
}

export function applyRecovery(root, { now, revokedEvidenceDigests = [] } = {}) {
  // Orphan txn dirs quarantine deterministically (Round 24 B8).
  const store0 = loadStore(root)
  const productions = recoverProductions(store0.paths.productions)
  const plan = planRecovery(root, { now, revokedEvidenceDigests })
  const store = loadStore(root)
  const applied = []
  for (const decision of plan.decisions) {
    if (decision.alreadyTerminal) { applied.push(decision); continue }
    const state = latestState(store, decision.operationId)
    const target = {
      quarantined: 'QUARANTINED', invalidated: 'INVALIDATED',
      indeterminate: 'INDETERMINATE', committed: 'COMMITTED',
    }[decision.classification]
    if (target && state && state.lifecycle !== target &&
        store.clean) {
      const prevLedger = store.states.length
        ? store.states[store.states.length - 1] : null
      const r = createOperationStateRecord({
        operationId: decision.operationId, lifecycle: target,
        causeClass: target === 'COMMITTED' ? null : 'crash_recovery',
        causeDigest: target === 'COMMITTED' ? null : decision.recoveryId,
        recordedAt: now,
      }, { previousState: state, previousLedgerRecord: prevLedger })
      if (r.ok) {
        appendDurable(store.paths.state, r.record)
        store.states.push(r.record)
      }
      // Illegal transition (e.g. COMMITTED -> INDETERMINATE) leaves
      // history untouched; the classification record is the truth.
    }
    if (store.clean && decision.classification !== 'registered') {
      const prev = store.journal.length
        ? store.journal[store.journal.length - 1] : null
      const record = journalRecord('recovery_terminal', {
        operationId: decision.operationId,
        classification: decision.classification,
        recoveryId: decision.recoveryId, recordedAt: now,
      }, prev)
      appendDurable(store.paths.journal, record)
      store.journal.push(record)
    }
    applied.push(decision)
  }
  const body = {
    schemaVersion: 'dsh-operation-recovery/1',
    classifications: applied.map(d => ({
      operationId: d.operationId, classification: d.classification,
      recoveryId: d.recoveryId,
    })).sort((a, b) => a.operationId < b.operationId ? -1 : 1),
    productions: {
      committed: productions.committed.map(c => c.identity),
      quarantinedCount: productions.quarantined.length,
      invalidCount: productions.invalid.length,
    },
    label: 'local_recovery_verified',
    hostAttested: false,
  }
  body.recoveryDigest = H('DSH:OPERATION-RECOVERY:V1', body)
  return { ok: true, ...body }
}

export function recoverOperationStore(root, opts = {}) {
  return applyRecovery(root, opts)
}

// --- Side-effect accounting (GPT B34-06) ---
// Baseline snapshot + diff over the real filesystem. Categories are
// fixed by path, never caller-labeled: ledgers=audit,
// productions/quarantine-*=recovery, everything else=production.
function categorize(rel) {
  if (rel.startsWith('ledgers' + sep) || rel === 'ledgers') return 'audit'
  if (rel.includes('quarantine-')) return 'recovery'
  return 'production'
}
export function snapshotSideEffects(root) {
  const base = resolve(root)
  const entries = {}
  const walk = dir => {
    if (!existsSync(dir)) return
    for (const name of readdirSync(dir).sort()) {
      const path = join(dir, name)
      const rel = relative(base, path)
      const lst = lstatSync(path)
      if (lst.isDirectory()) {
        entries[rel] = { type: 'directory', category: categorize(rel) }
        walk(path)
      } else if (lst.isSymbolicLink()) {
        entries[rel] = { type: 'symlink', category: categorize(rel) }
      } else if (lst.isFile()) {
        entries[rel] = {
          type: 'file', category: categorize(rel),
          sizeBytes: statSync(path).size,
          sha256: hashFileByFd(path).sha256,
          mode: (lst.mode & 0o777).toString(8),
        }
      }
    }
  }
  walk(base)
  return { root: base, entries }
}
export function diffSideEffects(before, after) {
  const created = [], modified = [], deleted = []
  for (const [rel, e] of Object.entries(after.entries)) {
    if (!before.entries[rel]) created.push({ path: rel, ...e })
    else if (JSON.stringify(before.entries[rel]) !== JSON.stringify(e)) {
      modified.push({ path: rel, ...e })
    }
  }
  for (const [rel, e] of Object.entries(before.entries)) {
    if (!after.entries[rel]) deleted.push({ path: rel, ...e })
  }
  const byCategory = c => ({
    created: created.filter(e => e.category === c).length,
    modified: modified.filter(e => e.category === c).length,
    deleted: deleted.filter(e => e.category === c).length,
  })
  return {
    created, modified, deleted,
    audit: byCategory('audit'), recovery: byCategory('recovery'),
    production: byCategory('production'),
    // E_observed = E_audit + E_recovery + E_production (GPT section 8)
    observed: created.length + modified.length + deleted.length,
  }
}
