// Round 32: commit-boundary trust revalidation. A previous successful
// validation is never sufficient: at the irreversible boundary the
// envelope, registry-backed lineage closure, revocation state,
// freshness, and ledger recovery status are re-checked together.
// Local labels stay honest: local_lineage_complete is not host_attested.
import { verifyEnvelope, checkFreshness } from './evidence-envelope.js'
import {
  lineageClosure, verifyRevocationChain, revocationHits,
} from './revocation-lineage.js'
import { canonicalize } from './evidence-envelope.js'
import { createHash } from 'node:crypto'

const H = (domain, v) => 'sha256:' + createHash('sha256')
  .update(domain + '\n' + canonicalize(v)).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })

export function validateTrustForCommit(input = {}) {
  const {
    envelope, registryRecords = [], revocations = [], trustedNow,
    freshnessContext = null, recoveryStatus = 'clean',
    consumedAt = null,
  } = input
  if (!Number.isFinite(trustedNow)) return fail('trusted_now_required')
  if (recoveryStatus !== 'clean') {
    return fail('ledger_recovery_not_clean', { recoveryStatus })
  }
  const v = verifyEnvelope(envelope)
  if (!v.ok) return fail('envelope_invalid', { reason: v.code })
  if (freshnessContext) {
    const f = checkFreshness(envelope, { trustedNow, ...freshnessContext })
    if (!f.ok) return fail('evidence_not_fresh', { reason: f.code })
  } else if (!(trustedNow >= envelope.issuedAt && trustedNow < envelope.validUntil)) {
    return fail('evidence_not_fresh', { reason: 'outside_validity_interval' })
  }
  const closure = lineageClosure(registryRecords, envelope.integrityDigest)
  if (closure.completenessStatus !== 'complete') {
    return fail('lineage_incomplete',
      { completenessStatus: closure.completenessStatus,
        missingParents: closure.missingParents ?? [] })
  }
  const chain = verifyRevocationChain(revocations)
  if (!chain.ok) return fail('revocation_ledger_invalid', { reason: chain.code })
  const at = consumedAt ?? trustedNow
  const targets = new Set([
    envelope.integrityDigest, envelope.evidenceDigest,
    envelope.policyDigest, envelope.corpusDigest,
    ...closure.reachableEvidenceDigests,
    ...closure.reachableExternalDependencies.map(e => e.digest),
  ])
  // Verifier digests of every reachable registration are targets too.
  const byDigest = new Map(registryRecords.map(r => [r.envelopeDigest, r]))
  for (const d of closure.reachableEvidenceDigests) {
    const rec = byDigest.get(d)
    if (rec) { targets.add(rec.verifierDigest); targets.add(rec.evidenceDigest) }
  }
  const hits = []
  for (const rev of revocations) {
    if (targets.has(rev.targetDigest) &&
        revocationHits(rev, { targetDigest: rev.targetDigest, consumedAt: at })) {
      hits.push({ revocationId: rev.revocationId, targetDigest: rev.targetDigest,
        reasonClass: rev.reasonClass })
    }
  }
  if (hits.length) return fail('evidence_revoked', { hits })
  const body = {
    envelopeDigest: envelope.integrityDigest,
    closureDigest: closure.closureDigest,
    revocationLedgerHead: chain.head,
    registryHead: closure.registryHeadDigest,
    checkedAt: trustedNow,
    labels: ['local_registry_verified', 'local_lineage_complete',
      'revocation_checked', 'recovery_clean',
      'external_dependencies_unattested'],
  }
  body.trustDigest = H('DSH:TRUST-GATE:V1', body)
  return { ok: true, ...body }
}
