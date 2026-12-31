// Round 62 independent verifier (RB-62-31/32). Does NOT import
// the production module; canonicalization, contract/projection
// identity, preservation, temporal, denominator, cache, and
// reconstruction classification are re-derived here from raw
// inputs. Producer pass/completeness/compatibility/equivalence/
// cache-validity declarations are never trusted.
import { createHash } from 'node:crypto'

const canon = v => {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
}
const hash = (domain, v) => createHash('sha256')
  .update('DSH-DECISION-PROJECTION-V1:' + domain + '\0' + canon(v))
  .digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const arr = v => Array.isArray(v) ? v : []
const same = (a, b) => canon(a ?? null) === canon(b ?? null)
const RRANK = { advisory: 0, conditional: 1, mandatory: 2,
  prohibitive: 3 }
const KINDS = ['consumer', 'projection', 'classificationVocabulary',
  'aggregator', 'denominator', 'temporal']
const LABELS = ['approve', 'approved', 'reject', 'rejected',
  'ready', 'blocked', 'complete', 'safe', 'valid', 'eligible',
  'authorized', 'consensus']
const authority = () => ({ recoveryAuthorized: false,
  repairAuthorized: false, reauthorizationAuthorized: false,
  trustUpgraded: false, capabilityRestored: false,
  hostAttested: false, authorizes: false })

function contractDigest(kind, c) {
  if (!isObj(c)) return null
  const { declaredDigest, ...content } = c
  return hash('contract:' + kind, content)
}
function shortfall(need, have) {
  const counts = new Map()
  for (const h of have) counts.set(canon(h),
    (counts.get(canon(h)) ?? 0) + 1)
  return need.some(n => {
    const k = canon(n), c = counts.get(k) ?? 0
    if (c === 0) return true
    counts.set(k, c - 1); return false })
}

export function verifyDecisionProjectionReport(input, report) {
  const findings = []
  const src = isObj(input?.source) ? input.source : {}
  const proj = isObj(input?.projection) ? input.projection : {}
  const digests = {}
  for (const k of KINDS) {
    digests[k] = contractDigest(k, input?.contracts?.[k])
    const c = input?.contracts?.[k]
    if (isObj(c) && c.declaredDigest !== undefined &&
        c.declaredDigest !== digests[k])
      findings.push('contract_drift:' + k)
  }
  const identity = hash('projection', {
    sourcePayloadDigest: hash('source-payload', src.payload ?? null),
    evidenceId: src.evidenceId ?? null,
    interpretationId: src.interpretationId ?? null,
    aggregationId: src.aggregationId ?? null,
    generationId: src.generationId ?? null,
    consumerId: proj.consumerId ?? null,
    contractDigests: digests,
    projectionClass: proj.class ?? null,
    canonicalizationVersion: 'dsh-canonical-json/1',
    temporalDesignation: proj.temporalDesignation ?? null,
    provenanceRefs: arr(src.provenanceRefs),
    lineageRefs: arr(src.lineageRefs),
    projectedClaims: arr(proj.claims) })
  if (proj.projectionId !== undefined && proj.projectionId !== identity)
    findings.push('projection_identity_mismatch')
  const byId = new Map(arr(proj.claims)
    .filter(c => isObj(c)).map(c => [c.claimId, c]))
  for (const sc of arr(src.claims)) {
    const pc = byId.get(sc?.claimId)
    if (!pc) { findings.push('claim_dropped:' + sc?.claimId); continue }
    if (shortfall(arr(sc.qualifiers), arr(pc.qualifiers)))
      findings.push('qualifier_lost:' + sc.claimId)
    for (const r of arr(sc.restrictions)) {
      const m = arr(pc.restrictions).find(x => isObj(x) &&
        x.id === r?.id && x.subjectId === r?.subjectId)
      if (!m) findings.push('restriction_lost:' + sc.claimId)
      else if ((RRANK[m.strength] ?? -1) < (RRANK[r.strength] ?? 0))
        findings.push('restriction_weakened:' + sc.claimId)
    }
    if (shortfall(arr(sc.dissent), arr(pc.dissent)))
      findings.push('dissent_lost:' + sc.claimId)
    for (const nc of arr(sc.nonClaims)) {
      const m = arr(pc.nonClaims).find(x => isObj(x) && x.id === nc?.id)
      if (!m) findings.push('nonclaim_lost:' + sc.claimId)
      else if (m.kind !== 'non_claim')
        findings.push('nonclaim_converted:' + sc.claimId)
    }
    if (!same(sc.scope, pc.scope))
      findings.push('scope_changed:' + sc.claimId)
    if (!same(sc.classificationDimensions,
        pc.classificationDimensions))
      findings.push('classification_changed:' + sc.claimId)
  }
  if (shortfall(arr(src.provenanceRefs), arr(proj.provenanceRefs)))
    findings.push('provenance_lost')
  if (shortfall(arr(src.lineageRefs), arr(proj.lineageRefs)))
    findings.push('lineage_lost')
  const label = typeof proj.label === 'string'
    ? proj.label.toLowerCase() : null
  if (label && LABELS.includes(label) && proj.descriptiveOnly !== true)
    findings.push('decision_label_laundered:' + label)
  if (proj.temporalDesignation !== undefined &&
      proj.temporalDesignation !== src.temporal?.designation)
    findings.push('temporal_designation_changed')
  if (proj.freshness !== undefined &&
      proj.freshness !== src.temporal?.freshness)
    findings.push('freshness_changed')
  if (src.denominator !== undefined &&
      !same(src.denominator, proj.denominator))
    findings.push('denominator_drift')
  if (isObj(input?.cache)) {
    const b = isObj(input.cache.bindings) ? input.cache.bindings : {}
    const expected = {
      sourcePayloadDigest: hash('source-payload', src.payload ?? null),
      consumerContractDigest: digests.consumer,
      projectionContractDigest: digests.projection,
      aggregatorContractDigest: digests.aggregator,
      classificationVocabularyDigest: digests.classificationVocabulary,
      denominatorDigest: digests.denominator,
      temporalContractDigest: digests.temporal,
      canonicalizationVersion: 'dsh-canonical-json/1',
      generationId: src.generationId ?? null }
    for (const [k, v] of Object.entries(expected))
      if (b[k] !== undefined && b[k] !== v)
        findings.push('cache_binding_mismatch:' + k)
  }
  const hist = isObj(input?.historical) ? input.historical : null
  let reconstruction = null
  if (hist) {
    const inc = []
    if (['unavailable', 'partially_available',
        'recoverable_unverified'].includes(hist.consumerAvailability))
      inc.push('incomplete_missing_contract')
    if (hist.consumerAvailability === 'ambiguous_conflicting')
      inc.push('incomplete_ambiguous_identity')
    if (hist.missingProvenance === true ||
        arr(hist.missingProvenanceRefs).length)
      inc.push('incomplete_missing_provenance')
    if (hist.missingLineage === true)
      inc.push('incomplete_missing_lineage')
    if (hist.missingEvidence === true)
      inc.push('incomplete_missing_evidence')
    if (hist.conflictingHistory === true)
      inc.push('incomplete_conflicting_history')
    reconstruction = inc.length ? inc.sort()[0] : 'complete_verified'
    const replay = isObj(hist.replayContractDigests)
      ? hist.replayContractDigests : {}
    const historical = isObj(hist.historicalContractDigests)
      ? hist.historicalContractDigests : {}
    if (!isObj(hist.reinterpretation))
      for (const k of Object.keys(replay))
        if (historical[k] !== undefined && replay[k] !== historical[k])
          findings.push('current_contract_substituted_in_replay:' + k)
  }
  // Compare against production report: identity, verdict, and
  // every independently derived finding must be present.
  const reportFindings = new Set(arr(report?.findings))
  if (!isObj(report) || report.projectionIdentity !== identity)
    findings.push('report_identity_mismatch')
  for (const f of [...findings])
    if (!reportFindings.has(f))
      findings.push('report_omits_finding:' + f)
  const expectedVerdict = findings.some(f =>
    !f.startsWith('report_')) ? 'rejected' : null
  if (expectedVerdict && report?.verdict !== 'rejected')
    findings.push('report_verdict_mismatch')
  if (reconstruction && report?.reconstructionClassification !==
      reconstruction && hist?.claimedReconstruction === undefined)
    findings.push('report_reconstruction_mismatch')
  if (isObj(report?.authority) &&
      Object.values(report.authority).some(v => v === true))
    findings.push('authority_forged')
  const uniq = [...new Set(findings)].sort()
  // Verified means the production report faithfully matches the
  // independent reconstruction -- including when both reject.
  const reportFaults = uniq.filter(f => f.startsWith('report_') ||
    f === 'authority_forged')
  return { verdict: reportFaults.length ? 'rejected' : 'verified',
    expectedIdentity: identity,
    expectedReconstruction: reconstruction,
    expectedFindings: uniq.filter(f => !f.startsWith('report_')),
    findings: uniq, authority: authority() }
}
