// Round 24 (GPT backend review): actual render consumption
// verification + atomic production commit. Prove pixels, not
// paperwork. The executor owns the trust boundary: bound assets are
// privately copied (hardlink rejected, GPT A), hashed by fd, and
// only executor-issued staged handles reach the renderer (B1/B2);
// segment bytes are rehashed before assembly (B4); publication is
// one atomic directory rename, never independent output/manifest
// renames (B5/GPT C); revocation and commit share one synchronous
// serialization point with a single-use permit (B6/GPT D); cached
// segments are untrusted until reverified (B7/GPT E); recovery
// derives truth from durable filesystem evidence (B8). COMMITTED is
// a transaction state, not an evidence grade (GPT 1).
import { createHash, randomUUID } from 'node:crypto'
import {
  closeSync, copyFileSync, existsSync, fstatSync, fsyncSync, lstatSync, mkdirSync,
  openSync, readFileSync, readSync, readdirSync, renameSync, rmSync,
  statSync, writeFileSync, chmodSync, constants,
} from 'node:fs'
import { basename, dirname, extname, join, resolve } from 'node:path'
import { execFileSync } from 'node:child_process'
import { verifyBindingRecord } from './packet-render-continuity.js'
import { auditArtifactTopology, compileShotTable } from './artifact-topology-gate.js'
import { sanitizeString } from './core/spec-engine.js'

const SHA256_RE = /^[0-9a-f]{64}$/
const normHash = v => { const s = sanitizeString(v, { fallback: '', maxLength: 128 }).toLowerCase(); return SHA256_RE.test(s) ? s : '' }
const domainHash = (domain, value) => createHash('sha256').update(`${domain}\n${JSON.stringify(value)}`).digest('hex')
const fail = (code, extra = {}) => ({ ok: false, code, ...extra })

export function hashFileByFd(path) {
  const fd = openSync(path, constants.O_RDONLY | (constants.O_NOFOLLOW ?? 0))
  try {
    const before = fstatSync(fd)
    if (!before.isFile()) throw new Error('not_regular_file')
    const hash = createHash('sha256')
    const buf = Buffer.alloc(1024 * 1024)
    let n
    while ((n = readSync(fd, buf, 0, buf.length, null)) > 0) hash.update(buf.subarray(0, n))
    const after = fstatSync(fd)
    if (before.dev !== after.dev || before.ino !== after.ino || before.size !== after.size
      || before.mtimeMs !== after.mtimeMs) throw new Error('file_mutated_during_hash')
    return { sha256: hash.digest('hex'), dev: after.dev, ino: after.ino, sizeBytes: after.size }
  } finally { closeSync(fd) }
}

function fsyncDir(dir) {
  try { const fd = openSync(dir, constants.O_RDONLY); try { fsyncSync(fd) } finally { closeSync(fd) } } catch {}
}
function writeDurable(path, data) {
  const fd = openSync(path, constants.O_WRONLY | constants.O_CREAT | constants.O_EXCL, 0o600)
  try { writeFileSync(fd, data); fsyncSync(fd) } finally { closeSync(fd) }
}

// --- Staged input consumption (GPT A, B1/B2/B3) ---
// assetsById: { assetId: { path } } local source paths. Every bound
// asset is copied byte-for-byte into a private 0700 staging dir,
// hashed by fd, and must equal the binding contentDigest. The
// renderer only ever receives executor-issued handles.
const stagedHandles = new Map()
export function stageBoundInputs({ bindingRecord, assetsById = {}, stagingRoot, verifierId = 'dsh-staging-v1' } = {}) {
  if (!bindingRecord?.bindings?.length) return fail('binding_record_missing')
  if (!stagingRoot) return fail('staging_root_required')
  mkdirSync(stagingRoot, { recursive: true, mode: 0o700 })
  const dir = join(resolve(stagingRoot), `stage-${randomUUID()}`)
  mkdirSync(dir, { mode: 0o700 })
  const staged = []
  for (const b of bindingRecord.bindings) {
    const src = assetsById[b.assetId]?.path
    if (!src || !existsSync(src)) { rmSync(dir, { recursive: true, force: true }); return fail('bound_asset_source_missing', { shotId: b.shotId, assetId: b.assetId }) }
    const lst = lstatSync(src)
    if (lst.isSymbolicLink() || !lst.isFile()) { rmSync(dir, { recursive: true, force: true }); return fail('bound_asset_not_regular_file', { shotId: b.shotId }) }
    const stagedPath = join(dir, `${b.shotId}-${b.assetId}${extname(src) || '.bin'}`)
    copyFileSync(src, stagedPath, constants.COPYFILE_EXCL)
    chmodSync(stagedPath, 0o400)
    let hashed
    try { hashed = hashFileByFd(stagedPath) } catch (e) {
      rmSync(dir, { recursive: true, force: true })
      return fail('staged_hash_failed', { shotId: b.shotId, reason: String(e.message) })
    }
    if (normHash(b.contentDigest) && hashed.sha256 !== normHash(b.contentDigest)) {
      rmSync(dir, { recursive: true, force: true })
      return fail('staged_digest_mismatch_substitution', { shotId: b.shotId, assetId: b.assetId })
    }
    const handle = `staged://${randomUUID()}`
    const record = {
      shotId: b.shotId, assetId: b.assetId, handle, stagedPath,
      dev: hashed.dev, ino: hashed.ino, sizeBytes: hashed.sizeBytes,
      sourceEvidence: {
        method: 'staged-input-sha256', verifierId,
        consumedDigest: hashed.sha256, stagedRef: handle,
      },
    }
    stagedHandles.set(handle, record)
    staged.push(record)
  }
  return { ok: true, stagingDir: dir, staged }
}

// Renderer boundary: only executor-issued handles resolve. Arbitrary
// paths (incl. the original source path) are refused (P0-04/P0-25).
export function resolveStagedHandle(handle) {
  const rec = stagedHandles.get(handle)
  if (!rec) return fail('staged_handle_not_issued_by_executor')
  return { ok: true, path: rec.stagedPath, shotId: rec.shotId, assetId: rec.assetId }
}

// Post-render rehash: mutation/replacement/identity change fails.
export function verifyStagedInputs(staged = []) {
  const violations = []
  for (const rec of staged) {
    try {
      const lst = lstatSync(rec.stagedPath)
      if (lst.isSymbolicLink() || !lst.isFile()) { violations.push({ code: 'staged_not_regular_file', shotId: rec.shotId }); continue }
      const hashed = hashFileByFd(rec.stagedPath)
      if (hashed.dev !== rec.dev || hashed.ino !== rec.ino) violations.push({ code: 'staged_identity_changed', shotId: rec.shotId })
      else if (hashed.sha256 !== rec.sourceEvidence.consumedDigest) violations.push({ code: 'staged_bytes_mutated_after_hash', shotId: rec.shotId })
    } catch { violations.push({ code: 'staged_missing_or_unreadable', shotId: rec.shotId }) }
  }
  return { ok: violations.length === 0, violations }
}

// --- Segment provenance (B4/B9) ---
export function recordSegmentProvenance({ bindingRecord, shotId, segmentPath, consumedDigest, frameCount = null, fps = null, realization = null, rendererIdentity = null } = {}) {
  const binding = bindingRecord?.bindings?.find(b => b.shotId === shotId)
  if (!binding) return fail('segment_shot_not_bound', { shotId })
  if (normHash(consumedDigest) !== normHash(binding.contentDigest)) {
    return fail('segment_consumed_digest_mismatch', { shotId })
  }
  let hashed
  try { hashed = hashFileByFd(segmentPath) } catch (e) { return fail('segment_hash_failed', { shotId, reason: String(e.message) }) }
  const record = {
    shotId, assetId: binding.assetId,
    packetDigest: bindingRecord.packetDigest, bindingDigest: bindingRecord.bindingDigest,
    consumedDigest: normHash(consumedDigest),
    segmentRef: basename(segmentPath), segmentOutputDigest: hashed.sha256,
    sizeBytes: hashed.sizeBytes, frameCount, fps, realization, rendererIdentity,
  }
  record.segmentProvenanceDigest = domainHash('DSH-SEGMENT-PROVENANCE-V1', record)
  return { ok: true, record }
}

// Assembly gate: rehash actual segment bytes; tamper after hashing
// refuses assembly (P0-06). Cached segments need full provenance +
// current authorization revalidation (GPT E, P0-15/16/17).
export function verifySegmentForAssembly({ record, segmentPath, bindingRecord, authorizationRevalidated = false } = {}) {
  if (!record?.segmentProvenanceDigest) return fail('segment_provenance_missing')
  const { segmentProvenanceDigest, ...rest } = record
  if (domainHash('DSH-SEGMENT-PROVENANCE-V1', rest) !== segmentProvenanceDigest) return fail('segment_provenance_digest_mismatch')
  if (record.bindingDigest !== bindingRecord?.bindingDigest || record.packetDigest !== bindingRecord?.packetDigest) {
    return fail('segment_packet_binding_mismatch')
  }
  const binding = bindingRecord.bindings.find(b => b.shotId === record.shotId)
  if (!binding || normHash(record.consumedDigest) !== normHash(binding.contentDigest)) {
    return fail('segment_consumption_provenance_mismatch')
  }
  if (!authorizationRevalidated) return fail('segment_reuse_requires_authorization_revalidation')
  let hashed
  try { hashed = hashFileByFd(segmentPath) } catch { return fail('segment_missing_or_unreadable') }
  if (hashed.sha256 !== record.segmentOutputDigest) return fail('segment_bytes_tampered_after_hash')
  return { ok: true }
}

// --- Round 102: deliverable precheck (topology + shot table) ---
// Runs BEFORE any claim/txn side effect in commitProduction: a
// generated-film deliverable that violates the flat 1-4 file
// topology, or a shot table that does not tile, never reaches the
// commit serialization point. Both inputs are optional (legacy
// callers unchanged); when present they are loud, never repaired,
// and their summaries are bound into the provenance manifest.
export function summarizeShotTableBinding(shotTable) {
  if (shotTable === null || shotTable === undefined) return { ok: true, shotTable: null }
  let compiled = shotTable
  if (Array.isArray(shotTable.rows) && shotTable.rows.length) {
    // Recompile from rows: a claimed digest must match its rows.
    compiled = compileShotTable({ shots: shotTable.rows, fps: shotTable.fps ?? 30 })
    if (!compiled.ok) return fail('shot_table_invalid', { errors: compiled.errors })
    if (shotTable.digest && shotTable.digest !== compiled.digest) {
      return fail('shot_table_digest_mismatch',
        { claimed: shotTable.digest, computed: compiled.digest })
    }
  } else if (Array.isArray(shotTable.shots)) {
    compiled = compileShotTable(shotTable)
    if (!compiled.ok) return fail('shot_table_invalid', { errors: compiled.errors })
  } else if (shotTable.ok === false) {
    return fail('shot_table_invalid', { errors: shotTable.errors ?? [] })
  } else if (!normHash(shotTable.digest)) {
    return fail('shot_table_digest_missing')
  }
  return { ok: true, shotTable: {
    digest: normHash(compiled.digest), shotCount: compiled.shotCount ?? null,
    durationSec: compiled.durationSec ?? null,
    totalFrames: compiled.totalFrames ?? null, fps: compiled.fps ?? null,
  } }
}
export function precheckProductionDeliverable({ deliverable = null, shotTable = null } = {}) {
  let artifactTopology = null
  if (deliverable !== null && deliverable !== undefined) {
    const files = Array.isArray(deliverable) ? deliverable : deliverable.files
    const opts = Array.isArray(deliverable) ? {} : deliverable
    const audit = auditArtifactTopology(files ?? [], opts)
    if (!audit.ok) {
      return fail('artifact_topology_violation', { violations: audit.violations })
    }
    artifactTopology = { entry: audit.entry, fileCount: audit.fileCount,
      countedFiles: audit.countedFiles, totalBytes: audit.totalBytes,
      maxFiles: audit.maxFiles, maxDepth: audit.maxDepth }
  }
  const shot = summarizeShotTableBinding(shotTable)
  if (!shot.ok) return shot
  return { ok: true, artifactTopology, shotTable: shot.shotTable }
}

// --- Atomic production commit (GPT C/D, B5/B6/B8/B9) ---
export function productionIdentity({ packetDigest, bindingDigest, outputDigest }) {
  return domainHash('DSH-PRODUCTION-V1', { packetDigest, bindingDigest, outputDigest })
}

function readJsonSafe(path) { try { return JSON.parse(readFileSync(path, 'utf8')) } catch { return null } }

// Verify a published production directory from durable evidence only.
export function verifyCommittedProduction(dir) {
  const manifest = readJsonSafe(join(dir, 'provenance-manifest.json'))
  if (!manifest) return fail('committed_manifest_missing_or_malformed')
  const { manifestDigest, ...rest } = manifest
  if (domainHash('DSH-PROVENANCE-MANIFEST-V1', rest) !== manifestDigest) return fail('committed_manifest_digest_mismatch')
  const outputPath = join(dir, manifest.outputRef ?? '')
  if (!manifest.outputRef || !existsSync(outputPath)) return fail('committed_output_missing')
  let hashed
  try { hashed = hashFileByFd(outputPath) } catch { return fail('committed_output_unreadable') }
  if (hashed.sha256 !== manifest.outputDigest) return fail('committed_output_digest_mismatch')
  for (const seg of manifest.segments ?? []) {
    if (!seg.segmentOutputDigest || !seg.consumedDigest || !seg.shotId) return fail('committed_segment_provenance_incomplete')
  }
  // Round 102: bound topology/shot summaries must stay well-formed.
  if (manifest.artifactTopology
      && (!Number.isInteger(manifest.artifactTopology.countedFiles)
        || manifest.artifactTopology.countedFiles > (manifest.artifactTopology.maxFiles ?? 4))) {
    return fail('committed_artifact_topology_invalid')
  }
  if (manifest.shotTable && !normHash(manifest.shotTable.digest)) {
    return fail('committed_shot_table_digest_invalid')
  }
  return { ok: true, manifest, state: 'COMMITTED' }
}

// --- Round 105: post-commit topology reconciliation ---
// The precheck (Round 102) audits the declared deliverable listing;
// this rescans the actual published directory and reconciles it
// against the manifest registration (outputRef + manifest itself,
// plus any caller-registered extras). Residue dropped into the
// production dir after commit, or a registered file gone missing,
// is loud by name -- never silently absorbed. Bounded walk;
// symlinks are counted, never followed.
export function scanCommittedProductionDir(dir, { maxFiles = 500, maxDepth = 4 } = {}) {
  const files = []
  let symlinkCount = 0
  let truncated = false
  const walk = (abs, rel, depth) => {
    let entries
    try { entries = readdirSync(abs, { withFileTypes: true }) }
    catch (e) { throw Object.assign(new Error('committed_dir_unreadable'), { cause: e }) }
    for (const entry of entries) {
      const childRel = rel ? `${rel}/${entry.name}` : entry.name
      if (entry.isSymbolicLink()) { symlinkCount++; files.push(childRel); continue }
      if (entry.isDirectory()) {
        if (depth >= maxDepth) { truncated = true; continue }
        walk(join(abs, entry.name), childRel, depth + 1)
      } else if (entry.isFile()) {
        files.push(childRel)
      }
      if (files.length >= maxFiles) { truncated = true; return }
    }
  }
  walk(resolve(dir), '', 0)
  return { files: files.sort(), symlinkCount, truncated }
}
// Round 106: attestation files written beside the manifest by the
// verification chain are registered by name when present, so a
// verified production does not read as dirty residue -- and any
// other file still does. The reconciliation is bound into a
// digest-sealed topology attestation fragment (attestation files
// themselves excluded from the fragment, so writing the attestation
// never changes the fragment it carries).
export const PRODUCTION_ATTESTATION_FILES = Object.freeze([
  'visual-attestation.json', 'production-attestation-v2.json',
  'production-attestation-v3.json'])
// Round 108: the segment provenance receipt written beside the
// manifest is likewise a known registered production file (it is
// bound into portable exports), not dirty residue.
export const PRODUCTION_SEGMENT_RECEIPT_FILE =
  'segment-provenance-receipt.json'
export function summarizeTopologyReconciliation(reconciliation,
  { identity = null, manifestDigest = null, outputDigest = null } = {}) {
  const r = reconciliation || {}
  const attestationFiles = r.attestationFiles || []
  const body = {
    kind: 'production-topology-reconciliation', version: 1,
    identity, manifestDigest, outputDigest,
    scanned: r.scanned === true,
    clean: r.scanned === true && !r.truncated
      && !(r.unregistered || []).length && !(r.missing || []).length,
    registered: (r.registered || []).filter(f => !attestationFiles.includes(f)),
    actualFileCount: Math.max(0,
      (r.actualFileCount || 0) - attestationFiles.length),
    unregistered: r.unregistered || [], missing: r.missing || [],
    symlinkCount: r.symlinkCount || 0, truncated: r.truncated === true,
  }
  return { ...body,
    reconciliationDigest: domainHash('DSH-TOPOLOGY-RECONCILIATION-V1', body) }
}
export function verifyTopologyAttestation(attestation,
  { identity = null, manifestDigest = null, outputDigest = null } = {}) {
  if (!attestation || attestation.kind !== 'production-topology-reconciliation'
      || attestation.version !== 1
      || !normHash(attestation.reconciliationDigest)) {
    return fail('production_topology_attestation_malformed')
  }
  const { reconciliationDigest, ...body } = attestation
  if (domainHash('DSH-TOPOLOGY-RECONCILIATION-V1', body) !== reconciliationDigest) {
    return fail('production_topology_attestation_digest_mismatch')
  }
  const expectedClean = body.scanned === true && !body.truncated
    && !(body.unregistered || []).length && !(body.missing || []).length
  if (body.clean !== expectedClean) {
    return fail('production_topology_attestation_clean_inconsistent')
  }
  if (identity && body.identity && body.identity !== identity) {
    return fail('production_topology_attestation_identity_mismatch')
  }
  if (manifestDigest && body.manifestDigest
      && body.manifestDigest !== manifestDigest) {
    return fail('production_topology_attestation_manifest_mismatch')
  }
  if (outputDigest && body.outputDigest && body.outputDigest !== outputDigest) {
    return fail('production_topology_attestation_output_mismatch')
  }
  return { ok: true, clean: body.clean }
}
export function reverifyCommittedProductionTopology(dir,
  { extraRegistered = [], maxFiles = 500, maxDepth = 4 } = {}) {
  const manifest = readJsonSafe(join(dir, 'provenance-manifest.json'))
  if (!manifest) return fail('committed_manifest_missing_or_malformed')
  const baseRegistered = [...new Set([manifest.outputRef,
    'provenance-manifest.json', ...extraRegistered].filter(Boolean))].sort()
  const binding = { identity: manifest.identity ?? null,
    manifestDigest: manifest.manifestDigest ?? null,
    outputDigest: manifest.outputDigest ?? null }
  let scan
  try { scan = scanCommittedProductionDir(dir, { maxFiles, maxDepth }) }
  catch {
    const reconciliation = { scanned: false, registered: baseRegistered,
      attestationFiles: [] }
    return fail('committed_topology_dir_unreadable',
      { reconciliation,
        topologyAttestation: summarizeTopologyReconciliation(
          reconciliation, binding) })
  }
  const attestationFiles = PRODUCTION_ATTESTATION_FILES
    .filter(f => scan.files.includes(f))
  const receiptFiles = scan.files.includes(
    PRODUCTION_SEGMENT_RECEIPT_FILE)
    ? [PRODUCTION_SEGMENT_RECEIPT_FILE] : []
  const registered = [...new Set([...baseRegistered,
    ...attestationFiles, ...receiptFiles])].sort()
  const actual = new Set(scan.files)
  const unregistered = scan.files.filter(f => !registered.includes(f))
  const missing = baseRegistered.filter(f => !actual.has(f))
  const reconciliation = { scanned: true, registered, attestationFiles,
    actualFileCount: scan.files.length, unregistered, missing,
    symlinkCount: scan.symlinkCount, truncated: scan.truncated }
  const topologyAttestation = summarizeTopologyReconciliation(
    reconciliation, binding)
  if (scan.truncated) {
    return fail('committed_topology_scan_truncated',
      { reconciliation, topologyAttestation })
  }
  if (unregistered.length) {
    return fail('committed_topology_unregistered_file',
      { unregistered, reconciliation, topologyAttestation })
  }
  if (missing.length) {
    return fail('committed_topology_registered_file_missing',
      { missing, reconciliation, topologyAttestation })
  }
  return { ok: true, reconciliation, topologyAttestation }
}

// Synchronous commit: authorization revalidation, permit consumption
// and the atomic directory rename share one serialization point —
// no await anywhere in this function (GPT D). `authorize` is a sync
// callback returning {ok, generation}; `barriers` are test-only
// hooks at the real synchronization boundary (GPT 4).
const consumedPermits = new Set()
export function commitProduction({
  destRoot, packet, bindingRecord, segmentRecords = [], finalOutputPath,
  authorize, evidenceGrade = 'artifact_verified', now = null, barriers = {},
  trustCheck = null, trustEvidence = null, deliverable = null, shotTable = null,
} = {}) {
  // Round 102 precheck first: no claim/txn/dir side effects on failure.
  const precheck = precheckProductionDeliverable({ deliverable, shotTable })
  if (!precheck.ok) return precheck
  const base = verifyBindingRecord(packet, bindingRecord)
  if (!base.ok) return fail('binding_record_invalid', { violations: base.violations })
  if (segmentRecords.length !== bindingRecord.bindings.length) return fail('segment_records_incomplete')
  for (const rec of segmentRecords) {
    if (rec.bindingDigest !== bindingRecord.bindingDigest) return fail('segment_binding_mismatch', { shotId: rec.shotId })
  }
  let outputHash
  try { outputHash = hashFileByFd(finalOutputPath) } catch { return fail('final_output_unreadable') }
  const outputDigest = outputHash.sha256
  const identity = productionIdentity({
    packetDigest: bindingRecord.packetDigest, bindingDigest: bindingRecord.bindingDigest, outputDigest,
  })
  const root = resolve(destRoot)
  mkdirSync(root, { recursive: true, mode: 0o700 })
  const finalDir = join(root, `production-${bindingRecord.bindingDigest.slice(0, 16)}`)
  const claimPath = join(root, `.claim-${bindingRecord.bindingDigest.slice(0, 16)}.json`)

  // Existing publication: idempotent if same identity, conflict if
  // same binding different output, quarantine if malformed (GPT C).
  if (existsSync(finalDir)) {
    const existing = verifyCommittedProduction(finalDir)
    if (!existing.ok) return fail('existing_production_malformed_quarantine', { reason: existing.code })
    if (existing.manifest.identity === identity) {
      const topology = reverifyCommittedProductionTopology(finalDir)
      if (!topology.ok) {
        return fail('existing_production_topology_dirty',
          { reason: topology.code, identity, dir: finalDir,
            reconciliation: topology.reconciliation ?? null,
            topologyAttestation: topology.topologyAttestation ?? null })
      }
      return { ok: true, state: 'COMMITTED', idempotent: true, identity, dir: finalDir, manifest: existing.manifest,
        topologyReconciliation: topology.reconciliation,
        topologyAttestation: topology.topologyAttestation }
    }
    return fail('commit_conflict_same_binding_different_output', { identity })
  }
  // Exclusive claim per binding.
  try {
    writeDurable(claimPath, JSON.stringify({ identity, bindingDigest: bindingRecord.bindingDigest, claimedAt: now }))
  } catch {
    const claim = readJsonSafe(claimPath)
    if (claim?.identity === identity && existsSync(finalDir)) {
      const existing = verifyCommittedProduction(finalDir)
      if (existing.ok) {
        const topology = reverifyCommittedProductionTopology(finalDir)
        if (!topology.ok) {
          return fail('existing_production_topology_dirty',
            { reason: topology.code, identity, dir: finalDir,
              reconciliation: topology.reconciliation ?? null,
              topologyAttestation: topology.topologyAttestation ?? null })
        }
        return { ok: true, state: 'COMMITTED', idempotent: true, identity, dir: finalDir, manifest: existing.manifest,
          topologyReconciliation: topology.reconciliation,
          topologyAttestation: topology.topologyAttestation }
      }
    }
    if (claim && claim.identity !== identity) return fail('commit_conflict_same_binding_different_output', { identity })
    return fail('commit_claim_held_by_other_attempt', { identity })
  }

  const txnDir = join(root, `.txn-${identity.slice(0, 16)}-${randomUUID().slice(0, 8)}`)
  mkdirSync(txnDir, { mode: 0o700 })
  const outputRef = `output${extname(finalOutputPath) || '.mp4'}`
  copyFileSync(finalOutputPath, join(txnDir, outputRef), constants.COPYFILE_EXCL)
  const copied = hashFileByFd(join(txnDir, outputRef))
  if (copied.sha256 !== outputDigest) { rmSync(txnDir, { recursive: true, force: true }); return fail('final_output_tampered_during_commit') }
  const manifest = {
    schemaVersion: 1, identity,
    packetDigest: bindingRecord.packetDigest, bindingDigest: bindingRecord.bindingDigest,
    outputRef, outputDigest, evidenceGrade,
    authorizationStatusAtCommit: 'valid_at_commit',
    segments: segmentRecords.map(r => ({
      shotId: r.shotId, assetId: r.assetId, consumedDigest: r.consumedDigest,
      segmentOutputDigest: r.segmentOutputDigest, segmentProvenanceDigest: r.segmentProvenanceDigest,
      frameCount: r.frameCount, fps: r.fps, rendererIdentity: r.rendererIdentity,
    })),
    committedAt: now,
    // Round 32: trust evidence snapshot at commit (closure/revocation
    // heads + honest local labels). Historical record; later
    // revocations reclassify via append-only trust assessments,
    // never by rewriting this manifest.
    trustEvidence: trustEvidence ?? null,
    // Round 102: topology audit + shot-table digest bound at commit.
    artifactTopology: precheck.artifactTopology,
    shotTable: precheck.shotTable,
  }
  manifest.manifestDigest = domainHash('DSH-PROVENANCE-MANIFEST-V1', manifest)
  writeDurable(join(txnDir, 'provenance-manifest.json'), JSON.stringify(manifest, null, 2))
  fsyncDir(txnDir)
  barriers.beforePublication?.()

  // --- serialization point: sync authorize -> permit -> rename ---
  const auth = typeof authorize === 'function' ? authorize() : { ok: false }
  if (!auth?.ok) {
    const quarantineDir = join(root, `quarantine-${identity.slice(0, 16)}`)
    if (!existsSync(quarantineDir)) renameSync(txnDir, quarantineDir)
    else rmSync(txnDir, { recursive: true, force: true })
    rmSync(claimPath, { force: true })
    return fail('authorization_revoked_before_commit', { state: 'PENDING', authorizationStatus: 'revoked_before_commit', quarantined: true, identity })
  }
  // Round 32 RB-1/RB-3: final trust revalidation inside the same
  // serialization point. Revocation serializing first rejects the
  // commit; commit serializing first is historically accepted and a
  // later revocation only creates a trust assessment.
  if (typeof trustCheck === 'function') {
    const trust = trustCheck()
    if (!trust?.ok) {
      const quarantineDir = join(root, `quarantine-${identity.slice(0, 16)}`)
      if (!existsSync(quarantineDir)) renameSync(txnDir, quarantineDir)
      else rmSync(txnDir, { recursive: true, force: true })
      rmSync(claimPath, { force: true })
      return fail('trust_revalidation_failed_at_commit',
        { state: 'PENDING', reason: trust?.code ?? 'trust_check_failed',
          hits: trust?.hits ?? [], quarantined: true, identity })
    }
  }
  const permitId = domainHash('DSH-COMMIT-PERMIT-V1', {
    identity, bindingDigest: bindingRecord.bindingDigest, outputDigest, generation: auth.generation ?? null,
  })
  if (consumedPermits.has(permitId)) return fail('commit_permit_already_consumed', { identity })
  consumedPermits.add(permitId)
  renameSync(txnDir, finalDir)
  fsyncDir(root)
  barriers.afterPublication?.()
  const verified = verifyCommittedProduction(finalDir)
  if (!verified.ok) return fail('published_production_failed_verification', { reason: verified.code, identity })
  // Round 105: rescan the published directory itself. Publication
  // already happened, so a dirty reconciliation is reported loud
  // with the dir named -- history is not rewritten to hide it.
  const topology = reverifyCommittedProductionTopology(finalDir)
  if (!topology.ok) {
    return fail('published_production_topology_reconciliation_failed',
      { reason: topology.code, identity, dir: finalDir,
        reconciliation: topology.reconciliation ?? null,
        topologyAttestation: topology.topologyAttestation ?? null })
  }
  return {
    ok: true, state: 'COMMITTED', idempotent: false, identity, dir: finalDir,
    manifest, authorizationStatus: 'valid_at_commit',
    topologyReconciliation: topology.reconciliation,
    topologyAttestation: topology.topologyAttestation,
  }
}

// Round 107: segment provenance receipt -- the render permit, the
// shot-table digest and every segment provenance digest sealed in
// one digest, so assembly can prove the segments it consumes are
// exactly the ones the single-use permit authorized rendering.
export function summarizeSegmentProvenanceReceipt(segmentRecords = [],
  { operationId = null, shotTableDigest = null,
    executionPermitId = null } = {}) {
  const segments = (Array.isArray(segmentRecords) ? segmentRecords : [])
    .map(r => ({ shotId: r?.shotId ?? null,
      segmentOutputDigest: r?.segmentOutputDigest ?? null,
      segmentProvenanceDigest: r?.segmentProvenanceDigest ?? null,
      consumedDigest: r?.consumedDigest ?? null }))
  const body = { kind: 'segment-provenance-receipt', version: 1,
    operationId, shotTableDigest: shotTableDigest ?? null,
    executionPermitId: executionPermitId ?? null,
    permitConsumed: Boolean(executionPermitId), segments }
  return { ...body,
    receiptDigest: domainHash('DSH-SEGMENT-PROVENANCE-RECEIPT-V1', body) }
}
export function verifySegmentProvenanceReceipt(receipt,
  { segmentRecords = null, shotTableDigest = undefined,
    executionPermitId = undefined } = {}) {
  if (!receipt || receipt.kind !== 'segment-provenance-receipt'
      || receipt.version !== 1 || !normHash(receipt.receiptDigest)
      || !Array.isArray(receipt.segments)) {
    return fail('segment_provenance_receipt_malformed')
  }
  const { receiptDigest, ...body } = receipt
  if (domainHash('DSH-SEGMENT-PROVENANCE-RECEIPT-V1', body)
      !== receiptDigest) {
    return fail('segment_provenance_receipt_digest_mismatch')
  }
  if (shotTableDigest !== undefined
      && (receipt.shotTableDigest ?? null) !== (shotTableDigest ?? null)) {
    return fail('segment_provenance_receipt_shot_table_mismatch',
      { receiptShotTableDigest: receipt.shotTableDigest ?? null,
        expectedShotTableDigest: shotTableDigest ?? null })
  }
  if (executionPermitId !== undefined
      && (receipt.executionPermitId ?? null)
        !== (executionPermitId ?? null)) {
    return fail('segment_provenance_receipt_permit_mismatch')
  }
  if (segmentRecords !== null && segmentRecords !== undefined) {
    const actual = summarizeSegmentProvenanceReceipt(segmentRecords, {
      operationId: receipt.operationId,
      shotTableDigest: receipt.shotTableDigest,
      executionPermitId: receipt.executionPermitId })
    if (actual.receiptDigest !== receiptDigest) {
      return fail('segment_provenance_receipt_segments_mismatch')
    }
  }
  return { ok: true, receiptDigest, permitConsumed: receipt.permitConsumed }
}

// Revocation after commit: history is not rewritten; distribution
// requires currently valid authorization (GPT D). Round 106: a
// topology attestation, when supplied, must verify and read clean
// -- a dirty production directory is never distributable, and
// requireTopologyAttestation makes the fragment mandatory.
export function evaluateDistribution({ committed, authorizationCurrentlyValid,
  topologyAttestation = null, requireTopologyAttestation = false,
  identity = null, manifestDigest = null, outputDigest = null }) {
  if (!committed) return { allowed: false, reason: 'not_committed' }
  if (!authorizationCurrentlyValid) {
    return { allowed: false, reason: 'revoked_after_commit', authorizationStatus: 'revoked_after_commit' }
  }
  if (!topologyAttestation) {
    if (requireTopologyAttestation) {
      return { allowed: false, reason: 'production_topology_attestation_missing' }
    }
    return { allowed: true, authorizationStatus: 'valid_at_commit',
      topologyAttested: false }
  }
  const verified = verifyTopologyAttestation(topologyAttestation,
    { identity, manifestDigest, outputDigest })
  if (!verified.ok) {
    return { allowed: false, reason: verified.code, topologyAttested: false }
  }
  if (!verified.clean) {
    return { allowed: false, reason: 'production_topology_dirty',
      topologyAttested: true,
      unregistered: topologyAttestation.unregistered || [],
      missing: topologyAttestation.missing || [] }
  }
  return { allowed: true, authorizationStatus: 'valid_at_commit',
    topologyAttested: true,
    reconciliationDigest: topologyAttestation.reconciliationDigest }
}
// Round 106: distribution gate over the actual directory -- rescan
// now, never trust a stale clean claim. Dirty/unreadable/truncated
// all refuse by name.
export function evaluateProductionDistribution(dir,
  { authorizationCurrentlyValid, extraRegistered = [] } = {}) {
  const committed = verifyCommittedProduction(dir)
  if (!committed.ok) {
    return { allowed: false, reason: 'not_committed', detail: committed.code }
  }
  const topology = reverifyCommittedProductionTopology(dir, { extraRegistered })
  const verdict = evaluateDistribution({ committed: true,
    authorizationCurrentlyValid,
    topologyAttestation: topology.topologyAttestation ?? null,
    requireTopologyAttestation: true,
    identity: committed.manifest.identity ?? null,
    manifestDigest: committed.manifest.manifestDigest ?? null,
    outputDigest: committed.manifest.outputDigest ?? null })
  return { ...verdict, dir,
    identity: committed.manifest.identity ?? null,
    topologyReconciliation: topology.reconciliation ?? null,
    topologyAttestation: topology.topologyAttestation ?? null }
}

// Crash recovery from durable evidence (B8): published+verifiable =>
// COMMITTED reconstructible; orphan txn dirs are quarantined
// deterministically; cleanup never deletes a committed production.
export function recoverProductions(destRoot) {
  const root = resolve(destRoot)
  const result = { committed: [], quarantined: [], invalid: [] }
  if (!existsSync(root)) return result
  for (const name of readdirSync(root)) {
    const path = join(root, name)
    if (name.startsWith('production-')) {
      const v = verifyCommittedProduction(path)
      if (v.ok) result.committed.push({ dir: path, identity: v.manifest.identity, state: 'COMMITTED' })
      else result.invalid.push({ dir: path, reason: v.code })
    } else if (name.startsWith('.txn-')) {
      const q = join(root, `quarantine-${name.slice(5)}`)
      if (!existsSync(q)) { renameSync(path, q); result.quarantined.push(q) }
      else { rmSync(path, { recursive: true, force: true }); result.quarantined.push(q) }
    }
  }
  return result
}

// --- Pixel verification (GPT B: P1, supplements never replaces) ---
export function sampleFramePixel({ artifactPath, atSec = 0.1, ffmpegPath = 'ffmpeg' } = {}) {
  const out = execFileSync(ffmpegPath, [
    '-v', 'error', '-ss', String(atSec), '-i', artifactPath,
    '-frames:v', '1', '-vf', 'scale=1:1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-',
  ], { maxBuffer: 1024 * 1024 })
  if (out.length < 3) return fail('pixel_sample_empty')
  return { ok: true, rgb: [out[0], out[1], out[2]] }
}
export function verifyPixelAssertion({ artifactPath, expectedRgb, tolerance = 40, atSec = 0.1, verifierId = 'dsh-pixel-v1', ffmpegPath } = {}) {
  let artifactDigest
  try { artifactDigest = hashFileByFd(artifactPath).sha256 } catch { return fail('pixel_artifact_unreadable') }
  const sample = sampleFramePixel({ artifactPath, atSec, ffmpegPath })
  if (!sample.ok) return sample
  const delta = sample.rgb.map((v, i) => Math.abs(v - expectedRgb[i]))
  const passed = delta.every(d => d <= tolerance)
  return {
    ok: passed, grade: passed ? 'pixel_verified' : 'pixel_failed',
    pixelVerification: {
      verifierId, artifactDigest, atSec, expectedRgb, sampledRgb: sample.rgb,
      tolerance, result: passed ? 'passed' : 'failed',
      sampleSetDigest: domainHash('DSH-PIXEL-SAMPLE-V1', { artifactDigest, atSec, expectedRgb, tolerance }),
    },
  }
}
