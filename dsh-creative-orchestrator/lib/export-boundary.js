// Round 57 (GPT backend review RB-57-01..10): semantic
// evidence boundary noninterference and adversarial export
// reconstruction. Preservation is not noninterference: a
// downstream representation must not preserve the headline
// verdict while discarding the qualifications that made it
// meaningful, and no downstream change may flow back into
// the source interpretation. Exporting establishes no new
// evidence; merging establishes no consensus; summarizing
// establishes no completeness; caching establishes no
// freshness. Pure deterministic: no fs, no network, no
// clocks, no randomness, no input mutation.
import { createHash } from 'node:crypto'

export const EXPORT_BOUNDARY_VERSION = 'dsh-export-boundary/1'
export const CLASSIFICATIONS = Object.freeze([
  'complete', 'qualified', 'partial', 'incomplete',
  'unverified', 'contradictory', 'quarantined'])
// Conservative ladder; contradictory/quarantined are failure
// classifications, not confidence grades (RB-57-02).
const RANK = { complete: 5, qualified: 4, partial: 3,
  incomplete: 2, unverified: 1 }
export const QUALIFICATION_CATEGORIES = Object.freeze([
  'unverified_population', 'incomplete_population',
  'unknown_population', 'provenance_limitation',
  'unresolved_contradiction', 'dissent', 'negative_evidence',
  'incomplete_coverage', 'historical_limitation',
  'reconstruction_limitation', 'cross_generation_incompatibility',
  'semantic_uncertainty'])
export const TRANSFORM_KINDS = Object.freeze([
  'export', 'projection', 'merge', 'split', 'cache_serve',
  'serialize', 'summarize', 'consume'])
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxStringLength: 100000 })

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
export const digestOf = v => createHash('sha256')
  .update('DSH-EXPORT-BOUNDARY-V1\0' + canonicalJson(v)).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= LIMITS.maxStringLength
const arr = v => Array.isArray(v) && v.length <= LIMITS.maxMembers ? v : null
export const authorityAllFalse = () => ({
  recoveryAuthorized: false, repairAuthorized: false,
  reauthorizationAuthorized: false, trustUpgraded: false,
  capabilityRestored: false, hostAttested: false, authorizes: false })
const forged = o => isObj(o) && isObj(o.authority) &&
  Object.values(o.authority).some(v => v === true)
const multiset = items => {
  const m = new Map()
  for (const i of items) m.set(i, (m.get(i) ?? 0) + 1)
  return m
}
// Multiset shortfall: entries in `need` not covered by `have`.
const shortfall = (need, have) => {
  const h = multiset(have); const out = []
  for (const [k, n] of multiset(need))
    if ((h.get(k) ?? 0) < n) out.push(k)
  return out.sort()
}
const qualKey = q => [q.id, q.category, q.scope ?? '',
  q.sourceRef ?? '', q.provenanceRef ?? '', q.generationRef ?? '',
  q.severity ?? '', q.unresolved === true ? 'u' : '-',
  q.scopeUnknown === true ? '?' : '-',
  q.inherited === true ? 'i' : '-'].join('|')

// Export identity binds the complete envelope except itself
// (RB-57-01); declared preservation flags are never inputs.
export function exportIdentityOf(envelope) {
  const { exportIdentity, declaredPreserved, cachedVerdict,
    ...bound } = envelope ?? {}
  return digestOf(bound)
}

const QUARANTINE = new Set([
  'schema_version_mismatch', 'export_identity_mismatch',
  'source_identity_substituted', 'generation_relabelled',
  'historical_overwritten', 'merge_identity_collision',
  'serialization_identity_collision', 'authority_forged',
  'malformed_input'])

export function evaluateExportBoundary(input) {
  const findings = []
  const add = (code, detail) => findings.push({ code, detail })
  const src = isObj(input?.source) ? input.source : null
  const rep = isObj(input?.representation) ? input.representation : null
  const tr = isObj(input?.transform) ? input.transform : {}
  if (!src || !rep || !TRANSFORM_KINDS.includes(tr.kind)) {
    return finish([{ code: 'malformed_input',
      detail: 'source/representation/transform.kind required' }],
      src, rep)
  }
  if (forged(src) || forged(rep) || forged(tr))
    add('authority_forged', 'authority flags must remain false')

  // RB-57-01 export identity preservation.
  if (rep.schemaVersion !== EXPORT_BOUNDARY_VERSION)
    add('schema_version_mismatch', String(rep.schemaVersion ?? null))
  const recomputedIdentity = exportIdentityOf(rep)
  if (rep.exportIdentity !== recomputedIdentity)
    add('export_identity_mismatch', 'envelope digest recomputed')
  for (const [field, code] of [
    ['sourceInterpretationIdentity', 'source_identity_substituted'],
    ['sourceClosureIdentity', 'source_identity_substituted'],
    ['sourcePackageIdentity', 'source_identity_substituted']]) {
    const srcField = { sourceInterpretationIdentity:
      'interpretationIdentity', sourceClosureIdentity:
      'closureIdentity', sourcePackageIdentity:
      'packageIdentity' }[field]
    if (rep[field] !== src[srcField])
      add(code, field)
  }
  if (rep.sourceGenerationIdentity !== src.generationIdentity)
    add('generation_relabelled',
      'export generation must not replace source generation')

  // RB-57-05 historical interpretation non-overwrite.
  if (isObj(src.historical) &&
      (rep.historical?.identity !== src.historical.identity ||
       rep.historical?.digest !== src.historical.digest ||
       (rep.historical?.presentedAs === 'historical' &&
        rep.sourceGenerationIdentity !== src.generationIdentity)))
    add('historical_overwritten', 'historical record is immutable')

  const srcEvidence = arr(src.evidenceIdentities) ?? []
  const repEvidence = arr(rep.sourceEvidenceIdentitySet) ?? []
  const srcQuals = (arr(src.qualifications) ?? []).filter(isObj)
  const repQuals = (arr(rep.qualificationMultiset) ?? []).filter(isObj)
  for (const q of repQuals)
    if (!QUALIFICATION_CATEGORIES.includes(q.category))
      add('qualification_category_unknown', String(q.category))

  // RB-57-02 qualification multiset preservation.
  const dropped = shortfall(srcQuals.map(qualKey), repQuals.map(qualKey))
  if (dropped.length)
    add('qualification_dropped', dropped.join(','))
  const srcUnresolved = srcQuals.filter(q => q.unresolved).map(q => q.id)
  const repUnresolved = new Set(
    repQuals.filter(q => q.unresolved).map(q => q.id))
  if (srcUnresolved.some(id => !repUnresolved.has(id)))
    add('unresolved_cleared', 'unresolved qualifications stay unresolved')

  // RB-57-03 population noninterference.
  const pop = isObj(src.population) ? src.population : {}
  const repPop = isObj(rep.populationBoundary) ? rep.populationBoundary : {}
  for (const zone of ['included', 'excluded', 'unknown', 'unverified']) {
    const a = [...(arr(pop[zone]) ?? [])].sort()
    const b = [...(arr(repPop[zone]) ?? [])].sort()
    if (canonicalJson(a) !== canonicalJson(b) && tr.kind !== 'merge' &&
        tr.kind !== 'split')
      add('population_boundary_changed', zone)
  }
  const widened = shortfall(arr(repPop.included) ?? [],
    arr(pop.included) ?? [])
  if (widened.length && tr.kind !== 'merge')
    add('population_widened', widened.join(','))

  // Dissent / negative evidence / provenance limitations.
  const dissent = isObj(rep.dissentAndNegativeEvidence)
    ? rep.dissentAndNegativeEvidence : {}
  if (shortfall(arr(src.dissent) ?? [], arr(dissent.dissent) ?? []).length)
    add('dissent_dropped', 'dissent multiset must be preserved')
  if (shortfall(arr(src.negativeEvidence) ?? [],
      arr(dissent.negativeEvidence) ?? []).length)
    add('negative_evidence_dropped', 'negative evidence preserved')
  if (shortfall(arr(src.provenanceLimitations) ?? [],
      arr(rep.provenanceLimitations) ?? []).length)
    add('provenance_limitation_dropped', 'limitations preserved')

  // Evidence identity set: unchanged except declared merge/split.
  if (tr.kind !== 'merge' && tr.kind !== 'split' &&
      canonicalJson([...srcEvidence].sort()) !==
      canonicalJson([...repEvidence].sort()))
    add('evidence_set_changed', 'downstream must not alter membership')

  // RB-57-04 merge / split reconstruction integrity.
  if (tr.kind === 'merge') {
    const parents = (arr(tr.parents) ?? []).filter(isObj)
    const byId = new Map(); let collision = false
    for (const p of parents)
      for (const e of arr(p.evidence) ?? [])
        if (isObj(e) && isStr(e.id)) {
          if (byId.has(e.id) && byId.get(e.id) !== e.contentDigest)
            collision = true
          byId.set(e.id, e.contentDigest)
        }
    if (collision)
      add('merge_identity_collision',
        'same evidence id, different content across packages')
    const worstParent = parents.reduce((w, p) =>
      RANK[p.classification] !== undefined &&
      (w === null || RANK[p.classification] < RANK[w])
        ? p.classification : w, null)
    if (worstParent && RANK[rep.completenessClassification] >
        RANK[worstParent])
      add('merge_manufactured_completeness',
        'union cannot exceed worst parent classification')
    if (parents.some(p => p.populationVerified !== true) &&
        rep.populationBoundary?.verified === true)
      add('merge_manufactured_completeness',
        'unverified parent populations cannot merge into verified')
    const parentQuals = parents.flatMap(p =>
      (arr(p.qualifications) ?? []).filter(isObj).map(qualKey))
    if (shortfall(parentQuals, repQuals.map(qualKey)).length)
      add('qualification_dropped', 'merge must keep all parent quals')
  }
  if (tr.kind === 'split') {
    const parts = (arr(tr.parts) ?? []).filter(isObj)
    const partEvidence = parts.flatMap(p => arr(p.evidenceIdentities) ?? [])
    if (canonicalJson([...partEvidence].sort()) !==
        canonicalJson([...srcEvidence].sort()))
      add('split_partition_incomplete',
        'parts must partition source evidence exactly')
    const partQuals = parts.flatMap(p =>
      (arr(p.qualifications) ?? []).filter(isObj).map(qualKey))
    if (shortfall(srcQuals.map(qualKey), partQuals).length)
      add('split_dissent_discarded',
        'qualifications must survive in some part')
    const partDissent = parts.flatMap(p => arr(p.dissent) ?? [])
    if (shortfall(arr(src.dissent) ?? [], partDissent).length)
      add('split_dissent_discarded', 'dissent must survive split')
  }

  // RB-57-06 dashboard projection / summarize loss detection.
  if ((tr.kind === 'projection' || tr.kind === 'summarize') &&
      rep.headlineVerdict !== undefined &&
      rep.headlineVerdict === src.headlineVerdict &&
      (dropped.length || !isObj(rep.populationBoundary) ||
       rep.qualificationMultiset === undefined))
    add('projection_loss_undetected',
      'headline kept while qualifications/boundary dropped')

  // RB-57-07 cached projection invalidation.
  if (tr.kind === 'cache_serve' && isObj(tr.cache)) {
    if (tr.cache.sourceIdentity !== src.interpretationIdentity ||
        tr.cache.sourceClassification !== src.classification ||
        tr.cache.closureIdentity !== src.closureIdentity)
      add('cache_stale',
        'cache must invalidate on identity/classification change')
  }

  // RB-57-08/09 serialization round-trip + identity collisions.
  if (tr.kind === 'serialize' && isObj(tr.roundTrip)) {
    const rt = tr.roundTrip
    if (rt.beforeDigest !== rt.afterDigest)
      add('round_trip_digest_mismatch', 'serialization must round-trip')
    const mapping = isObj(rt.identityMapping) ? rt.identityMapping : {}
    const targets = Object.values(mapping)
    if (new Set(targets).size !== targets.length)
      add('serialization_identity_collision',
        'normalization collapsed distinct identities')
    if (shortfall(Object.keys(mapping), srcEvidence).length ||
        shortfall(srcEvidence, Object.keys(mapping)).length)
      add('round_trip_membership_changed', 'identity set must survive')
  }

  // RB-57-02 downgrade ladder: never upgrade; loss must downgrade.
  const srcClass = src.classification
  const repClass = rep.completenessClassification
  if (!CLASSIFICATIONS.includes(repClass))
    add('classification_unknown', String(repClass ?? null))
  else if (RANK[srcClass] !== undefined && RANK[repClass] !== undefined &&
      RANK[repClass] > RANK[srcClass])
    add('classification_upgraded',
      `${srcClass} -> ${repClass} is prohibited`)
  if (srcClass === 'contradictory' && repClass !== 'contradictory' &&
      repClass !== 'quarantined')
    add('contradiction_hidden',
      'contradiction must not be relabelled as a lesser grade')
  const lossy = findings.some(f => /dropped|changed|widened|cleared|discarded|incomplete|stale|loss/.test(f.code))
  if (lossy && repClass === 'complete')
    add('downgrade_not_declared',
      'lossy representation cannot retain complete')

  return finish(findings, src, rep, recomputedIdentity)
}

function finish(findings, src, rep, recomputedIdentity) {
  const codes = [...new Set(findings.map(f => f.code))].sort()
  let classification
  if (codes.some(c => QUARANTINE.has(c))) classification = 'quarantined'
  else if (src?.classification === 'contradictory' ||
      codes.includes('contradiction_hidden'))
    classification = 'contradictory'
  else if (codes.length === 0)
    classification = rep?.completenessClassification ?? 'unverified'
  else {
    // Recomputed classification: at most the source grade,
    // downgraded by the severity of what was lost.
    const ceiling = RANK[src?.classification] ?? 1
    const lossRank = codes.some(c =>
      /population|evidence_set|partition/.test(c)) ? 2
      : codes.some(c => /dropped|discarded|cleared/.test(c)) ? 3 : 4
    classification = Object.keys(RANK).find(
      k => RANK[k] === Math.min(ceiling, lossRank)) ?? 'unverified'
  }
  const verdict = classification === 'quarantined' ? 'quarantined'
    : classification === 'contradictory' ? 'contradictory'
    : codes.length === 0 ? 'preserved' : 'downgraded'
  const body = {
    version: EXPORT_BOUNDARY_VERSION, verdict, classification,
    findings: [...findings].sort((a, b) =>
      (a.code + a.detail).localeCompare(b.code + b.detail)),
    exportIdentity: recomputedIdentity ?? null,
    sourceInterpretationIdentity: src?.interpretationIdentity ?? null,
    sourceGenerationIdentity: src?.generationIdentity ?? null,
    authority: authorityAllFalse() }
  return { ...body, resultDigest: digestOf(body) }
}
