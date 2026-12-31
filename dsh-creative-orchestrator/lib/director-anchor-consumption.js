// Round 22 (GPT backend review): anchor gate at the consumption boundary.
// Blocked anchor candidates never enter selectable candidate collections;
// excludedCandidates is explainability/audit only and non-selectable by
// construction. Three-way classification: anchor-backed (mandatory
// authorization), verified non-anchor (provenance-backed), unclassified.
// Absence of anchor linkage never proves non-anchor status; historical
// linkage cannot be deleted into legacy. Without gate evidence the packet
// is explicitly legacy-uncovered (anchor-declaring assets still blocked).
// Pure deterministic: no fs, no egress, authorization time is an input.
import { authorizeStillReview, buildPlateRegistry, evaluateLicensedUsableAssetYield } from './anchor-plate-gate.js'

const SHA256_RE = /^(sha256:)?[0-9a-f]{64}$/i
function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v) }
function str(v, max = 200) { return typeof v === 'string' ? v.trim().slice(0, max) : '' }
function normHash(v) {
  const s = str(v, 80).toLowerCase()
  return SHA256_RE.test(s) ? s.replace(/^sha256:/, '') : ''
}

function hasHistoricalLinkage(asset) {
  if (asset.previouslyAnchorLinked === true || isObj(asset.historicalAnchorLinkage)) return true
  if (Array.isArray(asset.anchorHistory) && asset.anchorHistory.length) return true
  if (Array.isArray(asset.classificationHistory)
    && asset.classificationHistory.some((h) => isObj(h) && h.kind === 'anchor-linked')) return true
  return false
}

function verifiedNonAnchorEvidence(asset) {
  const c = isObj(asset.classification) && asset.classification.kind === 'non-anchor'
    ? asset.classification : null
  const e = c || (isObj(asset.nonAnchorEvidence) ? asset.nonAnchorEvidence : null)
  if (!e) return null
  const ok = str(e.discoveryOrigin) && str(e.classifiedBy) && str(e.classifiedAt)
    && e.neverAnchorLinked === true
  return ok ? e : 'insufficient'
}

export function classifyDirectorAsset(asset = {}, anchorGate = null) {
  const a = isObj(asset) ? asset : {}
  const assetId = str(a.id, 128)
  const gateMode = isObj(anchorGate)
  const linkage = isObj(a.anchor) ? a.anchor : null
  const declaresAnchor = linkage !== null || a.isAnchor === true
  const historical = hasHistoricalLinkage(a)
  const base = { assetId, selectable: false, plateDigest: null }
  if (a.isAnchor === false && (declaresAnchor || historical)) {
    return { ...base, assetClass: 'anchor-backed', outcome: 'blocked', reasons: ['contradictory_isAnchor_false_with_linkage'] }
  }
  if (historical && !linkage) {
    return { ...base, assetClass: 'anchor-backed', outcome: 'blocked', reasons: ['anchor_linkage_removed_not_downgraded'] }
  }
  if (declaresAnchor) {
    const plateId = str(linkage?.plateId, 64)
    const version = linkage?.version
    if (!plateId || !Number.isInteger(version) || version < 1) {
      return { ...base, assetClass: 'anchor-backed', outcome: 'blocked', reasons: ['malformed_anchor_linkage'] }
    }
    if (!gateMode) {
      return { ...base, assetClass: 'anchor-backed', outcome: 'blocked', plateId, version, reasons: ['missing_anchor_gate_evidence'] }
    }
    const intendedUse = str(anchorGate.intendedUse, 64) || 'asset'
    if (str(a.intendedUse, 64) && str(a.intendedUse, 64) !== intendedUse) {
      return { ...base, assetClass: 'anchor-backed', outcome: 'blocked', plateId, version, reasons: ['intended_use_mismatch'] }
    }
    const auth = authorizeStillReview({
      plates: anchorGate.plates ?? [],
      request: { plateId, version, intendedUse, now: anchorGate.now },
      reviewEvents: anchorGate.reviewEvents ?? [],
      consentEvents: anchorGate.consentEvents ?? [],
    })
    if (auth.outcome !== 'approved') {
      return { ...base, assetClass: 'anchor-backed', outcome: auth.outcome, plateId, version, plateDigest: auth.plateDigest ?? null, reasons: auth.reasons }
    }
    // Content binding: caller hash equality is a consistency assertion, not
    // byte verification. Trusted verification must be recorded separately.
    const registry = buildPlateRegistry(anchorGate.plates ?? [])
    const entry = registry.byKey[`${plateId}@${version}`]
    const contentHash = normHash(a.contentHash)
    if (!contentHash || !entry || contentHash !== entry.assetHash) {
      return { ...base, assetClass: 'anchor-backed', outcome: 'blocked', plateId, version, plateDigest: auth.plateDigest, reasons: ['content_hash_mismatch_or_missing'] }
    }
    const v = isObj(a.contentVerification) ? a.contentVerification : null
    const trusted = Boolean(v && v.method === 'sha256-actual-bytes'
      && normHash(v.verifiedDigest) === entry.assetHash && str(v.verifierId))
    return {
      ...base, assetClass: 'anchor-backed', outcome: 'approved', selectable: true,
      plateId, version, plateDigest: auth.plateDigest, reviewRecordId: auth.reviewRecordId,
      contentBinding: trusted ? 'trusted-verification-recorded' : 'caller-supplied-hash-consistency-only',
      reasons: [],
    }
  }
  const nonAnchor = verifiedNonAnchorEvidence(a)
  if (nonAnchor && nonAnchor !== 'insufficient') {
    return { ...base, assetClass: 'verified-non-anchor', outcome: 'eligible-legacy', selectable: true, reasons: [] }
  }
  if (!gateMode) {
    // Legacy packet: selectable for human review, explicitly uncovered.
    return { ...base, assetClass: 'unclassified', outcome: 'legacy-uncovered', selectable: true, reasons: ['no_anchor_gate_coverage'] }
  }
  return {
    ...base, assetClass: 'unclassified', outcome: 'blocked',
    reasons: [nonAnchor === 'insufficient' ? 'non_anchor_classification_provenance_insufficient' : 'unclassified_provenance'],
  }
}

export function evaluateDirectorAssetGate(assets = [], anchorGate = null) {
  const list = (Array.isArray(assets) ? assets : []).filter((a) => isObj(a) && str(a.id, 128))
  const gateMode = isObj(anchorGate)
  const perAsset = {}
  for (const a of list) perAsset[a.id] = classifyDirectorAsset(a, anchorGate)
  const vals = Object.values(perAsset)
  const anchorLinked = vals.filter((v) => v.assetClass === 'anchor-backed').length
  const authorizedAnchors = vals.filter((v) => v.assetClass === 'anchor-backed' && v.outcome === 'approved').length
  const verifiedNonAnchor = vals.filter((v) => v.assetClass === 'verified-non-anchor').length
  const unclassified = vals.filter((v) => v.assetClass === 'unclassified').length
  const anchorCoverage = {
    gateMode: gateMode ? 'gate' : 'legacy-uncovered',
    totalAssets: list.length, anchorLinked, authorizedAnchors,
    blockedAnchors: anchorLinked - authorizedAnchors,
    verifiedNonAnchor, unclassified,
    coverageRatio: list.length ? (authorizedAnchors + verifiedNonAnchor) / list.length : null,
    coverageDenominator: list.length,
    claim: 'gate-coverage-over-packet-input-population-not-quality-score',
  }
  // LUAY over the full packet input population, before match filtering.
  // stillReviewOutcome derives from the gate, never the caller flag.
  const discovery = gateMode && isObj(anchorGate.discovery) ? anchorGate.discovery : {}
  const candidates = list.map((a) => ({
    ...a,
    isAnchor: perAsset[a.id].assetClass === 'anchor-backed',
    stillReviewOutcome: perAsset[a.id].outcome === 'approved' ? 'approved' : 'blocked',
  }))
  const yieldResult = evaluateLicensedUsableAssetYield({
    candidates, discovery, intendedUse: str(anchorGate?.intendedUse, 64) || 'asset',
  })
  const rawCount = Number.isInteger(discovery.rawCandidateCount) ? discovery.rawCandidateCount : null
  const scopeComplete = Boolean(str(discovery.executionId, 128) && rawCount !== null
    && rawCount === list.length && Array.isArray(discovery.sourceIds) && discovery.sourceIds.length)
  const assetYield = {
    measurementVersion: 1, metric: 'LUAY',
    population: {
      discoveredCount: rawCount, registeredCount: list.length, packetInputCount: list.length,
      uniqueContentCount: yieldResult.uniqueDiscoveredAssets,
      duplicateCount: yieldResult.duplicateObservations,
    },
    scope: {
      discoveryId: str(discovery.executionId, 128) || null,
      sourceIds: yieldResult.discoveryScope.sourceIds,
      completeness: scopeComplete ? 'complete-registration-audit' : 'incomplete-packet-population-only',
    },
    citableAsDiscoveryYield: scopeComplete,
    ...yieldResult,
    limitations: scopeComplete ? [] : ['discovery population completeness not established; value measures packet input only'],
  }
  return { gateMode: anchorCoverage.gateMode, perAsset, anchorCoverage, assetYield }
}

// Downstream allowlist: selectable refs come only from shotCards
// assetCandidates; excluded copies are rejected; anchor authorization is
// revalidated with current evidence at selection/execution time (TOCTOU).
export function assertPacketCandidateSelectable(packet, shotId, assetId, anchorGate = null, assetsById = {}) {
  const card = (packet?.shotCards ?? []).find((c) => c.id === shotId)
  if (!card) return { ok: false, reasons: ['unknown_shot'] }
  const candidate = (card.assetCandidates ?? []).find((c) => c.assetId === assetId)
  if (!candidate) {
    const excluded = (card.excludedCandidates ?? []).some((c) => c.assetId === assetId)
    return { ok: false, reasons: [excluded ? 'excluded_candidate_non_selectable' : 'candidate_not_in_authorized_collection'] }
  }
  if (candidate.assetClass === 'anchor-backed') {
    const asset = assetsById[assetId]
    if (!isObj(asset)) return { ok: false, reasons: ['anchor_asset_record_required_for_revalidation'] }
    const now = classifyDirectorAsset(asset, anchorGate)
    if (now.outcome !== 'approved') return { ok: false, reasons: ['anchor_revalidation_failed', ...now.reasons] }
    if (now.contentBinding !== 'trusted-verification-recorded') {
      return { ok: false, reasons: ['trusted_content_verification_required_at_execution'] }
    }
    if (candidate.plateDigest && now.plateDigest !== candidate.plateDigest) {
      return { ok: false, reasons: ['plate_digest_changed_since_packet'] }
    }
  }
  return { ok: true, reasons: [] }
}
