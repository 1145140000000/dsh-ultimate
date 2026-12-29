// v85/v86 backend evidence gates (GPT round 4): retrieval evidence,
// content verification and usage permission are separate; external memory
// is opt-in, project-scoped only, with explicit user consent.

export function assessSearchEvidence(record = {}, { intendedUse = 'asset' } = {}) {
  const reasons = []
  if (!record.provider || !record.sourceUrl) reasons.push('missing provider/sourceUrl')
  if (!record.retrievedAt) reasons.push('missing retrievedAt')
  if (record.verificationStatus === 'rejected') reasons.push('rejected source')
  if (record.usagePermission === 'prohibited') reasons.push('usage prohibited')
  if (intendedUse === 'asset') {
    if (!record.contentHash) reasons.push('missing contentHash')
    if (record.usagePermission === 'unknown' || !record.usagePermission) reasons.push('usage permission unknown')
    if (record.usagePermission === 'restricted' && !record.restrictionCoversUse) reasons.push('restricted license does not cover intended use')
    if (record.verificationStatus !== 'verified') reasons.push('not verified')
    if (record.attributionRequired && !record.attribution) reasons.push('attribution required but missing')
  }
  const citationOnly = reasons.length > 0 &&
    record.verificationStatus !== 'rejected' && record.usagePermission !== 'prohibited'
  return { autoUse: reasons.length === 0, citationOnly, reasons }
}

export function assessMemorySync(record = {}, consent = null, { now = Date.now() } = {}) {
  const reasons = []
  if (record.scope !== 'project') reasons.push('only project scope allowed')
  if (!record.projectId || !record.sourceLogId || !record.sourceContentHash) reasons.push('missing provenance')
  if (!consent) reasons.push('no consent record')
  else {
    if (consent.grantedBy !== 'user') reasons.push('consent must be granted by user')
    if (consent.scope !== 'project' || consent.projectId !== record.projectId) reasons.push('consent scope mismatch')
    if (consent.revokedAt) reasons.push('consent revoked')
    if (consent.expiresAt && consent.expiresAt <= now) reasons.push('consent expired')
    if (Array.isArray(consent.categories) && record.category && !consent.categories.includes(record.category)) {
      reasons.push('category not consented')
    }
    if (consent.destinationProvider && record.provider && consent.destinationProvider !== record.provider) {
      reasons.push('provider not consented')
    }
  }
  if (record.containsSecrets && !record.secretsRedacted) reasons.push('secrets not redacted')
  if (record.expiresAt && record.expiresAt <= now) reasons.push('record expired')
  return { allow: reasons.length === 0, reasons }
}
