// Round 69 independent verifier: zero production imports. Raw
// re-derivation of source identities, membership, dependency
// closure, restriction propagation, population/context/
// generation/temporal checks, composition identity, finding
// codes and verdict precedence from the input alone; report
// embellishment or digest tampering is rejected.
import { createHash } from 'node:crypto'

const VERSION = 'dsh-cross-chain-consumption/1'
const PRECEDENCE = ['invalid', 'inconsistent', 'incompatible',
  'non_independent', 'no_consensus', 'unverifiable', 'incomplete',
  'not_applicable', 'verified_with_limits', 'verified']
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 &&
  v.length <= 100000
const arr = v => Array.isArray(v) && v.length <= 10000 ? v : null
const strs = v => (arr(v) ?? []).filter(isStr)

function canon(v, depth = 0, seen = new Set()) {
  if (depth > 32) return '"__too_deep__"'
  if (v === null || typeof v !== 'object') {
    if (typeof v === 'number' && !Number.isFinite(v))
      return '"__nonfinite__"'
    if (Object.is(v, -0)) return '0'
    return JSON.stringify(v) ?? 'null'
  }
  if (seen.has(v)) return '"__cycle__"'
  seen.add(v)
  const out = Array.isArray(v)
    ? '[' + v.map(x => canon(x, depth + 1, seen)).join(',') + ']'
    : '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
      .map(k => JSON.stringify(k.normalize('NFC')) + ':' +
        canon(v[k], depth + 1, seen)).join(',') + '}'
  seen.delete(v)
  return out
}
const digest = (domain, v) => createHash('sha256')
  .update('DSH-CROSS-CHAIN-V1:' + domain + '\0' + canon(v))
  .digest('hex')
const record = s => ({
  generation: s.generation ?? null,
  populationId: s.populationId ?? null,
  populationDefinition: s.populationDefinition ?? null,
  consumerContextId: s.consumerContextId ?? null,
  consumerContextDefinition: s.consumerContextDefinition ?? null,
  scope: s.scope ?? null, purpose: s.purpose ?? null,
  temporalRef: s.temporalRef ?? null,
  historical: s.historical === true,
  claims: (arr(s.claims) ?? []).map(c => isObj(c) ? {
    id: c.id ?? null, predicate: c.predicate ?? null,
    strength: c.strength ?? null,
    conditional: c.conditional === true,
    restrictions: strs(c.restrictions).sort() } : null),
  restrictions: strs(s.restrictions).sort(),
  qualifications: strs(s.qualifications).sort(),
  dissent: strs(s.dissent).sort(),
  dependencyRoots: strs(s.dependencyRoots).sort(),
  upstreamDependencies: strs(s.upstreamDependencies).sort() })
const multi = v => { const m = new Map()
  for (const x of strs(v)) m.set(x, (m.get(x) ?? 0) + 1); return m }
const lost = (need, have) => { const h = multi(have)
  return [...need].filter(([k, n]) => (h.get(k) ?? 0) < n)
    .map(([k]) => k).sort() }

export function verifyCrossChainConsumption(input, result) {
  const mismatches = []
  const codes = []
  const verdicts = []
  const add = (code, verdict) => { codes.push(code); verdicts.push(verdict) }
  let identities = {}
  let compositionIdentity = null
  if (!isObj(input)) {
    add('malformed_input', 'invalid')
  } else {
    if (input.schemaVersion !== VERSION)
      add('schema_version_mismatch', 'invalid')
    if (isObj(input.authority) &&
        Object.values(input.authority).some(v => v === true))
      add('authority_claimed', 'invalid')
    const sources = arr(input.sources) ?? []
    const consumer = isObj(input.consumer) ? input.consumer : null
    if (!sources.length || !consumer)
      add('empty_composition', 'not_applicable')
    const byId = new Map()
    const owners = new Map()
    for (const s of sources) {
      if (!isObj(s) || !isStr(s.id)) {
        add('malformed_source', 'invalid'); continue }
      if (byId.has(s.id)) add('duplicate_source_id', 'invalid')
      byId.set(s.id, s)
      const identity = digest('source-chain', record(s))
      identities[s.id] = identity
      if (owners.has(identity) && owners.get(identity) !== s.id)
        add('duplicate_source_alias', 'inconsistent')
      owners.set(identity, s.id)
      if (isStr(s.declaredIdentity) && s.declaredIdentity !== identity)
        add('source_identity_mismatch', 'inconsistent')
      for (const c of arr(s.claims) ?? [])
        if (!isObj(c) || !isStr(c.id) || !isStr(c.predicate) ||
            typeof c.strength !== 'number')
          add('malformed_claim', 'invalid')
    }
    const visit = (id, stack) => {
      if (stack.has(id)) { add('dependency_cycle', 'invalid'); return }
      const s = byId.get(id); if (!s) return
      stack.add(id)
      for (const up of strs(s.upstreamDependencies)) {
        if (!byId.has(up)) add('dangling_dependency', 'inconsistent')
        else visit(up, stack)
      }
      stack.delete(id)
    }
    for (const id of byId.keys()) visit(id, new Set())
    if (consumer) {
      const declared = strs(consumer.declaredSources)
      const declaredSet = new Set(declared)
      if (declaredSet.size !== declared.length)
        add('duplicate_declared_source', 'inconsistent')
      for (const id of declared)
        if (!byId.has(id)) add('unknown_declared_source', 'inconsistent')
      if (consumer.orderSignificant === true &&
          Array.isArray(consumer.sourceOrder) &&
          canon(strs(consumer.sourceOrder)) !== canon(declared))
        add('source_order_mismatch', 'inconsistent')
      const used = new Set()
      const ceiling = new Map()
      for (const id of declaredSet)
        for (const c of arr(byId.get(id)?.claims) ?? [])
          if (isObj(c) && isStr(c.predicate) &&
              typeof c.strength === 'number')
            ceiling.set(c.predicate, Math.max(
              ceiling.get(c.predicate) ?? -Infinity, c.strength))
      for (const c of arr(consumer.claims) ?? []) {
        if (!isObj(c) || !isStr(c.predicate) ||
            typeof c.strength !== 'number') {
          add('malformed_claim', 'invalid'); continue }
        const deps = strs(c.dependsOn)
        if (!deps.length)
          add('dependency_closure_incomplete', 'incomplete')
        for (const ref of deps) {
          const [chainId, claimId] = ref.split(':')
          if (!declaredSet.has(chainId)) {
            add(byId.has(chainId) ? 'source_substitution'
              : 'undeclared_source_dependency', 'inconsistent')
            continue
          }
          used.add(chainId)
          const target = (arr(byId.get(chainId)?.claims) ?? [])
            .find(x => isObj(x) && x.id === claimId)
          if (!target) add('dangling_dependency', 'inconsistent')
          else if (target.predicate !== c.predicate)
            add('dependency_substitution', 'inconsistent')
          else if (target.conditional === true &&
              c.conditional !== true)
            add('conditional_to_unconditional', 'inconsistent')
        }
        if (!ceiling.has(c.predicate))
          add('claim_not_in_source_closure', 'inconsistent')
        else if (c.strength > ceiling.get(c.predicate))
          add('claim_amplification', 'inconsistent')
      }
      for (const id of declaredSet)
        if (byId.has(id) && !used.has(id) &&
            consumer.membershipExact !== false)
          add('membership_mismatch', 'inconsistent')
      const inherited = field => {
        const m = new Map()
        for (const id of declaredSet)
          for (const [k, n] of multi(byId.get(id)?.[field]))
            m.set(k, Math.max(m.get(k) ?? 0, n))
        return m
      }
      const lostR = lost(inherited('restrictions'),
        consumer.restrictions)
      if (lostR.length) {
        const asMeta = lostR.filter(x =>
          strs(consumer.metadataRestrictions).includes(x))
        add(asMeta.length === lostR.length
          ? 'limitation_as_metadata' : 'restriction_loss',
          'inconsistent')
      }
      if (lost(inherited('qualifications'),
          consumer.qualifications).length)
        add('qualification_weakening', 'inconsistent')
      if (lost(inherited('dissent'), consumer.dissent).length)
        add('dissent_suppression', 'inconsistent')
      for (const id of declaredSet)
        for (const c of arr(byId.get(id)?.claims) ?? [])
          if (isObj(c) && strs(c.restrictions).length &&
              lost(multi(c.restrictions), consumer.restrictions).length)
            add('restriction_detached', 'inconsistent')
      if (consumer.conflictResolution === 'permissive' &&
          inherited('restrictions').size > 1)
        add('conflicting_restrictions_permissive', 'incompatible')
      const distinct = field => new Set([...declaredSet]
        .map(id => byId.get(id)?.[field]).filter(isStr))
      const checkField = (field, code) => {
        const vals = distinct(field)
        if (vals.size > 1) add(code, 'incompatible')
        else if (vals.size === 1 && isStr(consumer[field]) &&
            !vals.has(consumer[field])) add(code, 'incompatible')
      }
      checkField('populationId', 'population_incompatible')
      checkField('populationDefinition',
        'population_definition_mismatch')
      checkField('consumerContextId', 'consumer_context_incompatible')
      checkField('consumerContextDefinition',
        'consumer_context_incompatible')
      checkField('generation', 'generation_mismatch')
      checkField('scope', 'scope_incompatible')
      checkField('purpose', 'purpose_incompatible')
      if (isStr(consumer.populationId) &&
          distinct('populationId').size === 1 &&
          !distinct('populationId').has(consumer.populationId))
        add('population_broadening', 'incompatible')
      const historical = [...declaredSet]
        .some(id => byId.get(id)?.historical === true)
      if (historical && consumer.claimsCurrent === true)
        add('historical_as_current', 'incompatible')
      if (historical && !strs(consumer.restrictions)
          .some(x => x.startsWith('temporal:')))
        add('temporal_restriction_loss', 'inconsistent')
      if (isStr(consumer.temporalRef) &&
          distinct('temporalRef').size === 1 &&
          !distinct('temporalRef').has(consumer.temporalRef))
        add(consumer.claimsCurrent === true ? 'temporal_refresh'
          : 'temporal_reinterpretation', 'incompatible')
      for (const id of declaredSet)
        for (const t of strs(byId.get(id)?.temporalDependencies))
          if (!strs(consumer.temporalDependencies).includes(t))
            add('temporal_dependency_loss', 'inconsistent')
      const roots = new Set()
      for (const id of declaredSet)
        for (const r of strs(byId.get(id)?.dependencyRoots)) roots.add(r)
      if (typeof consumer.claimedIndependentCount === 'number' &&
          consumer.claimedIndependentCount > roots.size)
        add('independence_fabrication', 'non_independent')
      if (consumer.consensusClaim === true &&
          (inherited('dissent').size ||
           inherited('restrictions').size ||
           roots.size < declaredSet.size))
        add('consensus_manufactured', 'no_consensus')
      if (consumer.decision !== undefined && consumer.decision !== null)
        add('consumer_decision_claimed', 'invalid')
      compositionIdentity = digest('composition', {
        declaredSources: declared.map(id => identities[id] ?? null),
        consumer: {
          generation: consumer.generation ?? null,
          populationId: consumer.populationId ?? null,
          populationDefinition: consumer.populationDefinition ?? null,
          consumerContextId: consumer.consumerContextId ?? null,
          temporalRef: consumer.temporalRef ?? null,
          claims: consumer.claims ?? [],
          restrictions: strs(consumer.restrictions).sort(),
          qualifications: strs(consumer.qualifications).sort(),
          dissent: strs(consumer.dissent).sort() } })
      if (isStr(consumer.declaredCompositionIdentity) &&
          consumer.declaredCompositionIdentity !== compositionIdentity)
        add('composition_identity_mismatch', 'inconsistent')
      const summary = isObj(consumer.producerSummary)
        ? consumer.producerSummary : null
      if (summary) {
        const recomputed = {
          sourceCount: declaredSet.size,
          chainCount: declaredSet.size,
          crossChainValid: !codes.length,
          inheritedRestrictions:
            [...inherited('restrictions').keys()].sort(),
          dependencyClosure: [...used].sort(),
          compositionIdentity }
        for (const [k, v] of Object.entries(recomputed))
          if (summary[k] !== undefined &&
              canon(summary[k]) !== canon(v))
            add('producer_summary_mismatch', 'inconsistent')
      }
    }
  }
  let verdict = 'verified'
  for (const v of PRECEDENCE)
    if (verdicts.includes(v)) { verdict = v; break }
  if (verdict === 'verified' && codes.length)
    verdict = 'verified_with_limits'
  if (!isObj(result)) mismatches.push('result_not_object')
  else {
    if (result.verdict !== verdict)
      mismatches.push('verdict:' + result.verdict + '!=' + verdict)
    const reported = (arr(result.findings) ?? []).map(f => f?.code).sort()
    if (JSON.stringify(reported) !== JSON.stringify([...codes].sort()))
      mismatches.push('finding_codes_mismatch')
    if (canon(result.sourceIdentities ?? null) !== canon(identities))
      mismatches.push('source_identities_mismatch')
    if (result.compositionIdentity !== compositionIdentity)
      mismatches.push('composition_identity_mismatch')
    if (result.decision !== null) mismatches.push('decision_not_null')
    if (!isObj(result.authority) ||
        Object.values(result.authority).some(v => v !== false))
      mismatches.push('authority_not_all_false')
  }
  return { verified: mismatches.length === 0, mismatches,
    expectedVerdict: verdict, expectedCodes: codes.sort() }
}
