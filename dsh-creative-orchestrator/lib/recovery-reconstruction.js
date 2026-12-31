// Round 48 (GPT backend review RB-48-01..16): recovery state
// reconstruction and crash-interruption consistency. Evidence
// interpretation only: reconstructing what happened is not
// deciding what should happen next. No recovery execution, no
// rollback/roll-forward, no publication, no trust promotion,
// no durability promotion (D1 ceiling unchanged). Pure and
// deterministic: no fs, no network, no clocks, no randomness,
// no input mutation, no authority-bearing output.
import { createHash } from 'node:crypto'

export const RECONSTRUCTION_VERSION = 'dsh-recovery-reconstruction/1'
export const STATES = Object.freeze(['created', 'prepared',
  'commit_requested', 'committed', 'published', 'aborted'])
export const EVENT_TYPES = Object.freeze([...STATES, 'receipt_recorded'])
export const TERMINAL_STATES = Object.freeze(['published', 'aborted'])
// RB-48-01: closed vocabulary, explicit legal transitions.
export const TRANSITIONS = Object.freeze({
  '(none)': Object.freeze(['created']),
  created: Object.freeze(['prepared', 'aborted']),
  prepared: Object.freeze(['commit_requested', 'aborted']),
  commit_requested: Object.freeze(['committed', 'aborted']),
  committed: Object.freeze(['published']),
  published: Object.freeze([]),
  aborted: Object.freeze([]),
})
export const REQUIRED_EVIDENCE_CLASSES = Object.freeze(
  ['journal', 'commit_receipt', 'publication_observation'])
export const FORBIDDEN_CLAIMS = Object.freeze([
  'transaction_recovered', 'transaction_resumed',
  'rollback_completed', 'rollforward_completed',
  'publication_guaranteed', 'durable', 'power_loss_safe',
  'host_attested', 'authority_restored', 'cross_host_recovered',
  'authorized', 'stateMutationAuthorized', 'publicationAuthorized',
  'trustPromotionAuthorized'])
const MAX_EVENTS = 10000
const MAX_DEPTH = 32

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
const digest = v => createHash('sha256').update(canonicalJson(v)).digest('hex')
const claim = (kind, name, evidenceIds, rule, extra = {}) =>
  ({ kind, claim: name, evidenceIds: [...evidenceIds].sort(), rule, ...extra })

function depth(v, d = 0) {
  if (!v || typeof v !== 'object') return d
  if (d > MAX_DEPTH) return d
  return Math.max(d, ...Object.values(v).map(x => depth(x, d + 1)), d)
}

// RB-48-11/F: journal parsing. Torn final record permits a
// qualified prefix reconstruction; corrupt middle record is
// distinguished and never silently repaired.
export function parseJournal(text) {
  if (typeof text !== 'string') {
    return Object.freeze({ ok: false, code: 'journal_not_text' })
  }
  const lines = text.split('\n')
  const records = []
  let tornTail = null
  let middleCorruption = null
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    if (line === '' && i === lines.length - 1) break
    try {
      const rec = JSON.parse(line)
      if (middleCorruption) {
        middleCorruption.validAfterCorruption = true
      }
      records.push(rec)
    } catch {
      const rest = lines.slice(i + 1).filter(l => l !== '')
      if (rest.length === 0) {
        tornTail = { line: i + 1, bytes: Buffer.byteLength(line),
          missingFinalNewline: !text.endsWith('\n') }
      } else if (!middleCorruption) {
        middleCorruption = { line: i + 1, validAfterCorruption: false }
      }
    }
  }
  return Object.freeze({ ok: true, records: Object.freeze(records),
    tornTail, middleCorruption })
}

// RB-48-02..16: evidence-only reconstruction. Input is an
// explicit evidence set + observation manifest; cached final
// state labels are ignored as proof (RB-48-03).
export function reconstructTransactionState(input = {}) {
  const identity = input.transactionIdentity ?? {}
  const observed = [], inferred = [], ambiguous = [], quarantined = []
  const integrity = { sequenceGaps: [], duplicates: [], conflicts: [],
    tornTail: null, middleCorruption: null, timestampAnomalies: [],
    unsupported: [], malformed: [] }
  const limitations = [
    'reconstruction_only_no_recovery_execution',
    'absence_of_evidence_is_not_negative_evidence',
    'durability_ceiling_d1_unchanged',
    'no_host_attestation']

  let events = Array.isArray(input.events) ? [...input.events] : []
  if (typeof input.journalText === 'string') {
    const parsed = parseJournal(input.journalText)
    if (parsed.ok) {
      events = [...events, ...parsed.records]
      integrity.tornTail = parsed.tornTail
      integrity.middleCorruption = parsed.middleCorruption
      if (parsed.tornTail) {
        ambiguous.push(claim('ambiguous', 'torn_tail_unresolved', [],
          'RB-48-11:torn-tail-prefix-only'))
      }
      if (parsed.middleCorruption) {
        quarantined.push(claim('quarantined', 'journal_middle_corruption',
          [], 'RB-48-11:middle-corruption-not-torn-tail'))
      }
    }
  }
  if (events.length > MAX_EVENTS || depth(input) > MAX_DEPTH) {
    return freezeReport(identity, observed, inferred,
      [claim('ambiguous', 'evidence_bound_exceeded', [],
        'bounded-parsing')], quarantined, integrity,
      coverage(input), comparison(input, []),
      [...limitations, 'bounded_parsing_rejection'])
  }

  // Identity binding + malformed/unsupported screening.
  const usable = []
  for (const ev of events) {
    if (!ev || typeof ev !== 'object' || typeof ev.eventId !== 'string'
        || !Number.isInteger(ev.sequence) || ev.sequence < 1) {
      integrity.malformed.push(ev?.eventId ?? null)
      quarantined.push(claim('quarantined', 'malformed_evidence',
        [String(ev?.eventId ?? 'unknown')], 'RB-48-06:malformed-sequence'))
      continue
    }
    if (identity.transactionId
        && ev.transactionId !== identity.transactionId) {
      integrity.conflicts.push({ eventId: ev.eventId,
        code: 'transaction_identity_mismatch' })
      quarantined.push(claim('quarantined',
        'transaction_identity_mismatch', [ev.eventId],
        'RB-48-13:identity-binding'))
      continue
    }
    if (identity.artifactDigest && ev.artifactDigest
        && ev.artifactDigest !== identity.artifactDigest) {
      integrity.conflicts.push({ eventId: ev.eventId,
        code: 'artifact_digest_mismatch' })
      quarantined.push(claim('quarantined', 'artifact_digest_mismatch',
        [ev.eventId], 'RB-48-13:artifact-binding'))
      continue
    }
    if (!EVENT_TYPES.includes(ev.type)) {
      integrity.unsupported.push(ev.eventId)
      ambiguous.push(claim('ambiguous', 'unsupported_event_type',
        [ev.eventId], 'RB-48-01:unknown-type-no-transition',
        { type: String(ev.type ?? null) }))
      continue
    }
    usable.push(ev)
  }

  // RB-48-07: duplicate identity handling, no last-write-wins.
  const byId = new Map()
  for (const ev of usable) {
    if (!byId.has(ev.eventId)) byId.set(ev.eventId, [])
    byId.get(ev.eventId).push(ev)
  }
  const deduped = []
  for (const [eventId, group] of [...byId.entries()].sort()) {
    const payloads = new Set(group.map(ev => canonicalJson(ev)))
    if (payloads.size > 1) {
      integrity.conflicts.push({ eventId, code: 'identity_collision',
        payloads: [...payloads].sort() })
      quarantined.push(claim('quarantined', 'identity_collision',
        [eventId], 'RB-48-07:same-id-different-payload'))
      continue
    }
    if (group.length > 1) {
      integrity.duplicates.push({ eventId, count: group.length,
        disposition: 'idempotent_duplicate' })
    }
    deduped.push(group[0])
  }

  // Same sequence, different events: conflict unless identical.
  const bySeq = new Map()
  for (const ev of deduped) {
    if (!bySeq.has(ev.sequence)) bySeq.set(ev.sequence, [])
    bySeq.get(ev.sequence).push(ev)
  }
  const sequenced = []
  for (const [seq, group] of [...bySeq.entries()].sort((a, b) => a[0] - b[0])) {
    if (group.length > 1) {
      integrity.conflicts.push({ sequence: seq,
        code: 'sequence_collision',
        eventIds: group.map(e => e.eventId).sort() })
      quarantined.push(claim('quarantined', 'sequence_collision',
        group.map(e => e.eventId), 'RB-48-06:sequence-collision'))
      continue
    }
    sequenced.push(group[0])
  }

  // RB-48-08/15: order by validated sequence only, never file
  // order or timestamps. Timestamp regression is recorded.
  sequenced.sort((a, b) => a.sequence - b.sequence)
  for (let i = 1; i < sequenced.length; i++) {
    const prev = sequenced[i - 1], cur = sequenced[i]
    if (typeof prev.timestamp === 'number'
        && typeof cur.timestamp === 'number'
        && cur.timestamp < prev.timestamp) {
      integrity.timestampAnomalies.push({ eventId: cur.eventId,
        code: 'timestamp_regression' })
    }
  }
  const seqs = new Set(sequenced.map(e => e.sequence))
  const maxSeq = sequenced.length ? Math.max(...seqs) : 0
  for (let s = 1; s <= maxSeq; s++) {
    if (!seqs.has(s)) integrity.sequenceGaps.push(s)
  }
  if (integrity.sequenceGaps.length) {
    ambiguous.push(claim('ambiguous', 'sequence_gap_history_unknown',
      sequenced.map(e => e.eventId), 'RB-48-06:gap-not-harmless',
      { gaps: [...integrity.sequenceGaps] }))
  }

  // Transition walk. Observed = record present and validated;
  // inferred state only on a contiguous legal chain.
  let state = '(none)'
  let chainLegal = integrity.sequenceGaps.length === 0
    && !integrity.middleCorruption
  const terminalSeen = []
  for (const ev of sequenced) {
    observed.push(claim('observed', `event:${ev.type}`, [ev.eventId],
      'RB-48-02:validated-evidence-record',
      { sequence: ev.sequence, sourceId: ev.sourceId ?? null,
        evidenceDigest: digest(ev) }))
    if (ev.type === 'receipt_recorded') {
      const commit = sequenced.find(e => e.type === 'committed'
        && e.sequence < ev.sequence)
      if (!commit || (ev.commitEventId
          && ev.commitEventId !== commit.eventId)) {
        ambiguous.push(claim('ambiguous', 'orphan_receipt',
          [ev.eventId], 'RB-48-13:receipt-cannot-manufacture-commit'))
      } else {
        inferred.push(claim('inferred', 'receipt_bound_to_commit',
          [commit.eventId, ev.eventId],
          'RB-48-13:receipt-linkage', { assumptions: ['commit_record'] }))
      }
      continue
    }
    if (TERMINAL_STATES.includes(ev.type)) terminalSeen.push(ev)
    if (TRANSITIONS[state].includes(ev.type)) {
      state = ev.type
    } else {
      chainLegal = false
      integrity.conflicts.push({ eventId: ev.eventId,
        code: 'illegal_transition', from: state, to: ev.type })
      quarantined.push(claim('quarantined', 'illegal_transition',
        [ev.eventId], 'RB-48-01:legal-transitions-only',
        { from: state, to: ev.type }))
    }
  }
  const terminalTypes = [...new Set(terminalSeen.map(e => e.type))]
  if (terminalTypes.length > 1) {
    quarantined.push(claim('quarantined', 'competing_terminal_states',
      terminalSeen.map(e => e.eventId),
      'RB-48-09:no-automatic-winner', { terminals: terminalTypes.sort() }))
    chainLegal = false
  }

  // RB-48-03: cached label never compensates for missing evidence.
  if (input.cachedState !== undefined) {
    limitations.push('cached_state_label_ignored_as_proof')
    if (input.cachedState !== state || !chainLegal) {
      ambiguous.push(claim('ambiguous', 'cached_state_unproven', [],
        'RB-48-03:cached-label-distrust',
        { cachedState: String(input.cachedState) }))
    }
  }

  const cov = coverage(input)
  for (const missing of cov.missing) {
    ambiguous.push(claim('ambiguous', `evidence_class_missing:${missing}`,
      [], 'RB-48-04:absence-not-success'))
  }
  for (const unv of cov.unverifiable) {
    ambiguous.push(claim('ambiguous',
      `evidence_class_unverifiable:${unv}`, [],
      'RB-48-04:unverifiable-not-success'))
  }

  if (chainLegal && state !== '(none)' && quarantined.length === 0) {
    inferred.push(claim('inferred', `state:${state}`,
      sequenced.filter(e => e.type !== 'receipt_recorded')
        .map(e => e.eventId),
      'RB-48-01:contiguous-legal-chain',
      { assumptions: ['sequence_continuity', 'legal_transitions'] }))
  } else if (sequenced.length) {
    ambiguous.push(claim('ambiguous', 'final_state_not_established',
      sequenced.map(e => e.eventId),
      'RB-48-04:ambiguity-preserved'))
  } else {
    ambiguous.push(claim('ambiguous', 'no_evidence', [],
      'RB-48-04:absence-not-failure-or-success'))
  }

  return freezeReport(identity, observed, inferred, ambiguous,
    quarantined, integrity, cov, comparison(input, observed),
    limitations)
}

function coverage(input) {
  const manifest = input.observationManifest ?? {}
  const required = manifest.requiredClasses
    ?? [...REQUIRED_EVIDENCE_CLASSES]
  const available = manifest.availableClasses ?? []
  const unverifiable = manifest.unverifiableClasses ?? []
  const missing = manifest.missingClasses
    ?? required.filter(c => !available.includes(c)
      && !unverifiable.includes(c))
  return { required: [...required].sort(),
    available: [...available].sort(), missing: [...missing].sort(),
    unverifiable: [...unverifiable].sort(),
    excluded: [...(manifest.excludedClasses ?? [])].sort() }
}

// RB-48-13/14: independent observations compared with source
// identity and scope preserved; unavailable is not negative.
function comparison(input, observed) {
  const observations = input.observationManifest?.observations ?? []
  const matched = [], unmatched = [], unavailable = []
  const observedNames = new Set(observed.map(c => c.claim))
  for (const obs of observations) {
    const entry = { claim: obs.claim ?? null,
      sourceId: obs.sourceId ?? null, scope: obs.scope ?? null }
    if (obs.status === 'unavailable') unavailable.push(entry)
    else if (observedNames.has(obs.claim)) matched.push(entry)
    else unmatched.push(entry)
  }
  const sortBy = arr => arr.sort((a, b) =>
    canonicalJson(a).localeCompare(canonicalJson(b)))
  return { matched: sortBy(matched), unmatched: sortBy(unmatched),
    unavailable: sortBy(unavailable) }
}

function freezeReport(identity, observed, inferred, ambiguous,
    quarantined, integrity, cov, comp, limitations) {
  const sortClaims = arr => [...arr].sort((a, b) =>
    canonicalJson(a).localeCompare(canonicalJson(b)))
  const report = {
    schemaVersion: 1,
    reportType: 'recovery-state-reconstruction',
    version: RECONSTRUCTION_VERSION,
    transactionIdentity: {
      transactionId: identity.transactionId ?? null,
      operationId: identity.operationId ?? null,
      artifactDigest: identity.artifactDigest ?? null,
    },
    reconstruction: {
      observed: sortClaims(observed),
      inferred: sortClaims(inferred),
      ambiguous: sortClaims(ambiguous),
      quarantined: sortClaims(quarantined),
    },
    evidenceCoverage: cov,
    integrity,
    observationComparison: comp,
    limitations: [...new Set(limitations)].sort(),
    // RB-48-16: authority isolation, structurally false.
    authority: { reconstructionOnly: true,
      stateMutationAuthorized: false, publicationAuthorized: false,
      trustPromotionAuthorized: false, recoveryExecutionAuthorized: false },
  }
  report.reportDigest = digest(report)
  return Object.freeze(report)
}

// Forbidden-claim gate: a reconstruction report (or any object
// claiming to derive from one) can never assert these as true.
export function checkReconstructionClaims(obj) {
  const hits = []
  const walk = (v, path = '') => {
    if (!v || typeof v !== 'object') return
    for (const [k, val] of Object.entries(v)) {
      if (FORBIDDEN_CLAIMS.includes(k) && val === true) {
        hits.push(path + k)
      }
      walk(val, path + k + '.')
    }
  }
  walk(obj)
  return Object.freeze({ ok: hits.length === 0, forbidden: hits,
    authorizes: false })
}
