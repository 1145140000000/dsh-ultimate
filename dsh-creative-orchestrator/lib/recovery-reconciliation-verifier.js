// Round 50 independent reconciliation verifier (RB-50-07).
// Separate implementation: imports nothing from production
// reconciliation code; own canonicalization/digest/lineage/
// comparison re-derivation from raw observations. Any divergence
// from the report is a hard failure. Never mints authority.
import { createHash } from 'node:crypto'

function canon(v) {
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  if (v && typeof v === 'object') {
    return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
      .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
  }
  return JSON.stringify(v)
}
const sha = v => createHash('sha256').update(canon(v)).digest('hex')
const TERMINAL = ['committed', 'aborted', 'invalidated']

function relOf(a, b, rootA, rootB) {
  if (rootA && rootA === rootB) return 'duplicate_lineage'
  const subjA = a.identityBinding === 'established'
    ? a.canonicalSubjectId : null
  const subjB = b.identityBinding === 'established'
    ? b.canonicalSubjectId : null
  if (!subjA || !subjB) return 'insufficient'
  if (subjA !== subjB || a.operationId !== b.operationId ||
    a.scopeId !== b.scopeId || a.schemaVersion !== b.schemaVersion ||
    a.claimType !== b.claimType) return 'incomparable'
  const x = a.claim, y = b.claim
  let rel
  if (a.claimType === 'state') {
    rel = x.state === y.state ? 'equivalent' : 'conflicting'
  } else if (a.claimType === 'digest') {
    rel = x.algorithm !== y.algorithm || x.encoding !== y.encoding
      ? 'incomparable' : x.digest === y.digest
      ? 'equivalent' : 'conflicting'
  } else if (a.claimType === 'identity') {
    rel = x.namespace !== y.namespace ? 'incomparable'
      : x.subjectId === y.subjectId ? 'equivalent' : 'conflicting'
  } else if (a.claimType === 'sequence') {
    if (x.namespace !== y.namespace) rel = 'incomparable'
    else {
      rel = 'equivalent'
      const min = Math.min(x.elements.length, y.elements.length)
      for (let i = 0; i < min; i++) {
        if (x.elements[i] !== y.elements[i]) { rel = 'conflicting'; break }
      }
      if (rel === 'equivalent' && x.elements.length !== y.elements.length) {
        rel = 'insufficient'
      }
    }
  } else if (a.claimType === 'interval') {
    rel = canon(norm(x)) === canon(norm(y)) ? 'equivalent'
      : 'partial_overlap'
  } else if (a.claimType === 'absence') {
    if (['unknown', 'not_observed'].includes(x.kind) ||
      ['unknown', 'not_observed'].includes(y.kind)) rel = 'insufficient'
    else if (x.kind !== y.kind) rel = 'insufficient'
    else if (x.kind === 'observed_absence' &&
      x.contractId !== y.contractId) rel = 'incomparable'
    else rel = 'equivalent'
  } else rel = 'insufficient'
  if (rel === 'equivalent' && a.claimType !== 'interval') {
    const t = intervalRelation(norm(a.interval ?? null),
      norm(b.interval ?? null))
    if (['partial_overlap', 'disjoint', 'boundary_only'].includes(t)) {
      rel = 'partial_overlap'
    }
  }
  return rel
}
const norm = iv => iv == null ? null : { start: iv.start ?? null,
  end: iv.end ?? null, startInclusive: iv.startInclusive !== false,
  endInclusive: iv.endInclusive !== false }
function intervalRelation(a, b) {
  if (!a || !b) return 'unknown'
  const lo = Math.max(a.start ?? -Infinity, b.start ?? -Infinity)
  const hi = Math.min(a.end ?? Infinity, b.end ?? Infinity)
  if (lo > hi) return 'disjoint'
  if (canon(a) === canon(b)) return 'exact'
  if (lo === hi) return 'boundary_only'
  const aInB = (b.start === null || (a.start !== null && a.start >= b.start)) &&
    (b.end === null || (a.end !== null && a.end <= b.end))
  const bInA = (a.start === null || (b.start !== null && b.start >= a.start)) &&
    (a.end === null || (b.end !== null && b.end <= a.end))
  return aInB || bInA ? 'containment' : 'partial_overlap'
}

export function verifyReconciliationReport(input = {}, report = {}) {
  const problems = []
  const raw = Array.isArray(input.observations) ? input.observations : []
  if (report.version !== 'dsh-recovery-reconciliation/1') {
    problems.push('version_mismatch')
  }
  const auth = report.authority || {}
  for (const k of ['authorized', 'hostAttested', 'recoveryAuthorized',
    'reauthorizationAuthorized', 'capabilityRestored', 'trustUpgraded']) {
    if (auth[k] !== false) problems.push('authority_not_false:' + k)
  }
  if (auth.durabilityCeiling !== 'D1') {
    problems.push('durability_ceiling_changed')
  }
  if (report.selectedClaim !== null || report.reconciledState !== null) {
    problems.push('winner_selected')
  }
  if (report.summary?.winnerSelected !== false ||
    report.summary?.dissentPreserved !== true) {
    problems.push('summary_launders_dissent')
  }
  // Digest must cover the report's own semantic content.
  const expectDigest = sha({ version: report.version,
    claims: report.claims, comparisons: report.comparisons,
    quarantined: report.quarantined,
    lineageProblems: report.lineageProblems,
    coherenceViolations: report.coherenceViolations,
    summary: report.summary })
  if (report.digest !== expectDigest) problems.push('digest_mismatch')
  // Every accepted claim traceable to a raw observation, unmutated.
  const rawById = new Map()
  for (const o of raw) {
    if (o && typeof o.observationId === 'string' &&
      !rawById.has(o.observationId)) rawById.set(o.observationId, o)
  }
  const accepted = new Map()
  for (const c of report.claims || []) {
    const o = rawById.get(c.observationId)
    if (!o) { problems.push('claim_not_in_raw:' + c.observationId); continue }
    if (canon(c.claim) !== canon(o.claim) ||
      c.claimType !== o.claimType ||
      c.operationId !== o.operationId ||
      c.provenanceRef !== o.provenanceRef ||
      c.freshness !== o.freshness) {
      problems.push('claim_mutated:' + c.observationId)
    }
    accepted.set(c.observationId, o)
  }
  // Independent lineage roots from raw derivedFrom.
  function root(id) {
    const seen = new Set(); let cur = accepted.get(id)
    while (cur?.derivedFrom) {
      if (seen.has(cur.observationId)) return null
      seen.add(cur.observationId)
      cur = accepted.get(cur.derivedFrom)
      if (!cur) return null
    }
    return cur?.observationId ?? null
  }
  const ids = [...accepted.keys()].sort()
  const expected = new Map()
  for (let i = 0; i < ids.length; i++) {
    for (let j = i + 1; j < ids.length; j++) {
      expected.set(ids[i] + '|' + ids[j],
        relOf(accepted.get(ids[i]), accepted.get(ids[j]),
          root(ids[i]), root(ids[j])))
    }
  }
  const seenPairs = new Set()
  for (const c of report.comparisons || []) {
    const key = [c.a, c.b].sort().join('|')
    seenPairs.add(key)
    if (!expected.has(key)) {
      problems.push('comparison_not_derivable:' + key)
    } else if (expected.get(key) !== c.relationship) {
      problems.push('relationship_divergence:' + key + ':' +
        expected.get(key) + '!=' + c.relationship)
    }
    if (c.relationship === 'conflicting' &&
      !(report.summary?.conflictDomains?.length)) {
      problems.push('conflict_domain_missing')
    }
  }
  for (const key of expected.keys()) {
    if (!seenPairs.has(key)) problems.push('comparison_missing:' + key)
  }
  const roots = new Set(ids.map(root).filter(Boolean))
  if (report.summary?.independentRootCount !== roots.size) {
    problems.push('independent_root_count_divergence')
  }
  // Terminal conflicts must stay visible, never resolved away.
  for (const [key, rel] of expected) {
    if (rel !== 'conflicting') continue
    const [ia, ib] = key.split('|')
    const a = accepted.get(ia), b = accepted.get(ib)
    if (a.claimType === 'state' &&
      TERMINAL.includes(a.claim.state) &&
      TERMINAL.includes(b.claim.state) &&
      !(report.comparisons || []).some(c =>
        [c.a, c.b].sort().join('|') === key &&
        c.relationship === 'conflicting')) {
      problems.push('terminal_conflict_suppressed:' + key)
    }
  }
  return { ok: problems.length === 0, problems }
}
