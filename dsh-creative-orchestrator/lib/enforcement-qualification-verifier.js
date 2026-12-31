// Round 43D independent qualification verifier. Imports NO
// enforcement or qualification implementation (common-mode failure
// guard): own canonicalization/digest and own status re-derivation
// from report inputs. Divergence from the producer's status is a
// hard failure. Read-only; authorizes nothing; no host attestation.
import { createHash } from 'node:crypto'

const sha = (b) => createHash('sha256').update(b).digest('hex')
function canon(v) {
  if (Array.isArray(v)) return v.map(canon)
  if (v && typeof v === 'object') {
    const o = {}
    for (const k of Object.keys(v).sort()) o[k] = canon(v[k])
    return o
  }
  return v
}
const digest = (v) =>
  sha(`dsh-enforcement-qualification/1\0${JSON.stringify(canon(v))}`)

const P0_IDS = ['fd_inheritance', 'proc_self_fd_reopen',
  'abstract_unix_sockets', 'signal_coordinator', 'double_fork_setsid',
  'rename_swap_race', 'environment_smuggling',
  'revocation_during_commit', 'descendant_delayed_write',
  'verifier_identity_swap']

export function verifyAssuranceIndependently({ report = null,
  snapshotDigest = null } = {}) {
  const fail = (code, extra = {}) => ({ ok: false, code,
    status: 'INDETERMINATE', disagreement: true, authorizes: false,
    hostAttested: false, ...extra })
  if (!report || report.schema !== 'dsh-enforcement-assurance/1')
    return fail('assurance_report_invalid')
  const { reportDigest, ...rest } = report
  if (digest(rest) !== reportDigest)
    return fail('assurance_report_digest_mismatch')
  if (report.authorizes !== false || report.hostAttested !== false)
    return fail('assurance_authority_claim_rejected')
  if (snapshotDigest && report.snapshotDigest !== snapshotDigest)
    return fail('assurance_report_stale_snapshot')
  // Independent campaign re-derivation.
  const results = report.campaign?.results || null
  let campaignStatus = null
  if (Array.isArray(results)) {
    const ids = new Set(results.map(r => r.attackId))
    const bypass = results.some(r => r.classification === 'bypassed')
    const weak = P0_IDS.some(id => {
      const r = results.find(x => x.attackId === id)
      return !r || r.classification !== 'contained'
    })
    campaignStatus = bypass ? 'NOT_QUALIFIED'
      : weak ? 'INDETERMINATE' : 'QUALIFIED'
  }
  const claims = Array.isArray(report.claims) ? report.claims : []
  const mandatory = claims.filter(c => c.mandatory !== false)
  const claimFieldsOk = claims.every(c =>
    ['claimId', 'property', 'mechanism', 'testId', 'result', 'scope',
      'limitations'].every(f => Boolean(c?.[f])))
  let derived
  if (mandatory.some(c => c.result === 'fail') ||
      campaignStatus === 'NOT_QUALIFIED' || report.races?.ok === false)
    derived = 'NOT_QUALIFIED'
  else if (!claimFieldsOk || !mandatory.length ||
      mandatory.some(c => c.result !== 'pass') ||
      campaignStatus !== 'QUALIFIED' || !report.races?.ok ||
      !report.snapshotDigest)
    derived = 'INDETERMINATE'
  else derived = 'QUALIFIED'
  if (derived !== report.status)
    return fail('assurance_status_divergence',
      { derivedStatus: derived, reportedStatus: report.status })
  return { ok: true, status: derived, disagreement: false,
    authorizes: false, hostAttested: false,
    note: 'independent re-derivation only; qualification is not authority' }
}
