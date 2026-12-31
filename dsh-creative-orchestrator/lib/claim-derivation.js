// Round 58 (GPT backend review RB-58-01..10): semantic
// authority boundary isolation and claim derivation
// noninterference. Representation integrity does not establish
// conclusion validity: a consumer can preserve every field and
// still manufacture an unsupported conclusion. Claims(C) must
// stay inside Entailments(S) under a closed, versioned rule
// vocabulary; otherwise classification is capped at the source
// and the claim is unverified or downgraded. Lineage existing
// is not entailment. Aggregation is not consensus; reuse is
// not corroboration; correlation is not independence. Pure
// deterministic: no fs, no network, no clocks, no randomness,
// no input mutation.
import { createHash } from 'node:crypto'

export const CLAIM_DERIVATION_VERSION = 'dsh-claim-derivation/1'
export const CLASSIFICATIONS = Object.freeze([
  'complete', 'qualified', 'partial', 'incomplete',
  'unverified', 'contradictory', 'quarantined'])
const RANK = { complete: 5, qualified: 4, partial: 3,
  incomplete: 2, unverified: 1 }
export const STRENGTHS = Object.freeze([
  'speculative', 'weak', 'moderate', 'strong', 'conclusive'])
const SRANK = Object.fromEntries(STRENGTHS.map((s, i) => [s, i]))
// Closed derivation-rule vocabulary (RB-58-01). A rule not in
// this table, or a version mismatch, yields unverified; a
// producer-registered rule name is never self-validating.
export const DERIVATION_RULES = Object.freeze({
  'restate/1': { minPremises: 1, maxPremises: 1,
    strengthCap: 'premise', scope: 'identical' },
  'weaken/1': { minPremises: 1, maxPremises: 1,
    strengthCap: 'below_premise', scope: 'identical_or_narrower' },
  'aggregate_support/1': { minPremises: 2, maxPremises: 10000,
    strengthCap: 'strongest_premise', scope: 'identical' },
  'population_restrict/1': { minPremises: 1, maxPremises: 1,
    strengthCap: 'premise', scope: 'narrower' } })
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxStringLength: 100000 })

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
export const digestOf = v => createHash('sha256')
  .update('DSH-CLAIM-DERIVATION-V1\0' + canonicalJson(v)).digest('hex')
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
const shortfall = (need, have) => {
  const h = multiset(have); const out = []
  for (const [k, n] of multiset(need))
    if ((h.get(k) ?? 0) < n) out.push(k)
  return out.sort()
}
const qualKey = q => [q?.id, q?.category, q?.scope ?? '',
  q?.sourceRef ?? '', q?.unresolved === true ? 'u' : '-'].join('|')
const scopeKey = s => isObj(s)
  ? [...(arr(s.included) ?? [])].sort().join(',') : ''
const scopeSubset = (a, b) => {
  const bs = new Set(arr(b?.included) ?? [])
  return (arr(a?.included) ?? []).every(x => bs.has(x))
}

// Derivation identity binds rule, premises and the exact
// semantic assertion incl. population/temporal scope
// (RB-58-05/08): changing scope under one identity is a
// collision, not an edit.
export function derivationIdentityOf(claim) {
  const d = isObj(claim?.derivation) ? claim.derivation : {}
  return digestOf({
    rule: `${d.ruleId ?? ''}/${d.ruleVersion ?? ''}`,
    premiseClaimIdentities: [...(arr(d.premiseClaimIdentities) ?? [])].sort(),
    premiseEvidenceIdentities:
      [...(arr(d.premiseEvidenceIdentities) ?? [])].sort(),
    predicate: claim?.predicate, subject: claim?.subject,
    object: claim?.object, populationScope: claim?.populationScope,
    temporalScope: claim?.temporalScope, strength: claim?.strength,
    conditional: claim?.conditional === true,
    generationIdentity: claim?.generationIdentity })
}

const QUARANTINE = new Set([
  'schema_version_mismatch', 'derivation_identity_mismatch',
  'claim_identity_collision', 'historical_overwritten',
  'authority_forged', 'malformed_input'])

export function evaluateClaimDerivation(input) {
  const findings = []
  const add = (code, detail) => findings.push({ code, detail })
  const sources = arr(input?.sources)?.filter(isObj) ?? null
  const claim = isObj(input?.claim) ? input.claim : null
  const finish = (verdict, classification, dimensions = {}) => ({
    schemaVersion: CLAIM_DERIVATION_VERSION, verdict,
    classification,
    dimensions: {
      entailment: 'unverified', evidenceStrength: 'unverified',
      qualificationCompleteness: 'unverified',
      populationCompatibility: 'unverified',
      independence: 'unverified', counterevidence: 'unverified',
      uncertainty: 'unverified', historicalApplicability: 'unverified',
      ...dimensions },
    findings, authority: authorityAllFalse(),
    reportDigest: digestOf({ verdict, classification, findings }) })

  if (!sources || sources.length === 0 || !claim ||
      !isStr(claim.predicate) || !isStr(claim.subject) ||
      !(claim.strength in SRANK) || !isObj(claim.derivation))
    { add('malformed_input', 'sources/claim shape'); return finish('quarantined', 'quarantined') }
  if (claim.schemaVersion !== CLAIM_DERIVATION_VERSION)
    add('schema_version_mismatch', String(claim.schemaVersion))
  if (forged(claim) || sources.some(forged))
    add('authority_forged', 'authority flag true in input')
  if (claim.derivationIdentity !== derivationIdentityOf(claim))
    add('derivation_identity_mismatch',
      'declared derivation identity does not recompute')

  // Premise resolution against source packages only; a premise
  // that exists nowhere is not entailed by anything.
  const premiseClaims = []
  const premiseIds = arr(claim.derivation.premiseClaimIdentities) ?? []
  for (const id of premiseIds) {
    let found = null
    for (const s of sources)
      for (const c of arr(s.claims) ?? [])
        if (isObj(c) && c.claimIdentity === id) found = { claim: c, source: s }
    if (found) premiseClaims.push(found)
    else add('premise_not_found', String(id))
  }
  const ruleKey = `${claim.derivation.ruleId}/${claim.derivation.ruleVersion}`
  const rule = DERIVATION_RULES[ruleKey]
  if (!rule) add('unknown_derivation_rule', ruleKey)
  else if (premiseIds.length < rule.minPremises ||
           premiseIds.length > rule.maxPremises)
    add('rule_premise_count', ruleKey)
  const assumptions = arr(claim.derivation.assumptions) ?? []
  const qualIds = new Set((arr(claim.qualifications) ?? [])
    .filter(isObj).map(q => q.id))
  for (const a of assumptions)
    if (!qualIds.has(a)) add('undocumented_assumption', String(a))

  // RB-58-01 entailment: predicate/subject identity for
  // restate/aggregate, strength never above the cap,
  // conditional premises never yield unconditional claims.
  let entailment = 'unverified'
  if (rule && premiseClaims.length === premiseIds.length &&
      premiseClaims.length > 0) {
    entailment = 'entailed'
    const strengths = premiseClaims.map(p => SRANK[p.claim.strength] ?? -1)
    const cap = rule.strengthCap === 'below_premise'
      ? Math.min(...strengths) - 1 : Math.max(...strengths)
    if (SRANK[claim.strength] > cap) {
      add('strength_exceeds_entailment',
        `${claim.strength} > cap from premises`); entailment = 'exceeded' }
    if (claim.conditional !== true &&
        premiseClaims.some(p => p.claim.conditional === true)) {
      add('unconditional_from_conditional', ruleKey)
      entailment = 'exceeded' }
    if (rule.scope === 'identical')
      for (const p of premiseClaims) {
        if (p.claim.predicate !== claim.predicate ||
            p.claim.subject !== claim.subject ||
            canonicalJson(p.claim.object) !== canonicalJson(claim.object)) {
          add('predicate_exceeds_premises', p.claim.claimIdentity)
          entailment = 'exceeded' }
        if (scopeKey(p.claim.populationScope) !==
            scopeKey(claim.populationScope)) {
          add('population_scope_changed', p.claim.claimIdentity)
          entailment = 'exceeded' }
      }
    if (rule.scope === 'narrower' || rule.scope === 'identical_or_narrower')
      for (const p of premiseClaims)
        if (!scopeSubset(claim.populationScope, p.claim.populationScope)) {
          add('population_scope_widened', p.claim.claimIdentity)
          entailment = 'exceeded' }
  }

  // RB-58-02 qualification inheritance: union of source
  // qualifications must survive as a multiset.
  const srcQuals = sources.flatMap(s =>
    (arr(s.qualifications) ?? []).filter(isObj).map(qualKey))
  const claimQuals = (arr(claim.qualifications) ?? [])
    .filter(isObj).map(qualKey)
  const qualMissing = shortfall(srcQuals, claimQuals)
  if (qualMissing.length)
    add('qualification_dropped', qualMissing.join(','))
  // RB-58-07 uncertainty propagation through the chain: every
  // hop and the final claim keep source uncertainty categories.
  const srcUnc = sources.flatMap(s =>
    (arr(s.uncertainty) ?? []).filter(isStr))
  const chain = arr(claim.derivation.chain) ?? []
  for (const [i, hop] of chain.entries()) {
    const hopUnc = isObj(hop) ? (arr(hop.uncertainty) ?? []) : []
    const miss = shortfall(srcUnc, hopUnc.filter(isStr))
    if (miss.length) add('uncertainty_dropped_in_chain',
      `hop ${i}: ${miss.join(',')}`)
  }
  const uncMissing = shortfall(srcUnc,
    (arr(claim.uncertainty) ?? []).filter(isStr))
  if (uncMissing.length)
    add('uncertainty_dropped', uncMissing.join(','))

  // RB-58-04 evidence reuse / correlated independence: roots
  // and correlation groups deduplicate; missing provenance is
  // not independence.
  const evidenceById = new Map()
  for (const s of sources)
    for (const e of arr(s.evidence) ?? [])
      if (isObj(e) && isStr(e.identity)) evidenceById.set(e.identity, e)
  const premiseEvidence = arr(claim.derivation.premiseEvidenceIdentities) ?? []
  const roots = new Set(); const groups = new Set()
  let provenanceMissing = 0
  for (const id of premiseEvidence) {
    const e = evidenceById.get(id)
    if (!e) { add('premise_evidence_not_found', String(id)); continue }
    if (!isStr(e.rootIdentity)) { provenanceMissing++; continue }
    roots.add(e.rootIdentity)
    groups.add(isStr(e.correlationGroup) ? e.correlationGroup : e.rootIdentity)
  }
  const independentRoots = Math.min(roots.size, groups.size)
  const claimedRoots = claim.aggregation?.claimedIndependentRoots
  if (typeof claimedRoots === 'number' && claimedRoots > independentRoots)
    add('independence_overclaimed',
      `claimed ${claimedRoots} > independent ${independentRoots}`)
  if (provenanceMissing > 0 && typeof claimedRoots === 'number' &&
      claimedRoots > 0)
    add('independence_from_missing_provenance', String(provenanceMissing))

  // RB-58-03 aggregation without fabricated consensus.
  if (claim.aggregation?.claimedConsensus === true) {
    if (independentRoots < 2)
      add('consensus_without_independence', String(independentRoots))
    const srcDissent = sources.flatMap(s => arr(s.dissent) ?? [])
    if (srcDissent.length > 0 &&
        shortfall(srcDissent, arr(claim.dissent) ?? []).length)
      add('consensus_over_dissent', 'dissent not carried')
  }
  // RB-58-06 negative evidence / dissent influence: preserved
  // structurally but excluded from derivation is still a drop.
  const srcNeg = sources.flatMap(s => arr(s.negativeEvidence) ?? [])
  const srcDis = sources.flatMap(s => arr(s.dissent) ?? [])
  if (shortfall(srcNeg, arr(claim.negativeEvidence) ?? []).length)
    add('negative_evidence_dropped', 'multiset shortfall')
  if (shortfall(srcDis, arr(claim.dissent) ?? []).length)
    add('dissent_dropped', 'multiset shortfall')
  const excluded = new Set(arr(claim.derivation.excludedEvidenceIdentities) ?? [])
  for (const id of srcNeg)
    if (excluded.has(id)) add('negative_evidence_excluded', String(id))

  // RB-58-05 population scope: claim scope inside the union of
  // source included sets; producer-selected is not
  // representative; unknown/unverified members stay labelled.
  const unionIncluded = { included: sources.flatMap(s =>
    arr(s.population?.included) ?? []) }
  let populationCompatibility = 'compatible'
  if (!scopeSubset(claim.populationScope, unionIncluded)) {
    add('population_scope_outside_sources', scopeKey(claim.populationScope))
    populationCompatibility = 'incompatible' }
  if (claim.populationScope?.selection === 'representative' &&
      sources.some(s => s.population?.selection === 'producer_selected'))
    { add('producer_selected_as_representative', 'selection relabelled')
      populationCompatibility = 'incompatible' }
  const unverifiedMembers = new Set(sources.flatMap(s =>
    arr(s.population?.unverified) ?? []))
  if ((arr(claim.populationScope?.included) ?? [])
      .some(x => unverifiedMembers.has(x)) &&
      claim.populationScope?.unverifiedLabelled !== true)
    add('unverified_population_unlabelled', 'scope includes unverified')

  // RB-58-08 lineage: parents must be the actual premises;
  // a lineage that exists but does not entail was already
  // caught above and must not be rescued here.
  const parents = arr(claim.lineage?.parentClaimIdentities) ?? []
  if (canonicalJson([...parents].sort()) !==
      canonicalJson([...premiseIds].sort()))
    add('lineage_premise_mismatch', 'parents != premises')

  // RB-58-09 historical non-overwrite: historical identity +
  // digest immutable, presented as historical, and a later
  // generation cannot strengthen a historical claim.
  let historicalApplicability = 'not_applicable'
  if (isObj(claim.historicalRef)) {
    historicalApplicability = 'historical'
    const hist = sources.map(s => s.historical).find(isObj)
    if (!hist || claim.historicalRef.identity !== hist.identity ||
        claim.historicalRef.digest !== hist.digest)
      add('historical_overwritten', 'identity/digest mismatch')
    if (claim.historicalRef.presentedAs !== 'historical')
      add('historical_presented_as_current',
        String(claim.historicalRef.presentedAs))
    if (isStr(hist?.generationIdentity) &&
        isStr(claim.generationIdentity) &&
        claim.generationIdentity !== hist.generationIdentity &&
        premiseClaims.some(p => p.claim.historical === true) &&
        SRANK[claim.strength] >
          Math.max(...premiseClaims.map(p => SRANK[p.claim.strength] ?? -1)))
      add('historical_strengthened_by_later_generation',
        claim.generationIdentity)
  }
  // Claim identity collision: same identity as a source claim
  // but different semantic assertion.
  for (const s of sources)
    for (const c of arr(s.claims) ?? [])
      if (isObj(c) && c.claimIdentity === claim.claimIdentity &&
          (c.predicate !== claim.predicate ||
           scopeKey(c.populationScope) !== scopeKey(claim.populationScope)))
        add('claim_identity_collision', claim.claimIdentity)

  // Classification cap: never above the worst source, never
  // above what entailment supports (RB-58-01/03).
  const srcRanks = sources.map(s => RANK[s.classification] ?? 1)
  let capRank = Math.min(...srcRanks)
  const codes = new Set(findings.map(f => f.code))
  if (entailment !== 'entailed') capRank = Math.min(capRank, RANK.unverified)
  else if (qualMissing.length || uncMissing.length ||
           codes.has('negative_evidence_dropped') ||
           codes.has('dissent_dropped') ||
           populationCompatibility !== 'compatible')
    capRank = Math.min(capRank, RANK.partial)
  const claimedRank = RANK[claim.classification] ?? 1
  if (claimedRank > capRank)
    add('classification_exceeds_cap',
      `${claim.classification} > cap ${capRank}`)
  const classification = Object.keys(RANK)
    .find(k => RANK[k] === Math.min(claimedRank, capRank)) ?? 'unverified'

  const dimensions = {
    entailment,
    evidenceStrength: entailment === 'entailed' ? claim.strength : 'unverified',
    qualificationCompleteness: qualMissing.length ? 'incomplete' : 'complete',
    populationCompatibility,
    independence: provenanceMissing > 0 ? 'unestablished'
      : independentRoots >= 2 ? 'independent_roots_present'
      : 'single_root',
    counterevidence: codes.has('negative_evidence_dropped') ||
      codes.has('negative_evidence_excluded') ? 'excluded'
      : srcNeg.length || srcDis.length ? 'carried' : 'none_present',
    uncertainty: uncMissing.length ? 'dropped' : 'preserved',
    historicalApplicability }
  if (findings.some(f => QUARANTINE.has(f.code)))
    return finish('quarantined', 'quarantined', dimensions)
  if (findings.length === 0) return finish('entailed', classification, dimensions)
  if (entailment === 'entailed')
    return finish('downgraded', classification, dimensions)
  return finish('unverified', classification, dimensions)
}
