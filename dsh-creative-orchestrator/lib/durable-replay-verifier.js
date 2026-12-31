// Round 45 (GPT RB-45-02/05/07/09): independent raw-byte replay
// verifier. Independence boundary: this module imports nothing from
// the coordinator, lifecycle, commit or classification code. It has
// its own canonicalization, ledger parser, chain validation,
// manifest/identity re-derivation and classification semantics.
// Read-only: it never repairs, truncates, reconstructs a receipt or
// acquires ownership. Hash equality is not authenticity; a missing
// record is not proof the operation never happened; pathname is not
// object identity (dev+ino+digest revalidated at consumption).
import { createHash } from 'node:crypto'
import {
  closeSync, constants, existsSync, lstatSync, openSync, readFileSync,
  readdirSync, readSync, statSync,
} from 'node:fs'
import { join, resolve } from 'node:path'

export const REPLAY_VERIFIER_VERSION = 'independent-durable-replay/1'
export const REPLAY_LIMITS = Object.freeze({
  maxLedgerBytes: 16 * 1024 * 1024,
  maxRecordsPerLedger: 100000,
  maxDirectoryEntries: 10000,
  maxBundleFiles: 64,
  maxManifestBytes: 1024 * 1024,
  maxOutputBytes: 2 * 1024 * 1024 * 1024,
})

// --- independent primitives (not shared with production code) ---
function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  const keys = Object.keys(v).filter(k => v[k] !== undefined).sort()
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canon(v[k]))
    .join(',') + '}'
}
const sha = (domain, v) => 'sha256:' + createHash('sha256')
  .update(domain + '\n' + canon(v)).digest('hex')
const plainSha = (domain, v) => createHash('sha256')
  .update(domain + '\n' + JSON.stringify(v)).digest('hex')

function parseLedger(path, limits) {
  if (!existsSync(path)) return { ok: true, records: [], missing: true }
  const st = lstatSync(path)
  if (st.isSymbolicLink() || !st.isFile()) {
    return { ok: false, code: 'ledger_not_regular_file', records: [] }
  }
  if (st.size > limits.maxLedgerBytes) {
    return { ok: false, code: 'ledger_oversized', records: [],
      sizeBytes: st.size }
  }
  const text = readFileSync(path, 'utf8')
  if (text === '') return { ok: true, records: [] }
  const terminated = text.endsWith('\n')
  const lines = text.split('\n')
  if (terminated) lines.pop()
  if (lines.length > limits.maxRecordsPerLedger) {
    return { ok: false, code: 'ledger_record_count_exceeded', records: [] }
  }
  const records = []
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] === '') {
      return { ok: false, code: 'ledger_blank_line', line: i + 1, records }
    }
    try { records.push(JSON.parse(lines[i])) } catch {
      const tail = i === lines.length - 1 && !terminated
      return { ok: false, records, line: i + 1,
        code: tail ? 'ledger_torn_tail' : 'ledger_corrupt_line',
        tornTail: tail, originalBytesPreserved: true }
    }
  }
  if (!terminated) {
    return { ok: false, code: 'ledger_unterminated_tail',
      records: records.slice(0, -1), tornTail: true,
      originalBytesPreserved: true }
  }
  return { ok: true, records }
}

function hashFileIndependent(path, limits) {
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
  try {
    const before = statSync(path)
    if (!before.isFile()) throw new Error('not_regular_file')
    if (before.size > limits.maxOutputBytes) throw new Error('output_oversized')
    const hash = createHash('sha256')
    const buf = Buffer.alloc(1024 * 1024)
    let n
    while ((n = readSync(fd, buf, 0, buf.length, null)) > 0) {
      hash.update(buf.subarray(0, n))
    }
    const after = statSync(path)
    if (before.dev !== after.dev || before.ino !== after.ino ||
        before.size !== after.size || before.mtimeMs !== after.mtimeMs) {
      throw new Error('file_replaced_during_hash')
    }
    return { sha256: hash.digest('hex'), dev: after.dev, ino: after.ino,
      sizeBytes: after.size, nlink: after.nlink }
  } finally { closeSync(fd) }
}

// Inspect one published bundle directory from raw bytes. Returns
// evidence only; classification happens in the caller.
function inspectBundle(dir, limits) {
  const ev = { visible: false, problems: [], unexpected: [],
    manifest: null, outputDigest: null, identity: null }
  if (!existsSync(dir)) return ev
  const lst = lstatSync(dir)
  if (lst.isSymbolicLink() || !lst.isDirectory()) {
    ev.visible = true; ev.problems.push('bundle_not_real_directory')
    return ev
  }
  ev.visible = true
  ev.dev = lst.dev; ev.ino = lst.ino
  const names = readdirSync(dir)
  if (names.length > limits.maxBundleFiles) {
    ev.problems.push('bundle_entry_count_exceeded'); return ev
  }
  const manifestPath = join(dir, 'provenance-manifest.json')
  if (!names.includes('provenance-manifest.json')) {
    ev.problems.push('manifest_missing'); return ev
  }
  const mst = lstatSync(manifestPath)
  if (mst.isSymbolicLink() || !mst.isFile() ||
      mst.size > limits.maxManifestBytes) {
    ev.problems.push('manifest_not_regular_or_oversized'); return ev
  }
  let manifest
  try { manifest = JSON.parse(readFileSync(manifestPath, 'utf8')) } catch {
    ev.problems.push('manifest_malformed'); return ev
  }
  ev.manifest = manifest
  const { manifestDigest, ...rest } = manifest
  if (plainSha('DSH-PROVENANCE-MANIFEST-V1', rest) !== manifestDigest) {
    ev.problems.push('manifest_digest_mismatch')
  }
  const expectedIdentity = plainSha('DSH-PRODUCTION-V1', {
    packetDigest: manifest.packetDigest,
    bindingDigest: manifest.bindingDigest,
    outputDigest: manifest.outputDigest,
  })
  if (expectedIdentity !== manifest.identity) {
    ev.problems.push('manifest_identity_mismatch')
  }
  ev.identity = manifest.identity ?? null
  const allowed = new Set(['provenance-manifest.json', manifest.outputRef])
  for (const name of names) {
    if (!allowed.has(name)) ev.unexpected.push(name)
    const p = join(dir, name)
    const s = lstatSync(p)
    if (s.isSymbolicLink()) ev.problems.push(`symlink_in_bundle:${name}`)
    else if (!s.isFile()) ev.problems.push(`non_file_in_bundle:${name}`)
    else if (s.nlink > 1) ev.problems.push(`hardlink_in_bundle:${name}`)
  }
  if (!manifest.outputRef || !names.includes(manifest.outputRef)) {
    ev.problems.push('output_missing'); return ev
  }
  try {
    const hashed = hashFileIndependent(join(dir, manifest.outputRef), limits)
    ev.outputDigest = hashed.sha256
    ev.outputIdentity = { dev: hashed.dev, ino: hashed.ino }
    if (hashed.sha256 !== manifest.outputDigest) {
      ev.problems.push('output_digest_mismatch')
    }
  } catch (e) { ev.problems.push(`output_unreadable:${e.message}`) }
  return ev
}

// Independent classification semantics (RB-45-02). Deliberately
// re-derived here; production classifyDurableObservation is not
// imported and agreement is an outcome, not an assumption.
function classifyReplay(ev) {
  if (ev.structural.length) {
    return { classification: 'rejected', reason: ev.structural[0] }
  }
  if (!ev.ledgerClean) {
    return { classification: 'indeterminate',
      reason: 'history_incomplete_ledger_not_clean' }
  }
  if (ev.bundleProblems.length || ev.unexpected.length) {
    return { classification: 'rejected',
      reason: ev.bundleProblems[0] ?? 'unexpected_bundle_artifacts' }
  }
  if (ev.identityConsistent === false) {
    return { classification: 'rejected', reason: 'identity_inconsistent' }
  }
  if (ev.decision && ev.bundleVisible && ev.receipt &&
      ev.bindingsComplete && ev.digestMatches) {
    return { classification: 'committed',
      reason: 'all_bindings_independently_established' }
  }
  if (ev.bundleVisible && !ev.receipt) {
    return { classification: 'indeterminate',
      reason: 'published_without_receipt_substitution_indistinguishable' }
  }
  if (ev.receipt && !ev.bundleVisible) {
    return { classification: 'indeterminate',
      reason: 'receipt_without_publication_history_unresolvable' }
  }
  if (ev.orphanPublication) {
    return { classification: 'indeterminate',
      reason: 'publication_without_decision' }
  }
  if (ev.bundleVisible && !ev.decision) {
    return { classification: 'indeterminate',
      reason: 'publication_without_decision' }
  }
  if (ev.decision && !ev.bundleVisible) {
    return { classification: 'quarantined',
      reason: 'decision_without_publication' }
  }
  return { classification: 'quarantined',
    reason: 'known_incomplete_transaction' }
}

export function verifyDurableReplay(root, { limits = REPLAY_LIMITS } = {}) {
  if (!root) return { ok: false, code: 'replay_root_required' }
  const r = resolve(root)
  const ledgersDir = join(r, 'ledgers')
  const productionsDir = join(r, 'productions')
  const report = {
    ok: true, readOnly: true, authorizes: false, hostAttested: false,
    verifier: REPLAY_VERIFIER_VERSION,
    protocol: 'dsh-durable-recovery/1',
    operations: [], ledgerProblems: [],
    limitations: [
      'hash_equality_not_authenticity',
      'absence_does_not_prove_never_visible',
      'sigkill_evidence_not_power_loss_evidence',
    ],
  }
  const pending = parseLedger(join(ledgersDir, 'pending-operation.jsonl'), limits)
  const state = parseLedger(join(ledgersDir, 'operation-state.jsonl'), limits)
  const journal = parseLedger(join(ledgersDir, 'operation-journal.jsonl'), limits)
  for (const [name, parsed] of [['pending', pending], ['state', state],
      ['journal', journal]]) {
    if (!parsed.ok) report.ledgerProblems.push({ ledger: name,
      code: parsed.code, line: parsed.line ?? null,
      tornTail: !!parsed.tornTail })
  }
  // Journal chain re-derivation: sequence, linkage, digest, schema.
  let prev = null
  const journalStructural = []
  const seenSeq = new Set()
  for (const rec of journal.records) {
    if (rec.schemaVersion !== 'dsh-operation-journal/1') {
      journalStructural.push('unknown_protocol_version'); break
    }
    if (seenSeq.has(rec.recordedSequence)) {
      journalStructural.push('duplicate_sequence'); break
    }
    seenSeq.add(rec.recordedSequence)
    const { recordDigest, ...rest } = rec
    if (sha('DSH:OPERATION-JOURNAL:V1', rest) !== recordDigest) {
      journalStructural.push('journal_integrity_mismatch'); break
    }
    const expectedSeq = prev ? prev.recordedSequence + 1 : 1
    if (rec.recordedSequence !== expectedSeq ||
        rec.previousRecordDigest !== (prev ? prev.recordDigest : null)) {
      journalStructural.push('journal_chain_broken_or_reordered'); break
    }
    prev = rec
  }
  report.journalHead = prev ? prev.recordDigest : null
  const ledgerClean = pending.ok && state.ok && journal.ok &&
    journalStructural.length === 0

  // Duplicate pending registration = duplicate transaction identity.
  const pendingByOp = new Map()
  const duplicateOps = new Set()
  for (const rec of pending.records) {
    if (!rec.operationId) continue
    if (pendingByOp.has(rec.operationId)) duplicateOps.add(rec.operationId)
    else pendingByOp.set(rec.operationId, rec)
  }
  let productionNames = []
  if (existsSync(productionsDir)) {
    const lst = lstatSync(productionsDir)
    if (lst.isSymbolicLink() || !lst.isDirectory()) {
      report.ledgerProblems.push({ ledger: 'productions',
        code: 'productions_not_real_directory' })
    } else {
      productionNames = readdirSync(productionsDir)
      if (productionNames.length > limits.maxDirectoryEntries) {
        report.ledgerProblems.push({ ledger: 'productions',
          code: 'directory_entry_count_exceeded' })
        productionNames = []
      }
    }
  }
  const journalByOp = new Map()
  for (const rec of journal.records) {
    if (!rec.operationId) continue
    if (!journalByOp.has(rec.operationId)) journalByOp.set(rec.operationId, [])
    journalByOp.get(rec.operationId).push(rec)
  }
  // Orphan publications: production dirs no durable intent claims.
  // A deleted decision record must not make a visible bundle
  // disappear from history (RB-45-05 delete-decision attack).
  const claimedBundles = new Set()
  for (const events of journalByOp.values()) {
    for (const e of events) {
      if (e.event === 'commit_intent' && e.bindingDigest) {
        claimedBundles.add(`production-${String(e.bindingDigest).slice(0, 16)}`)
      }
    }
  }
  const orphanBundles = productionNames
    .filter(n => n.startsWith('production-') && !claimedBundles.has(n))
  report.orphanBundles = orphanBundles
  const opIds = [...new Set([...pendingByOp.keys(), ...journalByOp.keys()])]
    .sort()
  for (const operationId of opIds) {
    const events = journalByOp.get(operationId) ?? []
    const intents = events.filter(e => e.event === 'commit_intent')
    const receipts = events.filter(e => e.event === 'commit_receipt')
    const ownership = events.filter(e => e.event === 'ownership_acquired')
    const authBound = events.filter(e => e.event === 'authorization_bound')
    const structural = [...journalStructural]
    if (duplicateOps.has(operationId)) structural.push('duplicate_identity')
    if (intents.length > 1) structural.push('duplicate_decision_record')
    if (receipts.length > 1) structural.push('duplicate_receipt_record')
    const intent = intents[0] ?? null
    const receipt = receipts[0] ?? null
    const bundleName = intent?.bindingDigest
      ? `production-${String(intent.bindingDigest).slice(0, 16)}` : null
    const bundle = bundleName
      ? inspectBundle(join(productionsDir, bundleName), limits)
      : { visible: false, problems: [], unexpected: [], manifest: null }
    // Six receipt bindings re-derived, never trusted (RB-45 D1.5):
    // operationId, intentDigest, bundleDigest(identity),
    // manifestDigest, authorizationDigest, ownershipGeneration.
    const bindings = {
      operationId: receipt?.operationId === operationId,
      intentDigest: !!intent?.recordDigest,
      bundleDigest: !!bundle.identity &&
        receipt?.identity === bundle.identity &&
        intent?.identity === bundle.identity,
      manifestDigest: !!bundle.manifest?.manifestDigest &&
        !bundle.problems.includes('manifest_digest_mismatch'),
      authorizationDigest: authBound.length === 1 &&
        !!authBound[0].authorizationDigest,
      ownershipGeneration: ownership.length >= 1 &&
        Number.isInteger(ownership[ownership.length - 1].generation),
    }
    const bindingsComplete = Object.values(bindings).every(Boolean)
    const identityConsistent = !bundle.visible || !intent ? null
      : bundle.manifest?.bindingDigest === intent.bindingDigest &&
        bundle.manifest?.packetDigest === intent.packetDigest &&
        bundle.manifest?.outputDigest === intent.outputDigest &&
        bundle.identity === intent.identity
    const ev = {
      structural, ledgerClean,
      orphanPublication: orphanBundles.length > 0 && !intent,
      decision: !!intent, bundleVisible: bundle.visible,
      receipt: !!receipt, bindingsComplete,
      digestMatches: bundle.visible &&
        !bundle.problems.includes('output_digest_mismatch') &&
        bundle.outputDigest === intent?.outputDigest,
      identityConsistent,
      bundleProblems: bundle.problems, unexpected: bundle.unexpected,
    }
    const { classification, reason } = classifyReplay(ev)
    report.operations.push({
      operationId, classification, reason,
      decisionDurable: !!intent, publicationVisible: bundle.visible,
      receiptDurable: !!receipt, bindings, bindingsComplete,
      observedDigests: {
        intentDigest: intent?.recordDigest ?? null,
        bundleIdentity: bundle.identity ?? null,
        outputDigest: bundle.outputDigest ?? null,
        manifestDigest: bundle.manifest?.manifestDigest ?? null,
      },
      missingArtifacts: [
        ...(!intent ? ['commit_intent'] : []),
        ...(!bundle.visible && intent ? ['publication'] : []),
        ...(!receipt && bundle.visible ? ['commit_receipt'] : []),
      ],
      conflictingArtifacts: [...structural, ...bundle.problems,
        ...bundle.unexpected.map(n => `unexpected:${n}`)],
      artifactRefs: bundleName ? [`productions/${bundleName}`] : [],
    })
  }
  report.ledgerClean = ledgerClean
  report.reportDigest = sha('DSH:DURABLE-REPLAY-REPORT:V1', {
    operations: report.operations, ledgerClean,
    journalHead: report.journalHead,
  })
  return report
}

// Coordinator vs replay verifier disagreement is a hard failure.
export function compareReplayClassifications(decisions = [], report = {}) {
  const mine = new Map((report.operations ?? [])
    .map(o => [o.operationId, o.classification]))
  const disagreements = []
  for (const d of decisions) {
    if (!mine.has(d.operationId)) continue
    // Coordinator 'registered'/'invalidated' are lifecycle states,
    // not durable classifications; replay speaks quarantined.
    const coord = ['registered', 'invalidated'].includes(d.classification)
      ? 'quarantined' : d.classification
    if (mine.get(d.operationId) !== coord) {
      disagreements.push({ operationId: d.operationId,
        coordinator: d.classification, replay: mine.get(d.operationId) })
    }
  }
  return disagreements.length
    ? { ok: false, code: 'durable_replay_disagreement',
        hardFailure: true, disagreements }
    : { ok: true, compared: decisions.filter(d => mine.has(d.operationId)).length }
}
