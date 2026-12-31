// Round 67 independent verifier (RB-67-02): imports no
// production logic (not even lib/aggregation-consumption.js).
// Raw source/projection/consumer inputs are re-derived with
// this file's own canonicalization, identity, boundary, cache
// and claim-strength logic; producer declarations and the
// production result are never trusted. A summary that launders
// a verified_with_limits / incomplete / non_independent source
// into a stronger claim is rejected here independently.
import { createHash } from 'node:crypto'

const VERDICTS = ['verified', 'verified_with_limits', 'incomplete',
  'unverifiable', 'inconsistent', 'incompatible',
  'non_independent', 'invalid', 'no_consensus', 'not_applicable']
const PRECEDENCE = ['invalid', 'inconsistent', 'incompatible',
  'non_independent', 'no_consensus', 'unverifiable', 'incomplete',
  'not_applicable', 'verified_with_limits', 'verified']
const KEYS = ['declared', 'eligible', 'received', 'missing',
  'excluded', 'unverifiable']
const obj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const str = v => typeof v === 'string' && v.length > 0
const list = v => Array.isArray(v) ? v : []
const strings = v => list(v).filter(str)
const uniqSorted = v => [...new Set(v)].sort()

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
  seen.delete(v); return out
}
const digest = (domain, v) => createHash('sha256')
  .update('DSH-AGGREGATION-CONSUMPTION-V1:' + domain + '\0' +
    canon(v)).digest('hex')
const countsOf = c => obj(c) ? Object.fromEntries(KEYS.map(k =>
  [k, Number.isInteger(c[k]) && c[k] >= 0 ? c[k] : null])) : null
const dropped = (src, proj) => {
  const p = new Map()
  for (const x of strings(proj)) p.set(x, (p.get(x) ?? 0) + 1)
  const s = new Map()
  for (const x of strings(src)) s.set(x, (s.get(x) ?? 0) + 1)
  return [...s].some(([k, n]) => (p.get(k) ?? 0) < n) }

export function verifyAggregationConsumption(input, result) {
  const mismatches = []
  const bad = (code, detail) => mismatches.push({ code, detail })
  if (!obj(input) || !obj(result)) {
    bad('malformed', 'input/result not object')
    return finish(mismatches)
  }
  if (result.schemaVersion !== 'dsh-aggregation-consumption/1')
    bad('schema_version', result.schemaVersion ?? null)
  if (!VERDICTS.includes(result.verdict))
    bad('verdict_vocabulary', result.verdict ?? null)
  const auth = obj(result.authority) ? result.authority : {}
  if (Object.values(auth).some(v => v !== false) ||
      Object.keys(auth).length === 0)
    bad('authority_not_all_false', 'authority')
  if (result.decision !== null && result.decision !== undefined)
    bad('decision_not_null', 'decision')

  const src = obj(input.source) ? input.source : {}
  const proj = obj(input.projection) ? input.projection : {}
  const consumer = obj(input.consumer) ? input.consumer : {}
  const { contentIdentity: claimed, ...core } = src
  const sourceContentIdentity = digest('source', core)
  if (result.sourceContentIdentity !== sourceContentIdentity)
    bad('source_content_identity_mismatch', 'source')

  const sc = countsOf(src.counts); const pc = countsOf(proj.counts)
  for (const k of KEYS)
    if (result.counts?.[k] !== sc?.[k])
      bad('count_mismatch', k)
  if (sc && KEYS.every(k => sc[k] !== null) &&
      sc.eligible !== sc.received + sc.missing + sc.excluded +
        sc.unverifiable)
    bad('accounting_identity', 'eligible partition')

  const si = obj(src.independence) ? src.independence : {}
  const consumerContextIdentity = digest('consumer-context', {
    id: consumer.id ?? null, scope: consumer.scope ?? null,
    purpose: consumer.purpose ?? null,
    generation: consumer.generation ?? null,
    temporalRef: consumer.temporalRef ?? null })
  if (result.consumerContextIdentity !== consumerContextIdentity)
    bad('consumer_context_identity_mismatch', 'consumer')
  const boundaryIdentity = digest('boundary', {
    population: src.populationId ?? null, counts: sc,
    dependencyRoots: uniqSorted(strings(si.dependencyRoots)),
    independence: si.established ?? null,
    method: src.method ?? null,
    nested: src.nestedProvenanceId ?? null,
    scope: src.scope ?? null, purpose: src.purpose ?? null,
    restrictions: uniqSorted(strings(src.restrictions)),
    generation: src.generation ?? null,
    temporalRef: src.temporalRef ?? null,
    consumerContext: consumerContextIdentity,
    sourceVerdict: VERDICTS.includes(src.verdict)
      ? src.verdict : null })
  if (result.boundaryIdentity !== boundaryIdentity)
    bad('boundary_identity_mismatch', 'boundary')
  const cacheIdentity = digest('cache', {
    source: sourceContentIdentity, boundary: boundaryIdentity,
    population: src.populationId ?? null,
    generation: src.generation ?? null,
    temporalRef: src.temporalRef ?? null,
    consumerContext: consumerContextIdentity,
    contract: proj.contractId ?? null,
    schema: 'dsh-aggregation-consumption/1' })
  if (result.cacheIdentity !== cacheIdentity)
    bad('cache_identity_mismatch', 'cache')
  const consumptionIdentity = digest('consumption', {
    source: sourceContentIdentity, boundary: boundaryIdentity,
    cache: cacheIdentity, projectionType: proj.type ?? null,
    contract: proj.contractId ?? null,
    retained: uniqSorted(strings(proj.retainedFields)),
    omitted: uniqSorted(strings(proj.omittedFields)),
    narrowed: uniqSorted(strings(proj.narrowedFields)) })
  if (result.consumptionIdentity !== consumptionIdentity)
    bad('consumption_identity_mismatch', 'consumption')

  // Independent violation scan: a positive result verdict must
  // not coexist with any raw boundary/claim violation, even if
  // the result's own findings were whitewashed away.
  const violations = []
  const srcVerdict = VERDICTS.includes(src.verdict) ? src.verdict : null
  if (!srcVerdict) violations.push('unverifiable')
  else if (!['verified', 'verified_with_limits'].includes(srcVerdict))
    violations.push(srcVerdict)
  if (str(proj.verdict) && proj.verdict !== srcVerdict &&
      !(srcVerdict === 'verified' &&
        proj.verdict === 'verified_with_limits'))
    violations.push('inconsistent')
  if (proj.booleanVerified === true &&
      srcVerdict === 'verified_with_limits')
    violations.push('inconsistent')
  if (proj.confidenceAsTruth === true) violations.push('inconsistent')
  if (dropped(src.restrictions, proj.restrictions) ||
      dropped(src.dissent, proj.dissent))
    violations.push('inconsistent')
  const subset = obj(proj.subset) && proj.subset.explicit === true &&
    proj.subset.originalDenominatorPreserved === true
  if (sc && pc && !subset)
    for (const k of KEYS) if (pc[k] !== sc[k])
      violations.push((k === 'eligible' || k === 'missing') &&
        pc[k] < sc[k] ? 'invalid' : k === 'declared' && pc[k] < sc[k]
        ? 'incompatible' : 'inconsistent')
  if (sc?.eligible === 0 &&
      (proj.consensusClaim === true || proj.verdict === 'verified'))
    violations.push('invalid')
  const pi = obj(proj.independence) ? proj.independence : null
  if (pi?.established === true && si.established !== true)
    violations.push('non_independent')
  if (str(proj.method) && str(src.method) && proj.method !== src.method)
    violations.push('inconsistent')
  if (src.historical === true &&
      (proj.claimsCurrent === true ||
        proj.historicalLabel !== 'historical'))
    violations.push('incompatible')
  if (str(proj.generation) && str(src.generation) &&
      proj.generation !== src.generation &&
      proj.crossGenerationComparison !== true)
    violations.push('incompatible')
  if (str(consumer.purpose) && str(src.purpose) &&
      consumer.purpose !== src.purpose)
    violations.push('incompatible')
  if (str(consumer.scope) && str(src.scope) &&
      consumer.scope !== src.scope &&
      proj.scopeRelation !== 'narrowed')
    violations.push('incompatible')
  if (obj(proj.counterfactual) &&
      (proj.counterfactual.replacesOriginal === true ||
        proj.counterfactual.inheritsOriginalVerdict === true ||
        proj.counterfactual.originalAggregateId !== src.aggregateId))
    violations.push('inconsistent')
  if (obj(proj.cache) && proj.cache.reuseClaimed === true) {
    const dims = new Set(strings(proj.cache.dimensions))
    if (['source', 'boundary', 'population', 'generation',
        'temporal', 'consumerContext', 'contract', 'schema']
        .some(d => !dims.has(d)))
      violations.push('incompatible')
    if (str(proj.cache.key) && proj.cache.key !== cacheIdentity)
      violations.push('incompatible')
  }
  const srcClaimIds = new Set(list(src.claims)
    .filter(c => obj(c) && str(c.id)).map(c => c.id))
  for (const c of [...list(proj.claims), ...list(proj.summaryClaims)])
    if (obj(c) && str(c.id) && !srcClaimIds.has(c.id))
      violations.push('inconsistent')
  if ([input, proj].some(o => obj(o?.authority) &&
      Object.values(o.authority).some(v => v === true)))
    violations.push('invalid')
  if (str(claimed) && claimed !== sourceContentIdentity)
    violations.push('invalid')
  if (str(proj.sourceContentIdentity) &&
      proj.sourceContentIdentity !== sourceContentIdentity)
    violations.push('invalid')

  const classes = uniqSorted(list(result.findings)
    .map(f => f?.verdict).filter(v => VERDICTS.includes(v)))
  if (canon(classes) !== canon(uniqSorted(
      list(result.classifications).filter(v => VERDICTS.includes(v)))))
    bad('classifications_mismatch', classes.join(','))
  const expected = PRECEDENCE.find(v => classes.includes(v)) ??
    (list(result.limits).length ? 'verified_with_limits' : 'verified')
  if (result.verdict !== expected)
    bad('verdict_precedence_mismatch',
      result.verdict + '!=' + expected)
  const worst = PRECEDENCE.find(v => violations.includes(v))
  if (worst && ['verified', 'verified_with_limits']
      .includes(result.verdict))
    bad('positive_verdict_despite_raw_violation', worst)
  if (worst && PRECEDENCE.indexOf(result.verdict) >
      PRECEDENCE.indexOf(worst) &&
      result.verdict !== 'verified_with_limits')
    bad('verdict_weaker_than_raw_violation',
      result.verdict + ' vs ' + worst)
  if (result.sourceVerdict !== srcVerdict)
    bad('source_verdict_mismatch', String(srcVerdict))
  return finish(mismatches,
    { sourceContentIdentity, boundaryIdentity, cacheIdentity })
}
function finish(mismatches, extra = {}) {
  return { verified: mismatches.length === 0, mismatches, ...extra,
    authority: { recoveryAuthorized: false, repairAuthorized: false,
      reauthorizationAuthorized: false, trustUpgraded: false,
      capabilityRestored: false, hostAttested: false,
      authorizes: false } }
}
