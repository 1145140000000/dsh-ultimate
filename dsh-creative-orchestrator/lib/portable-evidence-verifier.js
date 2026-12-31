// Round 36 (GPT B36-03/05/06/07/08/09): independent portable
// evidence verifier. Separate semantic implementation: own archive
// reader, own strict JSON parser (duplicate keys rejected before
// semantic processing), own canonicalization, own ledger-chain,
// receipt, manifest, attestation, envelope and claim classification
// derivation. It imports nothing from the exporter or coordinator.
// Read-only: no extraction to disk, no execution, no network, no
// authority restoration. A reproduced classification is not a
// passing production claim; both are reported separately.
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'

export const PORTABLE_VERIFIER_ID = 'dsh-portable-evidence-verifier'
export const PORTABLE_VERIFIER_VERSION = 1
const MAGIC = 'DSH-PORTABLE-EVIDENCE\n'
const MAX_ENTRIES = 10000
const MAX_ENTRY_BYTES = 512 * 1024 * 1024
const MAX_TOTAL_BYTES = 1024 * 1024 * 1024
const MAX_JSON_DEPTH = 64
const MAX_STRING = 1024 * 1024
const PATH_RE = /^[a-z0-9][a-z0-9._/-]*$/
const NON_CLAIMS = [
  'original_production_completeness_not_proven',
  'host_execution_not_attested',
  'power_loss_durability_not_established_by_portability',
  'artifact_semantic_correctness_not_established',
  'current_trust_requires_fresh_external_inputs',
  'portable_evidence_is_not_operational_permission',
  'import_never_upgrades_authority',
  'redacted_evidence_validity_not_proven_by_commitment',
  'valid_old_bundle_is_not_current',
]
// Known requirement profiles are part of the pinned specification;
// a descriptor carrying different requirements under a known
// id/version is a profile substitution, never silently accepted.
const KNOWN_PROFILES = {
  'production-integrity/1': [
    ['pending-ledger', true, 1], ['state-ledger', true, 1],
    ['journal-ledger', true, 1], ['provenance-manifest', true, 1],
    ['commit-receipt', true, 1], ['output-artifact-digest', true, 1],
    ['verifier-identity', true, 1], ['artifact-bytes', false, 0],
    ['visual-attestation', false, 0], ['production-attestation', false, 0],
    ['evidence-envelope', false, 0], ['durability-profile', false, 0],
  ],
  'visual-realization/1': [
    ['pending-ledger', true, 1], ['state-ledger', true, 1],
    ['journal-ledger', true, 1], ['provenance-manifest', true, 1],
    ['commit-receipt', true, 1], ['output-artifact-digest', true, 1],
    ['verifier-identity', true, 1], ['visual-attestation', true, 1],
    ['artifact-bytes', true, 1],
  ],
  'historical-trust/1': [
    ['pending-ledger', true, 1], ['state-ledger', true, 1],
    ['journal-ledger', true, 1], ['provenance-manifest', true, 1],
    ['commit-receipt', true, 1], ['output-artifact-digest', true, 1],
    ['verifier-identity', true, 1], ['evidence-envelope', true, 1],
    ['issuance-lineage', true, 1], ['revocation-lineage', true, 1],
    ['policy-corpus', true, 1],
  ],
  'durability/1': [
    ['pending-ledger', true, 1], ['state-ledger', true, 1],
    ['journal-ledger', true, 1], ['provenance-manifest', true, 1],
    ['commit-receipt', true, 1], ['output-artifact-digest', true, 1],
    ['verifier-identity', true, 1], ['durability-profile', true, 1],
  ],
}

// --- independent canonicalization (pinned spec, separate code) ---
function canon(value, depth = 0) {
  if (depth > MAX_JSON_DEPTH) throw new Error('E_JSON_DEPTH')
  if (value === null) return 'null'
  const t = typeof value
  if (t === 'boolean') return value ? 'true' : 'false'
  if (t === 'number') {
    if (!Number.isFinite(value)) throw new Error('E_JSON_NON_FINITE')
    if (Number.isInteger(value) && !Number.isSafeInteger(value)) {
      throw new Error('E_JSON_INTEGER_OVERFLOW')
    }
    return JSON.stringify(value)
  }
  if (t === 'string') return JSON.stringify(value)
  if (Array.isArray(value)) {
    return '[' + value.map(v => canon(v, depth + 1)).join(',') + ']'
  }
  if (t === 'object') {
    return '{' + Object.keys(value).sort().map(k =>
      JSON.stringify(k) + ':' + canon(value[k], depth + 1)).join(',') + '}'
  }
  throw new Error('E_JSON_UNSUPPORTED')
}
const H = (domain, value) => 'sha256:' + createHash('sha256')
  .update(domain + '\0' + canon(value), 'utf8').digest('hex')
// Legacy evidence domains hash domain + '\n' + canonicalize(value),
// where canonicalize is the sorted-key form above.
const legacyH = (domain, value) => 'sha256:' + createHash('sha256')
  .update(domain + '\n' + canon(value), 'utf8').digest('hex')
const entryDigest = bytes => 'sha256:' + createHash('sha256')
  .update('DSH:EVIDENCE:ENTRY:v1\0', 'utf8').update(bytes).digest('hex')
// Visual/timeline attestation domains: canonical object with
// numbers rounded to 6dp, undefined dropped, then JSON.stringify.
function attestationCanon(value) {
  if (value === null || value === undefined) return null
  if (Array.isArray(value)) return value.map(attestationCanon)
  if (typeof value === 'object') {
    const out = {}
    for (const k of Object.keys(value).sort()) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue
      if (value[k] === undefined) continue
      out[k] = attestationCanon(value[k])
    }
    return out
  }
  if (typeof value === 'number') {
    return Number.isFinite(value) ? Number(value.toFixed(6)) : null
  }
  return value
}
const attestationH = (domain, value) => createHash('sha256')
  .update(domain + '\n' + JSON.stringify(attestationCanon(value)))
  .digest('hex')

// --- strict JSON parser: duplicate keys, depth, string length,
// unsafe integers and non-finite literals rejected up front ---
export function parseStrictJson(bytes) {
  let text
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch { throw new Error('E_JSON_INVALID_UTF8') }
  let i = 0
  const err = code => { throw new Error(code) }
  const ws = () => {
    while (i < text.length && ' \t\n\r'.includes(text[i])) i++
  }
  function parseString() {
    // text[i] === '"'
    let j = i + 1
    while (j < text.length) {
      const c = text[j]
      if (c === '\\') { j += 2; continue }
      if (c === '"') break
      if (c < ' ') err('E_JSON_CONTROL_CHAR')
      j++
    }
    if (j >= text.length) err('E_JSON_UNTERMINATED_STRING')
    const raw = text.slice(i, j + 1)
    if (raw.length > MAX_STRING) err('E_JSON_STRING_TOO_LARGE')
    let value
    try { value = JSON.parse(raw) } catch { err('E_JSON_BAD_STRING') }
    i = j + 1
    return value
  }
  function parseNumber() {
    const m = /^-?(0|[1-9]\d*)(\.\d+)?([eE][+-]?\d+)?/.exec(text.slice(i))
    if (!m) err('E_JSON_BAD_NUMBER')
    const raw = m[0]
    const value = Number(raw)
    if (!Number.isFinite(value)) err('E_JSON_NON_FINITE')
    if (!m[2] && !m[3] && !Number.isSafeInteger(value)) {
      err('E_JSON_INTEGER_OVERFLOW')
    }
    i += raw.length
    return value
  }
  function parseValue(depth) {
    if (depth > MAX_JSON_DEPTH) err('E_JSON_DEPTH')
    ws()
    const c = text[i]
    if (c === '{') {
      i++; ws()
      const obj = {}
      const seen = new Set()
      if (text[i] === '}') { i++; return obj }
      for (;;) {
        ws()
        if (text[i] !== '"') err('E_JSON_OBJECT_KEY')
        const key = parseString()
        if (seen.has(key)) err('E_JSON_DUPLICATE_KEY')
        seen.add(key)
        ws()
        if (text[i] !== ':') err('E_JSON_OBJECT_COLON')
        i++
        const value = parseValue(depth + 1)
        Object.defineProperty(obj, key, {
          value, enumerable: true, writable: true, configurable: true,
        })
        ws()
        if (text[i] === ',') { i++; continue }
        if (text[i] === '}') { i++; return obj }
        err('E_JSON_OBJECT_END')
      }
    }
    if (c === '[') {
      i++; ws()
      const arr = []
      if (text[i] === ']') { i++; return arr }
      for (;;) {
        arr.push(parseValue(depth + 1))
        ws()
        if (text[i] === ',') { i++; continue }
        if (text[i] === ']') { i++; return arr }
        err('E_JSON_ARRAY_END')
      }
    }
    if (c === '"') return parseString()
    if (c === '-' || (c >= '0' && c <= '9')) return parseNumber()
    if (text.startsWith('true', i)) { i += 4; return true }
    if (text.startsWith('false', i)) { i += 5; return false }
    if (text.startsWith('null', i)) { i += 4; return null }
    err('E_JSON_UNEXPECTED_TOKEN')
  }
  const value = parseValue(0)
  ws()
  if (i !== text.length) err('E_JSON_TRAILING_DATA')
  return value
}

function parseArchive(bytes, findings) {
  const fail = code => { findings.push({ code }); return null }
  if (!Buffer.isBuffer(bytes)) bytes = Buffer.from(bytes ?? [])
  const magic = Buffer.from(MAGIC, 'utf8')
  if (bytes.length < magic.length + 16 ||
      !bytes.subarray(0, magic.length).equals(magic)) {
    return fail('E_BUNDLE_MAGIC')
  }
  let off = magic.length
  const version = bytes.readUInt32BE(off); off += 4
  if (version !== 1) return fail('E_UNKNOWN_SCHEMA_VERSION')
  const count = bytes.readUInt32BE(off); off += 4
  const declaredTotal = bytes.readBigUInt64BE(off); off += 8
  if (count > MAX_ENTRIES) return fail('E_BUNDLE_TOO_MANY_ENTRIES')
  if (declaredTotal > BigInt(MAX_TOTAL_BYTES)) return fail('E_BUNDLE_TOO_LARGE')
  const records = []
  const seen = new Map()
  let total = 0
  for (let n = 0; n < count; n++) {
    if (off + 3 > bytes.length) return fail('E_BUNDLE_TRUNCATED')
    const type = bytes[off++]
    if (type !== 0) return fail('E_BUNDLE_ENTRY_TYPE')
    const pathLen = bytes.readUInt16BE(off); off += 2
    if (pathLen === 0 || pathLen > 240 || off + pathLen + 8 + 32 > bytes.length) {
      return fail('E_BUNDLE_TRUNCATED')
    }
    let path
    try {
      path = new TextDecoder('utf-8', { fatal: true })
        .decode(bytes.subarray(off, off + pathLen))
    } catch { return fail('E_BUNDLE_PATH_UTF8') }
    off += pathLen
    const lenBig = bytes.readBigUInt64BE(off); off += 8
    if (lenBig > BigInt(MAX_ENTRY_BYTES)) return fail('E_BUNDLE_ENTRY_TOO_LARGE')
    const len = Number(lenBig)
    const sha = 'sha256:' + bytes.subarray(off, off + 32).toString('hex')
    off += 32
    if (off + len > bytes.length) return fail('E_BUNDLE_TRUNCATED')
    const content = bytes.subarray(off, off + len); off += len
    total += len
    if (total > MAX_TOTAL_BYTES) return fail('E_BUNDLE_TOO_LARGE')
    if (!PATH_RE.test(path) || path.includes('//') ||
        path.split('/').some(s => !s || s === '.' || s === '..')) {
      return fail('E_BUNDLE_PATH_TRAVERSAL')
    }
    const folded = path.toLowerCase()
    if (seen.has(folded)) return fail('E_BUNDLE_DUPLICATE_PATH')
    seen.set(folded, path)
    if (records.length && records[records.length - 1].path >= path) {
      return fail('E_BUNDLE_RECORD_ORDER')
    }
    if (entryDigest(content) !== sha) {
      findings.push({ code: 'E_ENTRY_DIGEST_MISMATCH', path })
    }
    records.push({ path, bytes: content, sha256: sha })
  }
  if (off !== bytes.length) return fail('E_BUNDLE_TRAILING_BYTES')
  if (BigInt(total) !== declaredTotal) return fail('E_BUNDLE_LENGTH_MISMATCH')
  return records
}

const LEDGER_DOMAINS = {
  'pending-ledger': ['DSH:PENDING-OPERATION:V1', 'recordedSequence'],
  'state-ledger': ['DSH:OPERATION-STATE:V1', 'recordedSequence'],
  'journal-ledger': ['DSH:OPERATION-JOURNAL:V1', 'recordedSequence'],
  'revocation-lineage': ['DSH:REVOCATION-RECORD:V1', 'recordedSequence'],
  'issuance-lineage': ['DSH:REGISTRATION-RECORD:V1', 'recordedSequence'],
  'shadow-evaluation': ['DSH:SHADOW-RECORD:V1', 'shadowSequence'],
}
function parseJsonl(bytes, path, findings) {
  let text
  try {
    text = new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    findings.push({ code: 'E_LEDGER_INVALID_UTF8', path }); return null
  }
  if (text === '') return []
  if (!text.endsWith('\n')) {
    findings.push({ code: 'E_LEDGER_TORN_TAIL', path }); return null
  }
  const records = []
  for (const line of text.slice(0, -1).split('\n')) {
    if (!line) {
      findings.push({ code: 'E_LEDGER_BLANK_LINE', path }); return null
    }
    try { records.push(parseStrictJson(Buffer.from(line, 'utf8'))) } catch (e) {
      findings.push({ code: String(e.message || 'E_LEDGER_PARSE'), path })
      return null
    }
  }
  return records
}
function verifyChain(records, cls, path, findings) {
  const spec = LEDGER_DOMAINS[cls]
  if (!spec) return { ok: true, head: null, sequence: 0 }
  const [domain, seqField] = spec
  let prev = null
  const ids = new Set()
  for (const r of records) {
    const { recordDigest, ...rest } = r ?? {}
    let digestOk = false
    try { digestOk = legacyH(domain, rest) === recordDigest } catch {}
    if (!digestOk) {
      findings.push({ code: 'E_LEDGER_CHAIN_MISMATCH', path })
      return { ok: false, head: prev?.recordDigest ?? null,
        sequence: prev?.[seqField] ?? 0 }
    }
    const expectedSeq = prev ? prev[seqField] + 1 : 1
    if (r[seqField] !== expectedSeq ||
        r.previousRecordDigest !== (prev ? prev.recordDigest : null)) {
      findings.push({ code: 'E_LEDGER_CHAIN_MISMATCH', path })
      return { ok: false, head: prev?.recordDigest ?? null,
        sequence: prev?.[seqField] ?? 0 }
    }
    if (ids.has(recordDigest)) {
      findings.push({ code: 'E_LEDGER_DUPLICATE_RECORD', path })
      return { ok: false, head: prev?.recordDigest ?? null,
        sequence: prev?.[seqField] ?? 0 }
    }
    ids.add(recordDigest)
    prev = r
  }
  return { ok: true, head: prev?.recordDigest ?? null,
    sequence: prev?.[seqField] ?? 0 }
}

function scanAuthority(value, findings, path) {
  if (Array.isArray(value)) {
    for (const v of value) scanAuthority(v, findings, path)
    return
  }
  if (!value || typeof value !== 'object') return
  for (const [k, v] of Object.entries(value)) {
    if ((k === 'authorityClass' && v === 'host_attested') ||
        (k === 'hostAttested' && v === true) ||
        ['operationBinding', 'portableCapability', 'capabilityToken',
          'password', 'secret', 'apiKey', 'privateKey'].includes(k)) {
      findings.push({ code: 'E_AUTHORITY_ESCALATION', path })
    }
    scanAuthority(v, findings, path)
  }
}

export function verifyPortableEvidenceBundle(input, options = {}) {
  const findings = []
  const bytes = Buffer.isBuffer(input) ? input
    : input?.archivePath ? readFileSync(input.archivePath)
    : input?.archiveBytes
  const report = {
    verifier: { id: PORTABLE_VERIFIER_ID, version: PORTABLE_VERIFIER_VERSION },
    bundle_integrity: 'fail',
    evidence_completeness: 'not_evaluated',
    classification_reproduced: 'not_evaluated',
    grade_reproduced: 'not_evaluated',
    reproduced_claim_result: 'not_evaluated',
    reproduced_classification: null,
    historical_trust_reproduced: 'not_evaluated',
    freshness_current: 'not_evaluated',
    trust_current: 'not_evaluated',
    origin_completeness_proven: false,
    artifact_bytes_available: false,
    segment_provenance_receipt: { present: false, verified: false,
      receipt_digest: null, segment_count: null, permit_consumed: null },
    topology_attestation: { present: false, verified: false,
      clean: null, reconciliation_digest: null, registered_count: null,
      actual_file_count: null, unregistered_count: null,
      missing_count: null },
    artifact_semantics_evaluated: false,
    durability_ceiling: null,
    host_attested: false,
    authority_upgraded: false,
    bundle_digest: null,
    claims: [],
    findings,
    non_claims: [...NON_CLAIMS],
  }
  const finish = () => {
    const seen = new Set()
    report.findings = findings.filter(f => {
      const key = canon(f)
      if (seen.has(key)) return false
      seen.add(key); return true
    }).sort((a, b) => canon(a) < canon(b) ? -1 : 1)
    report.ok = report.bundle_integrity === 'pass' &&
      report.evidence_completeness === 'pass' &&
      report.classification_reproduced === 'pass' &&
      report.reproduced_claim_result === 'pass'
    const { report_digest, ok, ...body } = report
    report.report_digest = H('DSH:EVIDENCE:VERIFICATION-REPORT:v1', body)
    return report
  }
  const records = parseArchive(bytes, findings)
  if (!records) return finish()
  const byPath = new Map(records.map(r => [r.path, r]))
  const bundleRec = byPath.get('bundle.json')
  const inventoryRec = byPath.get('inventory.json')
  if (!bundleRec || !inventoryRec) {
    findings.push({ code: 'E_BUNDLE_DESCRIPTOR_MISSING' })
    return finish()
  }
  let descriptor; let inventory
  try {
    descriptor = parseStrictJson(bundleRec.bytes)
    inventory = parseStrictJson(inventoryRec.bytes)
  } catch (e) {
    findings.push({ code: String(e.message || 'E_JSON_PARSE') })
    return finish()
  }
  // Canonical byte representation is pinned for descriptor/inventory.
  for (const [rec, obj] of [[bundleRec, descriptor], [inventoryRec, inventory]]) {
    let canonical = null
    try { canonical = canon(obj) + '\n' } catch {}
    if (canonical !== rec.bytes.toString('utf8')) {
      findings.push({ code: 'E_NON_CANONICAL_JSON', path: rec.path })
    }
  }
  if (descriptor.format !== 'dsh-portable-evidence' ||
      descriptor.formatVersion !== 1 ||
      descriptor.schemaVersion !== 'dsh-portable-evidence-bundle/1' ||
      inventory.schemaVersion !== 'dsh-portable-evidence-inventory/1') {
    findings.push({ code: 'E_UNKNOWN_SCHEMA_VERSION' })
    return finish()
  }
  scanAuthority(descriptor, findings, 'bundle.json')
  scanAuthority(inventory, findings, 'inventory.json')
  report.bundle_digest = descriptor.bundleDigest ?? null
  // Digest closure, re-derived independently.
  const { bundleId, bundleDigest, ...core } = descriptor
  try {
    if (H('DSH:EVIDENCE:BUNDLE:v1', core) !== bundleDigest) {
      findings.push({ code: 'E_BUNDLE_DIGEST_MISMATCH' })
    }
    if (H('DSH:EVIDENCE:INVENTORY:v1', inventory) !== core.inventoryDigest) {
      findings.push({ code: 'E_INVENTORY_DIGEST_MISMATCH' })
    }
    if (H('DSH:EVIDENCE:SNAPSHOT:v1', core.snapshot) !== core.snapshotDigest) {
      findings.push({ code: 'E_SNAPSHOT_DIGEST_MISMATCH' })
    }
    if (H('DSH:EVIDENCE:CLAIMS:v1', core.claims) !== core.claimsDigest) {
      findings.push({ code: 'E_CLAIMS_DIGEST_MISMATCH' })
    }
  } catch { findings.push({ code: 'E_DIGEST_CLOSURE_FAILED' }) }
  // Inventory closure: archive payload set must equal declared
  // present/redacted set; withheld entries must not be present;
  // unknown extras are never silently consumed.
  const declared = new Map()
  for (const e of inventory.entries ?? []) {
    if (declared.has(e.path)) {
      findings.push({ code: 'E_INVENTORY_DUPLICATE_PATH', path: e.path })
    }
    declared.set(e.path, e)
    const rec = byPath.get(e.path)
    if (e.inclusionState === 'withheld') {
      if (rec) findings.push({ code: 'E_WITHHELD_ENTRY_PRESENT', path: e.path })
      continue
    }
    if (!rec) {
      findings.push({ code: 'E_DECLARED_ENTRY_MISSING', path: e.path })
      continue
    }
    if (rec.bytes.length !== e.bytes || rec.sha256 !== e.sha256) {
      findings.push({ code: 'E_ENTRY_DIGEST_MISMATCH', path: e.path })
    }
  }
  for (const rec of records) {
    if (rec.path === 'bundle.json' || rec.path === 'inventory.json') continue
    if (!declared.has(rec.path)) {
      findings.push({ code: 'E_UNDECLARED_EXTRA_ENTRY', path: rec.path })
    }
  }
  // Profiles: known id/version must match pinned requirements.
  const profiles = new Map()
  for (const p of core.requirementProfiles ?? []) {
    const key = `${p.profileId}/${p.profileVersion}`
    profiles.set(key, p)
    const known = KNOWN_PROFILES[key]
    if (known) {
      const rows = (p.requirements ?? []).map(r => [r.class, r.required, r.minimum])
      if (canon(rows) !== canon(known)) {
        findings.push({ code: 'E_PROFILE_SUBSTITUTED', path: key })
      }
    }
    const declaredDigest = (core.profileDigests ?? [])
      .find(d => d.profileId === p.profileId &&
        d.profileVersion === p.profileVersion)?.profileDigest
    try {
      if (H('DSH:EVIDENCE:PROFILE:v1', p) !== declaredDigest) {
        findings.push({ code: 'E_PROFILE_DIGEST_MISMATCH', path: key })
      }
    } catch { findings.push({ code: 'E_PROFILE_DIGEST_MISMATCH', path: key }) }
  }
  for (const claim of core.claims ?? []) {
    const p = profiles.get(`${claim.profileId}/${claim.profileVersion}`)
    if (!p) findings.push({ code: 'E_CLAIM_PROFILE_MISSING', path: claim.claimId })
    else {
      try {
        if (H('DSH:EVIDENCE:PROFILE:v1', p) !== claim.profileDigest) {
          findings.push({ code: 'E_PROFILE_BINDING_MISMATCH', path: claim.claimId })
        }
      } catch {
        findings.push({ code: 'E_PROFILE_BINDING_MISMATCH', path: claim.claimId })
      }
    }
  }
  // Parse evidence payloads by class.
  const present = [...declared.values()]
    .filter(e => e.inclusionState !== 'withheld' && byPath.has(e.path))
  const byClass = cls => present.filter(e => e.class === cls)
  const jsonByPath = new Map()
  const jsonlByPath = new Map()
  let integrityValid = 0
  for (const e of present) {
    const rec = byPath.get(e.path)
    const digestOk = rec.sha256 === e.sha256 && rec.bytes.length === e.bytes
    let parseOk = true
    if (e.path.endsWith('.json')) {
      try {
        const obj = parseStrictJson(rec.bytes)
        jsonByPath.set(e.path, obj)
        scanAuthority(obj, findings, e.path)
      } catch (err) {
        parseOk = false
        findings.push({ code: String(err.message || 'E_JSON_PARSE'), path: e.path })
      }
    } else if (e.path.endsWith('.jsonl')) {
      const rows = parseJsonl(rec.bytes, e.path, findings)
      if (rows) {
        jsonlByPath.set(e.path, rows)
        for (const r of rows) scanAuthority(r, findings, e.path)
      } else parseOk = false
    }
    if (digestOk && parseOk) integrityValid++
  }
  // Ledger chains + snapshot terminal positions.
  const chainResults = {}
  let semanticChecks = 0; let semanticValid = 0
  const semantic = (ok, code, path) => {
    semanticChecks++
    if (ok) semanticValid++
    else findings.push({ code, path })
    return ok
  }
  for (const cls of Object.keys(LEDGER_DOMAINS)) {
    for (const e of byClass(cls)) {
      const rows = jsonlByPath.get(e.path)
      if (!rows) { semanticChecks++; continue }
      const before = findings.length
      chainResults[cls] = verifyChain(rows, cls, e.path, findings)
      semanticChecks++
      if (chainResults[cls].ok && findings.length === before) semanticValid++
    }
  }
  const snapshotLedgers = core.snapshot?.ledgers ?? {}
  for (const [name, cls] of [['pending', 'pending-ledger'],
    ['state', 'state-ledger'], ['journal', 'journal-ledger']]) {
    const snap = snapshotLedgers[name]
    const entry = byClass(cls)[0]
    if (!snap || !entry) continue
    const rows = jsonlByPath.get(entry.path) ?? []
    const last = rows.length ? rows[rows.length - 1] : null
    semantic(
      snap.records === rows.length &&
      snap.terminalSequence === (last?.recordedSequence ?? 0) &&
      snap.terminalDigest === (last?.recordDigest ?? null) &&
      snap.sha256 === entry.sha256,
      'E_SNAPSHOT_LEDGER_MISMATCH', entry.path)
  }
  // Manifest, receipt, artifact binding — re-derived, never copied.
  const manifestEntry = byClass('provenance-manifest')[0]
  const manifest = manifestEntry ? jsonByPath.get(manifestEntry.path) : null
  let manifestOk = false
  if (manifest) {
    const { manifestDigest, ...rest } = manifest
    const recomputed = createHash('sha256')
      .update('DSH-PROVENANCE-MANIFEST-V1\n' + JSON.stringify(rest))
      .digest('hex')
    manifestOk = semantic(recomputed === manifestDigest,
      'E_MANIFEST_DIGEST_MISMATCH', manifestEntry.path)
    semantic(manifest.identity === core.subject?.productionIdentity &&
      manifest.bindingDigest === core.subject?.bindingDigest &&
      manifest.outputDigest === core.subject?.outputDigest,
      'E_SUBJECT_MANIFEST_MISMATCH', manifestEntry.path)
  }
  const digestEntry = byClass('output-artifact-digest')[0]
  const digestObj = digestEntry ? jsonByPath.get(digestEntry.path) : null
  if (manifest && digestObj) {
    semantic(digestObj.artifactDigest === manifest.outputDigest &&
      digestObj.manifestDigest === manifest.manifestDigest &&
      digestObj.productionIdentity === manifest.identity,
      'E_ARTIFACT_DIGEST_BINDING_MISMATCH', digestEntry.path)
  }
  report.artifact_bytes_available = byClass('artifact-bytes').length > 0
  for (const e of byClass('artifact-bytes')) {
    const rec = byPath.get(e.path)
    // Content-addressed blob path must name its own bytes; entry
    // digest domain differs from raw artifact digest, so recompute raw.
    const raw = createHash('sha256').update(rec.bytes).digest('hex')
    semantic(!manifest || raw === manifest.outputDigest,
      'E_ARTIFACT_BYTES_DIGEST_MISMATCH', e.path)
    semantic(e.path === 'blobs/sha256/' + raw,
      'E_BLOB_PATH_NOT_CONTENT_ADDRESSED', e.path)
  }
  const journalEntry = byClass('journal-ledger')[0]
  const journal = journalEntry ? jsonlByPath.get(journalEntry.path) ?? [] : []
  const opId = core.subject?.operationId
  const intent = journal.find(r => r.operationId === opId &&
    r.event === 'commit_intent') ?? null
  const receiptJournal = journal.find(r => r.operationId === opId &&
    r.event === 'commit_receipt') ?? null
  const receiptEntry = byClass('commit-receipt')[0]
  const receipt = receiptEntry ? jsonByPath.get(receiptEntry.path) : null
  if (receipt) {
    semantic(!!receiptJournal &&
      receipt.recordDigest === receiptJournal.recordDigest &&
      receipt.operationId === opId &&
      (!manifest || receipt.identity === manifest.identity),
      'E_RECEIPT_BINDING_MISMATCH', receiptEntry.path)
  }
  // Round 109: segment provenance receipt entry, independently
  // re-derived (pinned receipt spec: body field order kind/version/
  // operationId/shotTableDigest/executionPermitId/permitConsumed/
  // segments, segment rows shotId/segmentOutputDigest/
  // segmentProvenanceDigest/consumedDigest, digest =
  // sha256('DSH-SEGMENT-PROVENANCE-RECEIPT-V1\\n' + JSON body)).
  // The exporter binding it is never trusted: digest, snapshot,
  // operation, shot table and manifest segment set are all
  // re-checked here; a snapshot digest with no entry (or an entry
  // the snapshot never named) is a finding, never decoration.
  const segReceiptEntries = byClass('segment-provenance-receipt')
  const snapshotReceiptDigest =
    core.snapshot?.segmentProvenanceReceiptDigest ?? null
  if (segReceiptEntries.length > 1) {
    findings.push({ code: 'E_SEGMENT_RECEIPT_DUPLICATE',
      path: segReceiptEntries[1].path })
  }
  if (!segReceiptEntries.length && snapshotReceiptDigest) {
    findings.push({ code: 'E_SEGMENT_RECEIPT_MISSING',
      path: 'production/segment-provenance-receipt.json' })
  }
  if (!segReceiptEntries.length
      && options.requireSegmentProvenanceReceipt) {
    findings.push({ code: 'E_SEGMENT_RECEIPT_REQUIRED',
      path: 'production/segment-provenance-receipt.json' })
  }
  if (segReceiptEntries.length) {
    const e = segReceiptEntries[0]
    const seg = jsonByPath.get(e.path)
    report.segment_provenance_receipt.present = true
    if (!seg || typeof seg !== 'object' || Array.isArray(seg)) {
      semantic(false, 'E_SEGMENT_RECEIPT_MALFORMED', e.path)
    } else {
      const hex64 = x => typeof x === 'string' && /^[0-9a-f]{64}$/.test(x)
      const shapeOk = seg.kind === 'segment-provenance-receipt'
        && seg.version === 1 && hex64(seg.receiptDigest)
        && Array.isArray(seg.segments)
        && seg.segments.every(r => r && typeof r === 'object'
          && (r.shotId === null || typeof r.shotId === 'string')
          && [r.segmentOutputDigest, r.segmentProvenanceDigest,
            r.consumedDigest].every(d => d === null
              || (typeof d === 'string'
                && /^(sha256:)?[0-9a-f]{64}$/.test(d))))
      semantic(shapeOk, 'E_SEGMENT_RECEIPT_MALFORMED', e.path)
      if (shapeOk) {
        const body = { kind: seg.kind, version: seg.version,
          operationId: seg.operationId ?? null,
          shotTableDigest: seg.shotTableDigest ?? null,
          executionPermitId: seg.executionPermitId ?? null,
          permitConsumed: Boolean(seg.permitConsumed),
          segments: seg.segments.map(r => ({ shotId: r.shotId ?? null,
            segmentOutputDigest: r.segmentOutputDigest ?? null,
            segmentProvenanceDigest: r.segmentProvenanceDigest ?? null,
            consumedDigest: r.consumedDigest ?? null })) }
        const recomputed = createHash('sha256').update(
          'DSH-SEGMENT-PROVENANCE-RECEIPT-V1\n' + JSON.stringify(body))
          .digest('hex')
        const digestOk = semantic(recomputed === seg.receiptDigest,
          'E_SEGMENT_RECEIPT_DIGEST_MISMATCH', e.path)
        semantic(snapshotReceiptDigest === seg.receiptDigest,
          'E_SEGMENT_RECEIPT_SNAPSHOT_MISMATCH', e.path)
        semantic(!seg.operationId || seg.operationId === opId,
          'E_SEGMENT_RECEIPT_OPERATION_MISMATCH', e.path)
        const manifestShot = manifest?.shotTable?.digest ?? null
        semantic(manifestShot === null
          || (seg.shotTableDigest ?? null) === manifestShot,
          'E_SEGMENT_RECEIPT_SHOT_TABLE_MISMATCH', e.path)
        semantic(Boolean(seg.permitConsumed)
          === Boolean(seg.executionPermitId),
          'E_SEGMENT_RECEIPT_PERMIT_MISMATCH', e.path)
        if (manifest && Array.isArray(manifest.segments)) {
          const expected = manifest.segments.map(r => ({
            shotId: r?.shotId ?? null,
            segmentOutputDigest: r?.segmentOutputDigest ?? null,
            segmentProvenanceDigest: r?.segmentProvenanceDigest ?? null,
            consumedDigest: r?.consumedDigest ?? null }))
          semantic(canon(expected) === canon(body.segments),
            'E_SEGMENT_RECEIPT_SEGMENTS_MISMATCH', e.path)
        }
        report.segment_provenance_receipt = { present: true,
          verified: digestOk
            && !findings.some(f => f.path === e.path
              && f.code.startsWith('E_SEGMENT_RECEIPT_')),
          receipt_digest: seg.receiptDigest,
          segment_count: seg.segments.length,
          permit_consumed: Boolean(seg.permitConsumed) }
      }
    }
  }
  // Round 110: topology-attestation entry, independently
  // re-derived (pinned spec: body field order kind/version/
  // identity/manifestDigest/outputDigest/scanned/clean/registered/
  // actualFileCount/unregistered/missing/symlinkCount/truncated,
  // digest = sha256('DSH-TOPOLOGY-RECONCILIATION-V1\\n' + JSON
  // body)). The exporter only bundles it after the distribution
  // gate rescans clean, so a dirty, truncated or unscanned
  // attestation in a bundle is a finding, never decoration; the
  // snapshot digest, manifest binding and registered set (output
  // ref + manifest itself, clean => actual == registered) are
  // all re-checked here.
  const topoEntries = byClass('topology-attestation')
  const snapshotTopoDigest =
    core.snapshot?.topologyReconciliationDigest ?? null
  if (topoEntries.length > 1) {
    findings.push({ code: 'E_TOPOLOGY_DUPLICATE',
      path: topoEntries[1].path })
  }
  if (!topoEntries.length && snapshotTopoDigest) {
    findings.push({ code: 'E_TOPOLOGY_MISSING',
      path: 'production/topology-attestation.json' })
  }
  if (!topoEntries.length && options.requireTopologyAttestation) {
    findings.push({ code: 'E_TOPOLOGY_REQUIRED',
      path: 'production/topology-attestation.json' })
  }
  if (topoEntries.length) {
    const e = topoEntries[0]
    const topo = jsonByPath.get(e.path)
    report.topology_attestation.present = true
    const strArr = x => Array.isArray(x)
      && x.every(v => typeof v === 'string')
    const nonNegInt = x => Number.isInteger(x) && x >= 0
    const shapeOk = topo && typeof topo === 'object'
      && !Array.isArray(topo)
      && topo.kind === 'production-topology-reconciliation'
      && topo.version === 1
      && typeof topo.reconciliationDigest === 'string'
      && /^[0-9a-f]{64}$/.test(topo.reconciliationDigest)
      && typeof topo.scanned === 'boolean'
      && typeof topo.clean === 'boolean'
      && typeof topo.truncated === 'boolean'
      && strArr(topo.registered) && strArr(topo.unregistered)
      && strArr(topo.missing)
      && nonNegInt(topo.actualFileCount)
      && nonNegInt(topo.symlinkCount)
    semantic(shapeOk, 'E_TOPOLOGY_MALFORMED', e.path)
    if (shapeOk) {
      const body = { kind: topo.kind, version: topo.version,
        identity: topo.identity ?? null,
        manifestDigest: topo.manifestDigest ?? null,
        outputDigest: topo.outputDigest ?? null,
        scanned: topo.scanned, clean: topo.clean,
        registered: topo.registered,
        actualFileCount: topo.actualFileCount,
        unregistered: topo.unregistered, missing: topo.missing,
        symlinkCount: topo.symlinkCount, truncated: topo.truncated }
      const recomputed = createHash('sha256').update(
        'DSH-TOPOLOGY-RECONCILIATION-V1\n' + JSON.stringify(body))
        .digest('hex')
      const digestOk = semantic(
        recomputed === topo.reconciliationDigest,
        'E_TOPOLOGY_DIGEST_MISMATCH', e.path)
      semantic(snapshotTopoDigest === topo.reconciliationDigest,
        'E_TOPOLOGY_SNAPSHOT_MISMATCH', e.path)
      const expectedClean = topo.scanned === true && !topo.truncated
        && !topo.unregistered.length && !topo.missing.length
      semantic(topo.clean === expectedClean,
        'E_TOPOLOGY_CLEAN_INCONSISTENT', e.path)
      semantic(topo.clean === true, 'E_TOPOLOGY_NOT_CLEAN', e.path)
      semantic(!manifest
        || (topo.identity ?? null) === (manifest.identity ?? null),
        'E_TOPOLOGY_IDENTITY_MISMATCH', e.path)
      semantic(!manifest
        || (topo.manifestDigest ?? null)
          === (manifest.manifestDigest ?? null),
        'E_TOPOLOGY_MANIFEST_MISMATCH', e.path)
      semantic(!manifest
        || (topo.outputDigest ?? null)
          === (manifest.outputDigest ?? null),
        'E_TOPOLOGY_OUTPUT_MISMATCH', e.path)
      const registeredSet = new Set(topo.registered)
      semantic(registeredSet.size === topo.registered.length
        && topo.registered.includes('provenance-manifest.json')
        && (!manifest?.outputRef
          || topo.registered.includes(manifest.outputRef))
        && topo.missing.every(f => registeredSet.has(f))
        && topo.unregistered.every(f => !registeredSet.has(f))
        && (!topo.clean
          || topo.actualFileCount === topo.registered.length),
        'E_TOPOLOGY_REGISTERED_MISMATCH', e.path)
      report.topology_attestation = { present: true,
        verified: digestOk
          && !findings.some(f => f.path === e.path
            && f.code.startsWith('E_TOPOLOGY_')),
        clean: topo.clean,
        reconciliation_digest: topo.reconciliationDigest,
        registered_count: topo.registered.length,
        actual_file_count: topo.actualFileCount,
        unregistered_count: topo.unregistered.length,
        missing_count: topo.missing.length }
    }
  }
  if (intent && manifest) {
    semantic(intent.identity === manifest.identity &&
      intent.bindingDigest === manifest.bindingDigest &&
      intent.outputDigest === manifest.outputDigest,
      'E_INTENT_MANIFEST_MISMATCH', journalEntry?.path)
  }
  // Attestations: digest chains + binding to manifest/subject.
  let grade = null
  for (const e of [...byClass('visual-attestation'),
    ...byClass('production-attestation')]) {
    const att = jsonByPath.get(e.path)
    if (!att) continue
    if (att.kind === 'production-verification-attestation') {
      const { attestationDigest, ...body } = att
      const domain = att.version === 3
        ? 'DSH-PRODUCTION-ATTESTATION-V3' : 'DSH-PRODUCTION-ATTESTATION-V2'
      semantic(attestationH(domain, body) === attestationDigest,
        'E_ATTESTATION_DIGEST_MISMATCH', e.path)
      semantic(!manifest || att.artifactDigest === manifest.outputDigest,
        'E_ATTESTATION_BINDING_MISMATCH', e.path)
      if (att.version === 3 || grade === null) {
        grade = att.productionVerified === true ? 'production_verified'
          : 'production_not_verified'
      }
    } else if (att.kind === 'visual-verification-attestation') {
      semantic(!manifest || att.artifactDigest === manifest.outputDigest,
        'E_ATTESTATION_BINDING_MISMATCH', e.path)
      if (grade === null) grade = att.verificationGrade ?? null
    } else {
      findings.push({ code: 'E_ATTESTATION_KIND_UNKNOWN', path: e.path })
    }
  }
  // Evidence envelopes: integrity + parent referential closure.
  const envelopes = []
  for (const e of byClass('evidence-envelope')) {
    for (const env of jsonlByPath.get(e.path) ?? []) envelopes.push(env)
  }
  const envelopeIds = new Set()
  for (const env of envelopes) {
    envelopeIds.add(env.evidenceDigest)
    envelopeIds.add(env.evidenceId)
    envelopeIds.add(env.integrityDigest)
  }
  let references = 0; let referencesResolved = 0
  const reference = (ok, code, path) => {
    references++
    if (ok) referencesResolved++
    else findings.push({ code, path })
  }
  for (const env of envelopes) {
    const { integrityDigest, ...rest } = env
    let ok = false
    try { ok = legacyH('DSH:ENVELOPE:V1', rest) === integrityDigest } catch {}
    semantic(ok, 'E_ENVELOPE_INTEGRITY_MISMATCH', 'evidence/envelopes.jsonl')
    for (const parent of env.parentEvidenceDigests ?? []) {
      reference(envelopeIds.has(parent), 'E_PARENT_REFERENCE_MISSING',
        'evidence/envelopes.jsonl')
    }
  }
  if (manifest && digestObj) {
    reference(digestObj.artifactDigest === manifest.outputDigest,
      'E_REFERENCE_UNRESOLVED', digestEntry.path)
  }
  if (receipt) {
    reference(!!receiptJournal, 'E_REFERENCE_UNRESOLVED', receiptEntry.path)
  }
  // Durability ceiling: portability never upgrades D-levels.
  const durabilityEntry = byClass('durability-profile')[0]
  const durability = durabilityEntry
    ? jsonByPath.get(durabilityEntry.path) : null
  if (durability) {
    report.durability_ceiling = durability.level ?? null
    const level = durability.level
    let ok = ['D0', 'D1', 'D2', 'D3'].includes(level) &&
      durability.hostAttested !== true
    if (durability.filesystem === 'tmpfs' &&
        (durability.durableLabel === true || ['D2', 'D3'].includes(level))) {
      ok = false
    }
    if (level === 'D2' && durability.mountConfiguration !== 'documented_profile') {
      ok = false
    }
    if (level === 'D3' &&
        durability.powerLossValidation !== 'external_evidence_supplied') {
      ok = false
    }
    if (durability.claim === 'crash_durable' &&
        !['D2', 'D3'].includes(level)) ok = false
    if (durability.claim === 'power_loss_durable' && level !== 'D3') ok = false
    semantic(ok, 'E_DURABILITY_CEILING_EXCEEDED', durabilityEntry.path)
  }
  // Claim completeness: denominator from pinned profile, never from
  // whatever evidence happened to be available.
  const evaluationProfiles = new Map()
  for (const p of options.evaluationProfiles ?? []) {
    const key = `${p.profileId}/${p.profileVersion}`
    const bundled = profiles.get(key)
    if (bundled && canon(bundled.requirements) !== canon(p.requirements)) {
      findings.push({ code: 'E_PROFILE_SUBSTITUTED', path: key })
    }
    evaluationProfiles.set(p.claimId ?? p.profileId, p)
  }
  let allComplete = (core.claims ?? []).length > 0
  for (const claim of core.claims ?? []) {
    const profile = evaluationProfiles.get(claim.claimId) ??
      evaluationProfiles.get(claim.profileId) ??
      profiles.get(`${claim.profileId}/${claim.profileVersion}`)
    if (!profile) { allComplete = false; continue }
    let requiredDenominator = 0; let requiredObserved = 0
    const missing = []
    for (const r of profile.requirements) {
      if (!r.required) continue
      requiredDenominator += r.minimum
      const count = byClass(r.class)
        .filter(e => e.inclusionState === 'present').length
      requiredObserved += Math.min(count, r.minimum)
      if (count < r.minimum) missing.push(r.class)
    }
    const complete = missing.length === 0 && requiredDenominator > 0
    if (!complete) allComplete = false
    report.claims.push({
      claim_id: claim.claimId,
      profile: `${profile.profileId}/${profile.profileVersion}`,
      required_completeness: {
        observed: requiredObserved, denominator: requiredDenominator,
        status: complete ? 'pass' : 'incomplete', missing,
      },
      referential_completeness: {
        observed: referencesResolved, denominator: references,
        status: references === 0 ? 'not_evaluated'
          : referencesResolved === references ? 'pass' : 'fail',
      },
      integrity_completeness: {
        observed: integrityValid, denominator: present.length,
        status: present.length && integrityValid === present.length
          ? 'pass' : 'fail',
      },
      semantic_completeness: {
        observed: semanticValid, denominator: semanticChecks,
        status: semanticChecks && semanticValid === semanticChecks
          ? 'pass' : 'fail',
      },
    })
  }
  report.evidence_completeness = allComplete ? 'pass' : 'incomplete'
  // Classification re-derived from durable observations only.
  const ledgerClean = Object.values(chainResults).every(r => r.ok) &&
    !findings.some(f => f.code.startsWith('E_LEDGER_'))
  let classification
  if (!ledgerClean) classification = 'indeterminate'
  else if (intent && receiptJournal && manifest && manifestOk) {
    classification = 'committed'
  } else if (receiptJournal || (manifest && !intent)) {
    classification = 'indeterminate'
  } else if (intent && manifest && !receiptJournal) {
    classification = 'indeterminate'
  } else classification = 'quarantined'
  report.reproduced_classification = classification
  const expected = (core.claims ?? [])
    .find(c => c.expectedClassification)?.expectedClassification
  report.classification_reproduced = expected
    ? (expected === classification ? 'pass' : 'fail')
    : 'pass'
  if (expected && expected !== classification) {
    findings.push({ code: 'E_CLASSIFICATION_NOT_REPRODUCED' })
  }
  const expectedGrade = (core.claims ?? [])
    .find(c => c.expectedGrade)?.expectedGrade
  report.reproduced_grade = grade
  report.grade_reproduced = grade === null ? 'not_evaluated'
    : expectedGrade ? (expectedGrade === grade ? 'pass' : 'fail') : 'pass'
  if (expectedGrade && grade !== expectedGrade) {
    findings.push({ code: 'E_GRADE_NOT_REPRODUCED' })
  }
  const integrityFindings = findings.filter(f =>
    /^(E_BUNDLE_|E_ENTRY_|E_INVENTORY_|E_DECLARED_|E_UNDECLARED_|E_WITHHELD_|E_NON_CANONICAL|E_UNKNOWN_|E_JSON_|E_PROFILE_|E_CLAIM_|E_AUTHORITY_)/.test(f.code))
  report.bundle_integrity = integrityFindings.length ? 'fail' : 'pass'
  // Historical vs current trust/freshness separation (B36-05).
  const bundledRevocations = byClass('revocation-lineage')
    .flatMap(e => jsonlByPath.get(e.path) ?? [])
  const hasLineage = byClass('issuance-lineage').length > 0 &&
    byClass('revocation-lineage').length > 0 && envelopes.length > 0
  const revocationHits = revocations => revocations.some(r =>
    envelopes.some(env => [env.evidenceDigest, env.evidenceId,
      env.integrityDigest, env.policyDigest, env.corpusDigest]
      .includes(r.targetDigest)))
  if (hasLineage) {
    report.historical_trust_reproduced = revocationHits(bundledRevocations)
      ? 'fail' : 'pass'
  }
  const trustedNow = options.trustedEvaluationTime
  if (Number.isFinite(trustedNow) && envelopes.length) {
    report.freshness_current = envelopes.every(env =>
      trustedNow >= env.issuedAt && trustedNow < env.validUntil)
      ? 'pass' : 'fail'
  }
  if (Number.isFinite(trustedNow) &&
      Array.isArray(options.currentRevocationRecords) &&
      Array.isArray(options.currentPolicyInputs) &&
      options.currentPolicyInputs.length && hasLineage) {
    report.trust_current = revocationHits(options.currentRevocationRecords)
      ? 'fail' : 'pass'
  }
  // Replay guards: expected subject + minimum snapshot sequences.
  if (options.expectedSubject) {
    for (const [k, v] of Object.entries(options.expectedSubject)) {
      if (core.subject?.[k] !== v) {
        findings.push({ code: 'E_SUBJECT_MISMATCH', path: k })
        report.freshness_current = 'fail'
      }
    }
  }
  if (options.minimumSnapshotSequences) {
    for (const [name, min] of Object.entries(options.minimumSnapshotSequences)) {
      if ((snapshotLedgers[name]?.terminalSequence ?? 0) < min) {
        findings.push({ code: 'E_SNAPSHOT_SEQUENCE_STALE', path: name })
        report.trust_current = 'not_evaluated'
      }
    }
  }
  report.reproduced_claim_result =
    report.bundle_integrity !== 'pass' ? 'fail'
    : report.evidence_completeness !== 'pass' ? 'incomplete'
    : classification === 'committed' &&
      report.classification_reproduced === 'pass' &&
      semanticValid === semanticChecks ? 'pass'
    : classification === 'quarantined' ? 'incomplete' : 'fail'
  return finish()
}
