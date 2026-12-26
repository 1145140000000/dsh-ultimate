import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createStore } from '../lib/store.js'
import { createCreativeProject, createRenderJob } from '../lib/project-registry.js'
import { createRenderScheduler } from '../lib/render-scheduler.js'

async function fixture(t) {
  const root = await mkdtemp(join(tmpdir(), 'dsh-render-scheduler-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const store = createStore(root)
  await createCreativeProject(store, { id: 'scheduler-project', title: 'Scheduler' })
  return store
}

test('scheduler routes only matching capabilities and respects renderer concurrency', async t => {
  const store = await fixture(t)
  await createRenderJob(store, { id: 'gpu-job-a', projectId: 'scheduler-project', rendererId: 'gpu-renderer', requiredCapabilities: ['gpu'], totalFrames: 100 })
  await createRenderJob(store, { id: 'gpu-job-b', projectId: 'scheduler-project', rendererId: 'gpu-renderer', requiredCapabilities: ['gpu'], totalFrames: 100 })
  const scheduler = createRenderScheduler({ store })
  await scheduler.registerResource({ rendererId: 'gpu-renderer', capabilities: ['gpu'], maxConcurrency: 1 })
  const first = await scheduler.claimNext({ workerId: 'worker-a', capabilities: ['gpu'] })
  assert.equal(first.ok, true)
  assert.equal(first.job.id, 'gpu-job-a')
  const blocked = await scheduler.claimNext({ workerId: 'worker-b', capabilities: ['gpu'] })
  assert.equal(blocked.ok, false)
  assert.equal(blocked.reason, 'no-eligible-render-job')
  const status = await scheduler.status()
  assert.equal(status.resources[0].activeLeases, 1)
})

test('scheduler heartbeats enforce lease ownership and release capacity', async t => {
  const store = await fixture(t)
  const job = await createRenderJob(store, { id: 'lease-job', projectId: 'scheduler-project', rendererId: 'cpu-renderer' })
  const scheduler = createRenderScheduler({ store })
  await scheduler.registerResource({ rendererId: 'cpu-renderer', capabilities: [], maxConcurrency: 1 })
  const claim = await scheduler.claimNext({ workerId: 'worker-a' })
  assert.equal(claim.job.id, job.id)
  await assert.rejects(() => scheduler.heartbeat({ jobId: job.id, leaseId: claim.lease.leaseId, workerId: 'worker-b' }), /ownership mismatch/)
  const beat = await scheduler.heartbeat({ jobId: job.id, leaseId: claim.lease.leaseId, workerId: 'worker-a', leaseMs: 10000 })
  assert.ok(beat.expiresAt)
  const released = await scheduler.release({ jobId: job.id, leaseId: claim.lease.leaseId, workerId: 'worker-a' })
  assert.equal(released.status, 'running')
  assert.equal((await scheduler.status()).resources[0].activeLeases, 0)
})

test('stale render leases are recovered to failed jobs for explicit review and retry', async t => {
  const store = await fixture(t)
  const job = await createRenderJob(store, { id: 'stale-job', projectId: 'scheduler-project', rendererId: 'slow-renderer' })
  let now = 100000
  const scheduler = createRenderScheduler({ store, staleLeaseMs: 5000, clock: () => now })
  await scheduler.registerResource({ rendererId: 'slow-renderer', capabilities: [], maxConcurrency: 1 })
  const claim = await scheduler.claimNext({ workerId: 'worker-stale', leaseMs: 5000 })
  assert.equal(claim.job.status, 'running')
  now += 6000
  const recovered = await scheduler.recoverStale()
  assert.equal(recovered.count, 1)
  const failed = await store.readRecord('render-jobs', job.id)
  assert.equal(failed.status, 'failed')
  assert.match(failed.error, /lease expired/)
  assert.equal(failed.lease, null)
})

test('scheduler refuses unsupported resource capacity and unknown renderer registration', async t => {
  const store = await fixture(t)
  const scheduler = createRenderScheduler({ store })
  await assert.rejects(() => scheduler.registerResource({ rendererId: 'renderer', maxConcurrency: 0 }), /maxConcurrency/)
  await assert.rejects(() => scheduler.registerResource({ rendererId: '../escape', maxConcurrency: 1 }), /rendererId/)
})
