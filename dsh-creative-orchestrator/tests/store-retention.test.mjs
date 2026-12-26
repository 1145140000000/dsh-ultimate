import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, rm, stat, mkdir } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createStore, TASK_EVENT_RETENTION_LIMIT, TASK_EVENT_MAX_BYTES, TASK_RESULT_MAX_BYTES, TASK_RECORD_SAFE_BYTES, TASK_INDEX_SHARD_COUNT } from '../lib/store.js'

const makeRoot = () => mkdtemp(join(tmpdir(), 'dsh-store-r4-'))

 test('event history is bounded and absolute cursors report trimmed history', async () => {
  const root = await makeRoot()
  try {
    const store = createStore(root)
    const task = await store.createTask({ id: 'retained-events', steps: [] })
    const file = join(root, 'jobs', `${task.id}.json`)
    const legacy = JSON.parse(await readFile(file, 'utf8'))
    delete legacy.eventOffset // Simulate a task written by the previous schema.
    legacy.events = Array.from({ length: TASK_EVENT_RETENTION_LIMIT + 1 }, (_, i) => ({ at: new Date(i).toISOString(), type: `legacy-${i}` }))
    await writeFile(file, JSON.stringify(legacy))

    await store.transition(task.id, 'running', 'start')
    const stored = JSON.parse(await readFile(file, 'utf8'))
    assert.equal(stored.eventOffset, 2)
    assert.equal(stored.events.length, TASK_EVENT_RETENTION_LIMIT)
    assert.ok(Buffer.byteLength(JSON.stringify(stored.events)) <= TASK_EVENT_MAX_BYTES)

    const first = await store.readTaskEvents(task.id, { after: 0, limit: 10 })
    assert.equal(first.truncated, true)
    assert.equal(first.requestedCursor, 0)
    assert.equal(first.cursor, 2)
    assert.equal(first.eventOffset, 2)
    assert.equal(first.retainedEventCount, TASK_EVENT_RETENTION_LIMIT)
    assert.equal(first.eventCount, TASK_EVENT_RETENTION_LIMIT + 2)
    assert.equal(first.events[0].type, 'legacy-2')
    assert.equal(first.nextCursor, 12)
    assert.equal(first.hasMore, true)

    const second = await store.readTaskEvents(task.id, { after: first.nextCursor, limit: 10 })
    assert.equal(second.truncated, false)
    assert.equal(second.cursor, 12)
    assert.equal(second.events[0].type, 'legacy-12')
    assert.equal(second.nextCursor, 22)

    const tail = await store.readTaskEvents(task.id, { after: first.eventCount - 1, limit: 10 })
    assert.equal(tail.events.length, 1)
    assert.equal(tail.nextCursor, null)
    await assert.rejects(() => store.readTaskEvents(task.id, { after: -1 }), /invalid event cursor/)
    await assert.rejects(() => store.readTaskEvents(task.id, { after: 'not-a-number' }), /invalid event cursor/)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('event retention also compacts oversized legacy event payloads', async () => {
  const root = await makeRoot()
  try {
    const store = createStore(root)
    const task = await store.createTask({ id: 'legacy-large-events' })
    const file = join(root, 'jobs', `${task.id}.json`)
    const stored = JSON.parse(await readFile(file, 'utf8'))
    stored.eventOffset = 40
    stored.events = Array.from({ length: 80 }, (_, i) => ({ at: new Date(i).toISOString(), type: `legacy-${i}`, payload: 'y'.repeat(5000) }))
    await writeFile(file, JSON.stringify(stored))

    await store.transition(task.id, 'running')
    const compacted = JSON.parse(await readFile(file, 'utf8'))
    assert.ok(compacted.eventOffset > 40)
    assert.ok(Buffer.byteLength(JSON.stringify(compacted.events)) <= TASK_EVENT_MAX_BYTES)
    assert.equal(compacted.events.at(-1).type, 'status')
    const first = await store.readTaskEvents(task.id, { after: 0, limit: 1 })
    assert.equal(first.truncated, true)
    assert.equal(first.cursor, compacted.eventOffset)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('legacy tasks without eventOffset remain readable before their next mutation', async () => {
  const root = await makeRoot()
  try {
    const store = createStore(root)
    const task = await store.createTask({ id: 'legacy-events' })
    const file = join(root, 'jobs', `${task.id}.json`)
    const stored = JSON.parse(await readFile(file, 'utf8'))
    delete stored.eventOffset
    await writeFile(file, JSON.stringify(stored))

    const page = await store.readTaskEvents(task.id, { after: 0, limit: 10 })
    assert.equal(page.eventOffset, 0)
    assert.equal(page.eventCount, 1)
    assert.equal(page.truncated, false)
    assert.equal(page.events[0].type, 'created')
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('oversized outputs and checkpoints are rejected before task persistence', async () => {
  const root = await makeRoot()
  try {
    const store = createStore(root)
    const task = await store.createTask({ id: 'bounded-result', steps: [{ id: 'S1' }] })
    await store.transition(task.id, 'running')
    await store.updateStep(task.id, 'S1', 'running')
    const before = await store.getTask(task.id)
    const oversized = 'x'.repeat(TASK_RESULT_MAX_BYTES + 1)
    await assert.rejects(() => store.updateStep(task.id, 'S1', 'completed', { output: oversized }), /step output exceeds/)
    await assert.rejects(() => store.checkpoint(task.id, 'S1', { payload: oversized }), /checkpoint payload exceeds/)
    const after = await store.getTask(task.id)
    assert.equal(after.revision, before.revision)
    assert.equal(after.steps[0].status, 'running')
    assert.equal(after.steps[0].output, undefined)
    assert.equal(after.steps[0].checkpoint, null)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('aggregate task record budget prevents many individually valid outputs from overflowing a task', async () => {
  const root = await makeRoot()
  try {
    const store = createStore(root)
    const steps = Array.from({ length: 4 }, (_, i) => ({ id: `S${i + 1}` }))
    const task = await store.createTask({ id: 'aggregate-output-budget', steps })
    await store.transition(task.id, 'running')
    const payload = 'z'.repeat(235 * 1024)
    for (let i = 0; i < 3; i++) {
      await store.updateStep(task.id, `S${i + 1}`, 'running')
      await store.updateStep(task.id, `S${i + 1}`, 'completed', { output: payload })
    }
    await store.updateStep(task.id, 'S4', 'running')
    await assert.rejects(() => store.updateStep(task.id, 'S4', 'completed', { output: payload }), /task record exceeds safe/)
    const after = await store.getTask(task.id)
    assert.deepEqual(after.steps.map(step => step.status), ['completed', 'completed', 'completed', 'running'])
    assert.ok(Buffer.byteLength(`${JSON.stringify(after, null, 2)}\n`) < TASK_RECORD_SAFE_BYTES)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('task summary index serves status pages and rebuilds after interrupted writes or corruption', async () => {
  const root = await makeRoot()
  try {
    const store = createStore(root)
    await store.createTask({ id: 'idx-a', title: 'A' })
    await store.createTask({ id: 'idx-b', title: 'B' })
    await store.createTask({ id: 'idx-c', title: 'C' })
    await store.transition('idx-b', 'running')
    await store.transition('idx-b', 'paused')

    const indexFile = join(root, 'task-index-v2', 'manifest.json')
    await stat(indexFile)
    const queued = await store.listTasksPage({ status: 'queued', limit: 1 })
    assert.equal(queued.total, 2)
    assert.equal(queued.items.length, 1)
    assert.ok(queued.nextCursor !== null)
    const second = await store.listTasksPage({ status: 'queued', limit: 1, cursor: queued.nextCursor })
    assert.equal(second.items.length, 1)
    assert.notEqual(second.items[0].id, queued.items[0].id)
    assert.equal((await store.listTasksPage({ status: 'paused' })).items[0].id, 'idx-b')

    // A crash after the dirty marker is written must trigger a rebuild from
    // task JSON before a read is served.
    await writeFile(join(root, '.task-index-v2.dirty'), '{"interrupted":true}')
    await writeFile(join(root, '.tasks-index.dirty'), '{"legacy":true}')
    await writeFile(join(root, 'tasks-index.json'), '{"schemaVersion":1}')
    await writeFile(indexFile, '{broken')
    const rebuilt = await store.listTasksPage({ status: 'paused' })
    assert.equal(rebuilt.total, 1)
    assert.equal(rebuilt.items[0].id, 'idx-b')
    await assert.rejects(() => stat(join(root, '.task-index-v2.dirty')), { code: 'ENOENT' })
    await assert.rejects(() => stat(join(root, '.tasks-index.dirty')), { code: 'ENOENT' })
    await assert.rejects(() => stat(join(root, 'tasks-index.json')), { code: 'ENOENT' })

    // A subsequent mutation updates only the owning shard and its manifest digest.
    const beforeManifest = JSON.parse(await readFile(indexFile, 'utf8'))
    await store.transition('idx-c', 'running')
    const afterManifest = JSON.parse(await readFile(indexFile, 'utf8'))
    const running = await store.listTasksPage({ status: 'running' })
    assert.equal(running.total, 1)
    assert.equal(running.items[0].id, 'idx-c')
    assert.equal(afterManifest.revision, beforeManifest.revision + 1)
    assert.notEqual(afterManifest.shardDigests, undefined)
    const changedShardDigests = Object.keys(beforeManifest.shardDigests).filter(key => beforeManifest.shardDigests[key] !== afterManifest.shardDigests[key])
    assert.equal(changedShardDigests.length, 1)
    assert.equal(afterManifest.counts.all, 3)
    assert.equal(afterManifest.counts.byStatus.running, 1)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('pending approvals are indexed and exposed through stable pages', async () => {
  const root = await makeRoot()
  try {
    const store = createStore(root)
    const first = await store.createTask({ id: 'approval-page-a', steps: [{ id: 'S1', title: 'A', action: 'render', sideEffect: 'external', riskLevel: 'high' }] })
    await store.claimNextTask('approval-worker')
    await store.requestStepApproval(first.id, 'S1', { reason: 'external publish' }, 'approval-worker')
    await new Promise(resolve => setTimeout(resolve, 5))
    const second = await store.createTask({ id: 'approval-page-b', steps: [{ id: 'S1', title: 'B', action: 'upload', sideEffect: 'network', riskLevel: 'medium' }] })
    await store.claimNextTask('approval-worker')
    await store.requestStepApproval(second.id, 'S1', { reason: 'network upload' }, 'approval-worker')
    // The approval query must read the approval index, not parse unrelated jobs.
    await writeFile(join(root, 'jobs', 'unrelated-corrupt.json'), '{not task json')

    const all = await store.listPendingApprovals()
    assert.equal(all.length, 2)
    assert.equal(all[0].taskId, first.id)
    const firstPage = await store.listPendingApprovalsPage({ limit: 1 })
    assert.equal(firstPage.total, 2)
    assert.equal(firstPage.items.length, 1)
    assert.equal(firstPage.items[0].taskId, first.id)
    assert.equal(firstPage.nextCursor, 1)
    const secondPage = await store.listPendingApprovalsPage({ limit: 1, cursor: firstPage.nextCursor })
    assert.equal(secondPage.items[0].taskId, second.id)
    assert.equal(secondPage.nextCursor, null)

    await store.decideStepApproval(first.id, 'S1', 'approved')
    const remaining = await store.listPendingApprovalsPage()
    assert.equal(remaining.total, 1)
    assert.equal(remaining.items[0].taskId, second.id)
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('sharded task index rebuilds and serves 6000 task summaries without a monolithic index', async () => {
  const root = await makeRoot()
  try {
    const jobs = join(root, 'jobs')
    await mkdir(jobs, { recursive: true })
    const baseTime = Date.UTC(2026, 0, 1)
    const batch = 6000
    for (let start = 0; start < batch; start += 250) {
      const writes = []
      for (let i = start; i < Math.min(batch, start + 250); i++) {
        const id = `stress-${String(i).padStart(5, '0')}`
        const time = new Date(baseTime + i * 1000).toISOString()
        const status = i % 200 === 0 ? 'paused' : i % 3 === 0 ? 'queued' : i % 3 === 1 ? 'completed' : 'failed'
        const step = i % 1000 === 0 ? [{ id: 'S1', title: 'Needs review', action: 'publish', sideEffect: 'external', riskLevel: 'high', requiredCapabilities: ['publish'], approval: { status: 'pending', requestedAt: time, reason: 'stress test', scopeHash: 'a'.repeat(64) } }] : []
        const task = { schemaVersion: 1, id, title: `Task ${i}`, status, revision: 1, createdAt: time, updatedAt: time, steps: step, lease: null, events: [] }
        writes.push(writeFile(join(jobs, `${id}.json`), JSON.stringify(task)))
      }
      await Promise.all(writes)
    }

    const store = createStore(root)
    const page = await store.listTasksPage({ limit: 25 })
    assert.equal(page.total, batch)
    assert.equal(page.items.length, 25)
    assert.equal(page.items[0].id, 'stress-05999')
    assert.equal(page.items[24].id, 'stress-05975')
    assert.ok(page.indexRevision >= 1)

    const queued = await store.listTasksPage({ status: 'queued', limit: 20 })
    assert.equal(queued.total, Array.from({ length: batch }, (_, i) => i).filter(i => i % 200 !== 0 && i % 3 === 0).length)
    assert.equal(queued.items[0].id, 'stress-05997')
    const approvals = await store.listPendingApprovalsPage({ limit: 10 })
    assert.equal(approvals.total, 6)
    assert.equal(approvals.items.length, 6)

    const manifest = JSON.parse(await readFile(join(root, 'task-index-v2', 'manifest.json'), 'utf8'))
    assert.equal(manifest.shardCount, TASK_INDEX_SHARD_COUNT)
    assert.equal(manifest.counts.all, batch)
    assert.equal(manifest.counts.pendingApprovals, 6)
    assert.equal(Object.keys(manifest.shardDigests).length, TASK_INDEX_SHARD_COUNT)
    assert.equal((await stat(join(root, 'task-index-v2', 'shards', '000.json'))).isFile(), true)
    await assert.rejects(() => stat(join(root, 'tasks-index.json')), { code: 'ENOENT' })
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('a valid-JSON shard mutation is detected by digest and rebuilt from task records', async () => {
  const root = await makeRoot()
  try {
    const store = createStore(root)
    await store.createTask({ id: 'digest-guard-a' })
    const manifestFile = join(root, 'task-index-v2', 'manifest.json')
    const manifest = JSON.parse(await readFile(manifestFile, 'utf8'))
    const shardId = Object.keys(manifest.shardDigests).find(key => manifest.shardDigests[key])
    const shardFile = join(root, 'task-index-v2', 'shards', `${String(shardId).padStart(3, '0')}.json`)
    const shard = JSON.parse(await readFile(shardFile, 'utf8'))
    shard.all = [] // syntactically valid, but does not match the committed digest
    await writeFile(shardFile, JSON.stringify(shard))
    const page = await store.listTasksPage()
    assert.equal(page.total, 1)
    assert.equal(page.items[0].id, 'digest-guard-a')
  } finally { await rm(root, { recursive: true, force: true }) }
})

test('worker claim reads the selected claimable task instead of scanning unrelated task files', async () => {
  const root = await makeRoot()
  try {
    const store = createStore(root)
    await store.createTask({ id: 'claim-a-first', title: 'first' })
    await store.createTask({ id: 'claim-z-later', title: 'later' })
    // A full directory scan would parse this corrupt, unrelated file and fail.
    // The materialized claimable bucket should select the first item directly.
    await writeFile(join(root, 'jobs', 'claim-z-later.json'), '{broken unrelated task')
    const claimed = await store.claimNextTask('index-claim-worker')
    assert.equal(claimed.id, 'claim-a-first')
    assert.equal(claimed.status, 'running')
  } finally { await rm(root, { recursive: true, force: true }) }
})
