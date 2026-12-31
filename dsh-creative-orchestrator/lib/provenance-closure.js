// Round 56 (GPT backend review RB-56-01..12): semantic
// evidence provenance closure and cross-generation replay
// integrity. A semantic closure is not a provenance closure;
// a provenance closure is not proof that its evidence is
// true. Replay creates a new interpretation record, never a
// historical verdict. Pure deterministic: no fs, no network,
// no clocks, no randomness, no input mutation.
import { createHash } from 'node:crypto'

export const PROVENANCE_CLOSURE_VERSION =
  'dsh-provenance-closure/1'
export const RESULT_CLASSES = Object.freeze([
  'verified', 'incomplete', 'contradictory', 'invalid',
  'unverified', 'incompatible', 'indeterminate'])
export const EDGE_TYPES = Object.freeze([
  'derived_from', 'observed_by', 'transformed_by',
  'aggregated_from'])
export const RECORD_KINDS = Object.freeze([
  'supporting_claim', 'contradictory_claim', 'dissent',
  'non_claim', 'negative_evidence', 'unresolved',
  'rejected_interpretation', 'unknown', 'quarantined'])
export const LIMITS = Object.freeze({
  maxMembers: 10000, maxStringLength: 100000 })

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
export const digestOf = v => createHash('sha256')
  .update('DSH-PROVENANCE-CLOSURE-V1\0' + canonicalJson(v))
  .digest('hex')
export const contentDigestOf = s => createHash('sha256')
  .update('DSH-EVIDENCE-CONTENT-V1\0' + s).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= LIMITS.maxStringLength
const arr = v => Array.isArray(v) && v.length <= LIMITS.maxMembers
  ? v : null
export const authorityAllFalse = () => ({
  recoveryAuthorized: false, repairAuthorized: false,
  reauthorizationAuthorized: false, trustUpgraded: false,
  capabilityRestored: false, hostAttested: false,
  authorizes: false })
const forged = o => isObj(o) && isObj(o.authority) &&
  Object.values(o.authority).some(v => v === true)
const setDiff = (a, b) => [...a].filter(x => !b.has(x)).sort()
const dupes = a => [...new Set(a.filter((x, i) =>
  a.indexOf(x) !== i))].sort()

// Closure identity binds the complete dependency set
// (RB-56-10); any bound-input change changes the identity.
export function closureIdentityOf(deps) {
  return digestOf({
    populationId: deps.populationId ?? null,
    memberIdentities: [...(deps.memberIdentities ?? [])].sort(),
    graphIdentity: deps.graphIdentity ?? null,
    rootQualification: deps.rootQualification ?? null,
    environment: deps.environment ?? null,
    dissentPopulation: [...(deps.dissentPopulation ?? [])].sort(),
    verifierSpec: deps.verifierSpec ?? null })
}

const CLASS_OF = {
  evidence_identity_mismatch: 'invalid',
  evidence_length_mismatch: 'invalid',
  unsupported_hash_algorithm: 'invalid',
  evidence_schema_missing: 'invalid',
  duplicate_evidence_conflict: 'contradictory',
  identical_content_conflicting_provenance: 'contradictory',
  missing_parent_node: 'invalid',
  provenance_cycle: 'invalid',
  self_parenting: 'invalid',
  duplicate_node_conflict: 'contradictory',
  invalid_edge_type: 'invalid',
  orphan_node: 'invalid',
  root_independence_unverified: 'unverified',
  replay_laundering: 'invalid',
  equivalence_not_established: 'contradictory',
  environment_unpinned: 'incompatible',
  environment_content_disagreement: 'incompatible',
  mutable_environment_pointer: 'invalid',
  replay_coverage_incomplete: 'incomplete',
  population_completeness_unverified: 'unverified',
  population_membership_conflict: 'contradictory',
  temporal_order_unestablished: 'indeterminate',
  semantic_record_dropped: 'incomplete',
  semantic_record_altered: 'contradictory',
  closure_cache_invalidated: 'invalid',
  forged_authority: 'invalid',
  malformed_input: 'invalid' }
const PRIORITY = ['invalid', 'contradictory', 'incompatible',
  'incomplete', 'unverified', 'indeterminate']

// Input: { evidence, nodes, population, rootPolicy,
// interpretations, replay, semanticRecords, cache,
// orderingClaims, verifierSpec }.
export function evaluateProvenanceClosure(input) {
  const reasons = []
  const fail = r => { if (!reasons.includes(r)) reasons.push(r) }
  const inp = isObj(input) ? input : {}
  if (forged(inp)) fail('forged_authority')
  const evidence = arr(inp.evidence)
  const nodes = arr(inp.nodes)
  if (!evidence || !nodes || !isObj(inp.population) ||
      !isObj(inp.replay)) fail('malformed_input')

  // RB-56-01: identity recomputed from actual content;
  // names/aliases/declared digests never authoritative.
  const identities = {}
  const byContent = new Map()
  const seenEvidence = new Map()
  for (const e of evidence ?? []) {
    if (!isObj(e) || !isStr(e.evidenceId) ||
        typeof e.content !== 'string') {
      fail('malformed_input'); continue }
    if (forged(e)) fail('forged_authority')
    if (e.hashAlgorithm !== 'sha256') {
      fail('unsupported_hash_algorithm'); continue }
    if (!isStr(e.evidenceType) || !isStr(e.schemaId) ||
        !isStr(e.schemaVersion) || !isStr(e.canonicalizerId) ||
        !isStr(e.canonicalizerVersion)) {
      fail('evidence_schema_missing') }
    const digest = contentDigestOf(e.content)
    const length = Buffer.byteLength(e.content, 'utf8')
    if (e.declaredDigest !== digest) {
      fail('evidence_identity_mismatch') }
    if (e.declaredLength !== length) {
      fail('evidence_length_mismatch') }
    const prev = seenEvidence.get(e.evidenceId)
    if (prev && prev !== digest) {
      fail('duplicate_evidence_conflict') }
    seenEvidence.set(e.evidenceId, digest)
    identities[e.evidenceId] = {
      digest, length, evidenceType: e.evidenceType ?? null,
      schemaId: e.schemaId ?? null,
      schemaVersion: e.schemaVersion ?? null }
    const claim = canonicalJson({
      producerId: e.producerId ?? null,
      provenanceClaim: e.provenanceClaim ?? null })
    if (byContent.has(digest) && byContent.get(digest) !== claim) {
      fail('identical_content_conflicting_provenance') }
    byContent.set(digest, claim)
  }

  // RB-56-02: provenance graph structural closure.
  const nodeById = new Map()
  for (const n of nodes ?? []) {
    if (!isObj(n) || !isStr(n.nodeId)) {
      fail('malformed_input'); continue }
    if (forged(n)) fail('forged_authority')
    const prev = nodeById.get(n.nodeId)
    if (prev && canonicalJson(prev) !== canonicalJson(n)) {
      fail('duplicate_node_conflict') }
    nodeById.set(n.nodeId, n)
  }
  const parentsOf = n => arr(n.parents) ?? []
  for (const n of nodeById.values()) {
    for (const p of parentsOf(n)) {
      const pid = isObj(p) ? p.nodeId : p
      const et = isObj(p) ? p.edgeType : null
      if (pid === n.nodeId) fail('self_parenting')
      if (!nodeById.has(pid)) fail('missing_parent_node')
      if (et !== null && !EDGE_TYPES.includes(et)) {
        fail('invalid_edge_type') }
    }
  }
  // Acyclicity over the whole graph (iterative DFS colors).
  const color = new Map()
  const visit = id => {
    color.set(id, 1)
    for (const p of parentsOf(nodeById.get(id) ?? {})) {
      const pid = isObj(p) ? p.nodeId : p
      if (!nodeById.has(pid)) continue
      if (color.get(pid) === 1) { fail('provenance_cycle'); continue }
      if (!color.has(pid)) visit(pid)
    }
    color.set(id, 2)
  }
  for (const id of nodeById.keys()) {
    if (!color.has(id)) visit(id)
  }
  // Orphans: non-root nodes reaching no evidence node.
  const reachesEvidence = (id, seen = new Set()) => {
    if (seen.has(id)) return false
    seen.add(id)
    const n = nodeById.get(id)
    if (!n) return false
    if (n.kind === 'evidence') return true
    return parentsOf(n).some(p =>
      reachesEvidence(isObj(p) ? p.nodeId : p, seen))
  }
  for (const n of nodeById.values()) {
    if (n.kind !== 'root' && n.kind !== 'evidence' &&
        !reachesEvidence(n.nodeId)) fail('orphan_node')
  }
  const graphIdentity = digestOf([...nodeById.values()]
    .map(n => ({ nodeId: n.nodeId, kind: n.kind ?? null,
      parents: parentsOf(n).map(p => isObj(p)
        ? { nodeId: p.nodeId, edgeType: p.edgeType ?? null }
        : { nodeId: p, edgeType: null }) }))
    .sort((a, b) => a.nodeId < b.nodeId ? -1 : 1))

  // RB-56-03: root independence only via external policy;
  // self-declared independent=true is ignored.
  const policy = isObj(inp.rootPolicy) ? inp.rootPolicy : {}
  const qualified = new Set(arr(policy.qualifiedRootIds) ?? [])
  const roots = [...nodeById.values()].filter(n => n.kind === 'root')
  const rootQualification = {}
  for (const r of roots) {
    const ok = qualified.has(r.nodeId) && isStr(policy.policyId) &&
      isStr(policy.policyDigest)
    rootQualification[r.nodeId] = ok
      ? 'independently_qualified' : 'independence_unverified'
    if (!ok) fail('root_independence_unverified')
  }
  if (roots.length === 0) fail('root_independence_unverified')

  // RB-56-07: population qualification; producer-selected
  // subsets never become the authoritative population.
  const pop = isObj(inp.population) ? inp.population : {}
  const popMembers = arr(pop.memberEvidenceIds) ?? []
  let populationCompleteness = 'population_completeness_unverified'
  if (pop.membershipBasis === 'independent_registry' &&
      isStr(pop.basisDigest) && isStr(pop.populationId)) {
    populationCompleteness = 'membership_basis_qualified'
  } else {
    fail('population_completeness_unverified')
  }
  const popSet = new Set(popMembers)
  for (const id of popMembers) {
    if (!identities[id]) fail('population_membership_conflict')
  }

  // RB-56-04/05: historical immutability + environment pinning.
  const replay = isObj(inp.replay) ? inp.replay : {}
  if (forged(replay)) fail('forged_authority')
  for (const ev of arr(inp.interpretations) ?? []) {
    if (!isObj(ev)) { fail('malformed_input'); continue }
    if (forged(ev)) fail('forged_authority')
    if (ev.kind !== 'historical' &&
        ev.presentedAs === 'historical') {
      fail('replay_laundering') }
    if (ev.historicalVerdictSource === 'replay' ||
        ev.historicalVerdictFromReplay === true) {
      fail('replay_laundering') }
    if (ev.generationEquivalent === true ||
        ev.producerGenerationEquivalent === true) {
      fail('equivalence_not_established') }
  }
  if (replay.presentedAs === 'historical' ||
      replay.historicalVerdictFromReplay === true) {
    fail('replay_laundering') }
  const env = isObj(replay.environment) ? replay.environment : {}
  const envParts = ['evidenceSchema', 'canonicalizer',
    'semanticProfile', 'consumer', 'interpretationSchema',
    'serialization', 'protocol']
  for (const part of envParts) {
    const c = env[part]
    if (!isObj(c) || !isStr(c.id) || !isStr(c.version) ||
        !isStr(c.contentDigest)) {
      fail('environment_unpinned'); continue }
    if (c.version === 'latest' || c.id.endsWith('@latest')) {
      fail('mutable_environment_pointer') }
  }
  const histProfile = (arr(inp.interpretations) ?? [])
    .find(e => isObj(e) && e.kind === 'historical')
  if (histProfile && isObj(env.semanticProfile) &&
      histProfile.semanticProfileId ===
        env.semanticProfile.id &&
      histProfile.semanticProfileVersion ===
        env.semanticProfile.version &&
      isStr(histProfile.profileContentDigest) &&
      histProfile.profileContentDigest !==
        env.semanticProfile.contentDigest) {
    fail('environment_content_disagreement') }

  // RB-56-06: replay coverage computed, never declared.
  const expected = arr(replay.expectedMemberIds) ?? []
  const actual = arr(replay.actualMemberIds) ?? []
  const expectedSet = new Set(expected)
  const actualSet = new Set(actual)
  const missingMembers = setDiff(expectedSet, actualSet)
  const unexpectedMembers = setDiff(actualSet, expectedSet)
  const duplicateMembers = dupes(actual)
  if (missingMembers.length || unexpectedMembers.length ||
      duplicateMembers.length ||
      expected.length !== popMembers.length ||
      setDiff(expectedSet, popSet).length) {
    fail('replay_coverage_incomplete') }
  const outcomes = isObj(replay.perMemberOutcomes)
    ? replay.perMemberOutcomes : {}
  for (const id of actualSet) {
    if (!isStr(outcomes[id])) fail('replay_coverage_incomplete')
  }

  // RB-56-08: timestamps/sequences never manufacture causality.
  for (const c of arr(inp.orderingClaims) ?? []) {
    if (!isObj(c)) continue
    if (c.basis === 'timestamp') {
      fail('temporal_order_unestablished') }
    if (c.basis === 'sequence' &&
        !(isStr(c.sequenceAuthority) && isStr(c.sequenceScope))) {
      fail('temporal_order_unestablished') }
  }

  // RB-56-09: dissent/negative-evidence preservation,
  // structural multiset comparison, no silent dedup.
  const recs = isObj(inp.semanticRecords) ? inp.semanticRecords : {}
  const recKey = r => canonicalJson({
    recordId: r.recordId ?? null, kind: r.kind ?? null,
    digest: r.digest ?? null })
  const expRecs = (arr(recs.expected) ?? []).filter(isObj)
  const actRecs = (arr(recs.actual) ?? []).filter(isObj)
  for (const r of [...expRecs, ...actRecs]) {
    if (!RECORD_KINDS.includes(r.kind)) fail('malformed_input')
  }
  const count = list => {
    const m = new Map()
    for (const r of list) m.set(recKey(r), (m.get(recKey(r)) ?? 0) + 1)
    return m
  }
  const expCount = count(expRecs)
  const actCount = count(actRecs)
  const expIds = new Map(expRecs.map(r => [r.recordId, r]))
  for (const [k, v] of expCount) {
    if ((actCount.get(k) ?? 0) < v) {
      const id = JSON.parse(k).recordId
      const alt = actRecs.find(r => r.recordId === id)
      fail(alt ? 'semantic_record_altered'
        : 'semantic_record_dropped') }
  }
  for (const r of actRecs) {
    if (!expIds.has(r.recordId)) {
      fail('semantic_record_altered') }
  }

  // RB-56-10: closure identity recomputed; cached verdicts
  // never survive a dependency mismatch.
  const memberIdentities = popMembers
    .map(id => identities[id]?.digest ?? `missing:${id}`)
  const dissentPopulation = expRecs
    .filter(r => r.kind === 'dissent' ||
      r.kind === 'negative_evidence' || r.kind === 'non_claim')
    .map(recKey)
  const closureIdentity = closureIdentityOf({
    populationId: pop.populationId ?? null,
    memberIdentities, graphIdentity, rootQualification,
    environment: env, dissentPopulation,
    verifierSpec: inp.verifierSpec ?? null })
  const cache = isObj(inp.cache) ? inp.cache : null
  if (cache && cache.closureIdentity !== closureIdentity) {
    fail('closure_cache_invalidated') }

  // RB-56-12: fail-closed result semantics.
  let classification = 'verified'
  for (const cls of PRIORITY) {
    if (reasons.some(r => CLASS_OF[r] === cls)) {
      classification = cls; break }
  }
  return {
    version: PROVENANCE_CLOSURE_VERSION,
    classification, reasons: [...reasons].sort(),
    evidenceIdentities: identities,
    graphIdentity, rootQualification, populationCompleteness,
    missingMembers, unexpectedMembers, duplicateMembers,
    closureIdentity,
    consumerUse: 'consumer_use_unverified',
    nonClaims: ['closure_is_not_truth',
      'closure_is_not_authorization',
      'replay_is_not_historical_verdict',
      'verified_is_not_trusted_or_released'],
    authority: authorityAllFalse() }
}
