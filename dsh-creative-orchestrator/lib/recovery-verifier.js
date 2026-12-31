// Round 35 (GPT backend review R35-B02/B06/B07): independent
// recovery verifier. Independence boundary: shared ledger schema is
// fine; shared classification code is not. This module has its own
// byte-level JSONL parser, its own canonicalization, its own hash
// validation and its own classification semantics. It imports
// nothing from the lifecycle coordinator. It is strictly read-only:
// no repair, no truncation, no receipt reconstruction, no ownership
// acquisition. Disagreement with the coordinator is a hard failure.
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'

// --- independent canonicalization (not shared with evidence-envelope)
function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  const keys = Object.keys(v).filter(k => v[k] !== undefined).sort()
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canon(v[k]))
    .join(',') + '}'
}
const digest = (domain, v) => 'sha256:' + createHash('sha256')
  .update(domain + '\n' + canon(v)).digest('hex')

// Fail-closed byte-level ledger parsing (R35-B06): a torn final
// append is recognizable but never silently truncated or repaired;
// original bytes stay available for inspection.
export function parseLedgerBytes(bytes) {
  const text = Buffer.isBuffer(bytes) ? bytes.toString('utf8') : String(bytes)
  if (text === '') return { ok: true, records: [], tornTail: false }
  const terminated = text.endsWith('\n')
  const lines = text.split('\n')
  if (terminated) lines.pop()
  const records = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line === '') {
      return { ok: false, code: 'ledger_blank_line', line: i + 1, records }
    }
    try { records.push(JSON.parse(line)) } catch {
      const isTail = i === lines.length - 1 && !terminated
      return { ok: false,
        code: isTail ? 'ledger_torn_tail' : 'ledger_corrupt_line',
        line: i + 1, records, tornTail: isTail,
        originalBytesPreserved: true }
    }
  }
  if (!terminated) {
    // Complete JSON but no newline terminator: the append may not
    // have finished; treat as torn, never as committed evidence.
    return { ok: false, code: 'ledger_unterminated_tail',
      records: records.slice(0, -1), tornTail: true,
      originalBytesPreserved: true }
  }
  return { ok: true, records, tornTail: false }
}

function verifyJournalIndependently(records) {
  let prev = null
  for (const r of records) {
    if (r.schemaVersion !== 'dsh-operation-journal/1') {
      return { ok: false, code: 'journal_schema_unknown' }
    }
    const { recordDigest, ...rest } = r
    if (digest('DSH:OPERATION-JOURNAL:V1', rest) !== recordDigest) {
      return { ok: false, code: 'journal_integrity_mismatch' }
    }
    const expectedSeq = prev ? prev.recordedSequence + 1 : 1
    if (r.recordedSequence !== expectedSeq ||
        r.previousRecordDigest !== (prev ? prev.recordDigest : null)) {
      return { ok: false, code: 'journal_chain_broken' }
    }
    prev = r
  }
  return { ok: true, head: prev ? prev.recordDigest : null }
}

// Independent classification semantics, re-derived from durable
// observations: journal intent/receipt events + bundle directory
// presence. Missing file does not prove the operation never
// happened; present bundle does not prove completion.
export function classifyIndependently({ intent, receipt, bundleVisible,
  ledgerClean }) {
  if (!ledgerClean) {
    return { classification: 'indeterminate', reason: 'ledger_not_clean' }
  }
  if (intent && bundleVisible && receipt) {
    return { classification: 'committed',
      reason: 'intent_bundle_receipt_agree' }
  }
  if (bundleVisible && !receipt) {
    return { classification: 'indeterminate',
      reason: 'published_without_receipt' }
  }
  if (receipt && !bundleVisible) {
    return { classification: 'indeterminate',
      reason: 'receipt_without_visible_bundle' }
  }
  if (intent && !bundleVisible) {
    return { classification: 'quarantined',
      reason: 'intent_without_publication' }
  }
  return { classification: 'quarantined', reason: 'no_durable_intent' }
}

// Read-only verification of an operation store directory. Produces
// an evidence report; modifies nothing.
export function verifyRecoveryIndependently(root) {
  if (!root) return { ok: false, code: 'verifier_root_required' }
  const r = resolve(root)
  const journalPath = join(r, 'ledgers', 'operation-journal.jsonl')
  const productionsDir = join(r, 'productions')
  const report = {
    ok: true, readOnly: true, hostAttested: false,
    verifier: 'independent-recovery-verifier/1',
    operations: [], ledgerClean: true,
  }
  let records = []
  if (existsSync(journalPath)) {
    const parsed = parseLedgerBytes(readFileSync(journalPath))
    records = parsed.records
    if (!parsed.ok) {
      report.ledgerClean = false
      report.ledgerProblem = { code: parsed.code, line: parsed.line,
        tornTail: !!parsed.tornTail }
    } else {
      const chain = verifyJournalIndependently(records)
      if (!chain.ok) {
        report.ledgerClean = false
        report.ledgerProblem = { code: chain.code }
      } else {
        report.journalHead = chain.head
      }
    }
  }
  const bundleNames = existsSync(productionsDir)
    ? new Set(readdirSync(productionsDir)) : new Set()
  const byOp = new Map()
  for (const rec of records) {
    if (!rec.operationId) continue
    if (!byOp.has(rec.operationId)) byOp.set(rec.operationId, [])
    byOp.get(rec.operationId).push(rec)
  }
  for (const [operationId, events] of [...byOp.entries()].sort()) {
    const intent = events.find(e => e.event === 'commit_intent') ?? null
    const receipt = events.find(e => e.event === 'commit_receipt') ?? null
    const bundleName = intent?.bindingDigest
      ? `production-${String(intent.bindingDigest).slice(0, 16)}` : null
    const bundleVisible = bundleName ? bundleNames.has(bundleName) : false
    const { classification, reason } = classifyIndependently({
      intent: !!intent, receipt: !!receipt, bundleVisible,
      ledgerClean: report.ledgerClean,
    })
    report.operations.push({ operationId, classification, reason,
      intentDurable: !!intent, receiptDurable: !!receipt,
      bundleVisible })
  }
  report.reportDigest = digest('DSH:RECOVERY-VERIFIER-REPORT:V1',
    { operations: report.operations, ledgerClean: report.ledgerClean,
      journalHead: report.journalHead ?? null })
  return report
}

// Coordinator vs independent verifier: any disagreement on an
// operation both classified is a hard failure, never a warning.
export function compareClassifications(coordinatorDecisions = [],
  verifierReport = {}) {
  const mine = new Map((verifierReport.operations ?? [])
    .map(o => [o.operationId, o.classification]))
  const disagreements = []
  for (const d of coordinatorDecisions) {
    if (!mine.has(d.operationId)) continue
    if (mine.get(d.operationId) !== d.classification) {
      disagreements.push({ operationId: d.operationId,
        coordinator: d.classification, verifier: mine.get(d.operationId) })
    }
  }
  if (disagreements.length) {
    return { ok: false, code: 'recovery_classification_disagreement',
      hardFailure: true, disagreements }
  }
  return { ok: true, compared: coordinatorDecisions
    .filter(d => mine.has(d.operationId)).length }
}
