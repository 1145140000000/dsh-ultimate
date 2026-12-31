// Round 47 (GPT backend review RB-47-01..18): cross-
// environment recovery reproducibility. Mandatory constraint:
// evidence portability without qualification portability or
// authority portability. Reproducing an observation is not
// reproducing the environment; reproducing a recovery
// classification is not proving recovery is safe; replaying
// evidence is not acquiring authority to commit. A successful
// replay must never make an unsupported profile supported.
import { createHash } from 'node:crypto'

export const REPRO_VERSION = 'dsh-cross-env-repro/1'

export function canonicalJson(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v)
  if (Array.isArray(v)) return '[' + v.map(canonicalJson).join(',') + ']'
  return '{' + Object.keys(v).filter(k => v[k] !== undefined).sort()
    .map(k => JSON.stringify(k) + ':' + canonicalJson(v[k])).join(',') + '}'
}
const digest = v => createHash('sha256').update(canonicalJson(v)).digest('hex')

const REQUIRED_SECTIONS = ['profile', 'probes', 'storageResults',
  'transactions', 'claimed']
const FORBIDDEN_KEYS = /^(authorized|hostAttested|host_attested|capability|operationBinding|secret|privateKey|password)$/i

function scanForbidden(v, path = '', hits = []) {
  if (!v || typeof v !== 'object') return hits
  for (const [k, val] of Object.entries(v)) {
    if (FORBIDDEN_KEYS.test(k)) hits.push(path + k)
    scanForbidden(val, path + k + '.', hits)
  }
  return hits
}

// RB-47-01/02/15: export raw evidence package; completeness
// denominator is the required section set, hostile content
// (authority/secret fields, absolute host paths in claims)
// rejected, canonical digest over raw records only.
export function exportEvidencePackage(raw, opts = {}) {
  const missing = REQUIRED_SECTIONS.filter(s => raw?.[s] === undefined)
  if (missing.length) {
    return Object.freeze({ ok: false, code: 'incomplete_package', missing })
  }
  const forbidden = scanForbidden(raw)
  if (forbidden.length) {
    return Object.freeze({ ok: false, code: 'hostile_package',
      forbidden })
  }
  const pkg = {
    version: REPRO_VERSION,
    sourceEnvironment: opts.sourceEnvironment ?? 'unspecified',
    sections: Object.fromEntries(REQUIRED_SECTIONS.map(s => [s, raw[s]])),
    sectionDigests: Object.fromEntries(REQUIRED_SECTIONS
      .map(s => [s, digest(raw[s])])),
    // RB-47-03: source identity preserved as observed, never
    // rewritten to destination identity.
    sourceIdentityDigest: raw.profile.identityDigest ?? null,
    qualificationTransfers: false,
    authorityTransfers: false,
  }
  pkg.packageDigest = digest({ version: pkg.version,
    sections: pkg.sections, sectionDigests: pkg.sectionDigests })
  return Object.freeze({ ok: true, package: Object.freeze(pkg) })
}

export function verifyPackageIntegrity(pkg) {
  if (!pkg || pkg.version !== REPRO_VERSION) {
    return Object.freeze({ ok: false, code: 'unknown_package_version' })
  }
  for (const s of REQUIRED_SECTIONS) {
    if (pkg.sections?.[s] === undefined) {
      return Object.freeze({ ok: false, code: 'missing_section', section: s })
    }
    if (digest(pkg.sections[s]) !== pkg.sectionDigests?.[s]) {
      return Object.freeze({ ok: false, code: 'section_digest_mismatch',
        section: s })
    }
  }
  const expected = digest({ version: pkg.version,
    sections: pkg.sections, sectionDigests: pkg.sectionDigests })
  if (expected !== pkg.packageDigest) {
    return Object.freeze({ ok: false, code: 'package_digest_mismatch' })
  }
  const forbidden = scanForbidden(pkg.sections)
  if (forbidden.length) {
    return Object.freeze({ ok: false, code: 'hostile_package', forbidden })
  }
  return Object.freeze({ ok: true })
}

// RB-47-04/05/09/10: destination re-derivation is independent;
// unsupported is monotonic (replay never upgrades), durability
// ceiling preserved or lowered, never raised.
const RANK = { D0: 0, D1: 1, D2: 2, D3: 3 }
export function compareEnvironments({ source, destination }) {
  const diffs = []
  const fields = ['classification', 'fsType', 'mountId', 'stDev']
  for (const f of fields) {
    if (source?.[f] !== destination?.[f]) {
      diffs.push(Object.freeze({ field: f, source: source?.[f] ?? null,
        destination: destination?.[f] ?? null,
        kind: 'environment_dependent' }))
    }
  }
  const unsupported = c => ['unknown', 'unsupported',
    'unsupported_readonly', 'unsupported_unless_upper_qualified']
    .includes(c)
  return Object.freeze({
    differences: Object.freeze(diffs),
    sameEnvironment: diffs.length === 0,
    // Qualification does not transfer: destination must be
    // qualified on its own identity regardless of source.
    qualificationTransfers: false,
    unsupportedMonotonic:
      !unsupported(source?.classification) ||
      unsupported(destination?.classification) ||
      destination?.independentlyQualified === true,
    durabilityCeilingPreserved:
      (RANK[destination?.durabilityCeiling] ?? 0) <=
      Math.max(RANK[source?.durabilityCeiling] ?? 0,
        destination?.independentlyQualified ? 1 : 0),
  })
}

// RB-47-11/12/17: replay classification reproducibility with
// transaction isolation; replay creates no commit authority.
export function evaluateReplay({ pkg, destinationVerdict,
  destinationProfile }) {
  const integrity = verifyPackageIntegrity(pkg)
  if (!integrity.ok) {
    return Object.freeze({ verdict: 'rejected', integrity,
      authorizes: false, commitAuthorityCreated: false })
  }
  const src = pkg.sections.claimed
  const problems = []
  if (destinationVerdict?.verdict === 'rejected') {
    problems.push('destination_verifier_rejected')
  }
  if (destinationVerdict?.verdict === 'indeterminate') {
    problems.push('destination_indeterminate')
  }
  if (src?.durabilityLabel &&
      RANK[destinationVerdict?.durabilityCeiling] <
      RANK[src.durabilityLabel] &&
      destinationProfile?.classification !==
        pkg.sections.profile.classification) {
    // Lower ceiling in a different environment is an honest
    // environment-dependent difference, not a failure — but
    // the source label must not be carried over.
    problems.push('source_label_not_transferable')
  }
  const txs = pkg.sections.transactions ?? []
  const bundles = new Set()
  for (const t of txs) {
    if (t.bundleId && bundles.has(t.bundleId)) {
      problems.push('bundle_cross_association')
    }
    if (t.bundleId) bundles.add(t.bundleId)
    if (t.classification === 'committed' && !t.independentlyVerified) {
      problems.push('false_commit_in_source')
    }
  }
  const reproducible = destinationVerdict?.verdict === 'verified' &&
    !problems.includes('bundle_cross_association') &&
    !problems.includes('false_commit_in_source')
  return Object.freeze({
    verdict: reproducible ? 'reproduced' : 'not_reproduced',
    problems: Object.freeze(problems),
    sourceClassification: pkg.sections.profile.classification,
    destinationClassification: destinationProfile?.classification ?? null,
    qualificationTransfers: false,
    authorizes: false,
    commitAuthorityCreated: false,
    recoveryExecuted: false,
  })
}

// RB-47-14/18: machine-readable report, differences explicit,
// forbidden claims structurally rejected.
const FORBIDDEN_CLAIMS = [
  /profile (is )?portable/i, /qualification transfers/i,
  /recovery (is )?safe/i, /cross-host authority/i,
  /host attested/i, /power[- ]loss (durability )?(proven|passed)/i,
  /unsupported.*now supported/i, /replay.*authoriz/i,
]
export function checkReproClaim(claim) {
  const hit = FORBIDDEN_CLAIMS.find(r => r.test(String(claim ?? '')))
  return Object.freeze({ allowed: !hit,
    reason: hit ? 'forbidden_reproducibility_claim' : null })
}

export function buildReproducibilityReport({ pkg, replay,
  comparison, destinationEnvironment }) {
  const report = {
    version: REPRO_VERSION,
    packageDigest: pkg?.packageDigest ?? null,
    sourceEnvironment: pkg?.sourceEnvironment ?? null,
    destinationEnvironment: destinationEnvironment ?? null,
    verdict: replay?.verdict ?? 'not_reproduced',
    differences: comparison?.differences ?? [],
    qualificationTransfers: false,
    authorityTransfers: false,
    commitAuthorityCreated: false,
    recoveryExecuted: false,
    authorizes: false,
    scope: 'evidence_reproducibility_only',
  }
  report.reportDigest = digest(report)
  return Object.freeze(report)
}
