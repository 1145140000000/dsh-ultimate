// Round 33: deterministic impact report (GPT blocker 5). The report
// is a historical, immutable assessment artifact bound to exact
// ledger heads — never an authorization artifact. A stale report
// (any bound head moved) cannot authorize current decisions; no
// caller-supplied isCurrent override. Pure deterministic.
import { canonicalize } from './evidence-envelope.js'
import { createHash } from 'node:crypto'

const H = (domain, v) => 'sha256:' + createHash('sha256')
  .update(domain + '\n' + canonicalize(v)).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })

// Only heads that actually exist in current trust domains are bound;
// no placeholder heads for unimplemented domains (GPT 7.1).
export const REPORT_HEAD_FIELDS = [
  'registrySnapshotHead', 'revocationLedgerHead', 'recoveryStateDigest',
  'pendingInventoryDigest', 'propagationResultDigest',
]

export function createImpactReport(input = {}) {
  const { propagation, assessmentSequence, assessedAt } = input
  if (!propagation?.classified || !propagation.denominator) {
    return fail('impact_propagation_required')
  }
  if (!Number.isInteger(assessmentSequence) || assessmentSequence < 1) {
    return fail('impact_assessment_sequence_required')
  }
  if (!Number.isFinite(assessedAt)) return fail('impact_assessed_at_required')
  const ids = propagation.classified.map(c => c.operationId)
  if (new Set(ids).size !== ids.length) return fail('impact_duplicate_operation')
  const d = propagation.denominator
  const accounted = d.unaffected.length + d.invalidated.length +
    d.quarantined.length + d.indeterminate.length
  if (accounted !== d.registeredPendingCount || d.unclassifiedCount !== 0) {
    return fail('impact_denominator_mismatch',
      { registeredPendingCount: d.registeredPendingCount, accounted })
  }
  const heads = {}
  for (const f of REPORT_HEAD_FIELDS) heads[f] = propagation[f] ?? null
  const body = {
    schemaVersion: 'dsh-impact-report/1',
    recordType: 'trust_impact_assessment_created',
    assessmentSequence, assessedAt, heads,
    denominator: d,
    classified: [...propagation.classified]
      .sort((a, b) => a.operationId < b.operationId ? -1 : 1),
    committedProductions: propagation.committedProductions ?? [],
    completenessClaim: propagation.completenessClaim === true,
    authorizes: false,
    label: 'historical_assessment_not_authorization',
  }
  body.reportDigest = H('DSH:IMPACT-REPORT:V1', body)
  return { ok: true, report: body }
}

export function verifyImpactReport(report) {
  if (!report || report.schemaVersion !== 'dsh-impact-report/1') {
    return fail('impact_report_schema_unknown')
  }
  const { reportDigest, ...rest } = report
  if (H('DSH:IMPACT-REPORT:V1', rest) !== reportDigest) {
    return fail('impact_report_integrity_mismatch')
  }
  return { ok: true, reportDigest, historical: true }
}

// Decision gate: bound heads must exactly equal current trusted
// heads. Any mismatch is REPORT_STALE; the report remains valid
// historical evidence but authorizes nothing current (T41-T43/T48).
export function assertReportCurrent(report, currentHeads = {}) {
  const v = verifyImpactReport(report)
  if (!v.ok) return v
  const staleFields = REPORT_HEAD_FIELDS.filter(f =>
    (report.heads[f] ?? null) !== (currentHeads[f] ?? null))
  if (staleFields.length) {
    return fail('REPORT_STALE', { staleFields, authorizes: false })
  }
  return { ok: true, current: true, authorizes: false,
    note: 'current assessment; still not an authorization artifact' }
}
