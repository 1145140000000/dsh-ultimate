// Round 23 (GPT backend review): packet-to-render continuity.
// The authorized candidate references in the production packet must be
// exactly what binding, timeline assembly, and rendering consume: no
// substitution, no silent fallback, no candidate reconstruction.
// Authorization authority stays Round 22 assertPacketCandidateSelectable;
// this module adds identity (domain-separated digests incl. verified
// content identity), an all-or-nothing binding ceremony, execution-
// boundary enforcement, and evidence-graded render verification.
// Renderer self-report is DECLARED_ONLY, never verified. Pure
// deterministic: no fs, no egress, time is an input.
import { createHash } from 'node:crypto'
import { assertPacketCandidateSelectable } from './director-anchor-consumption.js'

const SHA256_RE = /^(sha256:)?[0-9a-f]{64}$/i
const isObj = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const str = (v, max = 256) => typeof v === 'string' ? v.trim().slice(0, max) : ''
function normHash(v) {
  const s = str(v, 80).toLowerCase()
  return SHA256_RE.test(s) ? s.replace(/^sha256:/, '') : ''
}
// Canonical numbers: fixed 6dp so float representation noise cannot
// change identity, while real trim drift still does (GPT P1-03).
const canonNum = v => Number.isFinite(Number(v)) ? Number(Number(v).toFixed(6)) : null

function canonical(value) {
  if (value === null || value === undefined) return null
  if (Array.isArray(value)) return value.map(canonical)
  if (isObj(value)) {
    const out = {}
    for (const k of Object.keys(value).sort()) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue
      if (value[k] === undefined) continue
      out[k] = canonical(value[k])
    }
    return out
  }
  if (typeof value === 'number') return canonNum(value)
  return value
}
function domainHash(domain, value) {
  return createHash('sha256').update(`${domain}\n${JSON.stringify(canonical(value))}`).digest('hex')
}

function candidateRef(c = {}) {
  return {
    assetId: str(c.assetId, 128),
    assetClass: str(c.assetClass, 64) || 'unclassified',
    plateDigest: normHash(c.plateDigest) || null,
    contentBinding: str(c.contentBinding, 64) || null,
    // Immutable content identity, not just the caller asset id (GPT B).
    contentDigest: normHash(c.contentDigest) || null,
    uri: str(c.uri, 2048) || null,
    license: str(c.license, 500) || null,
  }
}

export function computePacketDigest(packet = {}) {
  const cards = Array.isArray(packet.shotCards) ? packet.shotCards : []
  return domainHash('DSH-PACKET-V1', {
    schemaVersion: packet.schemaVersion ?? null,
    planTitle: str(packet.planTitle, 256),
    rendererContract: isObj(packet.rendererContract) ? packet.rendererContract : null,
    gateMode: str(packet.gateMode, 32) || 'legacy-uncovered',
    shots: cards.map(card => ({
      shotId: str(card.id, 128),
      // Candidate order is presentation, not semantics: sort for a
      // stable digest (GPT P1-04). Shot order stays semantic.
      candidates: (Array.isArray(card.assetCandidates) ? card.assetCandidates : [])
        .map(candidateRef).sort((a, b) => a.assetId.localeCompare(b.assetId)),
      excluded: (Array.isArray(card.excludedCandidates) ? card.excludedCandidates : [])
        .map(c => ({ assetId: str(c.assetId, 128), assetClass: str(c.assetClass, 64) || 'unclassified' }))
        .sort((a, b) => a.assetId.localeCompare(b.assetId)),
    })),
  })
}

function bindingEntry(shotId, sel, candidate) {
  return {
    shotId,
    assetId: str(sel.assetId, 128),
    assetClass: candidate.assetClass,
    plateDigest: candidate.plateDigest,
    contentDigest: candidate.contentDigest,
    sourceInSec: canonNum(sel.sourceInSec ?? 0),
    sourceOutSec: canonNum(sel.sourceOutSec),
    playbackRate: canonNum(sel.playbackRate ?? 1),
  }
}
export function computeBindingDigest(packetDigest, bindings) {
  return domainHash('DSH-BINDING-V1', { packetDigest, bindings })
}

// All-or-nothing binding ceremony. Any violation rejects the whole
// ceremony; there is no partial binding and no fallback candidate.
export function bindPacketSelections(packet, selections = [], { anchorGate = null, assetsById = {}, now = null } = {}) {
  const violations = []
  const cards = Array.isArray(packet?.shotCards) ? packet.shotCards : []
  if (!cards.length) violations.push({ code: 'packet_has_no_shot_cards' })
  const packetDigest = computePacketDigest(packet ?? {})
  if (!packet?.packetDigest) violations.push({ code: 'packet_digest_missing' })
  else if (packet.packetDigest !== packetDigest) violations.push({ code: 'packet_digest_mismatch' })
  const gated = packet?.gateMode === 'gate'
  const byShot = new Map()
  for (const sel of Array.isArray(selections) ? selections : []) {
    const shotId = str(sel?.shotId, 128)
    if (!shotId || !cards.some(c => c.id === shotId)) { violations.push({ code: 'unknown_shot', shotId }); continue }
    if (byShot.has(shotId)) { violations.push({ code: 'duplicate_shot_binding', shotId }); continue }
    byShot.set(shotId, sel)
  }
  for (const card of cards) {
    if (!byShot.has(card.id)) violations.push({ code: 'missing_shot_binding', shotId: card.id })
  }
  const bindings = []
  for (const card of cards) {
    const sel = byShot.get(card.id)
    if (!sel) continue
    const assetId = str(sel.assetId, 128)
    const check = assertPacketCandidateSelectable(packet, card.id, assetId, anchorGate, assetsById)
    if (!check.ok) { violations.push({ code: 'candidate_not_selectable', shotId: card.id, assetId, reasons: check.reasons }); continue }
    const candidate = candidateRef((card.assetCandidates ?? []).find(c => c.assetId === assetId))
    if (gated && !candidate.contentDigest) {
      violations.push({ code: 'content_digest_required_for_gated_binding', shotId: card.id, assetId }); continue
    }
    const asset = assetsById[assetId]
    const actualDigest = normHash(asset?.contentVerification?.verifiedDigest) || normHash(asset?.contentHash)
    if (candidate.contentDigest && actualDigest && actualDigest !== candidate.contentDigest) {
      violations.push({ code: 'content_digest_mismatch_same_asset_id', shotId: card.id, assetId }); continue
    }
    const entry = bindingEntry(card.id, sel, candidate)
    if (entry.sourceInSec === null || entry.sourceInSec < 0 || entry.sourceOutSec === null
      || entry.sourceOutSec <= entry.sourceInSec || entry.playbackRate === null
      || entry.playbackRate < 0.25 || entry.playbackRate > 4) {
      violations.push({ code: 'invalid_binding_interval_or_rate', shotId: card.id, assetId }); continue
    }
    bindings.push(entry)
  }
  if (violations.length) return { ok: false, bindingRecord: null, violations }
  const bindingRecord = {
    schemaVersion: 1,
    packetDigest,
    gateMode: packet.gateMode,
    bindings,
    bindingDigest: computeBindingDigest(packetDigest, bindings),
    boundAt: now,
    // Historical evidence only; never continuing authorization (GPT 5.4).
    authorizationSnapshot: { gateMode: packet.gateMode, checkedAt: now },
  }
  return { ok: true, bindingRecord, violations: [] }
}

export function verifyBindingRecord(packet, bindingRecord) {
  const violations = []
  if (!isObj(bindingRecord)) return { ok: false, violations: [{ code: 'binding_record_missing' }] }
  const packetDigest = computePacketDigest(packet ?? {})
  if (packet?.packetDigest !== packetDigest) violations.push({ code: 'packet_digest_mismatch' })
  if (bindingRecord.packetDigest !== packetDigest) violations.push({ code: 'binding_packet_digest_mismatch' })
  const cards = Array.isArray(packet?.shotCards) ? packet.shotCards : []
  const bindings = Array.isArray(bindingRecord.bindings) ? bindingRecord.bindings : []
  if (bindings.length !== cards.length) violations.push({ code: 'binding_shot_count_mismatch' })
  bindings.forEach((b, i) => {
    if (b.shotId !== cards[i]?.id) violations.push({ code: 'binding_shot_order_mismatch', shotId: b.shotId })
    const cand = (cards[i]?.assetCandidates ?? []).find(c => c.assetId === b.assetId)
    if (!cand) violations.push({ code: 'bound_asset_not_in_authorized_candidates', shotId: b.shotId, assetId: b.assetId })
    else if (normHash(cand.contentDigest) !== (normHash(b.contentDigest) || '') && cand.contentDigest) {
      violations.push({ code: 'bound_content_digest_mismatch', shotId: b.shotId, assetId: b.assetId })
    }
  })
  if (bindingRecord.bindingDigest !== computeBindingDigest(packetDigest, bindings)) {
    violations.push({ code: 'binding_digest_mismatch' })
  }
  return { ok: violations.length === 0, violations }
}

// Execution-boundary gate (GPT A): gated production without valid
// packet-bound continuity is hard-rejected; legacy stays explicitly
// unverified and can never claim verified production.
export function assertContinuityForExecution({ packet = null, bindingRecord = null, assetBindings = null, anchorGate = null, assetsById = {}, gatedProduction = false } = {}) {
  const gated = packet?.gateMode === 'gate' || gatedProduction
  if (gated && !packet) {
    return { ok: false, continuity: 'rejected', violations: [{ code: 'gated_production_requires_packet_continuity' }] }
  }
  if (!packet && !bindingRecord) return { ok: true, continuity: 'unverified-legacy', violations: [] }
  if (gated && !bindingRecord) {
    return { ok: false, continuity: 'rejected', violations: [{ code: 'gated_production_requires_packet_continuity' }] }
  }
  if (!bindingRecord) return { ok: true, continuity: 'unverified-legacy', violations: [] }
  const verified = verifyBindingRecord(packet, bindingRecord)
  const violations = [...verified.violations]
  // Revalidate authorization with current evidence: revocation after
  // binding rejects execution (GPT P0-07), snapshot is not permission.
  for (const b of bindingRecord.bindings ?? []) {
    const check = assertPacketCandidateSelectable(packet, b.shotId, b.assetId, anchorGate, assetsById)
    if (!check.ok) violations.push({ code: 'authorization_revalidation_failed', shotId: b.shotId, assetId: b.assetId, reasons: check.reasons })
  }
  if (assetBindings) {
    for (const b of bindingRecord.bindings ?? []) {
      const given = assetBindings[b.shotId]
      if (!given || given.assetId !== b.assetId
        || canonNum(given.sourceInSec ?? 0) !== b.sourceInSec
        || canonNum(given.sourceOutSec) !== b.sourceOutSec
        || canonNum(given.playbackRate ?? 1) !== b.playbackRate) {
        violations.push({ code: 'asset_bindings_diverge_from_binding_record', shotId: b.shotId })
      }
    }
    for (const shotId of Object.keys(assetBindings)) {
      if (!(bindingRecord.bindings ?? []).some(b => b.shotId === shotId)) {
        violations.push({ code: 'asset_bindings_unknown_shot', shotId })
      }
    }
  }
  return violations.length
    ? { ok: false, continuity: 'rejected', violations }
    : { ok: true, continuity: 'packet-bound', violations: [] }
}

export function continuityCacheKey({ packetDigest, bindingDigest, rendererContractVersion = null, renderParams = null, sourceDigests = [] } = {}) {
  return domainHash('DSH-CONTINUITY-CACHE-V1', {
    packetDigest: normHash(packetDigest) || null,
    bindingDigest: normHash(bindingDigest) || null,
    rendererContractVersion: str(rendererContractVersion, 64) || null,
    renderParams: isObj(renderParams) ? renderParams : null,
    sourceDigests: [...sourceDigests].map(normHash).filter(Boolean).sort(),
  })
}

// Cache reuse across bindings is rejected; a hit must also revalidate
// authorization and cached artifact integrity (GPT P0-08, 5.5).
export function assertCacheReuse({ cachedKey, currentKey, authorizationRevalidated = false, artifactDigestOk = false } = {}) {
  const violations = []
  if (!cachedKey || cachedKey !== currentKey) violations.push({ code: 'cache_key_mismatch_cross_binding' })
  if (!authorizationRevalidated) violations.push({ code: 'cache_reuse_requires_authorization_revalidation' })
  if (!artifactDigestOk) violations.push({ code: 'cache_artifact_integrity_unverified' })
  return { ok: violations.length === 0, violations }
}

const INDEPENDENT_SOURCE_METHODS = new Set(['staged-input-sha256', 'sha256-actual-bytes', 'verified-fd-sha256'])

// Evidence-graded render verification (GPT D). Decisive test: renderer
// consumes asset B while reporting asset A -> consumed digest differs
// from the bound content digest -> continuity_failed, never verified.
export function verifyPacketRenderContinuity({ packet = null, bindingRecord = null, renderedShots = [], outputDigest = null } = {}) {
  const base = verifyBindingRecord(packet, bindingRecord)
  if (!base.ok) {
    return { status: 'continuity_failed', continuityStatus: 'invalid', perShot: [], violations: base.violations, provenance: null }
  }
  const rendered = new Map((Array.isArray(renderedShots) ? renderedShots : []).map(r => [str(r?.shotId, 128), r]))
  const perShot = []
  const violations = []
  for (const b of bindingRecord.bindings) {
    const r = rendered.get(b.shotId)
    if (!r) { perShot.push({ shotId: b.shotId, assetId: b.assetId, evidence: 'not_evaluated' }); continue }
    const src = isObj(r.sourceEvidence) ? r.sourceEvidence : {}
    const consumedDigest = normHash(src.consumedDigest) || normHash(src.contentDigest)
    const independent = INDEPENDENT_SOURCE_METHODS.has(str(src.method, 64)) && Boolean(str(src.verifierId, 128))
    if (consumedDigest && b.contentDigest && consumedDigest !== b.contentDigest) {
      violations.push({ code: 'consumed_content_substitution', shotId: b.shotId, assetId: b.assetId })
      perShot.push({ shotId: b.shotId, assetId: b.assetId, evidence: 'continuity_failed' })
      continue
    }
    // Realization adjustments: explicit, bounded, never expanding the
    // authorized interval, never silent (GPT C).
    const real = isObj(r.realization) ? r.realization : null
    if (real) {
      const rIn = canonNum(real.sourceInSec ?? b.sourceInSec)
      const rOut = canonNum(real.sourceOutSec ?? b.sourceOutSec)
      const rRate = canonNum(real.playbackRate ?? b.playbackRate)
      const drift = rIn !== b.sourceInSec || rOut !== b.sourceOutSec || rRate !== b.playbackRate
      if (rIn < b.sourceInSec || rOut > b.sourceOutSec) {
        violations.push({ code: 'realization_expands_authorized_interval', shotId: b.shotId })
        perShot.push({ shotId: b.shotId, assetId: b.assetId, evidence: 'continuity_failed' })
        continue
      }
      if (drift && !(Array.isArray(real.adjustments) && real.adjustments.length
        && real.adjustments.every(a => str(a?.adjustmentId, 128) && str(a?.reason, 256)))) {
        violations.push({ code: 'silent_realization_adjustment', shotId: b.shotId })
        perShot.push({ shotId: b.shotId, assetId: b.assetId, evidence: 'continuity_failed' })
        continue
      }
    }
    if (!independent || !consumedDigest) {
      perShot.push({ shotId: b.shotId, assetId: b.assetId, evidence: 'declared_only' })
      continue
    }
    const out = isObj(r.outputEvidence) ? r.outputEvidence : {}
    const hasOutput = Boolean(str(out.outputRef, 512) && normHash(out.outputDigest) && str(out.segmentRef, 256))
    perShot.push({ shotId: b.shotId, assetId: b.assetId, evidence: hasOutput ? 'artifact_verified' : 'source_verified' })
  }
  let status
  if (violations.length) status = 'continuity_failed'
  else if (perShot.some(s => s.evidence === 'not_evaluated')) status = 'not_evaluated'
  else if (perShot.every(s => s.evidence === 'artifact_verified')) status = 'verified'
  else if (perShot.every(s => ['artifact_verified', 'source_verified'].includes(s.evidence))) status = 'source_verified'
  else status = 'declared_only'
  const realizationDigest = domainHash('DSH-REALIZATION-V1', { bindingDigest: bindingRecord.bindingDigest, perShot })
  const provenance = {
    packetDigest: bindingRecord.packetDigest,
    bindingDigest: bindingRecord.bindingDigest,
    realizationDigest,
    outputDigest: normHash(outputDigest) || null,
    continuityStatus: status,
    manifestDigest: domainHash('DSH-PROVENANCE-V1', {
      packetDigest: bindingRecord.packetDigest, bindingDigest: bindingRecord.bindingDigest,
      realizationDigest, outputDigest: normHash(outputDigest) || null, continuityStatus: status,
    }),
    // A declared-only production must never be represented as verified.
    claimsVerifiedProduction: status === 'verified',
  }
  return { status, continuityStatus: status, perShot, violations, provenance }
}

// Partial render + revocation (GPT E): completed segments are retained
// as intermediate artifacts; final commit is blocked until fresh
// authorization revalidates every bound shot.
export function evaluateResumeCommit({ packet = null, bindingRecord = null, completedShotIds = [], anchorGate = null, assetsById = {} } = {}) {
  const gate = assertContinuityForExecution({ packet, bindingRecord, anchorGate, assetsById })
  const total = bindingRecord?.bindings?.length ?? 0
  const completed = [...new Set(completedShotIds)].filter(id => bindingRecord?.bindings?.some(b => b.shotId === id))
  if (!gate.ok) {
    return {
      state: 'STALE', commitAllowed: false, retainIntermediateArtifacts: completed.length > 0,
      completedShots: completed, totalShots: total, violations: gate.violations,
      note: 'revoked or invalid authorization blocks final commit; completed segments are audit artifacts only',
    }
  }
  if (completed.length < total) {
    return { state: 'PARTIAL', commitAllowed: false, retainIntermediateArtifacts: true, completedShots: completed, totalShots: total, violations: [] }
  }
  return { state: 'COMMITTED', commitAllowed: true, retainIntermediateArtifacts: false, completedShots: completed, totalShots: total, violations: [] }
}
