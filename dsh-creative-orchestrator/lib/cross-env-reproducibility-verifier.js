// Round 47 independent reproducibility verifier (RB-47-13).
// Imports nothing from cross-env-reproducibility.js or
// fs-profile.js: re-derives package integrity, monotonicity
// and report consistency from raw records only.
import { createHash } from 'node:crypto'

function canon(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canon).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}'
}
const sha = v => createHash('sha256').update(canon(v)).digest('hex')
const SECTIONS = ['profile', 'probes', 'storageResults',
  'transactions', 'claimed']

export function verifyReproducibility({ pkg, report, replay }) {
  const problems = []
  if (!pkg?.sections) {
    return Object.freeze({ verdict: 'indeterminate',
      problems: ['missing_package'] })
  }
  for (const s of SECTIONS) {
    if (pkg.sections[s] === undefined) problems.push(`missing_section:${s}`)
    else if (sha(pkg.sections[s]) !== pkg.sectionDigests?.[s]) {
      problems.push(`section_digest_mismatch:${s}`)
    }
  }
  if (sha({ version: pkg.version, sections: pkg.sections,
      sectionDigests: pkg.sectionDigests }) !== pkg.packageDigest) {
    problems.push('package_digest_mismatch')
  }
  if (pkg.qualificationTransfers !== false) {
    problems.push('qualification_transfer_claimed')
  }
  if (pkg.authorityTransfers !== false) {
    problems.push('authority_transfer_claimed')
  }
  if (replay?.commitAuthorityCreated !== false) {
    problems.push('replay_created_authority')
  }
  if (replay?.recoveryExecuted !== false) {
    problems.push('recovery_executed_during_replay')
  }
  if (report) {
    const { reportDigest, ...rest } = report
    if (sha(rest) !== reportDigest) problems.push('report_digest_mismatch')
    if (report.packageDigest !== pkg.packageDigest) {
      problems.push('report_package_mismatch')
    }
    if (report.authorizes !== false) problems.push('report_authorizes')
    if (report.verdict === 'reproduced' &&
        replay?.verdict !== 'reproduced') {
      problems.push('report_verdict_overclaim')
    }
  } else problems.push('missing_report')
  const missing = problems.some(p => p.startsWith('missing_'))
  return Object.freeze({
    verdict: problems.length === 0 ? 'verified'
      : missing && problems.every(p => p.startsWith('missing_'))
        ? 'indeterminate' : 'rejected',
    problems: Object.freeze(problems), authorizes: false,
  })
}
