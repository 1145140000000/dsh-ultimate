import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createStore, TASK_RESULT_MAX_BYTES } from '../lib/store.js'
import { createWorker } from '../lib/worker.js'

test('worker executes a claimed task and records step outputs', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-worker-'))
  try {
    const store = createStore(dir)
    await store.createTask({ id: 'worker-job', steps: [{ id: 'S1', action: 'prepare' }, { id: 'S2', action: 'render' }] })
    const worker = createWorker({ store, workerId: 'worker-1', executeStep: async step => ({ action: step.action, ok: true }) })
    assert.deepEqual(await worker.runOnce(), { status: 'completed', taskId: 'worker-job' })
    const task = await store.getTask('worker-job')
    assert.equal(task.status, 'completed')
    assert.deepEqual(task.steps.map(step => step.status), ['completed', 'completed'])
    assert.equal(task.steps[1].output.action, 'render')
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('worker fails a step cleanly when executor output exceeds the persistence budget', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-worker-output-limit-'))
  try {
    const store = createStore(dir)
    await store.createTask({ id: 'oversized-output-job', steps: [{ id: 'S1', action: 'render' }] })
    const worker = createWorker({ store, workerId: 'output-limit-worker', executeStep: async () => 'x'.repeat(TASK_RESULT_MAX_BYTES + 1) })
    const result = await worker.runOnce()
    assert.equal(result.status, 'failed')
    assert.match(result.error, /step output exceeds/)
    const task = await store.getTask('oversized-output-job')
    assert.equal(task.status, 'failed')
    assert.equal(task.steps[0].status, 'failed')
    assert.match(task.steps[0].error, /step output exceeds/)
    assert.equal(task.steps[0].output, undefined)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('worker requires explicit resume adapter for checkpointed steps', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-worker-resume-'))
  try {
    const store = createStore(dir)
    await store.createTask({ id: 'resume-job', steps: [{ id: 'S1', action: 'long-render' }] })
    await store.transition('resume-job', 'running')
    await store.updateStep('resume-job', 'S1', 'running')
    await store.checkpoint('resume-job', 'S1', { frame: 120 })
    await store.transition('resume-job', 'failed', 'simulated crash')
    await store.transition('resume-job', 'queued', 'operator approved resume')
    const worker = createWorker({ store, workerId: 'worker-2', executeStep: async () => { throw new Error('must not replay') } })
    const result = await worker.runOnce()
    assert.equal(result.status, 'paused-needs-resume-adapter')
    const task = await store.getTask('resume-job')
    assert.equal(task.status, 'paused')
    assert.equal(task.steps[0].checkpoint.data.frame, 120)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('worker resumes checkpoint only through explicit resume adapter', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-worker-resume-ok-'))
  try {
    const store = createStore(dir)
    await store.createTask({ id: 'resume-ok', steps: [{ id: 'S1', action: 'render' }] })
    await store.transition('resume-ok', 'running')
    await store.updateStep('resume-ok', 'S1', 'running')
    await store.checkpoint('resume-ok', 'S1', { frame: 120 })
    await store.transition('resume-ok', 'failed', 'simulated crash')
    await store.transition('resume-ok', 'queued', 'operator approved resume')
    let seen
    const worker = createWorker({ store, workerId: 'worker-3', executeStep: async () => { throw new Error('must not replay') }, resumeStep: async (step, context) => { seen = context.resumeData.frame; return { resumedAt: seen } } })
    assert.deepEqual(await worker.runOnce(), { status: 'completed', taskId: 'resume-ok' })
    assert.equal(seen, 120)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('idle polling backs off to a bounded interval and resets after work', async () => {
  const { nextIdleDelay } = await import('../lib/worker.js')
  assert.equal(nextIdleDelay(1000, 1000, 5000), 1500)
  assert.equal(nextIdleDelay(4500, 1000, 5000), 5000)
  assert.equal(nextIdleDelay(9000, 1000, 5000), 5000)
  assert.equal(nextIdleDelay(100, 200, 1000), 300)
})


test('worker inherits polling and lease settings from the one-click setup profile', async () => {
  const { mkdtemp, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { createStore } = await import('../lib/store.js')
  const dir = await mkdtemp(join(tmpdir(), 'dsh-worker-settings-'))
  try {
    const store = createStore(dir)
    await store.writeSettings({ id: 'quick', execution: { pollIntervalMs: 500, leaseMs: 15000 } })
    const worker = createWorker({ store, workerId: 'configured-worker', executeStep: async () => ({ ok: true }) })
    await worker.runOnce()
    assert.equal(worker.settings.pollIntervalMs, 500)
    assert.equal(worker.settings.leaseMs, 15000)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('manual mode leaves queued tasks untouched and never calls the executor', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-worker-manual-'))
  try {
    const store = createStore(dir)
    await store.writeSettings({ execution: { mode: 'manual' } })
    await store.createTask({ id: 'manual-job', steps: [{ id: 'S1', action: 'do-not-run' }] })
    let calls = 0
    const worker = createWorker({ store, workerId: 'manual-worker', executeStep: async () => { calls++; return {} } })
    assert.deepEqual(await worker.runOnce(), { status: 'manual-mode', mode: 'manual' })
    assert.equal((await store.getTask('manual-job')).status, 'queued')
    assert.equal(calls, 0)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('copilot requests durable approval for external side effects and consumes approval once', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-worker-approval-'))
  try {
    const store = createStore(dir)
    await store.writeSettings({ execution: { mode: 'copilot' } })
    await store.createTask({ id: 'approval-job', steps: [{ id: 'S1', action: 'write-media', sideEffect: 'filesystem', riskLevel: 'medium', requiredCapabilities: ['media.write'] }] })
    let calls = 0
    const worker = createWorker({ store, workerId: 'approval-worker', executeStep: async () => { calls++; return { written: true } } })
    const waiting = await worker.runOnce()
    assert.equal(waiting.status, 'awaiting-approval')
    assert.equal(calls, 0)
    const paused = await store.getTask('approval-job')
    assert.equal(paused.status, 'paused')
    assert.equal(paused.steps[0].approval.status, 'pending')
    assert.equal((await store.listPendingApprovals()).length, 1)
    const approved = await store.decideStepApproval('approval-job', 'S1', 'approved', 'human-reviewer', '允许写入素材目录')
    assert.equal(approved.status, 'queued')
    assert.equal(approved.steps[0].approval.status, 'approved')
    assert.equal((await worker.runOnce()).status, 'completed')
    const finished = await store.getTask('approval-job')
    assert.equal(finished.steps[0].approval.status, 'consumed')
    assert.equal(calls, 1)
    assert.ok(finished.events.some(event => event.type === 'approval-requested'))
    assert.ok(finished.events.some(event => event.type === 'approval-approved'))
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('autopilot runs only within an explicit side-effect, risk and capability grant', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-worker-autopilot-'))
  try {
    const store = createStore(dir)
    await store.writeSettings({ execution: { mode: 'autopilot', autopilot: { enabled: true, allowedSideEffects: ['filesystem'], maxRiskLevel: 'medium', allowedCapabilities: ['media.write'] } } })
    await store.createTask({ id: 'autopilot-job', steps: [{ id: 'S1', action: 'save-render', sideEffect: 'filesystem', riskLevel: 'medium', requiredCapabilities: ['media.write'] }] })
    const worker = createWorker({ store, workerId: 'auto-worker', executeStep: async () => ({ ok: true }) })
    assert.equal((await worker.runOnce()).status, 'completed')
    const task = await store.getTask('autopilot-job')
    assert.equal(task.steps[0].approval.status, 'not-requested')
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('autopilot policy denial becomes an approval request, not an execution attempt', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-worker-autopilot-deny-'))
  try {
    const store = createStore(dir)
    await store.writeSettings({ execution: { mode: 'autopilot', autopilot: { enabled: true, allowedSideEffects: ['filesystem'], maxRiskLevel: 'low', allowedCapabilities: [] } } })
    await store.createTask({ id: 'autopilot-deny', steps: [{ id: 'S1', action: 'publish', sideEffect: 'network', riskLevel: 'high' }] })
    let calls = 0
    const worker = createWorker({ store, workerId: 'auto-deny-worker', executeStep: async () => { calls++; return {} } })
    assert.equal((await worker.runOnce()).status, 'awaiting-approval')
    assert.equal(calls, 0)
    assert.equal((await store.getTask('autopilot-deny')).steps[0].approval.status, 'pending')
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('rejected approval stays paused and is auditable', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-worker-reject-'))
  try {
    const store = createStore(dir)
    await store.writeSettings({ execution: { mode: 'copilot' } })
    await store.createTask({ id: 'reject-job', steps: [{ id: 'S1', sideEffect: 'external' }] })
    const worker = createWorker({ store, workerId: 'reject-worker', executeStep: async () => ({}) })
    await worker.runOnce()
    const rejected = await store.decideStepApproval('reject-job', 'S1', 'rejected', 'operator', '风险过高')
    assert.equal(rejected.status, 'paused')
    assert.equal(rejected.steps[0].approval.status, 'rejected')
    assert.ok(rejected.events.some(event => event.type === 'approval-rejected'))
    assert.equal((await store.listPendingApprovals()).length, 0)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('removed autopilot grants are not retained by a long-lived worker', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-worker-revoke-grant-'))
  try {
    const store = createStore(dir)
    await store.writeSettings({ execution: { mode: 'autopilot', autopilot: { enabled: true, allowedSideEffects: ['external'], maxRiskLevel: 'high', allowedCapabilities: [] } } })
    await store.createTask({ id: 'revoked-grant-job', steps: [{ id: 'S1', sideEffect: 'external', riskLevel: 'medium' }] })
    const worker = createWorker({ store, workerId: 'grant-revoke-worker', executeStep: async () => ({ ok: true }) })
    await store.writeSettings({ execution: { mode: 'autopilot', autopilot: { enabled: false } } })
    assert.equal((await worker.runOnce()).status, 'awaiting-approval')
    assert.equal((await store.getTask('revoked-grant-job')).steps[0].approval.status, 'pending')
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('autopilot permission revocation is enforced between steps of an active task', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-worker-mid-revoke-'))
  try {
    const store = createStore(dir)
    await store.writeSettings({ execution: { mode: 'autopilot', autopilot: { enabled: true, allowedSideEffects: ['none', 'filesystem'], maxRiskLevel: 'medium', allowedCapabilities: [] } } })
    await store.createTask({ id: 'mid-revoke-job', steps: [
      { id: 'S1', action: 'local-check' },
      { id: 'S2', action: 'write-output', sideEffect: 'filesystem', riskLevel: 'medium' },
    ] })
    const worker = createWorker({ store, workerId: 'mid-revoke-worker', executeStep: async step => {
      if (step.id === 'S1') await store.writeSettings({ execution: { mode: 'autopilot', autopilot: { enabled: false } } })
      return { ok: true }
    } })
    const result = await worker.runOnce()
    assert.equal(result.status, 'awaiting-approval')
    const task = await store.getTask('mid-revoke-job')
    assert.equal(task.steps[0].status, 'completed')
    assert.equal(task.steps[1].status, 'pending')
    assert.equal(task.status, 'paused')
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('one worker instance never runs two tasks concurrently', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-worker-single-flight-'))
  try {
    const store = createStore(dir)
    await store.createTask({ id: 'single-flight-a', steps: [{ id: 'S1' }] })
    await store.createTask({ id: 'single-flight-b', steps: [{ id: 'S1' }] })
    let release
    const gate = new Promise(resolve => { release = resolve })
    let calls = 0
    const worker = createWorker({ store, workerId: 'single-flight-worker', executeStep: async () => { calls++; await gate; return { ok: true } } })
    const first = worker.runOnce()
    await new Promise(resolve => setTimeout(resolve, 10))
    const second = await worker.runOnce()
    assert.equal(second.status, 'busy')
    release()
    assert.equal((await first).status, 'completed')
    assert.equal(calls, 1)
  } finally { await rm(dir, { recursive: true, force: true }) }
})

test('worker emits durable lifecycle observations and exposes metrics without affecting execution', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-worker-events-')); t.after(() => rm(root, { recursive: true, force: true }))
  const store = createStore(root)
  await store.createTask({ id: 'observed-task', title: 'Observed', goal: 'test', steps: [
    { id: 'first', action: JSON.stringify({ kind: 'dsh-tool-intent', tool: 'noop', inputBindings: {} }) },
    { id: 'second', dependsOn: ['first'], action: JSON.stringify({ kind: 'dsh-tool-intent', tool: 'noop', inputBindings: {} }) },
  ] })
  const events = []
  const worker = createWorker({ store, workerId: 'observer', executeStep: async step => ({ step: step.id }), onEvent: event => events.push(event) })
  const result = await worker.runOnce()
  assert.equal(result.status, 'completed')
  assert.equal(worker.metrics.completed, 1)
  assert.equal(worker.metrics.stepsCompleted, 2)
  assert.ok(events.some(event => event.type === 'task-claimed'))
  assert.ok(events.some(event => event.type === 'step-completed' && event.stepId === 'second'))
  assert.equal(worker.status.currentTaskId, null)
})

test('capability-aware workers share one durable queue without claiming tasks outside their adapter scope', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-worker-capability-pool-'))
  try {
    const store = createStore(dir)
    await store.writeSettings({ execution: { mode: 'autopilot', autopilot: { enabled: true, allowedSideEffects: ['none'], maxRiskLevel: 'low', allowedCapabilities: ['tool:local-render', 'integration:dsh-drawai', 'tool:motion_render'] } } })
    await store.createTask({ id: 'pool-local', title: 'Local', steps: [{ id: 'S1', requiredCapabilities: ['tool:local-render'] }] })
    await store.createTask({ id: 'pool-drawai', title: 'DrawAI', steps: [{ id: 'S1', requiredCapabilities: ['integration:dsh-drawai', 'tool:motion_render'] }] })
    const localWorker = createWorker({ store, workerId: 'pool-local-worker', capabilities: ['tool:local-render'], executeStep: async () => ({ worker: 'local' }) })
    const drawWorker = createWorker({ store, workerId: 'pool-drawai-worker', capabilities: ['integration:dsh-drawai', 'tool:motion_render'], executeStep: async () => ({ worker: 'drawai' }) })
    assert.equal((await localWorker.runOnce()).status, 'completed')
    assert.equal((await drawWorker.runOnce()).status, 'completed')
    assert.equal((await store.getTask('pool-local')).steps[0].output.worker, 'local')
    assert.equal((await store.getTask('pool-drawai')).steps[0].output.worker, 'drawai')
    assert.deepEqual(localWorker.status.capabilities, ['tool:local-render'])
  } finally { await rm(dir, { recursive: true, force: true }) }
})
