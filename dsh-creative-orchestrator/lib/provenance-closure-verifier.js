// Round 56 independent verifier (RB-56-11): raw
// re-derivation only. Imports no production logic; producer
// digests, root status, replay-complete and closure-valid
// declarations are untrusted assertions, never results.
import { createHash } from 'node:crypto'

const canon = v => {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
}
const H = s => createHash('sha256').update(s).digest('hex')
const dOf = v => H('DSH-PROVENANCE-CLOSURE-V1\0' + canon(v))
const cOf = s => H('DSH-EVIDENCE-CONTENT-V1\0' + s)
const isObj = v => v !== null && typeof v === 'object' &&
  !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0
const arr = v => Array.isArray(v) ? v : []
const forged = o => isObj(o) && isObj(o.authority) &&
  Object.values(o.authority).some(v => v === true)

const CLASS_OF = {
  evidence_identity_mismatch: 'invalid',
  evidence_length_mismatch: 'invalid',
  unsupported_hash_algorithm: 'invalid',
  evidence_schema_missing: 'invalid',
  duplicate_evidence_conflict: 'contradictory',
  identical_content_conflicting_provenance: 'contradictory',
  missing_parent_node: 'invalid', provenance_cycle: 'invalid',
  self_parenting: 'invalid',
  duplicate_node_conflict: 'contradictory',
  invalid_edge_type: 'invalid', orphan_node: 'invalid',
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
  forged_authority: 'invalid', malformed_input: 'invalid' }
const PRIORITY = ['invalid', 'contradictory', 'incompatible',
  'incomplete', 'unverified', 'indeterminate']
const EDGE_TYPES = ['derived_from', 'observed_by',
  'transformed_by', 'aggregated_from']
const RECORD_KINDS = ['supporting_claim', 'contradictory_claim',
  'dissent', 'non_claim', 'negative_evidence', 'unresolved',
  'rejected_interpretation', 'unknown', 'quarantined']

export function verifyProvenanceClosure(input, verdict) {
  const reasons = []
  const fail = r => { if (!reasons.includes(r)) reasons.push(r) }
  const inp = isObj(input) ? input : {}
  if (forged(inp)) fail('forged_authority')
  const evidence = Array.isArray(inp.evidence) ? inp.evidence : null
  const nodes = Array.isArray(inp.nodes) ? inp.nodes : null
  if (!evidence || !nodes || !isObj(inp.population) ||
      !isObj(inp.replay)) fail('malformed_input')

  const identities = {}
  const byContent = new Map()
  const seen = new Map()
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
    const digest = cOf(e.content)
    if (e.declaredDigest !== digest) {
      fail('evidence_identity_mismatch') }
    if (e.declaredLength !== Buffer.byteLength(e.content)) {
      fail('evidence_length_mismatch') }
    if (seen.has(e.evidenceId) && seen.get(e.evidenceId) !== digest) {
      fail('duplicate_evidence_conflict') }
    seen.set(e.evidenceId, digest)
    identities[e.evidenceId] = digest
    const claim = canon({ producerId: e.producerId ?? null,
      provenanceClaim: e.provenanceClaim ?? null })
    if (byContent.has(digest) && byContent.get(digest) !== claim) {
      fail('identical_content_conflicting_provenance') }
    byContent.set(digest, claim)
  }

  const nodeById = new Map()
  for (const n of nodes ?? []) {
    if (!isObj(n) || !isStr(n.nodeId)) {
      fail('malformed_input'); continue }
    if (forged(n)) fail('forged_authority')
    if (nodeById.has(n.nodeId) &&
        canon(nodeById.get(n.nodeId)) !== canon(n)) {
      fail('duplicate_node_conflict') }
    nodeById.set(n.nodeId, n)
  }
  const parentsOf = n => arr(n?.parents)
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
  const color = new Map()
  const visit = id => {
    color.set(id, 1)
    for (const p of parentsOf(nodeById.get(id))) {
      const pid = isObj(p) ? p.nodeId : p
      if (!nodeById.has(pid)) continue
      if (color.get(pid) === 1) { fail('provenance_cycle'); continue }
      if (!color.has(pid)) visit(pid)
    }
    color.set(id, 2)
  }
  for (const id of nodeById.keys()) if (!color.has(id)) visit(id)
  const reaches = (id, s = new Set()) => {
    if (s.has(id)) return false
    s.add(id)
    const n = nodeById.get(id)
    if (!n) return false
    if (n.kind === 'evidence') return true
    return parentsOf(n).some(p =>
      reaches(isObj(p) ? p.nodeId : p, s))
  }
  for (const n of nodeById.values()) {
    if (n.kind !== 'root' && n.kind !== 'evidence' &&
        !reaches(n.nodeId)) fail('orphan_node')
  }
  const graphIdentity = dOf([...nodeById.values()]
    .map(n => ({ nodeId: n.nodeId, kind: n.kind ?? null,
      parents: parentsOf(n).map(p => isObj(p)
        ? { nodeId: p.nodeId, edgeType: p.edgeType ?? null }
        : { nodeId: p, edgeType: null }) }))
    .sort((a, b) => a.nodeId < b.nodeId ? -1 : 1))

  const policy = isObj(inp.rootPolicy) ? inp.rootPolicy : {}
  const qualified = new Set(arr(policy.qualifiedRootIds))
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

  const pop = isObj(inp.population) ? inp.population : {}
  const popMembers = arr(pop.memberEvidenceIds)
  if (!(pop.membershipBasis === 'independent_registry' &&
      isStr(pop.basisDigest) && isStr(pop.populationId))) {
    fail('population_completeness_unverified') }
  for (const id of popMembers) {
    if (!identities[id]) fail('population_membership_conflict')
  }

  const replay = isObj(inp.replay) ? inp.replay : {}
  if (forged(replay)) fail('forged_authority')
  for (const ev of arr(inp.interpretations)) {
    if (!isObj(ev)) { fail('malformed_input'); continue }
    if (forged(ev)) fail('forged_authority')
    if (ev.kind !== 'historical' &&
        ev.presentedAs === 'historical') fail('replay_laundering')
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
  for (const part of ['evidenceSchema', 'canonicalizer',
      'semanticProfile', 'consumer', 'interpretationSchema',
      'serialization', 'protocol']) {
    const c = env[part]
    if (!isObj(c) || !isStr(c.id) || !isStr(c.version) ||
        !isStr(c.contentDigest)) {
      fail('environment_unpinned'); continue }
    if (c.version === 'latest' || c.id.endsWith('@latest')) {
      fail('mutable_environment_pointer') }
  }
  const hist = arr(inp.interpretations)
    .find(e => isObj(e) && e.kind === 'historical')
  if (hist && isObj(env.semanticProfile) &&
      hist.semanticProfileId === env.semanticProfile.id &&
      hist.semanticProfileVersion === env.semanticProfile.version &&
      isStr(hist.profileContentDigest) &&
      hist.profileContentDigest !==
        env.semanticProfile.contentDigest) {
    fail('environment_content_disagreement') }

  const expected = arr(replay.expectedMemberIds)
  const actual = arr(replay.actualMemberIds)
  const eSet = new Set(expected)
  const aSet = new Set(actual)
  const pSet = new Set(popMembers)
  const missing = [...eSet].filter(x => !aSet.has(x)).sort()
  const unexpected = [...aSet].filter(x => !eSet.has(x)).sort()
  const dup = [...new Set(actual.filter((x, i) =>
    actual.indexOf(x) !== i))].sort()
  if (missing.length || unexpected.length || dup.length ||
      expected.length !== popMembers.length ||
      [...eSet].some(x => !pSet.has(x))) {
    fail('replay_coverage_incomplete') }
  const outcomes = isObj(replay.perMemberOutcomes)
    ? replay.perMemberOutcomes : {}
  for (const id of aSet) {
    if (!isStr(outcomes[id])) fail('replay_coverage_incomplete')
  }

  for (const c of arr(inp.orderingClaims)) {
    if (!isObj(c)) continue
    if (c.basis === 'timestamp') {
      fail('temporal_order_unestablished') }
    if (c.basis === 'sequence' &&
        !(isStr(c.sequenceAuthority) && isStr(c.sequenceScope))) {
      fail('temporal_order_unestablished') }
  }

  const recs = isObj(inp.semanticRecords) ? inp.semanticRecords : {}
  const key = r => canon({ recordId: r.recordId ?? null,
    kind: r.kind ?? null, digest: r.digest ?? null })
  const expRecs = arr(recs.expected).filter(isObj)
  const actRecs = arr(recs.actual).filter(isObj)
  for (const r of [...expRecs, ...actRecs]) {
    if (!RECORD_KINDS.includes(r.kind)) fail('malformed_input')
  }
  const count = list => {
    const m = new Map()
    for (const r of list) m.set(key(r), (m.get(key(r)) ?? 0) + 1)
    return m
  }
  const ec = count(expRecs)
  const ac = count(actRecs)
  const expIds = new Set(expRecs.map(r => r.recordId))
  for (const [k, v] of ec) {
    if ((ac.get(k) ?? 0) < v) {
      const id = JSON.parse(k).recordId
      fail(actRecs.some(r => r.recordId === id)
        ? 'semantic_record_altered' : 'semantic_record_dropped') }
  }
  for (const r of actRecs) {
    if (!expIds.has(r.recordId)) fail('semantic_record_altered')
  }

  const closureIdentity = dOf({
    populationId: pop.populationId ?? null,
    memberIdentities: popMembers
      .map(id => identities[id] ?? `missing:${id}`).sort(),
    graphIdentity, rootQualification, environment: env,
    dissentPopulation: expRecs
      .filter(r => ['dissent', 'negative_evidence', 'non_claim']
        .includes(r.kind)).map(key).sort(),
    verifierSpec: inp.verifierSpec ?? null })
  if (isObj(inp.cache) &&
      inp.cache.closureIdentity !== closureIdentity) {
    fail('closure_cache_invalidated') }

  let classification = 'verified'
  for (const cls of PRIORITY) {
    if (reasons.some(r => CLASS_OF[r] === cls)) {
      classification = cls; break }
  }
  const errors = []
  if (!isObj(verdict)) errors.push('verdict_missing')
  else {
    if (verdict.classification !== classification) {
      errors.push('classification_mismatch') }
    if (verdict.closureIdentity !== closureIdentity) {
      errors.push('closure_identity_mismatch') }
    if (canon(verdict.reasons ?? []) !==
        canon([...reasons].sort())) {
      errors.push('reasons_mismatch') }
    if (canon(verdict.missingMembers ?? []) !== canon(missing) ||
        canon(verdict.unexpectedMembers ?? []) !==
          canon(unexpected) ||
        canon(verdict.duplicateMembers ?? []) !== canon(dup)) {
      errors.push('coverage_mismatch') }
    if (!isObj(verdict.authority) ||
        Object.values(verdict.authority).some(v => v !== false)) {
      errors.push('authority_not_all_false') }
  }
  return { ok: errors.length === 0, errors, classification,
    reasons: [...reasons].sort(), closureIdentity,
    authority: { recoveryAuthorized: false,
      repairAuthorized: false, reauthorizationAuthorized: false,
      trustUpgraded: false, capabilityRestored: false,
      hostAttested: false, authorizes: false } }
}
