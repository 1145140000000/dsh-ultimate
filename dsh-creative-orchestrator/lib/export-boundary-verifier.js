// Round 57 independent verifier (RB-57-10): re-derives the
// export-boundary verdict from raw inputs. Imports nothing
// from the production module; own canonicalizer, digest,
// ladder and predicate set. A tampered or whitewashed
// production result is rejected.
import { createHash } from 'node:crypto'

const canon = v => v === null || typeof v !== 'object'
  ? JSON.stringify(v)
  : Array.isArray(v) ? '[' + v.map(canon).join(',') + ']'
  : '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
      .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
const dig = v => createHash('sha256')
  .update('DSH-EXPORT-BOUNDARY-V1\0' + canon(v)).digest('hex')
const RANK = { complete: 5, qualified: 4, partial: 3,
  incomplete: 2, unverified: 1 }
const QUAR = new Set(['schema_version_mismatch',
  'export_identity_mismatch', 'source_identity_substituted',
  'generation_relabelled', 'historical_overwritten',
  'merge_identity_collision', 'serialization_identity_collision',
  'authority_forged', 'malformed_input'])
const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const a = v => Array.isArray(v) ? v : []
const counts = xs => xs.reduce((m, x) =>
  m.set(x, (m.get(x) ?? 0) + 1), new Map())
const missing = (need, have) => {
  const h = counts(have)
  return [...counts(need)].some(([k, n]) => (h.get(k) ?? 0) < n)
}
const qk = q => [q.id, q.category, q.scope ?? '', q.sourceRef ?? '',
  q.provenanceRef ?? '', q.generationRef ?? '', q.severity ?? '',
  q.unresolved === true ? 'u' : '-', q.scopeUnknown === true ? '?' : '-',
  q.inherited === true ? 'i' : '-'].join('|')

export function verifyExportBoundary(input, result) {
  const problems = []
  const src = obj(input?.source) ? input.source : null
  const rep = obj(input?.representation) ? input.representation : null
  const tr = obj(input?.transform) ? input.transform : {}
  if (!obj(result)) return { ok: false, problems: ['result_missing'] }
  if (obj(result.authority) &&
      Object.values(result.authority).some(v => v === true))
    problems.push('authority_forged')
  const { resultDigest, ...body } = result
  if (resultDigest !== dig(body)) problems.push('result_digest_mismatch')

  const codes = new Set()
  if (!src || !rep ||
      !['export', 'projection', 'merge', 'split', 'cache_serve',
        'serialize', 'summarize', 'consume'].includes(tr.kind))
    codes.add('malformed_input')
  else {
    if ([src, rep, tr].some(o => obj(o?.authority) &&
        Object.values(o.authority).some(v => v === true)))
      codes.add('authority_forged')
    if (rep.schemaVersion !== 'dsh-export-boundary/1')
      codes.add('schema_version_mismatch')
    const { exportIdentity, declaredPreserved, cachedVerdict,
      ...bound } = rep
    if (exportIdentity !== dig(bound))
      codes.add('export_identity_mismatch')
    if (rep.sourceInterpretationIdentity !== src.interpretationIdentity ||
        rep.sourceClosureIdentity !== src.closureIdentity ||
        rep.sourcePackageIdentity !== src.packageIdentity)
      codes.add('source_identity_substituted')
    if (rep.sourceGenerationIdentity !== src.generationIdentity)
      codes.add('generation_relabelled')
    if (obj(src.historical) &&
        (rep.historical?.identity !== src.historical.identity ||
         rep.historical?.digest !== src.historical.digest))
      codes.add('historical_overwritten')
    const sq = a(src.qualifications).filter(obj).map(qk)
    const rq = a(rep.qualificationMultiset).filter(obj).map(qk)
    if (missing(sq, rq)) codes.add('qualification_dropped')
    const repUnres = new Set(a(rep.qualificationMultiset)
      .filter(q => obj(q) && q.unresolved).map(q => q.id))
    if (a(src.qualifications).some(q => obj(q) && q.unresolved &&
        !repUnres.has(q.id))) codes.add('unresolved_cleared')
    const pop = obj(src.population) ? src.population : {}
    const rp = obj(rep.populationBoundary) ? rep.populationBoundary : {}
    if (tr.kind !== 'merge' && tr.kind !== 'split')
      for (const z of ['included', 'excluded', 'unknown', 'unverified'])
        if (canon([...a(pop[z])].sort()) !== canon([...a(rp[z])].sort()))
          codes.add('population_boundary_changed')
    if (tr.kind !== 'merge' &&
        missing(a(rp.included), a(pop.included)))
      codes.add('population_widened')
    const dn = obj(rep.dissentAndNegativeEvidence)
      ? rep.dissentAndNegativeEvidence : {}
    if (missing(a(src.dissent), a(dn.dissent)))
      codes.add('dissent_dropped')
    if (missing(a(src.negativeEvidence), a(dn.negativeEvidence)))
      codes.add('negative_evidence_dropped')
    if (missing(a(src.provenanceLimitations),
        a(rep.provenanceLimitations)))
      codes.add('provenance_limitation_dropped')
    if (tr.kind !== 'merge' && tr.kind !== 'split' &&
        canon([...a(src.evidenceIdentities)].sort()) !==
        canon([...a(rep.sourceEvidenceIdentitySet)].sort()))
      codes.add('evidence_set_changed')
    if (tr.kind === 'merge') {
      const seen = new Map()
      for (const p of a(tr.parents).filter(obj))
        for (const e of a(p.evidence))
          if (obj(e) && typeof e.id === 'string') {
            if (seen.has(e.id) && seen.get(e.id) !== e.contentDigest)
              codes.add('merge_identity_collision')
            seen.set(e.id, e.contentDigest)
          }
      const worst = a(tr.parents).filter(obj).reduce((w, p) =>
        RANK[p.classification] !== undefined &&
        (w === null || RANK[p.classification] < RANK[w])
          ? p.classification : w, null)
      if ((worst && RANK[rep.completenessClassification] > RANK[worst]) ||
          (a(tr.parents).some(p => p.populationVerified !== true) &&
           rp.verified === true))
        codes.add('merge_manufactured_completeness')
      const pq = a(tr.parents).flatMap(p =>
        a(p.qualifications).filter(obj).map(qk))
      if (missing(pq, rq)) codes.add('qualification_dropped')
    }
    if (tr.kind === 'split') {
      const parts = a(tr.parts).filter(obj)
      if (canon(parts.flatMap(p => a(p.evidenceIdentities)).sort()) !==
          canon([...a(src.evidenceIdentities)].sort()))
        codes.add('split_partition_incomplete')
      if (missing(sq, parts.flatMap(p =>
            a(p.qualifications).filter(obj).map(qk))) ||
          missing(a(src.dissent), parts.flatMap(p => a(p.dissent))))
        codes.add('split_dissent_discarded')
    }
    if ((tr.kind === 'projection' || tr.kind === 'summarize') &&
        rep.headlineVerdict !== undefined &&
        rep.headlineVerdict === src.headlineVerdict &&
        (missing(sq, rq) || !obj(rep.populationBoundary) ||
         rep.qualificationMultiset === undefined))
      codes.add('projection_loss_undetected')
    if (tr.kind === 'cache_serve' && obj(tr.cache) &&
        (tr.cache.sourceIdentity !== src.interpretationIdentity ||
         tr.cache.sourceClassification !== src.classification ||
         tr.cache.closureIdentity !== src.closureIdentity))
      codes.add('cache_stale')
    if (tr.kind === 'serialize' && obj(tr.roundTrip)) {
      const rt = tr.roundTrip
      if (rt.beforeDigest !== rt.afterDigest)
        codes.add('round_trip_digest_mismatch')
      const map = obj(rt.identityMapping) ? rt.identityMapping : {}
      if (new Set(Object.values(map)).size !==
          Object.values(map).length)
        codes.add('serialization_identity_collision')
      if (missing(Object.keys(map), a(src.evidenceIdentities)) ||
          missing(a(src.evidenceIdentities), Object.keys(map)))
        codes.add('round_trip_membership_changed')
    }
    const repClass = rep.completenessClassification
    if (![...Object.keys(RANK), 'contradictory', 'quarantined']
        .includes(repClass)) codes.add('classification_unknown')
    else if (RANK[src.classification] !== undefined &&
        RANK[repClass] !== undefined &&
        RANK[repClass] > RANK[src.classification])
      codes.add('classification_upgraded')
    if (src.classification === 'contradictory' &&
        repClass !== 'contradictory' && repClass !== 'quarantined')
      codes.add('contradiction_hidden')
    if ([...codes].some(c =>
        /dropped|changed|widened|cleared|discarded|incomplete|stale|loss/.test(c)) &&
        repClass === 'complete')
      codes.add('downgrade_not_declared')
  }

  // Independent classification re-derivation.
  let expected
  if ([...codes].some(c => QUAR.has(c))) expected = 'quarantined'
  else if (src?.classification === 'contradictory' ||
      codes.has('contradiction_hidden')) expected = 'contradictory'
  else if (codes.size === 0)
    expected = rep?.completenessClassification ?? 'unverified'
  else {
    const ceiling = RANK[src?.classification] ?? 1
    const loss = [...codes].some(c =>
      /population|evidence_set|partition/.test(c)) ? 2
      : [...codes].some(c => /dropped|discarded|cleared/.test(c)) ? 3 : 4
    expected = Object.keys(RANK).find(
      k => RANK[k] === Math.min(ceiling, loss)) ?? 'unverified'
  }
  if (result.classification !== expected)
    problems.push(`classification_mismatch:${result.classification}!=${expected}`)
  const resultCodes = new Set(a(result.findings).map(f => f?.code))
  for (const c of codes)
    if (!resultCodes.has(c)) problems.push('finding_missing:' + c)
  const expectedVerdict = expected === 'quarantined' ? 'quarantined'
    : expected === 'contradictory' ? 'contradictory'
    : codes.size === 0 ? 'preserved' : 'downgraded'
  if (result.verdict !== expectedVerdict)
    problems.push('verdict_mismatch')
  return { ok: problems.length === 0, problems,
    expectedClassification: expected }
}
