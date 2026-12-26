import { mkdir, readFile, rename, writeFile, chmod, unlink, rm, stat, readdir, utimes } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { randomUUID, createHash } from 'node:crypto'
import { stepPolicyFingerprint, SIDE_EFFECTS, RISK_LEVELS, APPROVAL_POLICIES } from './execution-policy.js'

const STATES = new Set(['queued', 'running', 'paused', 'failed', 'completed', 'cancelled'])
const STEP_TRANSITIONS = { pending: new Set(['running', 'skipped']), running: new Set(['checkpointed', 'completed', 'failed']), checkpointed: new Set(['running', 'completed', 'failed']), failed: new Set(['running']), completed: new Set(), skipped: new Set() }
const TRANSITIONS = {
  queued: new Set(['running', 'cancelled']),
  running: new Set(['paused', 'failed', 'completed', 'cancelled']),
  paused: new Set(['running', 'queued', 'cancelled']),
  failed: new Set(['queued', 'cancelled']),
  completed: new Set(), cancelled: new Set(),
}
const clone = (v) => JSON.parse(JSON.stringify(v))
const safeId = (v) => typeof v === 'string' && /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(v)

// Event history is intentionally bounded so a long-running task cannot grow
// its single JSON record forever. eventOffset is the absolute sequence number
// of the first retained event (legacy tasks without it start at zero).
export const TASK_EVENT_RETENTION_LIMIT = 500
export const TASK_EVENT_MAX_BYTES = 256 * 1024
export const TASK_RESULT_MAX_BYTES = 256 * 1024
export const TASK_RECORD_SAFE_BYTES = 900 * 1024
export const TASK_INDEX_SHARD_COUNT = 128
export const TASK_INDEX_SHARD_MAX_BYTES = 8 * 1024 * 1024
const TASK_INDEX_MANIFEST_MAX_BYTES = 256 * 1024

const nonNegativeSafeInteger = (value, label) => {
  const parsed = Number(value)
  if (!Number.isSafeInteger(parsed) || parsed < 0) throw new Error(`invalid ${label}`)
  return parsed
}

const assertJsonWithinLimit = (value, label, maxBytes = TASK_RESULT_MAX_BYTES) => {
  let body
  try { body = JSON.stringify(value) } catch { throw new Error(`${label} must be JSON-serializable`) }
  if (body === undefined) throw new Error(`${label} must be JSON-serializable`)
  const bytes = Buffer.byteLength(body)
  if (bytes > maxBytes) throw new Error(`${label} exceeds ${maxBytes} byte limit (${bytes} bytes)`)
  return bytes
}

const assertTaskRecordWithinSafeLimit = (task) => {
  let body
  try { body = `${JSON.stringify(task, null, 2)}\n` } catch { throw new Error('task record must be JSON-serializable') }
  const bytes = Buffer.byteLength(body)
  if (bytes > TASK_RECORD_SAFE_BYTES) throw new Error(`task record exceeds safe ${TASK_RECORD_SAFE_BYTES} byte limit (${bytes} bytes)`)
  return bytes
}

const appendTaskEvent = (task, event) => {
  if (!Array.isArray(task.events)) task.events = []
  const offset = Number.isSafeInteger(task.eventOffset) && task.eventOffset >= 0 ? task.eventOffset : 0
  task.eventOffset = offset
  task.events.push(event)
  let removeCount = Math.max(0, task.events.length - TASK_EVENT_RETENTION_LIMIT)
  while (removeCount < task.events.length && Buffer.byteLength(JSON.stringify(task.events.slice(removeCount))) > TASK_EVENT_MAX_BYTES) removeCount++
  if (removeCount > 0) {
    task.events.splice(0, removeCount)
    task.eventOffset += removeCount
  }
}

export function createStore(root, { lockTimeoutMs = 15000, lockStaleMs = 120000 } = {}) {
  const base = resolve(root)
  const jobs = resolve(base, 'jobs')
  const knowledge = resolve(base, 'knowledge')
  const prompts = resolve(base, 'prompts')
  const assets = resolve(base, 'assets')
  const workflows = resolve(base, 'workflows')
  const audioProjects = resolve(base, 'audio-projects')
  const audioTransports = resolve(base, 'audio-transports')
  const projects = resolve(base, 'projects')
  const renderJobs = resolve(base, 'render-jobs')
  const renderLeases = resolve(base, 'render-leases')
  const settingsFile = resolve(base, 'settings.json')
  const settingsHistoryFile = resolve(base, 'settings-history.json')
  const settingsVersions = resolve(base, 'settings-versions')
  const taskIndexDir = resolve(base, 'task-index-v2')
  const taskIndexShardsDir = resolve(taskIndexDir, 'shards')
  const taskIndexManifestFile = resolve(taskIndexDir, 'manifest.json')
  const legacyTaskIndexFile = resolve(base, 'tasks-index.json')
  const taskIndexDirtyFile = resolve(base, '.task-index-v2.dirty')
  const legacyTaskIndexDirtyFile = resolve(base, '.tasks-index.dirty')
  const lockDir = resolve(base, '.write.lock')
  let queue = Promise.resolve()
  const serial = (fn) => { const next = queue.then(fn, fn); queue = next.catch(() => {}); return next }
  const ensure = async () => { for (const dir of [base, jobs, knowledge, prompts, assets, workflows, audioProjects, audioTransports, projects, renderJobs, renderLeases, settingsVersions, taskIndexDir, taskIndexShardsDir]) { await mkdir(dir, { recursive: true, mode: 0o700 }); await chmod(dir, 0o700).catch(() => {}) } }
  // Cross-process writer exclusion. The lock is a directory created atomically;
  // stale locks are quarantined by rename before removal to avoid deleting a new owner.
  const withFileLock = async (fn, { timeoutMs = lockTimeoutMs, staleMs = lockStaleMs } = {}) => {
    await ensure()
    const started = Date.now()
    const lockToken = randomUUID()
    let held = false
    let heartbeat = null
    while (!held) {
      try {
        await mkdir(lockDir, { mode: 0o700 })
        await chmod(lockDir, 0o700).catch(() => {})
        await writeFile(resolve(lockDir, 'owner.json'), JSON.stringify({ pid: process.pid, token: lockToken, acquiredAt: new Date().toISOString() }), { mode: 0o600, flag: 'wx' })
        held = true
      } catch (error) {
        if (error.code !== 'EEXIST') {
          // mkdir succeeded exclusively for this process; clean up a partially-created lock.
          if (!held) await rm(lockDir, { recursive: true, force: true }).catch(() => {})
          throw error
        }
        let age = 0
        try { age = Date.now() - (await stat(lockDir)).mtimeMs } catch (e) { if (e.code === 'ENOENT') continue; throw e }
        if (age > staleMs) {
          // A delayed heartbeat (for example during a long synchronous callback or
          // event-loop stall) must not let another live process steal the lock.
          // Only reclaim an old lock when its recorded owner is definitely gone;
          // malformed legacy locks remain reclaimable after the stale threshold.
          let ownerAlive = null
          try {
            const owner = JSON.parse(await readFile(resolve(lockDir, 'owner.json'), 'utf8'))
            if (Number.isSafeInteger(owner.pid) && owner.pid > 0) {
              try { process.kill(owner.pid, 0); ownerAlive = true }
              catch (probeError) { ownerAlive = probeError.code === 'EPERM' ? true : probeError.code === 'ESRCH' ? false : null }
            }
          } catch {}
          if (ownerAlive !== true) {
            const quarantine = `${lockDir}.stale-${process.pid}-${randomUUID()}`
            try { await rename(lockDir, quarantine); await rm(quarantine, { recursive: true, force: true }) } catch (e) { if (!['ENOENT','EEXIST'].includes(e.code)) throw e }
            continue
          }
        }
        if (Date.now() - started >= timeoutMs) throw new Error('store write lock timeout; another process may be holding the store')
        await new Promise(resolveDelay => setTimeout(resolveDelay, 20 + Math.floor(Math.random() * 30)))
      }
    }
    // Keep long-running critical sections alive, but only touch a lock whose token is ours.
    heartbeat = setInterval(async () => {
      try {
        const owner = JSON.parse(await readFile(resolve(lockDir, 'owner.json'), 'utf8'))
        if (owner.token === lockToken) { const now = new Date(); await utimes(lockDir, now, now) }
      } catch {}
    }, Math.max(1000, Math.floor(staleMs / 3)))
    heartbeat.unref?.()
    try { return await fn() } finally {
      clearInterval(heartbeat)
      try {
        const owner = JSON.parse(await readFile(resolve(lockDir, 'owner.json'), 'utf8'))
        if (owner.token === lockToken) await rm(lockDir, { recursive: true, force: true })
      } catch {}
    }
  }
  const jobPath = (id) => { if (!safeId(id)) throw new Error('invalid task id'); return resolve(jobs, `${id}.json`) }
  const atomic = async (file, data, { maxBytes = 1024 * 1024 } = {}) => {
    await ensure(); const tmp = `${file}.tmp-${process.pid}-${randomUUID()}`
    const body = `${JSON.stringify(data, null, 2)}\n`
    if (Buffer.byteLength(body) > maxBytes) throw new Error(`record exceeds ${maxBytes} byte limit`)
    try { await writeFile(tmp, body, { mode: 0o600, flag: 'wx' }); await chmod(tmp, 0o600).catch(() => {}); await rename(tmp, file); await chmod(file, 0o600).catch(() => {}) } catch (error) { await unlink(tmp).catch(() => {}); throw error }
  }
  const readJson = async (file, fallback = null) => { try { return JSON.parse(await readFile(file, 'utf8')) } catch (e) { if (e.code === 'ENOENT') return fallback; throw new Error(`corrupt JSON: ${file}`) } }
  const settingsVersionPath = version => { if (!Number.isSafeInteger(Number(version)) || Number(version) < 1) throw new Error('invalid settings version'); return resolve(settingsVersions, `${Number(version)}.json`) }
  const changedSettingPaths = (before, after) => {
    const changed = []
    const sensitive = /token|secret|password|api.?key|cookie|session|credential|auth/i
    const walk = (a, b, prefix = '') => {
      if (JSON.stringify(a) === JSON.stringify(b)) return
      if (changed.length >= 80) return
      if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) {
        const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()
        for (const key of keys) walk(a[key], b[key], prefix ? `${prefix}.${key}` : key)
      } else changed.push(sensitive.test(prefix) ? `${prefix} [redacted]` : prefix || '(root)')
    }
    walk(before, after)
    return changed
  }
  const assertNoCredentialFields = (value, prefix = '') => {
    if (!value || typeof value !== 'object') return
    const credentialKey = /token|secret|password|api.?key|cookie|session|credential|auth/i
    for (const [key, nested] of Object.entries(value)) {
      const path = prefix ? `${prefix}.${key}` : key
      if (credentialKey.test(key)) throw new Error(`credential-like settings field is forbidden: ${path}`)
      assertNoCredentialFields(nested, path)
    }
  }
  const writeSettingsLocked = async (data, metadata = {}) => {
    if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('settings must be an object')
    assertNoCredentialFields(data)
    await ensure()
    const previous = await readJson(settingsFile, null)
    let history = await readJson(settingsHistoryFile, null)
    if (!history && previous) {
      await atomic(settingsVersionPath(1), previous)
      history = { schemaVersion: 1, currentVersion: 1, nextVersion: 2, entries: [{ version: 1, createdAt: new Date().toISOString(), reason: 'legacy-baseline', changedPaths: ['(existing settings baseline)'] }] }
      await atomic(settingsHistoryFile, history)
    }
    if (previous && JSON.stringify(previous) === JSON.stringify(data)) return { settings: clone(data), version: history?.currentVersion || null, unchanged: true, changedPaths: [] }
    const version = Math.max(1, Number(history?.nextVersion) || ((history?.currentVersion || 0) + 1))
    const now = new Date().toISOString()
    const changedPaths = previous ? changedSettingPaths(previous, data) : Object.keys(data).sort().slice(0, 80)
    await atomic(settingsVersionPath(version), data)
    try {
      await atomic(settingsFile, data)
      const entries = [...(history?.entries || []), { version, createdAt: now, reason: String(metadata.reason || 'settings-update').slice(0, 120), rollbackOf: Number.isSafeInteger(metadata.rollbackOf) ? metadata.rollbackOf : null, changedPaths }].slice(-40)
      const nextHistory = { schemaVersion: 1, currentVersion: version, nextVersion: version + 1, entries }
      await atomic(settingsHistoryFile, nextHistory)
      const retained = new Set(entries.map(entry => `${entry.version}.json`))
      for (const name of await readdir(settingsVersions)) if (/^\d+\.json$/.test(name) && !retained.has(name)) await unlink(resolve(settingsVersions, name)).catch(() => {})
      return { settings: clone(data), version, unchanged: false, changedPaths, reason: metadata.reason || 'settings-update', rollbackOf: metadata.rollbackOf ?? null }
    } catch (error) {
      if (previous) await atomic(settingsFile, previous).catch(() => {})
      else await unlink(settingsFile).catch(() => {})
      await unlink(settingsVersionPath(version)).catch(() => {})
      throw error
    }
  }
  const validateWorker = (workerId) => { if (!safeId(workerId)) throw new Error('invalid worker id'); return workerId }
  const newestFirst = (a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')) || String(a.id || '').localeCompare(String(b.id || ''))
  const oldestFirst = (a, b) => String(a.createdAt || '').localeCompare(String(b.createdAt || '')) || String(a.id || '').localeCompare(String(b.id || ''))
  const approvalOrder = (a, b) => String(a.updatedAt || '').localeCompare(String(b.updatedAt || '')) || String(a.taskId || '').localeCompare(String(b.taskId || '')) || String(a.stepId || '').localeCompare(String(b.stepId || ''))
  const taskShardNumber = (id) => createHash('sha256').update(String(id)).digest().readUInt32BE(0) % TASK_INDEX_SHARD_COUNT
  const taskShardPath = (shardId) => resolve(taskIndexShardsDir, `${String(shardId).padStart(3, '0')}.json`)
  const emptyTaskShard = (shardId) => ({
    schemaVersion: 1, shardId, revision: 0,
    all: [], byStatus: Object.fromEntries([...STATES].map(status => [status, []])),
    claimable: [], pendingApprovals: [],
  })
  const summarizeTask = (task) => ({ id: task.id, title: task.title, status: task.status, revision: task.revision, createdAt: task.createdAt, updatedAt: task.updatedAt, stepCount: task.steps?.length || 0, requiredCapabilities: [...new Set((task.steps || []).filter(step => !['completed','skipped'].includes(step.status)).flatMap(step => Array.isArray(step.requiredCapabilities) ? step.requiredCapabilities : []))].sort(), leaseExpiresAt: task.lease?.expiresAt || null })
  const approvalsForTask = (task) => (task.steps || []).filter(step => step.approval?.status === 'pending').map(step => ({
    taskId: task.id, taskTitle: task.title, taskStatus: task.status,
    stepId: step.id, stepTitle: step.title, action: step.action,
    sideEffect: step.sideEffect, riskLevel: step.riskLevel,
    requiredCapabilities: step.requiredCapabilities, approval: clone(step.approval), updatedAt: task.updatedAt,
  }))
  const addSorted = (items, value, compare) => {
    let low = 0, high = items.length
    while (low < high) { const middle = (low + high) >>> 1; if (compare(items[middle], value) <= 0) low = middle + 1; else high = middle }
    items.splice(low, 0, value)
  }
  const removeTaskFromShard = (shard, id) => {
    shard.all = shard.all.filter(item => item.id !== id)
    for (const status of STATES) shard.byStatus[status] = shard.byStatus[status].filter(item => item.id !== id)
    shard.claimable = shard.claimable.filter(item => item.id !== id)
    shard.pendingApprovals = shard.pendingApprovals.filter(item => item.taskId !== id)
  }
  const insertTaskIntoShard = (shard, task) => {
    const summary = summarizeTask(task)
    addSorted(shard.all, summary, newestFirst)
    if (shard.byStatus[task.status]) addSorted(shard.byStatus[task.status], summary, newestFirst)
    if (task.status === 'queued' || (task.status === 'running' && summary.leaseExpiresAt)) addSorted(shard.claimable, summary, oldestFirst)
    for (const approval of approvalsForTask(task)) addSorted(shard.pendingApprovals, approval, approvalOrder)
  }
  const appendTaskToShard = (shard, task) => {
    const summary = summarizeTask(task)
    shard.all.push(summary)
    if (shard.byStatus[task.status]) shard.byStatus[task.status].push(summary)
    if (task.status === 'queued' || (task.status === 'running' && summary.leaseExpiresAt)) shard.claimable.push(summary)
    shard.pendingApprovals.push(...approvalsForTask(task))
  }
  const sortTaskShard = (shard) => {
    shard.all.sort(newestFirst)
    for (const status of STATES) shard.byStatus[status].sort(newestFirst)
    shard.claimable.sort(oldestFirst)
    shard.pendingApprovals.sort(approvalOrder)
    return shard
  }
  const taskShardCounts = (shard) => ({
    all: shard.all.length,
    byStatus: Object.fromEntries([...STATES].map(status => [status, shard.byStatus[status].length])),
    claimable: shard.claimable.length,
    pendingApprovals: shard.pendingApprovals.length,
  })
  const applyShardCountDelta = (manifest, before, after) => {
    const counts = clone(manifest.counts)
    counts.all += after.all - before.all
    counts.claimable += after.claimable - before.claimable
    counts.pendingApprovals += after.pendingApprovals - before.pendingApprovals
    for (const status of STATES) counts.byStatus[status] += after.byStatus[status] - before.byStatus[status]
    return counts
  }
  const shardDigest = (shard) => createHash('sha256').update(JSON.stringify(shard)).digest('hex')
  const validTaskManifest = (manifest) => manifest?.schemaVersion === 2 && manifest.shardCount === TASK_INDEX_SHARD_COUNT && Number.isSafeInteger(manifest.revision) && manifest.revision >= 1 && manifest.counts && Number.isSafeInteger(manifest.counts.all) && manifest.counts.all >= 0 && manifest.counts.byStatus && [...STATES].every(status => Number.isSafeInteger(manifest.counts.byStatus[status]) && manifest.counts.byStatus[status] >= 0) && Number.isSafeInteger(manifest.counts.claimable) && manifest.counts.claimable >= 0 && Number.isSafeInteger(manifest.counts.pendingApprovals) && manifest.counts.pendingApprovals >= 0 && manifest.shardDigests && Array.from({ length: TASK_INDEX_SHARD_COUNT }, (_, shardId) => String(manifest.shardDigests[shardId] || '')).every(digest => /^[a-f0-9]{64}$/.test(digest))
  const validTaskShard = (shard, shardId) => shard?.schemaVersion === 1 && shard.shardId === shardId && Array.isArray(shard.all) && shard.byStatus && [...STATES].every(status => Array.isArray(shard.byStatus[status])) && Array.isArray(shard.claimable) && Array.isArray(shard.pendingApprovals)
  const makeTaskManifest = (shards, revision = 1) => {
    const counts = { all: 0, byStatus: Object.fromEntries([...STATES].map(status => [status, 0])), claimable: 0, pendingApprovals: 0 }
    for (const shard of shards) {
      const shardCounts = taskShardCounts(shard)
      counts.all += shardCounts.all
      counts.claimable += shardCounts.claimable
      counts.pendingApprovals += shardCounts.pendingApprovals
      for (const status of STATES) counts.byStatus[status] += shardCounts.byStatus[status]
    }
    return { schemaVersion: 2, shardCount: TASK_INDEX_SHARD_COUNT, revision, updatedAt: new Date().toISOString(), counts, shardDigests: Object.fromEntries(shards.map(shard => [shard.shardId, shardDigest(shard)])) }
  }
  const readTaskIndexManifestLocked = async () => {
    let dirty = false
    for (const marker of [taskIndexDirtyFile, legacyTaskIndexDirtyFile]) {
      try { await stat(marker); dirty = true } catch (error) { if (error.code !== 'ENOENT') throw error }
    }
    if (dirty) return rebuildTaskIndexLocked()
    let manifest = null
    try { manifest = await readJson(taskIndexManifestFile, null) } catch { /* derivative cache can be rebuilt */ }
    if (!validTaskManifest(manifest)) return rebuildTaskIndexLocked()
    return manifest
  }
  const rebuildTaskIndexLocked = async () => {
    await ensure()
    await atomic(taskIndexDirtyFile, { reason: 'rebuild', startedAt: new Date().toISOString() })
    const shards = Array.from({ length: TASK_INDEX_SHARD_COUNT }, (_, shardId) => emptyTaskShard(shardId))
    const names = (await readdir(jobs)).filter(name => /^[\w.-]+\.json$/.test(name))
    for (const name of names) {
      const task = await readJson(resolve(jobs, name))
      if (!task) continue
      if (!safeId(task.id) || name !== `${task.id}.json`) throw new Error(`invalid task record identity in ${name}`)
      const shard = shards[taskShardNumber(task.id)]
      appendTaskToShard(shard, task)
      shard.revision++
    }
    const now = new Date().toISOString()
    for (const shard of shards) {
      sortTaskShard(shard)
      shard.updatedAt = now
      await atomic(taskShardPath(shard.shardId), shard, { maxBytes: TASK_INDEX_SHARD_MAX_BYTES })
    }
    const manifest = makeTaskManifest(shards, 1)
    await atomic(taskIndexManifestFile, manifest, { maxBytes: TASK_INDEX_MANIFEST_MAX_BYTES })
    await unlink(taskIndexDirtyFile).catch(() => {})
    await unlink(legacyTaskIndexDirtyFile).catch(() => {})
    await unlink(legacyTaskIndexFile).catch(() => {})
    return manifest
  }
  const readTaskIndexLocked = async () => {
    let manifest = await readTaskIndexManifestLocked()
    const shards = []
    let invalid = false
    for (let shardId = 0; shardId < TASK_INDEX_SHARD_COUNT; shardId++) {
      let shard = null
      try { shard = await readJson(taskShardPath(shardId), null) } catch { invalid = true; break }
      if (!validTaskShard(shard, shardId) || shardDigest(shard) !== manifest.shardDigests[shardId]) { invalid = true; break }
      shards.push(shard)
    }
    if (invalid) {
      manifest = await rebuildTaskIndexLocked()
      shards.length = 0
      for (let shardId = 0; shardId < TASK_INDEX_SHARD_COUNT; shardId++) {
        const shard = await readJson(taskShardPath(shardId), null)
        if (!validTaskShard(shard, shardId) || shardDigest(shard) !== manifest.shardDigests[shardId]) throw new Error(`task index shard ${shardId} could not be rebuilt`)
        shards.push(shard)
      }
    }
    const actualCounts = makeTaskManifest(shards, manifest.revision).counts
    if (JSON.stringify(actualCounts) !== JSON.stringify(manifest.counts)) {
      manifest = await rebuildTaskIndexLocked()
      shards.length = 0
      for (let shardId = 0; shardId < TASK_INDEX_SHARD_COUNT; shardId++) {
        const shard = await readJson(taskShardPath(shardId), null)
        if (!validTaskShard(shard, shardId) || shardDigest(shard) !== manifest.shardDigests[shardId]) throw new Error(`task index shard ${shardId} could not be rebuilt`)
        shards.push(shard)
      }
    }
    return { manifest, shards }
  }
  const mergeSortedLists = (lists, compare, start = 0, limit = Infinity) => {
    const heap = []
    const push = node => {
      heap.push(node)
      let index = heap.length - 1
      while (index > 0) { const parent = (index - 1) >>> 1; if (compare(heap[parent].value, node.value) <= 0) break; heap[index] = heap[parent]; index = parent }
      heap[index] = node
    }
    const pop = () => {
      const first = heap[0]
      const tail = heap.pop()
      if (heap.length) {
        let index = 0
        while (true) {
          let child = index * 2 + 1
          if (child >= heap.length) break
          if (child + 1 < heap.length && compare(heap[child + 1].value, heap[child].value) < 0) child++
          if (compare(tail.value, heap[child].value) <= 0) break
          heap[index] = heap[child]
          index = child
        }
        heap[index] = tail
      }
      return first
    }
    for (let listIndex = 0; listIndex < lists.length; listIndex++) if (lists[listIndex]?.length) push({ listIndex, itemIndex: 0, value: lists[listIndex][0] })
    const output = []
    const stop = start + limit
    let position = 0
    while (heap.length && position < stop) {
      const node = pop()
      if (position >= start) output.push(node.value)
      position++
      const nextIndex = node.itemIndex + 1
      const list = lists[node.listIndex]
      if (nextIndex < list.length) push({ listIndex: node.listIndex, itemIndex: nextIndex, value: list[nextIndex] })
    }
    return { items: output, total: position < start ? position : null }
  }
  const findFirstMerged = (lists, compare, predicate) => {
    const heap = []
    const push = node => {
      heap.push(node)
      let index = heap.length - 1
      while (index > 0) { const parent = (index - 1) >>> 1; if (compare(heap[parent].value, node.value) <= 0) break; heap[index] = heap[parent]; index = parent }
      heap[index] = node
    }
    const pop = () => {
      const first = heap[0]
      const tail = heap.pop()
      if (heap.length) {
        let index = 0
        while (true) {
          let child = index * 2 + 1
          if (child >= heap.length) break
          if (child + 1 < heap.length && compare(heap[child + 1].value, heap[child].value) < 0) child++
          if (compare(tail.value, heap[child].value) <= 0) break
          heap[index] = heap[child]; index = child
        }
        heap[index] = tail
      }
      return first
    }
    for (let listIndex = 0; listIndex < lists.length; listIndex++) if (lists[listIndex]?.length) push({ listIndex, itemIndex: 0, value: lists[listIndex][0] })
    while (heap.length) {
      const node = pop()
      if (predicate(node.value)) return node.value
      const nextIndex = node.itemIndex + 1
      const list = lists[node.listIndex]
      if (nextIndex < list.length) push({ listIndex: node.listIndex, itemIndex: nextIndex, value: list[nextIndex] })
    }
    return null
  }
  const loadTaskShardsByIdLocked = async (taskId) => {
    let manifest = await readTaskIndexManifestLocked()
    const shardId = taskShardNumber(taskId)
    let shard = null
    try { shard = await readJson(taskShardPath(shardId), null) } catch { /* rebuild below */ }
    if (!validTaskShard(shard, shardId)) {
      manifest = await rebuildTaskIndexLocked()
      shard = await readJson(taskShardPath(shardId), null)
      if (!validTaskShard(shard, shardId)) throw new Error(`task index shard ${shardId} could not be rebuilt`)
    }
    if (shardDigest(shard) !== manifest.shardDigests[shardId]) {
      manifest = await rebuildTaskIndexLocked()
      shard = await readJson(taskShardPath(shardId), null)
      if (!validTaskShard(shard, shardId) || shardDigest(shard) !== manifest.shardDigests[shardId]) throw new Error(`task index shard ${shardId} could not be rebuilt`)
    }
    return { manifest, shard }
  }
  // Task JSON is authoritative; the sharded summary index is a disposable,
  // rebuildable derivative. A dirty marker spans every multi-file update.
  const writeTaskLocked = async (task) => {
    const { manifest, shard } = await loadTaskShardsByIdLocked(task.id)
    const before = taskShardCounts(shard)
    const nextShard = clone(shard)
    removeTaskFromShard(nextShard, task.id)
    insertTaskIntoShard(nextShard, task)
    nextShard.revision = (Number(shard.revision) || 0) + 1
    nextShard.updatedAt = new Date().toISOString()
    const after = taskShardCounts(nextShard)
    const nextManifest = { ...manifest, revision: manifest.revision + 1, updatedAt: new Date().toISOString(), counts: applyShardCountDelta(manifest, before, after), shardDigests: { ...manifest.shardDigests, [nextShard.shardId]: shardDigest(nextShard) } }
    await atomic(taskIndexDirtyFile, { taskId: task.id, startedAt: new Date().toISOString(), shardId: nextShard.shardId })
    await atomic(jobPath(task.id), task)
    await atomic(taskShardPath(nextShard.shardId), nextShard, { maxBytes: TASK_INDEX_SHARD_MAX_BYTES })
    await atomic(taskIndexManifestFile, nextManifest, { maxBytes: TASK_INDEX_MANIFEST_MAX_BYTES })
    await unlink(taskIndexDirtyFile).catch(() => {})
    await unlink(legacyTaskIndexDirtyFile).catch(() => {})
    await unlink(legacyTaskIndexFile).catch(() => {})
  }
  const boundedLease = (leaseMs) => Math.max(5000, Math.min(300000, Number.isFinite(Number(leaseMs)) ? Number(leaseMs) : 30000))
  const assertLeaseOwner = (task, workerId) => { if (task.lease && task.lease.workerId !== workerId) throw new Error('worker does not own task lease'); if (task.lease && Date.parse(task.lease.expiresAt) <= Date.now()) throw new Error('task lease expired') }
  return {
    root: base,
    readSettings() { return serial(async () => clone(await readJson(settingsFile, null))) },
    writeSettings(data, metadata = {}) { return serial(() => withFileLock(async () => { const result = await writeSettingsLocked(data, metadata); return clone(result.settings) })) },
    readSettingsHistory() { return serial(() => withFileLock(async () => { let history = await readJson(settingsHistoryFile, null); const current = await readJson(settingsFile, null); if (!history && current) { await writeSettingsLocked(current, { reason: 'legacy-baseline' }); history = await readJson(settingsHistoryFile, null) } return clone(history || { schemaVersion: 1, currentVersion: null, nextVersion: 1, entries: [] }) })) },
    readSettingsVersion(version) { return serial(async () => clone(await readJson(settingsVersionPath(version), null))) },
    restoreSettingsVersion(version, reviewer = 'operator') { return serial(() => withFileLock(async () => { const snapshot = await readJson(settingsVersionPath(version), null); if (!snapshot) throw new Error('settings version not found'); return writeSettingsLocked(snapshot, { reason: `rollback by ${String(reviewer).slice(0, 80)}`, rollbackOf: Number(version) }) })) },
    createTask(input = {}) { return serial(() => withFileLock(async () => {
      await ensure()
      const id = safeId(input.id) ? input.id : `task-${Date.now().toString(36)}-${randomUUID().slice(0, 8)}`
      const file = jobPath(id); if (await readJson(file)) throw new Error('task already exists')
      const now = new Date().toISOString()
      const steps = Array.isArray(input.steps) ? input.steps.slice(0, 100).map((s, i) => {
        const sideEffect = s.sideEffect === undefined ? 'none' : s.sideEffect
        const riskLevel = s.riskLevel === undefined ? 'low' : s.riskLevel
        const approvalPolicy = s.approvalPolicy === undefined ? 'on-risk' : s.approvalPolicy
        if (!SIDE_EFFECTS.includes(sideEffect)) throw new Error('invalid sideEffect for step ' + (s.id || i + 1))
        if (!RISK_LEVELS.includes(riskLevel)) throw new Error('invalid riskLevel for step ' + (s.id || i + 1))
        if (!APPROVAL_POLICIES.includes(approvalPolicy)) throw new Error('invalid approvalPolicy for step ' + (s.id || i + 1))
        const requiredCapabilities = s.requiredCapabilities === undefined ? [] : s.requiredCapabilities
        if (!Array.isArray(requiredCapabilities) || requiredCapabilities.length > 32 || requiredCapabilities.some(value => typeof value !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,95}$/.test(value))) throw new Error('invalid requiredCapabilities for step ' + (s.id || i + 1))
        const dependsOn = s.dependsOn === undefined ? [] : s.dependsOn
        if (!Array.isArray(dependsOn) || dependsOn.length > 100 || dependsOn.some(value => typeof value !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(value))) throw new Error('invalid dependsOn for step ' + (s.id || i + 1))
        return { id: String(s.id || ('S' + (i + 1))).slice(0, 80), title: String(s.title || '').slice(0, 160), action: String(s.action || '').slice(0, 4000), sideEffect, riskLevel, approvalPolicy, requiredCapabilities: [...new Set(requiredCapabilities)], dependsOn: [...new Set(dependsOn)], status: 'pending', attempts: 0, checkpoint: null, approval: { status: 'not-requested' }, idempotencyKey: String(s.idempotencyKey || (id + ':' + (i + 1))).slice(0, 180) }
      }) : []
      const stepIds = new Set(); const keys = new Set()
      for (let stepIndex = 0; stepIndex < steps.length; stepIndex++) {
        const step = steps[stepIndex]
        if (!safeId(step.id)) throw new Error(`invalid step id: ${step.id}`)
        if (stepIds.has(step.id)) throw new Error(`duplicate step id: ${step.id}`)
        if (keys.has(step.idempotencyKey)) throw new Error(`duplicate step idempotency key: ${step.idempotencyKey}`)
        for (const dependency of step.dependsOn) if (!steps.slice(0, stepIndex).some(candidate => candidate.id === dependency)) throw new Error(`step ${step.id} dependency must reference an earlier step: ${dependency}`)
        stepIds.add(step.id); keys.add(step.idempotencyKey)
      }
      const task = { schemaVersion: 1, id, title: String(input.title || 'Untitled task').slice(0, 160), goal: String(input.goal || '').slice(0, 12000), status: 'queued', revision: 1, createdAt: now, updatedAt: now, steps, eventOffset: 0, events: [{ at: now, type: 'created' }] }
      await writeTaskLocked(task); return clone(task)
    })) },
    getTask(id) { return serial(async () => clone(await readJson(jobPath(id)))) },
    listTasks() { return serial(() => withFileLock(async () => { const { shards } = await readTaskIndexLocked(); return mergeSortedLists(shards.map(shard => shard.all), newestFirst).items.map(item => clone(item)) })) },
    listTasksPage({ status = null, limit = 50, cursor = 0 } = {}) { return serial(() => withFileLock(async () => {
      if (status !== null && !STATES.has(status)) throw new Error('invalid task status filter')
      const size = Math.max(1, Math.min(100, Number.isSafeInteger(Number(limit)) ? Number(limit) : 50))
      const offset = Math.max(0, Number.isSafeInteger(Number(cursor)) ? Number(cursor) : 0)
      const { manifest, shards } = await readTaskIndexLocked()
      const count = status ? manifest.counts.byStatus[status] : manifest.counts.all
      const lists = shards.map(shard => status ? shard.byStatus[status] : shard.all)
      const { items } = mergeSortedLists(lists, newestFirst, offset, size)
      const nextOffset = offset + items.length
      return { items: items.map(item => clone(item)), total: count, cursor: offset, nextCursor: nextOffset < count ? nextOffset : null, hasMore: nextOffset < count, indexRevision: manifest.revision }
    })) },
    readTaskEvents(id, { after = 0, limit = 100 } = {}) { return serial(async () => {
      const task = await readJson(jobPath(id)); if (!task) throw new Error('task not found')
      const requestedCursor = nonNegativeSafeInteger(after, 'event cursor')
      const size = Math.max(1, Math.min(200, nonNegativeSafeInteger(limit, 'event limit') || 1))
      const events = Array.isArray(task.events) ? task.events : []
      const eventOffset = Number.isSafeInteger(task.eventOffset) && task.eventOffset >= 0 ? task.eventOffset : 0
      const eventCount = eventOffset + events.length
      const cursor = Math.min(eventCount, Math.max(requestedCursor, eventOffset))
      const page = events.slice(cursor - eventOffset, cursor - eventOffset + size)
      const nextCursor = cursor + page.length
      const hasMore = nextCursor < eventCount
      return { taskId: task.id, revision: task.revision, eventCount, totalEventCount: eventCount, retainedEventCount: events.length, eventOffset, events: clone(page), requestedCursor, cursor, nextCursor: hasMore ? nextCursor : null, hasMore, truncated: requestedCursor < eventOffset }
    }) },
    claimNextTask(workerId, leaseMs = 30000, options = {}) { return serial(() => withFileLock(async () => {
      validateWorker(workerId); await ensure()
      const workerCapabilities = options?.capabilities
      if (workerCapabilities !== undefined && (!Array.isArray(workerCapabilities) || workerCapabilities.length > 256 || workerCapabilities.some(value => typeof value !== 'string' || !/^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,95}$/.test(value)))) throw new Error('invalid worker capabilities')
      const capabilitySet = workerCapabilities === undefined ? null : new Set(workerCapabilities)
      const { shards } = await readTaskIndexLocked()
      const nowMs = Date.now()
      const candidate = findFirstMerged(shards.map(shard => shard.claimable), oldestFirst, item => (item.status === 'queued' || (item.status === 'running' && item.leaseExpiresAt && (!Number.isFinite(Date.parse(item.leaseExpiresAt)) || Date.parse(item.leaseExpiresAt) <= nowMs))) && (!capabilitySet || (item.requiredCapabilities || []).every(capability => capabilitySet.has(capability))))
      if (!candidate) return null
      const task = await readJson(jobPath(candidate.id))
      if (!task) { await rebuildTaskIndexLocked(); return null }
      const expired = task.status === 'running' && task.lease && (!Number.isFinite(Date.parse(task.lease.expiresAt)) || Date.parse(task.lease.expiresAt) <= nowMs)
      if (task.status !== 'queued' && !expired) { await rebuildTaskIndexLocked(); return null }
      const previous=task.status; const previousWorkerId=task.lease?.workerId; const now=new Date(); const duration=boundedLease(leaseMs)
      task.status='running'; task.lease={workerId,acquiredAt:now.toISOString(),expiresAt:new Date(now.getTime()+duration).toISOString()}
      task.revision++; task.updatedAt=now.toISOString(); appendTaskEvent(task, {at:task.updatedAt,type:previous==='queued'?'claimed':'lease-reclaimed',workerId,previousWorkerId})
      await writeTaskLocked(task); return clone(task)
    })) },
    heartbeatTask(id, workerId, leaseMs = 30000) { return serial(() => withFileLock(async () => {
      validateWorker(workerId); const file=jobPath(id); const task=await readJson(file); if(!task) throw new Error('task not found')
      if(task.status!=='running' || task.lease?.workerId!==workerId) throw new Error('worker does not own task lease')
      if(Date.parse(task.lease.expiresAt)<=Date.now()) throw new Error('task lease expired')
      const now=new Date(); task.lease.expiresAt=new Date(now.getTime()+boundedLease(leaseMs)).toISOString(); task.lease.heartbeatAt=now.toISOString(); task.revision++; task.updatedAt=now.toISOString()
      await writeTaskLocked(task); return clone(task)
    })) },
    releaseTask(id, workerId, note = 'worker released task') { return serial(() => withFileLock(async () => {
      validateWorker(workerId); const file=jobPath(id); const task=await readJson(file); if(!task) throw new Error('task not found')
      if(task.status!=='running') throw new Error('worker does not own task lease'); assertLeaseOwner(task,workerId)
      const now=new Date().toISOString(); task.status='paused'; task.lease=null; task.revision++; task.updatedAt=now; appendTaskEvent(task, {at:now,type:'released',workerId,note:String(note).slice(0,500)})
      await writeTaskLocked(task); return clone(task)
    })) },
    transition(id, next, note = '', workerId = null) { return serial(() => withFileLock(async () => { if (!STATES.has(next)) throw new Error('invalid status'); const file = jobPath(id); const t = await readJson(file); if (!t) throw new Error('task not found'); assertLeaseOwner(t,workerId); if (!TRANSITIONS[t.status]?.has(next)) throw new Error(`invalid transition ${t.status} -> ${next}`); if (next === 'completed' && t.steps.some(step => !['completed','skipped'].includes(step.status))) throw new Error('cannot complete task while steps remain unfinished'); const now = new Date().toISOString(); const previous = t.status; t.status = next; if (previous === 'running' && next !== 'running') t.lease = null; t.revision++; t.updatedAt = now; appendTaskEvent(t, { at:now,type:'status',from:previous,to:next,note:String(note).slice(0,500) }); await writeTaskLocked(t); return clone(t) })) },
    updateStep(id, stepId, next, details = {}, workerId = null) { return serial(() => withFileLock(async () => {
      if (!STEP_TRANSITIONS[next]) throw new Error('invalid step status')
      const file=jobPath(id); const t=await readJson(file); if(!t) throw new Error('task not found'); assertLeaseOwner(t,workerId)
      if(t.status!=='running') throw new Error('step update requires running task')
      const step=t.steps.find(x=>x.id===stepId); if(!step) throw new Error('step not found')
      if(!STEP_TRANSITIONS[step.status]?.has(next)) throw new Error(`invalid step transition ${step.status} -> ${next}`)
      const previous=step.status; step.status=next
      if(next==='running') { step.attempts++; step.startedAt=new Date().toISOString(); step.error=null; if (step.approval?.status === 'approved') step.approval = { ...step.approval, status: 'consumed', consumedAt: step.startedAt } }
      if(next==='completed') {
        step.completedAt=new Date().toISOString()
        if(details.output!==undefined) {
          assertJsonWithinLimit(details.output, 'step output')
          step.output=clone(details.output)
        }
      }
      if(next==='failed') { step.failedAt=new Date().toISOString(); step.error=String(details.error||'step failed').slice(0,1000) }
      if(next==='skipped') step.skippedAt=new Date().toISOString()
      const now=new Date().toISOString(); t.revision++; t.updatedAt=now; appendTaskEvent(t, {at:now,type:'step-status',stepId,from:previous,to:next})
      if(next==='completed' && details.output!==undefined) assertTaskRecordWithinSafeLimit(t)
      await writeTaskLocked(t); return clone(t)
    })) },
    checkpoint(id, stepId, payload = {}, workerId = null) { return serial(() => withFileLock(async () => { const file=jobPath(id); const t=await readJson(file); if(!t) throw new Error('task not found'); assertLeaseOwner(t,workerId); if(t.status!=='running') throw new Error('checkpoint requires running task'); const s=t.steps.find(x=>x.id===stepId); if(!s) throw new Error('step not found'); if(!STEP_TRANSITIONS[s.status]?.has('checkpointed')) throw new Error(`invalid step transition ${s.status} -> checkpointed`); assertJsonWithinLimit(payload, 'checkpoint payload'); s.status='checkpointed'; s.checkpoint={ at:new Date().toISOString(), data:clone(payload) }; t.revision++; t.updatedAt=new Date().toISOString(); appendTaskEvent(t, {at:t.updatedAt,type:'checkpoint',stepId}); assertTaskRecordWithinSafeLimit(t); await writeTaskLocked(t); return clone(t) })) },
    requestStepApproval(id, stepId, details = {}, workerId) { return serial(() => withFileLock(async () => {
      validateWorker(workerId)
      const file = jobPath(id); const task = await readJson(file); if (!task) throw new Error('task not found')
      if (task.status !== 'running' || task.lease?.workerId !== workerId) throw new Error('worker does not own running task')
      assertLeaseOwner(task, workerId)
      const step = task.steps.find(item => item.id === stepId); if (!step) throw new Error('step not found')
      const fingerprint = stepPolicyFingerprint(step)
      if (step.approval?.status === 'approved' && step.approval.scopeHash === fingerprint) return clone(task)
      const now = new Date().toISOString()
      step.approval = { status: 'pending', requestedAt: now, reason: String(details.reason || 'execution policy requires approval').slice(0, 500), scopeHash: fingerprint }
      task.status = 'paused'; task.lease = null; task.revision++; task.updatedAt = now
      appendTaskEvent(task, { at: now, type: 'approval-requested', stepId, workerId, reason: step.approval.reason, scopeHash: fingerprint })
      await writeTaskLocked(task); return clone(task)
    })) },
    decideStepApproval(id, stepId, decision, reviewer = 'operator', note = '') { return serial(() => withFileLock(async () => {
      if (!['approved', 'rejected'].includes(decision)) throw new Error('approval decision must be approved or rejected')
      const file = jobPath(id); const task = await readJson(file); if (!task) throw new Error('task not found')
      const step = task.steps.find(item => item.id === stepId); if (!step) throw new Error('step not found')
      if (task.status !== 'paused' || step.approval?.status !== 'pending') throw new Error('step has no pending approval')
      const fingerprint = stepPolicyFingerprint(step)
      if (step.approval.scopeHash !== fingerprint) throw new Error('step policy changed after approval was requested; request approval again')
      const now = new Date().toISOString()
      step.approval = { ...step.approval, status: decision, decidedAt: now, reviewer: String(reviewer || 'operator').slice(0, 120), note: String(note || '').slice(0, 500), scopeHash: fingerprint }
      if (decision === 'approved') task.status = 'queued'
      task.revision++; task.updatedAt = now
      appendTaskEvent(task, { at: now, type: 'approval-' + decision, stepId, reviewer: step.approval.reviewer, note: step.approval.note, scopeHash: fingerprint, ...(decision === 'approved' ? { requeued: true } : {}) })
      await writeTaskLocked(task); return clone(task)
    })) },
    listPendingApprovals() { return serial(() => withFileLock(async () => {
      const { shards } = await readTaskIndexLocked()
      return mergeSortedLists(shards.map(shard => shard.pendingApprovals), approvalOrder).items.map(item => clone(item))
    })) },
    listPendingApprovalsPage({ limit = 50, cursor = 0 } = {}) { return serial(() => withFileLock(async () => {
      const size = Math.max(1, Math.min(100, Number.isSafeInteger(Number(limit)) ? Number(limit) : 50))
      const offset = Math.max(0, Number.isSafeInteger(Number(cursor)) ? Number(cursor) : 0)
      const { manifest, shards } = await readTaskIndexLocked()
      const { items } = mergeSortedLists(shards.map(shard => shard.pendingApprovals), approvalOrder, offset, size)
      const total = manifest.counts.pendingApprovals
      const nextOffset = offset + items.length
      return { items: items.map(item => clone(item)), total, cursor: offset, nextCursor: nextOffset < total ? nextOffset : null, hasMore: nextOffset < total, indexRevision: manifest.revision }
    })) },
    async writeRecord(area, id, data) { if (!['knowledge','prompts','assets','workflows','audio-projects','audio-transports','projects','render-jobs','render-leases'].includes(area)) throw new Error('invalid record area'); if (!safeId(id)) throw new Error('invalid record id'); return serial(()=>withFileLock(async()=>{ const dir={knowledge,prompts,assets,workflows,'audio-projects':audioProjects,'audio-transports':audioTransports,projects, 'render-jobs':renderJobs,'render-leases':renderLeases}[area]; const file=resolve(dir,`${id}.json`); if(!file.startsWith(`${dir}${sep}`)) throw new Error('path escape'); await atomic(file,data); return {area,id,path:file} })) },
    // Create-only record write under the shared cross-process lock; never overwrites an existing id.
    async createRecord(area, id, data) {
      if (!['knowledge','prompts','assets','workflows','audio-projects','audio-transports','projects','render-jobs','render-leases'].includes(area)) throw new Error('invalid record area')
      if (!safeId(id)) throw new Error('invalid record id')
      return serial(() => withFileLock(async () => {
        const dir = { knowledge, prompts, assets, workflows, 'audio-projects': audioProjects, 'audio-transports': audioTransports, projects, 'render-jobs': renderJobs, 'render-leases': renderLeases }[area]
        const file = resolve(dir, `${id}.json`)
        if (!file.startsWith(`${dir}${sep}`)) throw new Error('path escape')
        try { await stat(file); throw new Error('record already exists') } catch (error) { if (error.message === 'record already exists') throw error; if (error.code !== 'ENOENT') throw error }
        if (area === 'render-jobs' && typeof data?.idempotencyKey === 'string') {
          for (const name of await readdir(dir)) {
            if (!/^[\w.-]+\.json$/.test(name)) continue
            const existing = await readJson(resolve(dir, name))
            if (existing?.idempotencyKey === data.idempotencyKey) throw new Error('render job idempotency key already exists')
          }
        }
        await atomic(file, data)
        return { area, id, path: file, created: true }
      }))
    },
    // Read-modify-write under the same cross-process lock. Prevents concurrent audio edits
    // from silently overwriting one another between a separate readRecord/writeRecord pair.
    async updateRecord(area, id, updater) {
      if (!['knowledge','prompts','assets','workflows','audio-projects','audio-transports','projects','render-jobs','render-leases'].includes(area)) throw new Error('invalid record area')
      if (!safeId(id)) throw new Error('invalid record id')
      if (typeof updater !== 'function') throw new TypeError('updater must be a function')
      return serial(() => withFileLock(async () => {
        const dir = { knowledge, prompts, assets, workflows, 'audio-projects': audioProjects, 'audio-transports': audioTransports, projects, 'render-jobs': renderJobs, 'render-leases': renderLeases }[area]
        const file = resolve(dir, `${id}.json`)
        if (!file.startsWith(`${dir}${sep}`)) throw new Error('path escape')
        const current = await readJson(file)
        if (current === null) throw new Error('record not found')
        const next = await updater(clone(current))
        if (next === undefined) throw new TypeError('updater must return the next record')
        await atomic(file, next)
        return clone(next)
      }))
    },
    async readRecord(area,id) { if(!['knowledge','prompts','assets','workflows','audio-projects','audio-transports','projects','render-jobs','render-leases'].includes(area)||!safeId(id)) throw new Error('invalid record key'); const dir={knowledge,prompts,assets,workflows,'audio-projects':audioProjects,'audio-transports':audioTransports,projects, 'render-jobs':renderJobs,'render-leases':renderLeases}[area]; return serial(()=>readJson(resolve(dir,`${id}.json`))) },
    listRecords(area) { if(!['knowledge','prompts','assets','workflows','audio-projects','audio-transports','projects','render-jobs','render-leases'].includes(area)) throw new Error('invalid record area'); const dir={knowledge,prompts,assets,workflows,'audio-projects':audioProjects,'audio-transports':audioTransports,projects, 'render-jobs':renderJobs,'render-leases':renderLeases}[area]; return serial(async()=>{ await ensure(); const names=(await readdir(dir)).filter(n=>/^[\w.-]+\.json$/.test(n)); const out=[]; for(const n of names){ const v=await readJson(resolve(dir,n)); if(v) out.push(v) } return out }) },
  }
}
export { STATES, TRANSITIONS, STEP_TRANSITIONS }
