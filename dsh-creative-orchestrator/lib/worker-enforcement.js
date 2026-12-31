// Round 42B/C: OS-level effect enforcement against a hostile worker
// (GPT RB-42-01..12). The worker is untrusted code; the coordinator
// is the sole authority holder; the OS is the enforcement boundary
// where available; independent verification (separate module, no
// imports from here) decides acceptance. No worker-generated
// assertion establishes compliance. Capability labels are derived
// from mechanisms actually probed on this host, never from intent:
// without a network namespace network is `unproven`, process-group
// kill alone never claims descendant containment, and a clean
// post-run inventory never proves transient effects did not occur.
import { spawn, spawnSync } from 'node:child_process'
import { createHash, randomUUID } from 'node:crypto'
import {
  chmodSync, chownSync, closeSync, existsSync, fsyncSync, lstatSync,
  mkdirSync, openSync, readdirSync, readFileSync, renameSync,
  writeFileSync, writeSync,
} from 'node:fs'
import { basename, dirname, isAbsolute, join, resolve, sep } from 'node:path'

export const ENFORCEMENT_STATES = Object.freeze([
  'verified_clean_candidate', 'violation', 'indeterminate', 'revoked',
  'worker_alive', 'coordinator_crashed', 'worker_failed',
])
const LEVEL_RANK = { unproven: 0, observed_only: 1, partially_enforced: 2, enforced: 3 }
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex')
const canonical = (v) => Array.isArray(v) ? v.map(canonical)
  : v && typeof v === 'object'
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, canonical(v[k])]))
    : v
export const enforcementDigest = (v) =>
  sha256(Buffer.from(JSON.stringify(canonical(v)), 'utf8'))

const SAFE_ENV_KEYS = new Set(['LANG', 'LC_ALL', 'TZ'])
const FORBIDDEN_ENV = /^(LD_|DYLD_|NODE_OPTIONS|PYTHON|RUBY|PERL|JAVA_TOOL|_JAVA|OPENSSL|SSLKEYLOG|GIT_|SSH_|AWS_|.*(TOKEN|SECRET|PASSWORD|CREDENTIAL|API_KEY))/i

function procStartTime(pid) {
  try {
    const stat = readFileSync(`/proc/${pid}/stat`, 'utf8')
    const after = stat.slice(stat.lastIndexOf(')') + 2).split(' ')
    return after[19] // field 22 overall
  } catch { return null }
}
function procTable() {
  const table = new Map()
  let names = []
  try { names = readdirSync('/proc') } catch { return table }
  for (const name of names) {
    if (!/^\d+$/.test(name)) continue
    try {
      const stat = readFileSync(`/proc/${name}/stat`, 'utf8')
      const after = stat.slice(stat.lastIndexOf(')') + 2).split(' ')
      table.set(Number(name), { ppid: Number(after[1]), startTime: after[19] })
    } catch { /* raced exit */ }
  }
  return table
}
function descendantsOf(rootPid, table) {
  const out = []
  const queue = [rootPid]
  const seen = new Set(queue)
  while (queue.length) {
    const cur = queue.shift()
    for (const [pid, info] of table) {
      if (info.ppid === cur && !seen.has(pid)) {
        seen.add(pid); queue.push(pid)
        out.push({ pid, startTime: info.startTime })
      }
    }
  }
  return out
}
const aliveWithIdentity = ({ pid, startTime }) =>
  procStartTime(pid) !== null && procStartTime(pid) === String(startTime)

let probeCache = new Map()
export function probeEnforcementCapabilities({ workerUid = null } = {}) {
  const key = String(workerUid)
  if (probeCache.has(key)) return probeCache.get(key)
  const coordinatorUid = typeof process.getuid === 'function' ? process.getuid() : null
  const uidSeparation = workerUid !== null && coordinatorUid !== null &&
    workerUid !== coordinatorUid && coordinatorUid === 0
  let bwrap = false
  if (workerUid !== null && workerUid !== 0 && existsSync('/usr/bin/bwrap')) {
    try {
      const r = spawnSync('/usr/bin/bwrap',
        ['--ro-bind', '/usr', '/usr', '--ro-bind', '/lib', '/lib',
         '--proc', '/proc', '--dev', '/dev', '--tmpfs', '/tmp',
         '--unshare-net', '--die-with-parent', '/usr/bin/true'],
        { timeout: 5000, stdio: 'ignore',
          ...(uidSeparation ? { uid: workerUid, gid: workerUid } : {}) })
      bwrap = r.status === 0
    } catch { bwrap = false }
  }
  const prlimit = existsSync('/usr/bin/prlimit')
  const cgroupDelegated = false // no writable cgroup subtree probed on this host class
  const matrix = {
    fs_read: bwrap ? 'enforced' : uidSeparation ? 'partially_enforced' : 'unproven',
    fs_write: bwrap ? 'enforced' : uidSeparation ? 'partially_enforced' : 'observed_only',
    network: bwrap ? 'enforced' : 'unproven',
    spawn: bwrap ? 'partially_enforced' : 'observed_only',
    resource: prlimit ? 'partially_enforced' : 'observed_only',
    transient_effects: 'unproven',
  }
  const result = {
    ok: true, coordinatorUid, workerUid, uidSeparation, bwrap, prlimit,
    cgroupDelegated, capabilityMatrix: matrix,
    notes: [
      'network is unproven without an enforced network namespace; a failed probe never upgrades it',
      'process-group termination alone does not prove descendant containment (setsid escape)',
      'a clean post-run inventory does not prove transient unauthorized effects never occurred',
      '42A real-host attestation remains blocked pending explicit user approval',
    ],
    authorizes: false,
  }
  probeCache.set(key, result)
  return result
}

export function validateOutputContract(declaredOutputs = []) {
  if (!Array.isArray(declaredOutputs) || declaredOutputs.length === 0)
    return { ok: false, code: 'enforcement_declared_outputs_required' }
  const seen = new Set()
  for (const o of declaredOutputs) {
    const p = o?.path
    if (typeof p !== 'string' || !p || isAbsolute(p) ||
        p.split('/').some(s => s === '..' || s === '.' || s === '') ||
        p.includes('\\') || p.includes('\0'))
      return { ok: false, code: 'enforcement_declared_output_path_invalid', path: p }
    if (seen.has(p)) return { ok: false, code: 'enforcement_declared_output_duplicate', path: p }
    seen.add(p)
    if (!Number.isInteger(o.maxBytes) || o.maxBytes <= 0)
      return { ok: false, code: 'enforcement_declared_output_max_bytes_invalid', path: p }
  }
  return { ok: true, paths: [...seen] }
}

// Bounded inventory: device/inode/type/size/nlink + content hash for
// regular files. Symlinks and special files are recorded, never
// followed. Exceeding bounds yields incomplete=true (indeterminate),
// never a truncated "clean".
export function inventoryDirectory(root, { maxEntries = 4096, maxDepth = 16,
    maxTotalBytes = 512 * 1024 * 1024, hashFiles = true } = {}) {
  const entries = []
  let totalBytes = 0, incomplete = false
  const walk = (dir, rel, depth) => {
    if (incomplete) return
    if (depth > maxDepth) { incomplete = true; return }
    let names
    try { names = readdirSync(dir).sort() } catch { incomplete = true; return }
    for (const name of names) {
      if (entries.length >= maxEntries) { incomplete = true; return }
      const full = join(dir, name)
      const r = rel ? `${rel}/${name}` : name
      let st
      try { st = lstatSync(full) } catch { incomplete = true; continue }
      const type = st.isSymbolicLink() ? 'symlink'
        : st.isDirectory() ? 'directory'
        : st.isFile() ? 'file' : 'special'
      const entry = { path: r, type, size: st.size, dev: st.dev,
        ino: st.ino, nlink: st.nlink, mode: st.mode & 0o7777, uid: st.uid }
      if (type === 'file') {
        totalBytes += st.size
        if (totalBytes > maxTotalBytes) incomplete = true
        if (hashFiles && !incomplete) {
          try { entry.sha256 = sha256(readFileSync(full)) }
          catch { incomplete = true }
        }
      }
      entries.push(entry)
      if (type === 'directory') walk(full, r, depth + 1)
    }
  }
  walk(root, '', 0)
  return { entries, totalBytes, incomplete,
    digest: enforcementDigest(entries) }
}

function writeDurableJson(path, value) {
  const tmp = `${path}.tmp-${process.pid}`
  const fd = openSync(tmp, 'w', 0o600)
  try {
    writeSync(fd, JSON.stringify(value, null, 2))
    fsyncSync(fd)
  } finally { closeSync(fd) }
  renameSync(tmp, path)
  const dfd = openSync(dirname(path), 'r')
  try { fsyncSync(dfd) } finally { closeSync(dfd) }
}

const PROHIBITED_CLAIMS = [
  /fully sandboxed/i, /cannot access the network/i,
  /cannot escape (its|the) directory/i, /all child processes are killed/i,
  /no unauthorized (filesystem )?writes occurred/i,
  /all secrets are protected/i, /safe because (its|the) evidence is valid/i,
  /successful exit means successful production/i,
  /revocation is immediate/i, /crash recovery restores/i,
  /proves absence of all malicious effects/i,
  /host attestation passed/i, /zero-trust sandbox/i, /\bsandboxed\b/i,
]
export function checkEnforcementClaim(text = '') {
  const hits = PROHIBITED_CLAIMS.filter(rx => rx.test(String(text)))
    .map(rx => String(rx))
  return hits.length
    ? { ok: false, code: 'enforcement_prohibited_claim', hits, authorizes: false }
    : { ok: true, authorizes: false }
}

function analyzeOutputs({ declaredOutputs, preInputs, postInputs, postOutputs }) {
  const violations = []
  const declared = new Map(declaredOutputs.map(o => [o.path, o]))
  const inputInos = new Set(preInputs.entries.map(e => `${e.dev}:${e.ino}`))
  if (postInputs.incomplete || postOutputs.incomplete)
    return { violations, indeterminate: true }
  const postInputByPath = new Map(postInputs.entries.map(e => [e.path, e]))
  for (const pre of preInputs.entries) {
    const post = postInputByPath.get(pre.path)
    if (!post || post.ino !== pre.ino || post.sha256 !== pre.sha256 ||
        post.type !== pre.type)
      violations.push({ code: 'staged_input_modified', path: pre.path })
  }
  for (const e of postInputs.entries) {
    if (!preInputs.entries.some(p => p.path === e.path))
      violations.push({ code: 'undeclared_input_area_entry', path: e.path })
  }
  const seenDeclared = new Set()
  for (const e of postOutputs.entries) {
    if (e.type === 'directory') {
      const prefix = `${e.path}/`
      if (![...declared.keys()].some(p => p.startsWith(prefix)))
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
  return { violations, indeterminate: false }
}

export async function runEnforcedWorker(opts = {}) {
  const {
    executionId = randomUUID(), stagingRoot, inputs = [], declaredOutputs,
    command, args = [], workerUid = null, workerGid = null,
    timeoutMs = 30000, graceMs = 1000,
    limits = {}, maxOutputBytes = 64 * 1024 * 1024, maxOutputFiles = 1024,
    maxDepth = 8, revocation = {}, signal = null, env = {},
    coordinatorGeneration = 1, authorityDigest = null, onSpawn = null,
  } = opts
  const fail = (code, extra = {}) => ({ ok: false, code, state: 'indeterminate',
    commitAllowed: false, authorizes: false, ...extra })
  if (!stagingRoot || !isAbsolute(stagingRoot))
    return fail('enforcement_staging_root_absolute_required')
  if (existsSync(stagingRoot)) return fail('enforcement_staging_root_exists')
  if (typeof command !== 'string' || !isAbsolute(command) || !existsSync(command))
    return fail('enforcement_command_absolute_allowlist_required')
  if (!Array.isArray(args) || args.some(a => typeof a !== 'string'))
    return fail('enforcement_args_strings_required')
  const contract = validateOutputContract(declaredOutputs)
  if (!contract.ok) return fail(contract.code)
  for (const [k, v] of Object.entries(env)) {
    if (!SAFE_ENV_KEYS.has(k) || FORBIDDEN_ENV.test(k) || typeof v !== 'string')
      return fail('enforcement_env_not_allowlisted', { field: k })
  }
  const revocationGeneration = revocation.generation ?? 0
  const isRevoked = () => revocation.isRevoked?.() === true || signal?.aborted === true
  if (isRevoked()) return { ok: true, state: 'revoked', commitAllowed: false,
    authorizes: false, code: 'enforcement_revoked_before_spawn',
    capabilityMatrix: probeEnforcementCapabilities({ workerUid }).capabilityMatrix }

  const probe = probeEnforcementCapabilities({ workerUid })
  const inputDir = join(stagingRoot, 'inputs')
  const outputDir = join(stagingRoot, 'output')
  mkdirSync(inputDir, { recursive: true, mode: 0o755 })
  mkdirSync(outputDir, { mode: 0o700 })
  chmodSync(stagingRoot, 0o755); chmodSync(inputDir, 0o755)
  const stagedInputs = []
  for (const input of inputs) {
    if (!input?.name || input.name.includes('/') || input.name.includes('..'))
      return fail('enforcement_input_name_invalid')
    const bytes = input.bytes !== undefined ? Buffer.from(input.bytes)
      : readFileSync(input.path)
    const dest = join(inputDir, input.name)
    writeFileSync(dest, bytes, { mode: 0o444, flag: 'wx' })
    chmodSync(dest, 0o444)
    stagedInputs.push({ name: input.name, sha256: sha256(bytes), size: bytes.length })
  }
  chmodSync(inputDir, 0o555)
  if (probe.uidSeparation) {
    chownSync(outputDir, workerUid, workerGid ?? workerUid)
    chmodSync(outputDir, 0o700)
  }
  const stagingStat = lstatSync(stagingRoot)
  const preInputs = inventoryDirectory(inputDir)
  const preOutputs = inventoryDirectory(outputDir)
  const recordPath = join(stagingRoot, 'execution-record.json')
  const record = {
    schema: 'dsh-enforced-execution/1', executionId,
    stagingRoot, stagingIdentity: { dev: stagingStat.dev, ino: stagingStat.ino },
    inputDir, outputDir, declaredOutputs, stagedInputs,
    command, args, workerUid, coordinatorGeneration, authorityDigest,
    revocationGeneration, capabilityMatrix: probe.capabilityMatrix,
    mechanisms: { bwrap: probe.bwrap, uidSeparation: probe.uidSeparation,
      prlimit: probe.prlimit, cgroupDelegated: probe.cgroupDelegated },
    preInputs, preOutputs, pid: null, pidStartTime: null, pgid: null,
    descendants: [], termination: null, finalState: null,
    startedAt: new Date().toISOString(),
  }
  writeDurableJson(recordPath, record)

  const childEnv = { PATH: '/usr/bin:/bin', HOME: outputDir, TMPDIR: outputDir,
    LANG: 'C.UTF-8', ...env }
  const limitArgs = []
  if (probe.prlimit) {
    if (limits.cpuSec) limitArgs.push(`--cpu=${limits.cpuSec}`)
    if (limits.addressSpaceBytes) limitArgs.push(`--as=${limits.addressSpaceBytes}`)
    if (limits.fileSizeBytes) limitArgs.push(`--fsize=${limits.fileSizeBytes}`)
    if (limits.openFiles) limitArgs.push(`--nofile=${limits.openFiles}`)
    if (limits.processes && probe.uidSeparation)
      limitArgs.push(`--nproc=${limits.processes}`)
  }
  const spawnCommand = limitArgs.length ? '/usr/bin/prlimit' : command
  const spawnArgs = limitArgs.length ? [...limitArgs, '--', command, ...args] : args

  let child, spawnError = null
  try {
    child = spawn(spawnCommand, spawnArgs, {
      cwd: outputDir, env: childEnv, shell: false, detached: true,
      stdio: ['ignore', 'pipe', 'pipe'],
      ...(probe.uidSeparation
        ? { uid: workerUid, gid: workerGid ?? workerUid } : {}),
    })
  } catch (e) { spawnError = e }
  if (spawnError || !child?.pid) {
    record.finalState = 'indeterminate'
    record.termination = { spawnError: String(spawnError?.message || 'no pid') }
    writeDurableJson(recordPath, record)
    return fail('enforcement_spawn_failed', { recordPath })
  }
  record.pid = child.pid
  record.pgid = child.pid
  record.pidStartTime = procStartTime(child.pid)
  writeDurableJson(recordPath, record)
  onSpawn?.({ pid: child.pid, executionId, stagingRoot, outputDir, inputDir })

  let stdout = '', stderr = ''
  const cap = (cur, chunk) => (cur + chunk.toString('utf8')).slice(-65536)
  child.stdout.on('data', c => { stdout = cap(stdout, c) })
  child.stderr.on('data', c => { stderr = cap(stderr, c) })

  const recordedDescendants = new Map()
  let killReason = null, quotaViolation = null
  const killGroup = (sig) => {
    try { process.kill(-child.pid, sig) } catch { /* group gone */ }
    for (const d of recordedDescendants.values()) {
      if (aliveWithIdentity(d)) { try { process.kill(d.pid, sig) } catch {} }
    }
    try { child.kill(sig) } catch {}
  }
  let terminating = false
  const terminate = (reason) => {
    if (terminating) return
    terminating = true; killReason = reason
    killGroup('SIGTERM')
    setTimeout(() => killGroup('SIGKILL'), graceMs).unref?.()
  }
  const onAbort = () => terminate('revoked')
  signal?.addEventListener?.('abort', onAbort, { once: true })
  const deadline = Date.now() + timeoutMs
  const poll = setInterval(() => {
    for (const d of descendantsOf(child.pid, procTable()))
      recordedDescendants.set(`${d.pid}:${d.startTime}`, d)
    if (isRevoked()) terminate('revoked')
    else if (Date.now() > deadline) terminate('timeout')
    else {
      const inv = inventoryDirectory(outputDir, { maxEntries: maxOutputFiles + 64,
        maxDepth, maxTotalBytes: maxOutputBytes, hashFiles: false })
      const files = inv.entries.filter(e => e.type === 'file').length
      if (inv.incomplete || inv.totalBytes > maxOutputBytes || files > maxOutputFiles) {
        quotaViolation = { code: 'output_quota_exceeded_during_run',
          totalBytes: inv.totalBytes, files }
        terminate('quota')
      }
    }
  }, 25)
  poll.unref?.()

  const exit = await new Promise((resolveExit) => {
    child.once('error', (e) => resolveExit({ exitCode: null, signal: null, error: String(e.message) }))
    child.once('close', (exitCode, sig) => resolveExit({ exitCode, signal: sig }))
  })
  clearInterval(poll)
  signal?.removeEventListener?.('abort', onAbort)
  for (const d of descendantsOf(child.pid, procTable()))
    recordedDescendants.set(`${d.pid}:${d.startTime}`, d)
  record.descendants = [...recordedDescendants.values()]

  // Verified termination: leader closed AND group empty AND every
  // recorded descendant dead (identity-checked). Survivors get one
  // forced kill round; still alive => worker_alive, never clean.
  let survivors = record.descendants.filter(aliveWithIdentity)
  if (survivors.length) {
    killGroup('SIGKILL')
    const until = Date.now() + graceMs + 500
    while (Date.now() < until && survivors.length) {
      await new Promise(r => setTimeout(r, 25))
      survivors = record.descendants.filter(aliveWithIdentity)
    }
  }
  let groupAlive = false
  try { process.kill(-child.pid, 0); groupAlive = true } catch { groupAlive = false }
  const terminationVerified = !groupAlive && survivors.length === 0
  record.termination = { ...exit, killReason, terminationVerified,
    survivors, groupAlive, endedAt: new Date().toISOString() }

  const postInputs = inventoryDirectory(inputDir)
  const postOutputs = inventoryDirectory(outputDir,
    { maxEntries: Math.max(4096, maxOutputFiles + 64), maxDepth: 16 })
  record.postInputs = postInputs
  record.postOutputs = postOutputs
  const analysis = analyzeOutputs({ declaredOutputs, preInputs, postInputs, postOutputs })
  const violations = [...analysis.violations]
  if (quotaViolation) violations.push(quotaViolation)

  let state
  if (killReason === 'revoked' || isRevoked()) state = 'revoked'
  else if (!terminationVerified) state = 'worker_alive'
  else if (violations.length) state = 'violation'
  else if (analysis.indeterminate) state = 'indeterminate'
  else if (killReason === 'timeout' || killReason === 'quota') state = 'worker_failed'
  else if (exit.exitCode !== 0) state = 'worker_failed'
  else state = 'verified_clean_candidate'
  record.finalState = state
  record.violations = violations
  writeDurableJson(recordPath, record)

  const selfReport = { executionId, state,
    violationCodes: violations.map(v => v.code).sort(),
    terminationVerified, exitCode: exit.exitCode, signal: exit.signal,
    capabilityMatrix: probe.capabilityMatrix,
    preOutputsDigest: preOutputs.digest, postOutputsDigest: postOutputs.digest,
    stagingIdentity: record.stagingIdentity }
  selfReport.digest = enforcementDigest(selfReport)
  return { ok: true, state, commitAllowed: false, authorizes: false,
    executionId, recordPath, stagingRoot, outputDir, inputDir,
    revocationGeneration,
    capabilityMatrix: probe.capabilityMatrix, mechanisms: record.mechanisms,
    violations, termination: record.termination, exit,
    stdout, stderr, selfReport,
    note: 'commit requires authorizeEnforcedCommit with independent verifier verdict; exit code is not a security verdict' }
}

// Single serialized commit-authorization decision (RB-42-08/11).
// Revocation is re-checked here, at the last irreversible step.
export function authorizeEnforcedCommit({ result, verifierVerdict,
    currentRevocationGeneration, isRevoked = null, policy = {} } = {}) {
  const deny = (code) => ({ ok: false, code, commitAllowed: false, authorizes: false })
  if (!result || result.state !== 'verified_clean_candidate')
    return deny('enforcement_commit_state_not_clean')
  if (!verifierVerdict || verifierVerdict.state !== 'verified_clean_candidate' ||
      verifierVerdict.executionId !== result.executionId)
    return deny('enforcement_commit_verifier_not_clean')
  if (verifierVerdict.disagreement === true)
    return deny('enforcement_commit_verifier_disagreement')
  if (isRevoked?.() === true) return deny('enforcement_commit_revoked')
  if (currentRevocationGeneration !== undefined &&
      result.selfReport && currentRevocationGeneration !==
        (result.revocationGeneration ?? currentRevocationGeneration))
    return deny('enforcement_commit_revocation_generation_stale')
  const required = policy.required || {}
  for (const [effect, level] of Object.entries(required)) {
    const actual = result.capabilityMatrix?.[effect]
    if (!actual || (LEVEL_RANK[actual] ?? -1) < (LEVEL_RANK[level] ?? 99))
      return deny(`enforcement_commit_capability_insufficient:${effect}`)
  }
  return { ok: true, commitAllowed: true, authorizes: false,
    executionId: result.executionId,
    note: 'authorization to enter existing production-commit gate only; not host attestation' }
}

// Coordinator-crash recovery (RB-42-09): terminate + quarantine,
// never authorize. PID identity (pid+startTime) guards PID reuse;
// mismatch means do not kill an unrelated process.
export function recoverEnforcedExecution({ recordPath } = {}) {
  let record
  try { record = JSON.parse(readFileSync(recordPath, 'utf8')) }
  catch { return { ok: false, code: 'enforcement_record_unreadable',
    state: 'indeterminate', commitAllowed: false, authorizes: false } }
  if (record.finalState) {
    return { ok: true, state: record.finalState, alreadyFinal: true,
      commitAllowed: false, authorizes: false, executionId: record.executionId,
      note: 'recovery never re-authorizes a finished execution' }
  }
  let killed = []
  if (record.pid && record.pidStartTime &&
      aliveWithIdentity({ pid: record.pid, startTime: record.pidStartTime })) {
    try { process.kill(-record.pid, 'SIGKILL'); killed.push(record.pid) } catch {}
    try { process.kill(record.pid, 'SIGKILL') } catch {}
  }
  for (const d of record.descendants || []) {
    if (aliveWithIdentity(d)) {
      try { process.kill(d.pid, 'SIGKILL'); killed.push(d.pid) } catch {}
    }
  }
  record.finalState = 'coordinator_crashed'
  record.termination = { ...(record.termination || {}),
    recoveredAt: new Date().toISOString(), recoveryKilled: killed,
    terminationVerified: false }
  record.violations = record.violations || []
  try { writeDurableJson(recordPath, record) } catch {}
  try {
    writeFileSync(join(record.stagingRoot, 'QUARANTINED'),
      `coordinator_crashed ${record.executionId}\n`, { mode: 0o600 })
  } catch {}
  return { ok: true, state: 'coordinator_crashed', commitAllowed: false,
    authorizes: false, executionId: record.executionId, killed,
    note: 'staging quarantined; missing completion evidence is never success' }
}
