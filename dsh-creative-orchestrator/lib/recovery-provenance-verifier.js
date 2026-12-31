// Round 49 independent provenance verifier (RB-49-07). Separate
// implementation: imports nothing from production provenance code,
// own canonicalization/digest/classification. Consumes serialized
// observations + report; disagreement is a hard failure. Never
// mutates input, never mints authority or host attestation.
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

export function verifyProvenanceReport(input = {}, report = {}) {
  const problems = []
  const records = Array.isArray(input.observations) ? input.observations : []
  const byId = new Map()
  for (const r of records) {
    if (!byId.has(r.observationId)) byId.set(r.observationId, [])
    byId.get(r.observationId).push(r)
  }
  if (report.version !== 'dsh-recovery-provenance/1') {
    problems.push('version_mismatch')
  }
  const auth = report.authority || {}
  for (const k of ['authorized', 'hostAttested', 'recoveryAuthorized',
    'reauthorizationAuthorized', 'capabilityRestored', 'trustUpgraded']) {
    if (auth[k] !== false) problems.push('authority_not_false:' + k)
  }
  if (auth.durabilityCeiling !== 'D1') problems.push('durability_ceiling_changed')
  for (const a of report.assessments || []) {
    const candidates = byId.get(a.observationId) || []
    const r = candidates.find(c => sha({ observationId: c.observationId,
      payloadDigest: c.payloadDigest ?? null, source: c.source ?? null,
      acquisition: c.acquisition ?? null, scope: c.scope ?? null }) ===
      a.provenanceDigest) || candidates[0]
    if (!r) { problems.push('assessment_without_record:' + a.observationId); continue }
    // binding recomputed independently
    if (r.payload !== undefined && r.payloadDigest) {
      const ok = sha(r.payload) === r.payloadDigest
      if (a.bindingOk !== ok) problems.push('binding_disagreement:' + a.observationId)
    }
    const pd = sha({ observationId: r.observationId,
      payloadDigest: r.payloadDigest ?? null, source: r.source ?? null,
      acquisition: r.acquisition ?? null, scope: r.scope ?? null })
    if (a.provenanceDigest !== pd) {
      problems.push('provenance_digest_disagreement:' + a.observationId)
    }
    // identity: externally_bound requires a trusted root reference
    if (a.identity === 'externally_bound' && !r.source?.trustedRootRef) {
      problems.push('identity_overclaimed:' + a.observationId)
    }
    if (r.source?.authenticated === true && !r.source?.trustedRootRef &&
        a.identity === 'externally_bound') {
      problems.push('self_assertion_accepted:' + a.observationId)
    }
    // freshness: replay/cache/foreign-clock can never be fresh;
    // timestamp alone (no sequence) can never be fresh
    const f = r.freshness || {}
    if (a.freshness === 'fresh') {
      if (r.replayOf !== undefined || f.replayStatus === 'replayed') {
        problems.push('replay_marked_fresh:' + a.observationId)
      }
      if ((r.cache?.status ?? f.cacheStatus) === 'hit') {
        problems.push('cache_marked_fresh:' + a.observationId)
      }
      if (f.sourceSequence === undefined) {
        problems.push('timestamp_only_fresh:' + a.observationId)
      }
      if (input.policy && f.clockDomain !== input.policy.clockDomain) {
        problems.push('foreign_clock_fresh:' + a.observationId)
      }
    }
    if (a.truth !== 'unestablished' || a.authority !== 'none') {
      problems.push('truth_or_authority_overclaimed:' + a.observationId)
    }
    if (a.provenance === 'complete' && (a.missingFields || []).length) {
      problems.push('complete_with_missing_fields:' + a.observationId)
    }
  }
  const { reportDigest, ...rest } = report
  if (reportDigest !== sha(rest)) problems.push('report_digest_disagreement')
  problems.sort()
  return Object.freeze({ ok: problems.length === 0, problems,
    authority: 'none', hostAttested: false })
}
