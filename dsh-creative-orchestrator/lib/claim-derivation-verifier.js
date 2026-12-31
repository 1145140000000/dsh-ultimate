// Round 58 independent verifier (RB-58-10): imports no
// production logic. Re-derives entailment, caps and finding
// codes from the raw input; a claim is never accepted merely
// because its lineage exists, and a polished verdict or
// classification in the report is never trusted.
import { createHash } from 'node:crypto'

const RANK = { complete: 5, qualified: 4, partial: 3,
  incomplete: 2, unverified: 1 }
const SRANK = { speculative: 0, weak: 1, moderate: 2,
  strong: 3, conclusive: 4 }
const RULES = {
  'restate/1': [1, 1, 'premise', 'identical'],
  'weaken/1': [1, 1, 'below', 'narrower_ok'],
  'aggregate_support/1': [2, 10000, 'strongest', 'identical'],
  'population_restrict/1': [1, 1, 'premise', 'narrower_ok'] }
const QUARANTINE = new Set([
  'schema_version_mismatch', 'derivation_identity_mismatch',
  'claim_identity_collision', 'historical_overwritten',
  'authority_forged', 'malformed_input'])
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const arr = v => Array.isArray(v) ? v : []
function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
}
const digest = v => createHash('sha256')
  .update('DSH-CLAIM-DERIVATION-V1\0' + canon(v)).digest('hex')
const counts = xs => { const m = new Map()
  for (const x of xs) m.set(x, (m.get(x) ?? 0) + 1); return m }
const short = (need, have) => { const h = counts(have)
  return [...counts(need)].some(([k, n]) => (h.get(k) ?? 0) < n) }
const qk = q => [q?.id, q?.category, q?.scope ?? '',
  q?.sourceRef ?? '', q?.unresolved === true ? 'u' : '-'].join('|')
const scopeOf = s => [...arr(s?.included)].sort().join(',')
const subset = (a, b) => { const bs = new Set(arr(b?.included))
  return arr(a?.included).every(x => bs.has(x)) }

export function verifyClaimDerivation(input, report) {
  const problems = []
  if (!isObj(report)) return { ok: false, problems: ['report missing'] }
  if (!isObj(report.authority) ||
      Object.values(report.authority).some(v => v !== false))
    problems.push('authority not all false')
  const sources = arr(input?.sources).filter(isObj)
  const claim = isObj(input?.claim) ? input.claim : null
  const codes = new Set()
  if (!sources.length || !claim || typeof claim.predicate !== 'string' ||
      typeof claim.subject !== 'string' ||
      !(claim.strength in SRANK) || !isObj(claim.derivation)) {
    codes.add('malformed_input')
    return compare(report, 'quarantined', 'quarantined', codes, problems)
  }
  if (claim.schemaVersion !== 'dsh-claim-derivation/1')
    codes.add('schema_version_mismatch')
  const forged = o => isObj(o?.authority) &&
    Object.values(o.authority).some(v => v === true)
  if (forged(claim) || sources.some(forged)) codes.add('authority_forged')
  const d = claim.derivation
  const identity = digest({
    rule: `${d.ruleId ?? ''}/${d.ruleVersion ?? ''}`,
    premiseClaimIdentities: [...arr(d.premiseClaimIdentities)].sort(),
    premiseEvidenceIdentities: [...arr(d.premiseEvidenceIdentities)].sort(),
    predicate: claim.predicate, subject: claim.subject,
    object: claim.object, populationScope: claim.populationScope,
    temporalScope: claim.temporalScope, strength: claim.strength,
    conditional: claim.conditional === true,
    generationIdentity: claim.generationIdentity })
  if (claim.derivationIdentity !== identity)
    codes.add('derivation_identity_mismatch')

  const premiseIds = arr(d.premiseClaimIdentities)
  const premises = []
  for (const id of premiseIds) {
    let hit = null
    for (const s of sources) for (const c of arr(s.claims))
      if (isObj(c) && c.claimIdentity === id) hit = c
    if (hit) premises.push(hit); else codes.add('premise_not_found')
  }
  const rule = RULES[`${d.ruleId}/${d.ruleVersion}`]
  if (!rule) codes.add('unknown_derivation_rule')
  else if (premiseIds.length < rule[0] || premiseIds.length > rule[1])
    codes.add('rule_premise_count')
  const qualIds = new Set(arr(claim.qualifications).filter(isObj)
    .map(q => q.id))
  for (const a of arr(d.assumptions))
    if (!qualIds.has(a)) codes.add('undocumented_assumption')

  let entailed = false
  if (rule && premises.length === premiseIds.length && premises.length) {
    entailed = true
    const ss = premises.map(p => SRANK[p.strength] ?? -1)
    const cap = rule[2] === 'below' ? Math.min(...ss) - 1 : Math.max(...ss)
    if (SRANK[claim.strength] > cap) {
      codes.add('strength_exceeds_entailment'); entailed = false }
    if (claim.conditional !== true &&
        premises.some(p => p.conditional === true)) {
      codes.add('unconditional_from_conditional'); entailed = false }
    for (const p of premises) {
      if (rule[3] === 'identical') {
        if (p.predicate !== claim.predicate ||
            p.subject !== claim.subject ||
            canon(p.object) !== canon(claim.object)) {
          codes.add('predicate_exceeds_premises'); entailed = false }
        if (scopeOf(p.populationScope) !== scopeOf(claim.populationScope)) {
          codes.add('population_scope_changed'); entailed = false }
      } else if (!subset(claim.populationScope, p.populationScope)) {
        codes.add('population_scope_widened'); entailed = false }
    }
  }
  const srcQuals = sources.flatMap(s => arr(s.qualifications)
    .filter(isObj).map(qk))
  const qualShort = short(srcQuals,
    arr(claim.qualifications).filter(isObj).map(qk))
  if (qualShort) codes.add('qualification_dropped')
  const srcUnc = sources.flatMap(s => arr(s.uncertainty)
    .filter(x => typeof x === 'string'))
  arr(d.chain).forEach(hop => {
    if (short(srcUnc, arr(hop?.uncertainty)
        .filter(x => typeof x === 'string')))
      codes.add('uncertainty_dropped_in_chain') })
  const uncShort = short(srcUnc, arr(claim.uncertainty)
    .filter(x => typeof x === 'string'))
  if (uncShort) codes.add('uncertainty_dropped')

  const evById = new Map()
  for (const s of sources) for (const e of arr(s.evidence))
    if (isObj(e) && typeof e.identity === 'string')
      evById.set(e.identity, e)
  const roots = new Set(); const groups = new Set(); let missing = 0
  for (const id of arr(d.premiseEvidenceIdentities)) {
    const e = evById.get(id)
    if (!e) { codes.add('premise_evidence_not_found'); continue }
    if (typeof e.rootIdentity !== 'string' || !e.rootIdentity) {
      missing++; continue }
    roots.add(e.rootIdentity)
    groups.add(typeof e.correlationGroup === 'string' &&
      e.correlationGroup ? e.correlationGroup : e.rootIdentity)
  }
  const independent = Math.min(roots.size, groups.size)
  const claimedRoots = claim.aggregation?.claimedIndependentRoots
  if (typeof claimedRoots === 'number' && claimedRoots > independent)
    codes.add('independence_overclaimed')
  if (missing > 0 && typeof claimedRoots === 'number' && claimedRoots > 0)
    codes.add('independence_from_missing_provenance')
  const srcNeg = sources.flatMap(s => arr(s.negativeEvidence))
  const srcDis = sources.flatMap(s => arr(s.dissent))
  if (claim.aggregation?.claimedConsensus === true) {
    if (independent < 2) codes.add('consensus_without_independence')
    if (srcDis.length && short(srcDis, arr(claim.dissent)))
      codes.add('consensus_over_dissent')
  }
  if (short(srcNeg, arr(claim.negativeEvidence)))
    codes.add('negative_evidence_dropped')
  if (short(srcDis, arr(claim.dissent))) codes.add('dissent_dropped')
  const excluded = new Set(arr(d.excludedEvidenceIdentities))
  if (srcNeg.some(id => excluded.has(id)))
    codes.add('negative_evidence_excluded')

  const union = { included: sources.flatMap(s =>
    arr(s.population?.included)) }
  let popBad = false
  if (!subset(claim.populationScope, union)) {
    codes.add('population_scope_outside_sources'); popBad = true }
  if (claim.populationScope?.selection === 'representative' &&
      sources.some(s => s.population?.selection === 'producer_selected')) {
    codes.add('producer_selected_as_representative'); popBad = true }
  const unverified = new Set(sources.flatMap(s =>
    arr(s.population?.unverified)))
  if (arr(claim.populationScope?.included).some(x => unverified.has(x)) &&
      claim.populationScope?.unverifiedLabelled !== true)
    codes.add('unverified_population_unlabelled')

  if (canon([...arr(claim.lineage?.parentClaimIdentities)].sort()) !==
      canon([...premiseIds].sort()))
    codes.add('lineage_premise_mismatch')
  if (isObj(claim.historicalRef)) {
    const hist = sources.map(s => s.historical).find(isObj)
    if (!hist || claim.historicalRef.identity !== hist.identity ||
        claim.historicalRef.digest !== hist.digest)
      codes.add('historical_overwritten')
    if (claim.historicalRef.presentedAs !== 'historical')
      codes.add('historical_presented_as_current')
    if (typeof hist?.generationIdentity === 'string' &&
        typeof claim.generationIdentity === 'string' &&
        claim.generationIdentity !== hist.generationIdentity &&
        premises.some(p => p.historical === true) && premises.length &&
        SRANK[claim.strength] >
          Math.max(...premises.map(p => SRANK[p.strength] ?? -1)))
      codes.add('historical_strengthened_by_later_generation')
  }
  for (const s of sources) for (const c of arr(s.claims))
    if (isObj(c) && c.claimIdentity === claim.claimIdentity &&
        (c.predicate !== claim.predicate ||
         scopeOf(c.populationScope) !== scopeOf(claim.populationScope)))
      codes.add('claim_identity_collision')

  let capRank = Math.min(...sources.map(s => RANK[s.classification] ?? 1))
  if (!entailed) capRank = Math.min(capRank, RANK.unverified)
  else if (qualShort || uncShort ||
           codes.has('negative_evidence_dropped') ||
           codes.has('dissent_dropped') || popBad)
    capRank = Math.min(capRank, RANK.partial)
  const claimedRank = RANK[claim.classification] ?? 1
  if (claimedRank > capRank) codes.add('classification_exceeds_cap')
  const classification = Object.keys(RANK)
    .find(k => RANK[k] === Math.min(claimedRank, capRank)) ?? 'unverified'
  const verdict = [...codes].some(c => QUARANTINE.has(c)) ? 'quarantined'
    : codes.size === 0 ? 'entailed'
    : entailed ? 'downgraded' : 'unverified'
  return compare(report,
    verdict, verdict === 'quarantined' ? 'quarantined' : classification,
    codes, problems)
}

function compare(report, verdict, classification, codes, problems) {
  if (report.verdict !== verdict)
    problems.push(`verdict ${report.verdict} != ${verdict}`)
  if (report.classification !== classification)
    problems.push(`classification ${report.classification} != ${classification}`)
  const reportCodes = new Set(arr(report.findings).map(f => f?.code))
  for (const c of codes)
    if (!reportCodes.has(c)) problems.push(`missing finding ${c}`)
  for (const c of reportCodes)
    if (!codes.has(c)) problems.push(`invented finding ${c}`)
  if (!isObj(report.dimensions) ||
      Object.values(report.dimensions).includes(true))
    problems.push('dimensions collapsed to boolean')
  return { ok: problems.length === 0, problems }
}
