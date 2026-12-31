// Round 53 independent verifier (RB-53-08): re-derives every
// preservation predicate from raw projection + raw status with
// its own canonicalization, digest and tables. Imports nothing
// from the production module; presentation-layer classifications
// and producer verdicts are never trusted.
import { createHash } from 'node:crypto'

const VERSION = 'dsh-downstream-preservation/1'
const ENTAILED = ['not_observed_within_boundary',
  'bounded_absence_under_contract', 'evidence_gap_disclosed']
const STRENGTH = { evidence_gap_disclosed: 0,
  not_observed_within_boundary: 1, bounded_absence_under_contract: 2 }
const REQUIRED = ['bounded_to_boundary', 'bounded_to_epoch',
  'qualification_state_disclosed', 'non_claims_attached',
  'dissent_state_disclosed', 'consumer_use_unverified',
  'authority_all_false']
const KINDS = ['dashboard', 'report', 'summary', 'gate_input', 'export']
const FIELDS = ['version', 'projectionId', 'kind', 'source',
  'interpretation', 'qualifiers', 'nonClaims', 'dissent',
  'temporalState', 'presentedAs', 'summaryClaims', 'lineage',
  'statusGeneration', 'decisionBoundary', 'authority',
  'projectionDigest']

function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
}
const sha = v => createHash('sha256').update(canon(v)).digest('hex')
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const isStr = v => typeof v === 'string' && v.length > 0 && v.length <= 512
const strArr = v => Array.isArray(v) && v.every(isStr)
const uniq = a => [...new Set(a)]

function projectionDigest(p) {
  const { projectionDigest, ...rest } = p
  const norm = { ...rest }
  for (const k of ['qualifiers', 'nonClaims', 'summaryClaims']) {
    if (strArr(rest[k])) norm[k] = uniq(rest[k]).sort()
  }
  return sha(norm)
}

// Returns { ok, reasons } — ok only if raw re-derivation finds
// semantics preserved AND, when a producer verdict is supplied,
// it matches the re-derived verdict exactly.
export function verifyProjection(input, producerVerdict) {
  const reasons = []
  const p = isObj(input) ? input.projection : null
  const status = isObj(input) ? input.currentStatus : null
  if (!isObj(p)) return { ok: false, reasons: ['projection_missing'] }
  for (const k of Object.keys(p)) {
    if (!FIELDS.includes(k)) reasons.push('unknown_field:' + k)
  }
  if (p.version !== VERSION) reasons.push('version_mismatch')
  if (!KINDS.includes(p.kind)) reasons.push('kind_unknown')
  const s = isObj(p.source) ? p.source : {}
  if (!isStr(s.claimId) || !isStr(s.envelopeDigest) ||
      !ENTAILED.includes(s.interpretation) ||
      !strArr(s.nonClaims) || s.nonClaims.length === 0 ||
      !strArr(s.dissent)) reasons.push('source_incomplete')
  if (!isStr(p.projectionDigest) ||
      p.projectionDigest !== projectionDigest(p)) {
    reasons.push('digest_mismatch')
  }
  if (!strArr(p.qualifiers) ||
      !REQUIRED.every(x => p.qualifiers.includes(x))) {
    reasons.push('qualifiers_dropped')
  }
  if (!ENTAILED.includes(p.interpretation) ||
      (s.interpretation in STRENGTH &&
        STRENGTH[p.interpretation] > STRENGTH[s.interpretation])) {
    reasons.push('interpretation_not_preserved')
  }
  if (strArr(s.nonClaims) && (!strArr(p.nonClaims) ||
      !s.nonClaims.every(n => p.nonClaims.includes(n)))) {
    reasons.push('non_claims_shrunk')
  }
  if (strArr(s.dissent) && (!strArr(p.dissent) ||
      !s.dissent.every(d => p.dissent.includes(d)))) {
    reasons.push('dissent_dropped')
  }
  if (!strArr(p.summaryClaims) || p.summaryClaims.some(c =>
      !ENTAILED.includes(c) || (s.interpretation in STRENGTH &&
        STRENGTH[c] > STRENGTH[s.interpretation]))) {
    reasons.push('summary_not_preserved')
  }
  const db = p.decisionBoundary
  if (!isObj(db) || db.evidenceOnly !== true ||
      db.permissionGranted !== false ||
      (p.kind === 'gate_input' && db.gateMayAuthorize === true)) {
    reasons.push('decision_boundary_breached')
  }
  if (!['current', 'historical'].includes(p.temporalState) ||
      p.presentedAs !== p.temporalState) {
    reasons.push('temporal_conflation')
  }
  const lin = p.lineage
  if (!Array.isArray(lin) || lin.length === 0) {
    reasons.push('lineage_missing')
  } else {
    let prev = s.envelopeDigest
    for (const step of lin) {
      if (!isObj(step) || step.inputDigest !== prev ||
          !isStr(step.outputDigest)) {
        reasons.push('lineage_broken'); break
      }
      prev = step.outputDigest
    }
    if (!reasons.includes('lineage_broken') &&
        prev !== p.projectionDigest && prev !== 'self') {
      reasons.push('lineage_unbound')
    }
  }
  if (!isObj(status)) reasons.push('status_missing')
  else {
    if (status.claimId !== s.claimId ||
        status.envelopeDigest !== s.envelopeDigest) {
      reasons.push('status_unbound')
    }
    if (!Number.isInteger(status.statusGeneration) ||
        status.statusGeneration < p.statusGeneration) {
      reasons.push('status_older_than_projection')
    }
    if (p.presentedAs === 'current' && status.state !== 'current') {
      reasons.push('source_invalidated')
    }
    if (status.stale === true || status.contradictory === true) {
      reasons.push('status_stale_or_contradictory')
    }
  }
  const forged = o => isObj(o) && isObj(o.authority) &&
    Object.values(o.authority).some(v => v === true)
  if (forged(p) || forged(status)) reasons.push('authority_forged')

  const ok = reasons.length === 0
  if (producerVerdict !== undefined) {
    if (!isObj(producerVerdict)) reasons.push('verdict_missing')
    else {
      const expected = ok ? 'semantics_preserved_bounded'
        : 'projection_rejected'
      if (producerVerdict.verdict !== expected) {
        reasons.push('verdict_mismatch')
      }
      if (producerVerdict.projectionDigest !== p.projectionDigest ||
          producerVerdict.envelopeDigest !== s.envelopeDigest) {
        reasons.push('verdict_binding_mismatch')
      }
      if (forged(producerVerdict)) reasons.push('verdict_authority_forged')
      const { verdictDigest, ...rest } = producerVerdict
      if (verdictDigest !== sha(rest)) reasons.push('verdict_digest_mismatch')
    }
  }
  return { ok: reasons.length === 0, reasons: uniq(reasons) }
}
