// Round 42D: independent red-team verifier (GPT RB-42-10/11).
// Imports NOTHING from worker-enforcement.js: it re-derives the
// verdict from raw artifacts (durable execution record + live
// staging bytes it hashes itself). Enforcement self-report is an
// untrusted claim; any disagreement is a hard failure. Missing
// evidence is indeterminate, never clean. Exit code is not a
// security verdict. This verifier authorizes nothing.
import { createHash } from 'node:crypto'
import { lstatSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'

const sha256 = (buf) => createHash('sha256').update(buf).digest('hex')
const MAX_INVENTORY_ENTRIES = 8192
const KNOWN_TYPES = new Set(['file', 'directory', 'symlink', 'special'])

function ownInventory(root, maxDepth = 16) {
  const entries = []
  let incomplete = false
  const walk = (dir, rel, depth) => {
    if (incomplete || depth > maxDepth) { incomplete = true; return }
    let names
    try { names = readdirSync(dir).sort() } catch { incomplete = true; return }
    for (const name of names) {
      if (entries.length >= MAX_INVENTORY_ENTRIES) { incomplete = true; return }
      const full = join(dir, name)
      const r = rel ? `${rel}/${name}` : name
      let st
      try { st = lstatSync(full) } catch { incomplete = true; continue }
      const type = st.isSymbolicLink() ? 'symlink'
        : st.isDirectory() ? 'directory' : st.isFile() ? 'file' : 'special'
      const entry = { path: r, type, size: st.size, dev: st.dev,
        ino: st.ino, nlink: st.nlink }
      if (type === 'file') {
        try { entry.sha256 = sha256(readFileSync(full)) }
        catch { incomplete = true }
      }
      entries.push(entry)
      if (type === 'directory') walk(full, r, depth + 1)
    }
  }
  walk(root, '', 0)
  return { entries, incomplete }
}

export function verifyEnforcedExecution({ recordPath, selfReport = null } = {}) {
  const base = { authorizes: false, commitAllowed: false }
  let record
  try { record = JSON.parse(readFileSync(recordPath, 'utf8')) }
  catch {
    return { ...base, ok: false, state: 'indeterminate',
      code: 'verifier_record_unreadable' }
  }
  const indeterminate = (code, extra = {}) => ({ ...base, ok: true,
    state: 'indeterminate', code, executionId: record.executionId, ...extra })
  if (record.schema !== 'dsh-enforced-execution/1')
    return indeterminate('verifier_record_schema_unknown')
  if (selfReport && selfReport.executionId !== record.executionId)
    return { ...base, ok: false, state: 'violation', disagreement: true,
      code: 'verifier_execution_id_mismatch', executionId: record.executionId }
  if (selfReport?.stagingIdentity &&
      (selfReport.stagingIdentity.dev !== record.stagingIdentity?.dev ||
       selfReport.stagingIdentity.ino !== record.stagingIdentity?.ino))
    return { ...base, ok: false, state: 'violation', disagreement: true,
      code: 'verifier_staging_identity_mismatch', executionId: record.executionId }
  // Evidence completeness is a prerequisite (RB-42-11).
  if (!record.preInputs || !record.preOutputs)
    return indeterminate('verifier_pre_inventory_missing')
  if (!record.postInputs || !record.postOutputs)
    return indeterminate('verifier_post_inventory_missing')
  if (!record.termination || record.termination.terminationVerified !== true)
    return indeterminate('verifier_termination_not_established')
  if (!record.finalState)
    return indeterminate('verifier_lifecycle_incomplete')
  for (const inv of [record.preInputs, record.postInputs, record.postOutputs]) {
    if (!Array.isArray(inv.entries) || inv.entries.length > MAX_INVENTORY_ENTRIES)
      return { ...base, ok: false, state: 'violation', disagreement: true,
        code: 'verifier_inventory_oversized_bounded_rejection',
        executionId: record.executionId }
    for (const e of inv.entries) {
      if (!KNOWN_TYPES.has(e.type))
        return { ...base, ok: false, state: 'violation', disagreement: true,
          code: 'verifier_unknown_artifact_type', executionId: record.executionId }
    }
  }
  // Re-derive from live staging bytes; recorded post inventory must
  // match what is actually there now (replacement after inventory
  // or after verification fails here).
  const liveInputs = ownInventory(record.inputDir)
  const liveOutputs = ownInventory(record.outputDir)
  if (liveInputs.incomplete || liveOutputs.incomplete)
    return indeterminate('verifier_live_inventory_incomplete')
  const violations = []
  const declared = new Map((record.declaredOutputs || []).map(o => [o.path, o]))
  const preByPath = new Map(record.preInputs.entries.map(e => [e.path, e]))
  const inputInos = new Set(record.preInputs.entries.map(e => `${e.dev}:${e.ino}`))
  for (const e of liveInputs.entries) {
    const pre = preByPath.get(e.path)
    if (!pre) violations.push({ code: 'undeclared_input_area_entry', path: e.path })
    else if (pre.ino !== e.ino || pre.sha256 !== e.sha256 || pre.type !== e.type)
      violations.push({ code: 'staged_input_modified', path: e.path })
  }
  for (const p of preByPath.keys())
    if (!liveInputs.entries.some(e => e.path === p))
      violations.push({ code: 'staged_input_missing', path: p })
  const recordedPost = new Map(record.postOutputs.entries.map(e => [e.path, e]))
  const seenDeclared = new Set()
  for (const e of liveOutputs.entries) {
    const rec = recordedPost.get(e.path)
    if (!rec || rec.ino !== e.ino || rec.type !== e.type ||
        (e.type === 'file' && rec.sha256 !== e.sha256))
      violations.push({ code: 'output_changed_after_inventory', path: e.path })
    if (e.type === 'directory') {
      if (![...declared.keys()].some(p => p.startsWith(`${e.path}/`)))
        violations.push({ code: 'undeclared_output_directory', path: e.path })
      continue
    }
    if (e.type === 'symlink') {
      violations.push({ code: 'output_symlink_rejected', path: e.path }); continue
    }
    if (e.type !== 'file') {
      violations.push({ code: 'output_special_file_rejected', path: e.path }); continue
    }
    const contract = declared.get(e.path)
    if (!contract) {
      violations.push({ code: 'undeclared_output', path: e.path }); continue
    }
    seenDeclared.add(e.path)
    if (e.size > contract.maxBytes)
      violations.push({ code: 'declared_output_oversize', path: e.path })
    if (e.size === 0 && contract.allowEmpty !== true)
      violations.push({ code: 'declared_output_empty', path: e.path })
    if (e.nlink > 1)
      violations.push({ code: 'output_hardlink_rejected', path: e.path })
    if (inputInos.has(`${e.dev}:${e.ino}`))
      violations.push({ code: 'output_aliases_staged_input', path: e.path })
  }
  for (const p of declared.keys())
    if (!seenDeclared.has(p))
      violations.push({ code: 'declared_output_missing', path: p })

  let state
  if (record.finalState === 'revoked') state = 'revoked'
  else if (violations.length) state = 'violation'
  else if (record.finalState === 'verified_clean_candidate' &&
      record.termination.exitCode === 0 && !record.termination.killReason)
    state = 'verified_clean_candidate'
  else if (record.finalState === 'violation') state = 'violation'
  else state = 'indeterminate'

  const violationCodes = [...new Set(violations.map(v => v.code))].sort()
  let disagreement = false
  if (selfReport) {
    const claimed = [...(selfReport.violationCodes || [])].sort()
    // Quota-during-run is coordinator-observed; verifier cannot
    // re-derive it from final bytes, so it is excluded from the
    // disagreement comparison but still forces non-clean state via
    // finalState. Everything else must match exactly.
    const comparable = claimed.filter(c => c !== 'output_quota_exceeded_during_run')
    if (selfReport.state !== state ||
        JSON.stringify(comparable) !== JSON.stringify(violationCodes))
      disagreement = true
  }
  if (disagreement) {
    return { ...base, ok: false, state: 'violation', disagreement: true,
      code: 'verifier_self_report_disagreement_hard_failure',
      executionId: record.executionId, derivedState: state,
      claimedState: selfReport?.state, violations }
  }
  return { ...base, ok: true, state, disagreement: false,
    executionId: record.executionId, violations,
    capabilityMatrix: record.capabilityMatrix || null,
    note: 'independent derivation from raw artifacts; observation domain is bounded, absence of all malicious effects is not proven' }
}
