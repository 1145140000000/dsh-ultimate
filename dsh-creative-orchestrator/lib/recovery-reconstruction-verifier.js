// Round 48 independent verifier (RB-48-12). Imports nothing
// from recovery-reconstruction.js: own canonicalization,
// digest, event parsing, ordering, transition table, and
// classification re-derivation from serialized evidence +
// serialized report. Agreement is differential evidence, not
// shared-code tautology. Read-only; authorizes nothing.
import { createHash } from 'node:crypto'

function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  const keys = Object.keys(v).filter(k => v[k] !== undefined).sort()
  return '{' + keys.map(k => JSON.stringify(k) + ':' + canon(v[k]))
    .join(',') + '}'
}
const sha = v => createHash('sha256').update(canon(v)).digest('hex')

const LEGAL = {
  start: ['created'],
  created: ['prepared', 'aborted'],
  prepared: ['commit_requested', 'aborted'],
  commit_requested: ['committed', 'aborted'],
  committed: ['published'],
  published: [],
  aborted: [],
}
const KNOWN = new Set([...Object.keys(LEGAL).filter(k => k !== 'start'),
  'receipt_recorded'])
const FORBIDDEN_TRUE = ['transaction_recovered', 'transaction_resumed',
  'rollback_completed', 'rollforward_completed',
  'publication_guaranteed', 'durable', 'power_loss_safe',
  'host_attested', 'authority_restored', 'cross_host_recovered']

export function verifyReconstruction(evidence, report) {
  const problems = []
  if (!report || report.reportType !== 'recovery-state-reconstruction'
      || report.schemaVersion !== 1) {
    return Object.freeze({ ok: false, code: 'unknown_report',
      authorizes: false })
  }
  // Authority isolation + forbidden claims.
  const auth = report.authority ?? {}
  if (auth.reconstructionOnly !== true
      || auth.stateMutationAuthorized !== false
      || auth.publicationAuthorized !== false
      || auth.trustPromotionAuthorized !== false) {
    problems.push('authority_not_isolated')
  }
  const scan = (v) => {
    if (!v || typeof v !== 'object') return
    for (const [k, val] of Object.entries(v)) {
      if (FORBIDDEN_TRUE.includes(k) && val === true) {
        problems.push(`forbidden_claim:${k}`)
      }
      scan(val)
    }
  }
  scan(report)

  // Report digest re-derivation (own canonicalization).
  const { reportDigest, ...rest } = report
  if (sha(rest) !== reportDigest) problems.push('report_digest_mismatch')

  // Independent re-derivation from serialized evidence.
  const identity = evidence?.transactionIdentity ?? {}
  if (report.transactionIdentity?.transactionId
      !== (identity.transactionId ?? null)) {
    problems.push('identity_mismatch')
  }
  let events = Array.isArray(evidence?.events) ? [...evidence.events] : []
  if (typeof evidence?.journalText === 'string') {
    const lines = evidence.journalText.split('\n')
    lines.forEach((line, i) => {
      if (line === '' && i === lines.length - 1) return
      try { events.push(JSON.parse(line)) } catch { /* torn/corrupt */ }
    })
  }
  const seen = new Map()
  let expectQuarantine = false
  const usable = []
  for (const ev of events) {
    if (!ev || typeof ev.eventId !== 'string'
        || !Number.isInteger(ev.sequence) || ev.sequence < 1) {
      expectQuarantine = true; continue
    }
    if (identity.transactionId
        && ev.transactionId !== identity.transactionId) {
      expectQuarantine = true; continue
    }
    if (identity.artifactDigest && ev.artifactDigest
        && ev.artifactDigest !== identity.artifactDigest) {
      expectQuarantine = true; continue
    }
    if (!KNOWN.has(ev.type)) continue
    if (seen.has(ev.eventId)) {
      if (seen.get(ev.eventId) !== canon(ev)) expectQuarantine = true
      continue
    }
    seen.set(ev.eventId, canon(ev))
    usable.push(ev)
  }
  const seqSeen = new Map()
  const ordered = []
  for (const ev of usable) {
    if (seqSeen.has(ev.sequence)) { expectQuarantine = true; continue }
    seqSeen.set(ev.sequence, ev)
    ordered.push(ev)
  }
  ordered.sort((a, b) => a.sequence - b.sequence)
  const gaps = []
  const maxSeq = ordered.length
    ? Math.max(...ordered.map(e => e.sequence)) : 0
  for (let s = 1; s <= maxSeq; s++) {
    if (!seqSeen.has(s)) gaps.push(s)
  }
  if (canon(gaps) !== canon(report.integrity?.sequenceGaps ?? null)) {
    problems.push('sequence_gaps_mismatch')
  }
  let state = 'start', legal = gaps.length === 0
  const terminals = new Set()
  for (const ev of ordered) {
    if (ev.type === 'receipt_recorded') continue
    if (ev.type === 'published' || ev.type === 'aborted') {
      terminals.add(ev.type)
    }
    if ((LEGAL[state] ?? []).includes(ev.type)) state = ev.type
    else { legal = false; expectQuarantine = true }
  }
  if (terminals.size > 1) { legal = false; expectQuarantine = true }

  const rec = report.reconstruction ?? {}
  const inferredState = (rec.inferred ?? [])
    .find(c => typeof c.claim === 'string'
      && c.claim.startsWith('state:'))
  if (legal && state !== 'start' && !expectQuarantine) {
    if (!inferredState || inferredState.claim !== `state:${state}`) {
      problems.push('inferred_state_mismatch')
    }
  } else if (inferredState) {
    problems.push('inferred_state_unjustified')
  }
  if (expectQuarantine && !(rec.quarantined?.length)) {
    problems.push('quarantine_missing')
  }
  // Observed claims must correspond to real evidence records.
  const evidenceIds = new Set(usable.map(e => e.eventId))
  for (const c of rec.observed ?? []) {
    for (const id of c.evidenceIds ?? []) {
      if (!evidenceIds.has(id)) problems.push(`observed_unknown:${id}`)
    }
  }
  // Coverage: missing classes must surface as ambiguous.
  for (const missing of report.evidenceCoverage?.missing ?? []) {
    if (!(rec.ambiguous ?? []).some(c =>
        c.claim === `evidence_class_missing:${missing}`)) {
      problems.push(`missing_class_not_ambiguous:${missing}`)
    }
  }
  return Object.freeze({ ok: problems.length === 0,
    problems: Object.freeze(problems.sort()),
    derivedState: legal && !expectQuarantine ? state : null,
    authorizes: false })
}
