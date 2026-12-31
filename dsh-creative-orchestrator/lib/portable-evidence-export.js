// Round 36 (GPT B36-01/02/04/06/07): portable evidence exporter.
// Canonical distribution form is a restricted deterministic archive:
// fixed magic, length-prefixed records sorted by ASCII logical path,
// SHA-256 per record, no compression, no symlinks, no executable
// entries, no external references. Export is read-only against the
// source store, snapshot-consistent (source identities and terminal
// ledger positions are captured, every exported byte is hashed, and
// sources are rechecked before publication; any change aborts), and
// authority never escalates: host_attested cannot be exported as a
// local claim and process-local capabilities are refused outright.
import { createHash, randomUUID } from 'node:crypto'
import {
  closeSync, constants, existsSync, fsyncSync, lstatSync, mkdirSync,
  openSync, readFileSync, readSync, readdirSync, renameSync, rmSync,
  writeSync,
} from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { evaluateProductionDistribution,
  verifySegmentProvenanceReceipt,
  PRODUCTION_SEGMENT_RECEIPT_FILE } from './production-commit.js'

export const PORTABLE_FORMAT = 'dsh-portable-evidence'
export const PORTABLE_FORMAT_VERSION = 1
export const PORTABLE_DESCRIPTOR_SCHEMA = 'dsh-portable-evidence-bundle/1'
export const PORTABLE_INVENTORY_SCHEMA = 'dsh-portable-evidence-inventory/1'
const MAGIC = Buffer.from('DSH-PORTABLE-EVIDENCE\n', 'utf8')
const MAX_ENTRIES = 10000
const MAX_ENTRY_BYTES = 512 * 1024 * 1024
const MAX_TOTAL_BYTES = 1024 * 1024 * 1024
const PATH_RE = /^[a-z0-9][a-z0-9._/-]*$/
const CLASS_RE = /^[a-z][a-z0-9-]*$/
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })

export const PORTABLE_NON_CLAIMS = Object.freeze([
  'original_production_completeness_not_proven',
  'host_execution_not_attested',
  'power_loss_durability_not_established_by_portability',
  'artifact_semantic_correctness_not_established',
  'current_trust_requires_fresh_external_inputs',
  'portable_evidence_is_not_operational_permission',
  'import_never_upgrades_authority',
  'redacted_evidence_validity_not_proven_by_commitment',
  'valid_old_bundle_is_not_current',
])

const req = (cls, required = true, minimum = required ? 1 : 0) =>
  Object.freeze({ class: cls, required, minimum })
const coreRequirements = () => [
  req('pending-ledger'), req('state-ledger'), req('journal-ledger'),
  req('provenance-manifest'), req('commit-receipt'),
  req('output-artifact-digest'), req('verifier-identity'),
]
export const REQUIREMENT_PROFILES = Object.freeze([
  Object.freeze({
    profileId: 'production-integrity', profileVersion: 1,
    requirements: Object.freeze([
      ...coreRequirements(),
      req('artifact-bytes', false), req('visual-attestation', false),
      req('production-attestation', false), req('evidence-envelope', false),
      req('durability-profile', false),
    ]),
  }),
  Object.freeze({
    profileId: 'visual-realization', profileVersion: 1,
    requirements: Object.freeze([
      ...coreRequirements(), req('visual-attestation'),
      req('artifact-bytes'),
    ]),
  }),
  Object.freeze({
    profileId: 'historical-trust', profileVersion: 1,
    requirements: Object.freeze([
      ...coreRequirements(), req('evidence-envelope'),
      req('issuance-lineage'), req('revocation-lineage'),
      req('policy-corpus'),
    ]),
  }),
  Object.freeze({
    profileId: 'durability', profileVersion: 1,
    requirements: Object.freeze([
      ...coreRequirements(), req('durability-profile'),
    ]),
  }),
])

// Exporter canonical JSON: sorted keys, finite numbers only, safe
// integers, no undefined/functions/symbols/bigints, no lone
// surrogates. The verifier re-implements this from the pinned spec.
export function portableCanonicalize(value, depth = 0) {
  if (depth > 64) throw new Error('canonical_depth_exceeded')
  if (value === null) return 'null'
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error('canonical_non_finite')
    if (Number.isInteger(value) && !Number.isSafeInteger(value)) {
      throw new Error('canonical_integer_overflow')
    }
    return JSON.stringify(value)
  }
  if (typeof value === 'string') {
    for (let i = 0; i < value.length; i++) {
      const c = value.charCodeAt(i)
      if (c >= 0xd800 && c <= 0xdbff) {
        const n = value.charCodeAt(i + 1)
        if (!(n >= 0xdc00 && n <= 0xdfff)) throw new Error('canonical_lone_surrogate')
        i++
      } else if (c >= 0xdc00 && c <= 0xdfff) {
        throw new Error('canonical_lone_surrogate')
      }
    }
    return JSON.stringify(value)
  }
  if (Array.isArray(value)) {
    return '[' + value.map(v => portableCanonicalize(v, depth + 1)).join(',') + ']'
  }
  if (typeof value === 'object') {
    const keys = Object.keys(value).sort()
    return '{' + keys.map(k =>
      JSON.stringify(k) + ':' + portableCanonicalize(value[k], depth + 1),
    ).join(',') + '}'
  }
  throw new Error('canonical_unsupported_type')
}
const H = (domain, value) => 'sha256:' + createHash('sha256')
  .update(domain + '\0' + portableCanonicalize(value), 'utf8').digest('hex')
const bytesDigest = bytes => 'sha256:' + createHash('sha256')
  .update('DSH:EVIDENCE:ENTRY:v1\0', 'utf8').update(bytes).digest('hex')

export function requirementProfileDigest(profile) {
  return H('DSH:EVIDENCE:PROFILE:v1', profile)
}
export function getRequirementProfile(profileId, profileVersion) {
  return REQUIREMENT_PROFILES.find(p =>
    p.profileId === profileId && p.profileVersion === profileVersion) ?? null
}

function validateProfile(profile) {
  if (!profile || typeof profile !== 'object') return 'profile_missing'
  if (!CLASS_RE.test(profile.profileId ?? '')) return 'profile_id_invalid'
  if (!Number.isSafeInteger(profile.profileVersion) ||
      profile.profileVersion < 1) return 'profile_version_invalid'
  if (!Array.isArray(profile.requirements) ||
      profile.requirements.length === 0) return 'profile_requirements_empty'
  const seen = new Set()
  for (const r of profile.requirements) {
    if (!CLASS_RE.test(r?.class ?? '')) return 'profile_requirement_class_invalid'
    if (seen.has(r.class)) return 'profile_requirement_duplicate'
    seen.add(r.class)
    if (typeof r.required !== 'boolean') return 'profile_requirement_required_invalid'
    if (!Number.isSafeInteger(r.minimum) || r.minimum < 0) {
      return 'profile_requirement_minimum_invalid'
    }
    if (r.required && r.minimum < 1) return 'profile_required_minimum_zero'
  }
  return null
}

function validateLogicalPath(path) {
  if (typeof path !== 'string' || path.length === 0 || path.length > 240) {
    return 'entry_path_invalid'
  }
  if (!PATH_RE.test(path)) return 'entry_path_not_ascii_restricted'
  if (path.includes('//') || path.endsWith('/') || path.endsWith('.')) {
    return 'entry_path_invalid'
  }
  for (const seg of path.split('/')) {
    if (!seg || seg === '.' || seg === '..') return 'entry_path_traversal'
  }
  if (path === 'bundle.json' || path === 'inventory.json') {
    return 'entry_path_reserved'
  }
  return null
}

// Refuse secrets, capabilities and authority escalation in anything
// semantic that enters the bundle (B36-07). Digest fields named
// bindingDigest are evidence references, not credentials; explicit
// capability/credential material is rejected.
const FORBIDDEN_KEYS = new Set([
  'password', 'secret', 'apiKey', 'api_key', 'accessToken', 'refreshToken',
  'privateKey', 'credential', 'credentials', 'operationBinding',
  'portableCapability', 'capabilityToken', 'authorizationToken',
])
function scanSemantic(value, depth = 0) {
  if (depth > 64) return 'semantic_depth_exceeded'
  if (typeof value === 'string') {
    if (/^(\/home\/|\/Users\/|[a-zA-Z]:\\)/.test(value)) {
      return 'absolute_path_in_semantic_evidence'
    }
    if (value.includes('-----BEGIN') && value.includes('PRIVATE KEY')) {
      return 'private_key_material_refused'
    }
    return null
  }
  if (Array.isArray(value)) {
    for (const v of value) { const e = scanSemantic(v, depth + 1); if (e) return e }
    return null
  }
  if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) {
      if (FORBIDDEN_KEYS.has(k)) return 'credential_or_capability_refused:' + k
      if (k === 'authorityClass' && v === 'host_attested') {
        return 'host_attested_not_exportable_locally'
      }
      if (k === 'hostAttested' && v === true) {
        return 'host_attested_not_exportable_locally'
      }
      const e = scanSemantic(v, depth + 1); if (e) return e
    }
  }
  return null
}

function hashSourceFile(path) {
  const st = lstatSync(path)
  if (st.isSymbolicLink() || !st.isFile()) throw new Error('source_not_regular_file')
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
  try {
    const hash = createHash('sha256')
    hash.update('DSH:EVIDENCE:ENTRY:v1\0', 'utf8')
    const buf = Buffer.alloc(1024 * 1024)
    let total = 0; let n
    while ((n = readSync(fd, buf, 0, buf.length, null)) > 0) {
      hash.update(buf.subarray(0, n)); total += n
      if (total > MAX_ENTRY_BYTES) throw new Error('entry_too_large')
    }
    const after = lstatSync(path)
    if (after.dev !== st.dev || after.ino !== st.ino ||
        after.size !== st.size || total !== st.size) {
      throw new Error('source_changed_during_read')
    }
    return {
      sha256: 'sha256:' + hash.digest('hex'), bytes: total,
      dev: st.dev, ino: st.ino, size: st.size,
    }
  } finally { closeSync(fd) }
}

function readSourceBytes(path) {
  const info = hashSourceFile(path)
  const bytes = readFileSync(path)
  if (bytes.length !== info.bytes || bytesDigest(bytes) !== info.sha256) {
    throw new Error('source_changed_during_read')
  }
  const { bytes: byteLength, ...rest } = info
  return { bytes, byteLength, ...rest }
}

function normalizeEntries(rawEntries, profiles, { loadBytes }) {
  if (!Array.isArray(rawEntries) || rawEntries.length === 0) {
    return fail('entries_required')
  }
  if (rawEntries.length > MAX_ENTRIES) return fail('too_many_entries')
  const seen = new Map()
  const entries = []
  let total = 0
  for (const raw of rawEntries) {
    const pathErr = validateLogicalPath(raw?.path)
    if (pathErr) return fail(pathErr, { path: raw?.path ?? null })
    const folded = raw.path.toLowerCase()
    if (seen.has(folded)) return fail('entry_path_collision', { path: raw.path })
    seen.set(folded, raw.path)
    if (!CLASS_RE.test(raw.class ?? '')) {
      return fail('entry_class_invalid', { path: raw.path })
    }
    if (typeof raw.schema !== 'string' || !raw.schema ||
        raw.schema.length > 160) {
      return fail('entry_schema_invalid', { path: raw.path })
    }
    const state = raw.inclusionState ?? 'present'
    if (!['present', 'withheld', 'redacted'].includes(state)) {
      return fail('entry_inclusion_state_unknown', { path: raw.path })
    }
    const requiredByProfiles = profiles
      .filter(p => p.requirements.some(r => r.class === raw.class && r.required))
      .map(p => `${p.profileId}/${p.profileVersion}`).sort()
    const entry = {
      path: raw.path, class: raw.class, schema: raw.schema,
      inclusionState: state, requiredByProfiles,
    }
    if (state === 'withheld') {
      if (!raw.withheldReason || !raw.withheldAuthority) {
        return fail('withheld_declaration_incomplete', { path: raw.path })
      }
      entry.bytes = Number.isSafeInteger(raw.originalBytes) ? raw.originalBytes : null
      entry.sha256 = typeof raw.originalDigest === 'string' ? raw.originalDigest : null
      entry.withheldReason = String(raw.withheldReason)
      entry.withheldAuthority = String(raw.withheldAuthority)
      entry.affectedClaims = [...(raw.affectedClaims ?? [])].sort()
      entries.push(entry); continue
    }
    let bytes = null; let source = null
    try {
      if (raw.sourcePath) {
        source = loadBytes ? readSourceBytes(raw.sourcePath)
          : hashSourceFile(raw.sourcePath)
        if (loadBytes) {
          bytes = source.bytes
          source = { ...source, bytes: source.byteLength }
        }
      } else if (raw.bytes !== undefined) {
        bytes = Buffer.isBuffer(raw.bytes) ? raw.bytes
          : Buffer.from(String(raw.bytes), 'utf8')
        source = { sha256: bytesDigest(bytes), bytes: bytes.length }
      } else if (raw.json !== undefined) {
        const scan = scanSemantic(raw.json)
        if (scan) return fail(scan, { path: raw.path })
        bytes = Buffer.from(portableCanonicalize(raw.json) + '\n', 'utf8')
        source = { sha256: bytesDigest(bytes), bytes: bytes.length }
      } else {
        return fail('entry_content_missing', { path: raw.path })
      }
    } catch (e) {
      return fail('entry_source_unreadable', {
        path: raw.path, reason: String(e?.message || e),
      })
    }
    if (source.bytes > MAX_ENTRY_BYTES) return fail('entry_too_large', { path: raw.path })
    total += source.bytes
    if (total > MAX_TOTAL_BYTES) return fail('bundle_too_large')
    entry.bytes = source.bytes
    entry.sha256 = source.sha256
    if (state === 'redacted') {
      if (!raw.redactionReason || !raw.redactionAuthority) {
        return fail('redaction_declaration_incomplete', { path: raw.path })
      }
      entry.redactionReason = String(raw.redactionReason)
      entry.redactionAuthority = String(raw.redactionAuthority)
      entry.originalDigest = typeof raw.originalDigest === 'string'
        ? raw.originalDigest : null
      entry.originalBytes = Number.isSafeInteger(raw.originalBytes)
        ? raw.originalBytes : null
      entry.affectedClaims = [...(raw.affectedClaims ?? [])].sort()
    }
    entries.push({ ...entry, _bytes: bytes, _sourcePath: raw.sourcePath ?? null,
      _sourceIdentity: raw.sourcePath
        ? { dev: source.dev, ino: source.ino, size: source.size } : null })
  }
  entries.sort((a, b) => a.path < b.path ? -1 : a.path > b.path ? 1 : 0)
  return { ok: true, entries, totalBytes: total }
}

function prepareBundle(input, { loadBytes }) {
  const {
    subject, snapshot, claims, entries: rawEntries,
    policyInputs = [], verifierInputs = [], artifactReferences = [],
  } = input ?? {}
  if (!subject || typeof subject !== 'object') return fail('subject_required')
  if (!snapshot || typeof snapshot !== 'object') return fail('snapshot_required')
  if (!Array.isArray(claims) || claims.length === 0) return fail('claims_required')
  for (const v of [subject, snapshot, claims, policyInputs, verifierInputs,
    artifactReferences]) {
    const scan = scanSemantic(v)
    if (scan) return fail(scan)
  }
  const profiles = []
  const claimRows = []
  for (const claim of claims) {
    if (!claim?.claimId || !CLASS_RE.test(claim.claimId)) {
      return fail('claim_id_invalid')
    }
    const profile = claim.profile ?? getRequirementProfile(
      claim.profileId, claim.profileVersion)
    if (!profile) return fail('requirement_profile_unknown', { claimId: claim.claimId })
    const perr = validateProfile(profile)
    if (perr) return fail(perr)
    const known = getRequirementProfile(profile.profileId, profile.profileVersion)
    if (known && requirementProfileDigest(known) !==
        requirementProfileDigest(profile)) {
      return fail('requirement_profile_substituted', { claimId: claim.claimId })
    }
    if (!profiles.some(p => p.profileId === profile.profileId &&
        p.profileVersion === profile.profileVersion)) profiles.push(profile)
    claimRows.push({
      claimId: claim.claimId,
      profileId: profile.profileId,
      profileVersion: profile.profileVersion,
      profileDigest: requirementProfileDigest(profile),
      expectedClassification: claim.expectedClassification ?? null,
      expectedGrade: claim.expectedGrade ?? null,
    })
  }
  claimRows.sort((a, b) => a.claimId < b.claimId ? -1 : 1)
  profiles.sort((a, b) => `${a.profileId}/${a.profileVersion}` <
    `${b.profileId}/${b.profileVersion}` ? -1 : 1)
  const normalized = normalizeEntries(rawEntries, profiles, { loadBytes })
  if (!normalized.ok) return normalized
  const inventory = {
    schemaVersion: PORTABLE_INVENTORY_SCHEMA,
    entries: normalized.entries.map(({ _bytes, _sourcePath,
      _sourceIdentity, ...e }) => e),
  }
  const inventoryDigest = H('DSH:EVIDENCE:INVENTORY:v1', inventory)
  const core = {
    format: PORTABLE_FORMAT,
    formatVersion: PORTABLE_FORMAT_VERSION,
    schemaVersion: PORTABLE_DESCRIPTOR_SCHEMA,
    subject, snapshot,
    snapshotDigest: H('DSH:EVIDENCE:SNAPSHOT:v1', snapshot),
    claims: claimRows,
    claimsDigest: H('DSH:EVIDENCE:CLAIMS:v1', claimRows),
    requirementProfiles: profiles,
    profileDigests: profiles.map(p => ({
      profileId: p.profileId, profileVersion: p.profileVersion,
      profileDigest: requirementProfileDigest(p),
    })),
    inventoryDigest,
    policyInputs, verifierInputs, artifactReferences,
    nonClaims: [...PORTABLE_NON_CLAIMS],
    authorityUpgraded: false,
    hostAttested: false,
  }
  const bundleDigest = H('DSH:EVIDENCE:BUNDLE:v1', core)
  const descriptor = {
    ...core,
    bundleId: 'dshpe_' + bundleDigest.slice('sha256:'.length, 'sha256:'.length + 32),
    bundleDigest,
  }
  return { ok: true, descriptor, inventory, entries: normalized.entries,
    bundleDigest, inventoryDigest }
}

function archiveRecordHeader(path, bytes, sha256) {
  const pathBytes = Buffer.from(path, 'utf8')
  const head = Buffer.alloc(1 + 2 + pathBytes.length + 8 + 32)
  let off = 0
  head[off++] = 0 // regular file only; no symlink/executable types exist
  head.writeUInt16BE(pathBytes.length, off); off += 2
  pathBytes.copy(head, off); off += pathBytes.length
  head.writeBigUInt64BE(BigInt(bytes), off); off += 8
  Buffer.from(sha256.slice('sha256:'.length), 'hex').copy(head, off)
  return head
}
function archivePrefix(count, totalBytes) {
  const head = Buffer.alloc(MAGIC.length + 4 + 4 + 8)
  MAGIC.copy(head, 0)
  head.writeUInt32BE(PORTABLE_FORMAT_VERSION, MAGIC.length)
  head.writeUInt32BE(count, MAGIC.length + 4)
  head.writeBigUInt64BE(BigInt(totalBytes), MAGIC.length + 8)
  return head
}

export function createPortableEvidenceBundle(input = {}) {
  let prepared
  try { prepared = prepareBundle(input, { loadBytes: true }) } catch (e) {
    return fail('bundle_prepare_failed', { reason: String(e?.message || e) })
  }
  if (!prepared.ok) return prepared
  const records = []
  for (const e of prepared.entries) {
    if (e.inclusionState === 'withheld') continue
    records.push({ path: e.path, bytes: e._bytes, sha256: e.sha256 })
  }
  records.push({
    path: 'bundle.json',
    bytes: Buffer.from(portableCanonicalize(prepared.descriptor) + '\n', 'utf8'),
  })
  records.push({
    path: 'inventory.json',
    bytes: Buffer.from(portableCanonicalize(prepared.inventory) + '\n', 'utf8'),
  })
  for (const r of records) r.sha256 = r.sha256 ?? bytesDigest(r.bytes)
  records.sort((a, b) => a.path < b.path ? -1 : 1)
  const total = records.reduce((s, r) => s + r.bytes.length, 0)
  const parts = [archivePrefix(records.length, total)]
  for (const r of records) {
    parts.push(archiveRecordHeader(r.path, r.bytes.length, r.sha256), r.bytes)
  }
  return {
    ok: true, archiveBytes: Buffer.concat(parts),
    descriptor: prepared.descriptor, inventory: prepared.inventory,
    bundleDigest: prepared.bundleDigest,
    inventoryDigest: prepared.inventoryDigest,
  }
}

function recheckSources(entries) {
  for (const e of entries) {
    if (!e._sourcePath || e.inclusionState === 'withheld') continue
    let now
    try { now = hashSourceFile(e._sourcePath) } catch {
      return fail('export_snapshot_changed', { path: e.path })
    }
    if (now.sha256 !== e.sha256 || now.bytes !== e.bytes ||
        now.dev !== e._sourceIdentity.dev || now.ino !== e._sourceIdentity.ino) {
      return fail('export_snapshot_changed', { path: e.path })
    }
  }
  return { ok: true }
}

function writeAll(fd, buf) {
  let off = 0
  while (off < buf.length) off += writeSync(fd, buf, off, buf.length - off)
}
function streamSourceInto(fd, path, expectedSha256, expectedBytes) {
  const inFd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
  try {
    const hash = createHash('sha256')
    hash.update('DSH:EVIDENCE:ENTRY:v1\0', 'utf8')
    const buf = Buffer.alloc(1024 * 1024)
    let total = 0; let n
    while ((n = readSync(inFd, buf, 0, buf.length, null)) > 0) {
      const chunk = buf.subarray(0, n)
      hash.update(chunk); writeAll(fd, chunk); total += n
    }
    if (total !== expectedBytes ||
        'sha256:' + hash.digest('hex') !== expectedSha256) {
      throw new Error('source_changed_during_export')
    }
  } finally { closeSync(inFd) }
}

// Streaming file export: artifact bytes are hashed and copied in
// bounded chunks, never loaded whole. Publication is atomic; an
// existing different archive is never overwritten.
export function exportPortableEvidenceToFile(input = {}, outputPath) {
  if (!outputPath) return fail('output_path_required')
  let prepared
  try { prepared = prepareBundle(input, { loadBytes: false }) } catch (e) {
    return fail('bundle_prepare_failed', { reason: String(e?.message || e) })
  }
  if (!prepared.ok) return prepared
  if (typeof input.beforeFinalize === 'function') input.beforeFinalize()
  const recheck = recheckSources(prepared.entries)
  if (!recheck.ok) return recheck
  const records = []
  for (const e of prepared.entries) {
    if (e.inclusionState === 'withheld') continue
    records.push({ path: e.path, bytes: e.bytes, sha256: e.sha256,
      sourcePath: e._sourcePath, inline: e._bytes })
  }
  for (const [path, obj] of [['bundle.json', prepared.descriptor],
    ['inventory.json', prepared.inventory]]) {
    const bytes = Buffer.from(portableCanonicalize(obj) + '\n', 'utf8')
    records.push({ path, bytes: bytes.length, sha256: bytesDigest(bytes),
      inline: bytes })
  }
  records.sort((a, b) => a.path < b.path ? -1 : 1)
  const total = records.reduce((s, r) => s + r.bytes, 0)
  const out = resolve(outputPath)
  mkdirSync(dirname(out), { recursive: true, mode: 0o700 })
  const tmp = join(dirname(out),
    `.dsh-portable-${basename(out)}-${randomUUID()}.tmp`)
  let fd = null
  try {
    fd = openSync(tmp, constants.O_WRONLY | constants.O_CREAT |
      constants.O_EXCL, 0o600)
    writeAll(fd, archivePrefix(records.length, total))
    for (const r of records) {
      writeAll(fd, archiveRecordHeader(r.path, r.bytes, r.sha256))
      if (r.sourcePath) streamSourceInto(fd, r.sourcePath, r.sha256, r.bytes)
      else writeAll(fd, r.inline)
    }
    fsyncSync(fd); closeSync(fd); fd = null
    const recheck2 = recheckSources(prepared.entries)
    if (!recheck2.ok) { rmSync(tmp, { force: true }); return recheck2 }
    if (existsSync(out)) {
      const existing = hashSourceFile(out)
      const staged = hashSourceFile(tmp)
      rmSync(tmp, { force: true })
      if (existing.sha256 === staged.sha256 && existing.bytes === staged.bytes) {
        return { ok: true, idempotent: true, outputPath: out,
          descriptor: prepared.descriptor, inventory: prepared.inventory,
          bundleDigest: prepared.bundleDigest }
      }
      return fail('export_output_conflict', { outputPath: out })
    }
    renameSync(tmp, out)
    const dirFd = openSync(dirname(out), constants.O_RDONLY)
    try { fsyncSync(dirFd) } finally { closeSync(dirFd) }
    return { ok: true, idempotent: false, outputPath: out,
      descriptor: prepared.descriptor, inventory: prepared.inventory,
      bundleDigest: prepared.bundleDigest }
  } catch (e) {
    if (fd !== null) { try { closeSync(fd) } catch {} }
    try { rmSync(tmp, { force: true }) } catch {}
    return fail('export_write_failed', { reason: String(e?.message || e) })
  }
}

function parseJsonlRecords(bytes) {
  const text = bytes.toString('utf8')
  if (!text) return []
  return text.split('\n').filter(Boolean).map(line => {
    try { return JSON.parse(line) } catch { return null }
  })
}
function ledgerSnapshot(bytes) {
  const records = parseJsonlRecords(bytes)
  const last = records.length ? records[records.length - 1] : null
  return {
    records: records.length,
    terminalSequence: last?.recordedSequence ?? 0,
    terminalDigest: last?.recordDigest ?? null,
    bytes: bytes.length,
    sha256: bytesDigest(bytes),
  }
}
const jsonlBytes = records => Buffer.from(
  records.map(r => portableCanonicalize(r)).join('\n') +
  (records.length ? '\n' : ''), 'utf8')

// Export one committed production from an operation store. Source
// store is never mutated. Artifact bytes are excluded by default;
// the artifact digest commitment is always included.
export function exportProductionEvidence({
  root, operationId = null, productionDir = null, outputPath = null,
  includeArtifactBytes = false, claims = null, extraEntries = [],
  withheld = [], policyInputs = [], verifierInputs = null,
  durabilityProfile = null, evidenceEnvelopes = null,
  issuanceRecords = null, revocationRecords = null, shadowRecords = null,
  calibrationRecords = null, beforeFinalize = null,
  authorizationCurrentlyValid = true, distributionExtraRegistered = [],
  segmentProvenanceReceipt = null,
  requireSegmentProvenanceReceipt = false,
} = {}) {
  if (!root) return fail('export_root_required')
  const storeRoot = resolve(root)
  const ledgerPaths = {
    'pending-ledger': join(storeRoot, 'ledgers', 'pending-operation.jsonl'),
    'state-ledger': join(storeRoot, 'ledgers', 'operation-state.jsonl'),
    'journal-ledger': join(storeRoot, 'ledgers', 'operation-journal.jsonl'),
  }
  const ledgerBytes = {}
  for (const [cls, path] of Object.entries(ledgerPaths)) {
    try { ledgerBytes[cls] = readSourceBytes(path) } catch {
      return fail('export_ledger_missing', { class: cls })
    }
  }
  const journal = parseJsonlRecords(ledgerBytes['journal-ledger'].bytes)
  let opId = operationId
  if (!opId) {
    const receipts = journal.filter(r => r?.event === 'commit_receipt')
    opId = receipts.length ? receipts[receipts.length - 1].operationId : null
  }
  if (!opId) return fail('export_operation_unknown')
  const intent = journal.find(r => r?.operationId === opId &&
    r.event === 'commit_intent') ?? null
  const receipt = journal.find(r => r?.operationId === opId &&
    r.event === 'commit_receipt') ?? null
  let prodDir = productionDir ? resolve(productionDir) : null
  if (!prodDir && intent?.bindingDigest) {
    prodDir = join(storeRoot, 'productions',
      `production-${String(intent.bindingDigest).slice(0, 16)}`)
  }
  if (!prodDir || !existsSync(prodDir)) {
    const productions = join(storeRoot, 'productions')
    const dirs = existsSync(productions)
      ? readdirSync(productions).filter(n => n.startsWith('production-')) : []
    if (dirs.length === 1) prodDir = join(productions, dirs[0])
  }
  if (!prodDir || !existsSync(join(prodDir, 'provenance-manifest.json'))) {
    return fail('export_production_missing')
  }
  let manifest
  try {
    manifest = JSON.parse(readFileSync(
      join(prodDir, 'provenance-manifest.json'), 'utf8'))
  } catch { return fail('export_manifest_malformed') }
  // Round 107: portable export is distribution. The production
  // directory is rescanned now through the Round 106 gate; a dirty
  // (residue/missing/truncated) or revoked production is refused by
  // name before any bundle bytes are built -- a stale clean claim
  // in the manifest never exports.
  const distribution = evaluateProductionDistribution(prodDir, {
    authorizationCurrentlyValid,
    extraRegistered: distributionExtraRegistered })
  if (!distribution.allowed) {
    return fail('export_distribution_denied', {
      reason: distribution.reason,
      detail: distribution.detail ?? null,
      unregistered: distribution.unregistered
        ?? distribution.topologyAttestation?.unregistered ?? [],
      missing: distribution.missing
        ?? distribution.topologyAttestation?.missing ?? [],
      topologyAttestation: distribution.topologyAttestation ?? null })
  }
  const entries = [
    { path: 'ledgers/pending.jsonl', class: 'pending-ledger',
      schema: 'dsh-pending-operation/1',
      sourcePath: ledgerPaths['pending-ledger'] },
    { path: 'ledgers/state.jsonl', class: 'state-ledger',
      schema: 'dsh-operation-state/1',
      sourcePath: ledgerPaths['state-ledger'] },
    { path: 'ledgers/journal.jsonl', class: 'journal-ledger',
      schema: 'dsh-operation-journal/1',
      sourcePath: ledgerPaths['journal-ledger'] },
    { path: 'production/provenance-manifest.json',
      class: 'provenance-manifest', schema: 'dsh-provenance-manifest/1',
      sourcePath: join(prodDir, 'provenance-manifest.json') },
  ]
  if (receipt) {
    entries.push({ path: 'production/commit-receipt.json',
      class: 'commit-receipt', schema: 'dsh-commit-receipt/1',
      json: receipt })
  }
  entries.push({
    path: 'production/output-artifact-digest.json',
    class: 'output-artifact-digest', schema: 'dsh-artifact-digest/1',
    json: {
      artifactDigest: manifest.outputDigest ?? null,
      outputRef: manifest.outputRef ?? null,
      productionIdentity: manifest.identity ?? null,
      bindingDigest: manifest.bindingDigest ?? null,
      packetDigest: manifest.packetDigest ?? null,
      manifestDigest: manifest.manifestDigest ?? null,
    },
  })
  if (includeArtifactBytes && manifest.outputRef) {
    const artifactPath = join(prodDir, basename(manifest.outputRef))
    if (existsSync(artifactPath)) {
      entries.push({
        path: 'blobs/sha256/' + String(manifest.outputDigest).replace(/^sha256:/, ''),
        class: 'artifact-bytes', schema: 'application/octet-stream',
        sourcePath: artifactPath,
      })
    }
  }
  for (const [file, cls, schema] of [
    ['visual-attestation.json', 'visual-attestation',
      'visual-verification-attestation/1'],
    ['production-attestation-v2.json', 'production-attestation',
      'production-verification-attestation/2'],
    ['production-attestation-v3.json', 'production-attestation',
      'production-verification-attestation/3'],
  ]) {
    const path = join(prodDir, file)
    if (existsSync(path)) {
      entries.push({ path: 'attestations/' + file, class: cls, schema,
        sourcePath: path })
    }
  }
  entries.push({
    path: 'production/topology-attestation.json',
    class: 'topology-attestation',
    schema: 'dsh-production-topology-reconciliation/1',
    json: distribution.topologyAttestation })
  // Round 108: bind the segment provenance receipt (permit +
  // shot-table + per-segment digests, Round 107) into the bundle.
  // Caller-supplied wins; otherwise the receipt file beside the
  // manifest is picked up. A supplied/on-disk receipt that does
  // not verify against itself, the manifest segments, the shot
  // table or this operation is refused by name -- never exported
  // as decoration. requireSegmentProvenanceReceipt makes it
  // mandatory.
  let receiptEntry = segmentProvenanceReceipt
  if (!receiptEntry) {
    const receiptPath = join(prodDir, PRODUCTION_SEGMENT_RECEIPT_FILE)
    if (existsSync(receiptPath)) {
      try {
        receiptEntry = JSON.parse(readFileSync(receiptPath, 'utf8'))
      } catch {
        return fail('export_segment_provenance_receipt_malformed')
      }
    }
  }
  if (!receiptEntry && requireSegmentProvenanceReceipt) {
    return fail('export_segment_provenance_receipt_required')
  }
  if (receiptEntry) {
    if (receiptEntry.operationId && receiptEntry.operationId !== opId) {
      return fail('export_segment_provenance_receipt_invalid', {
        reason: 'segment_provenance_receipt_operation_mismatch',
        receiptOperationId: receiptEntry.operationId, operationId: opId })
    }
    const manifestShotDigest = manifest.shotTable?.digest ?? null
    const verified = verifySegmentProvenanceReceipt(receiptEntry, {
      segmentRecords: (manifest.segments?.length
        || receiptEntry.segments?.length)
        ? (manifest.segments ?? []) : null,
      shotTableDigest: manifestShotDigest !== null
        ? manifestShotDigest : undefined })
    if (!verified.ok) {
      return fail('export_segment_provenance_receipt_invalid', {
        reason: verified.code })
    }
    entries.push({
      path: 'production/segment-provenance-receipt.json',
      class: 'segment-provenance-receipt',
      schema: 'dsh-segment-provenance-receipt/1',
      json: receiptEntry })
  }
  const verifierRows = verifierInputs ?? [{
    id: 'dsh-portable-evidence-verifier', version: 1,
  }]
  entries.push({ path: 'evidence/verifier-identity.json',
    class: 'verifier-identity', schema: 'dsh-verifier-identity/1',
    json: { verifiers: verifierRows } })
  if (policyInputs.length) {
    entries.push({ path: 'evidence/policy-corpus.json',
      class: 'policy-corpus', schema: 'dsh-policy-corpus/1',
      json: { policyInputs } })
  }
  if (durabilityProfile) {
    entries.push({ path: 'evidence/durability.json',
      class: 'durability-profile', schema: 'dsh-durability-profile/1',
      json: durabilityProfile })
  }
  for (const [records, path, cls, schema] of [
    [evidenceEnvelopes, 'evidence/envelopes.jsonl', 'evidence-envelope',
      'dsh-evidence-envelope/1'],
    [issuanceRecords, 'ledgers/issuance.jsonl', 'issuance-lineage',
      'dsh-issuance-registration/1'],
    [revocationRecords, 'ledgers/revocation.jsonl', 'revocation-lineage',
      'dsh-revocation-record/1'],
    [shadowRecords, 'evidence/shadow.jsonl', 'shadow-evaluation',
      'dsh-shadow-record/1'],
    [calibrationRecords, 'evidence/calibration.jsonl', 'calibration',
      'dsh-calibration-record/1'],
  ]) {
    if (Array.isArray(records)) {
      entries.push({ path, class: cls, schema, bytes: jsonlBytes(records) })
    }
  }
  entries.push(...extraEntries, ...withheld)
  const snapshot = {
    operationId: opId,
    productionIdentity: manifest.identity ?? null,
    manifestDigest: manifest.manifestDigest ?? null,
    topologyReconciliationDigest:
      distribution.topologyAttestation?.reconciliationDigest ?? null,
    segmentProvenanceReceiptDigest:
      receiptEntry?.receiptDigest ?? null,
    intentRecordDigest: intent?.recordDigest ?? null,
    receiptRecordDigest: receipt?.recordDigest ?? null,
    ledgers: {
      pending: ledgerSnapshot(ledgerBytes['pending-ledger'].bytes),
      state: ledgerSnapshot(ledgerBytes['state-ledger'].bytes),
      journal: ledgerSnapshot(ledgerBytes['journal-ledger'].bytes),
    },
  }
  const input = {
    subject: {
      operationId: opId,
      productionIdentity: manifest.identity ?? null,
      bindingDigest: manifest.bindingDigest ?? null,
      packetDigest: manifest.packetDigest ?? null,
      outputDigest: manifest.outputDigest ?? null,
    },
    snapshot,
    claims: claims ?? [{
      claimId: 'production-integrity',
      profileId: 'production-integrity', profileVersion: 1,
      expectedClassification: receipt ? 'committed' : null,
    }],
    entries, policyInputs, verifierInputs: verifierRows,
    artifactReferences: [{
      artifactDigest: manifest.outputDigest ?? null,
      bytesIncluded: !!includeArtifactBytes,
    }],
    beforeFinalize,
  }
  return outputPath
    ? exportPortableEvidenceToFile(input, outputPath)
    : createPortableEvidenceBundle(input)
}
