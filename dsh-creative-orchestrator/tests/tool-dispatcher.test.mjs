import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../index.js'
import { createToolDispatcher } from '../lib/tool-dispatcher.js'

const action = (kind, fields = {}) => JSON.stringify({ kind, integration: 'dsh-drawai', ...fields, inputBindings: { projectId: 'demo' } })

test('dispatcher requires explicit provider registration and exact declared capabilities', async () => {
  const dispatcher = createToolDispatcher()
  const step = { id: 'project', action: action('dsh-tool-intent', { tool: 'motion_project' }), requiredCapabilities: ['integration:dsh-drawai', 'tool:motion_project'] }
  assert.deepEqual(dispatcher.inspectStep(step).available, false)
  dispatcher.registerProvider('dsh-drawai', { tools: { motion_project: async input => ({ projectId: input.projectId }) } })
  assert.deepEqual(dispatcher.inspectStep(step).available, true)
  const output = await dispatcher.executeStep(step, { idempotencyKey: 'idem-1' })
  assert.equal(output.providerId, 'dsh-drawai')
  assert.equal(output.result.projectId, 'demo')
  assert.equal(output.deliveryGuarantee, 'idempotency-key-forwarded')
})

test('dispatcher invokes skill providers as skills, never as guessed executable tools', async () => {
  const dispatcher = createToolDispatcher()
  let received
  dispatcher.registerProvider('llc-pv-skill', { skills: { 'llc-pv-high-fidelity': async (input, context) => { received = { input, context }; return { reviewed: true } } } })
  const step = { id: 'observe', action: JSON.stringify({ kind: 'skill-invocation', integration: 'llc-pv-skill', skill: 'llc-pv-high-fidelity', inputBindings: { shotCount: 12 } }), requiredCapabilities: ['integration:llc-pv-skill', 'skill:llc-pv-high-fidelity'], sideEffect: 'none' }
  const result = await dispatcher.executeStep(step, { signal: new AbortController().signal })
  assert.equal(result.result.reviewed, true)
  assert.equal(received.input.shotCount, 12)
  assert.equal(received.context.actionKind, 'skill-invocation')
})

test('side-effecting handlers must support idempotency or explicitly opt into at-least-once delivery', async () => {
  const dispatcher = createToolDispatcher()
  const step = { id: 'render', action: action('dsh-tool-intent', { tool: 'motion_render' }), sideEffect: 'filesystem', requiredCapabilities: ['integration:dsh-drawai', 'tool:motion_render'] }
  dispatcher.registerProvider('dsh-drawai', { tools: { motion_render: async () => ({ ok: true }) } })
  await assert.rejects(() => dispatcher.executeStep(step, { idempotencyKey: 'render-1' }), /must support idempotency/)
  const second = createToolDispatcher()
  second.registerProvider('dsh-drawai', { tools: { motion_render: { execute: async (_input, context) => ({ key: context.idempotencyKey }), supportsIdempotency: true } } })
  const result = await second.executeStep(step, { idempotencyKey: 'render-1' })
  assert.equal(result.result.key, 'render-1')
  assert.equal(result.deliveryGuarantee, 'idempotency-key-forwarded')
})

test('dispatcher forwards checkpoints to explicit resume handlers', async () => {
  const dispatcher = createToolDispatcher()
  dispatcher.registerProvider('dsh-drawai', { tools: { motion_render: { execute: async () => ({ started: true }), resume: async (_input, context) => ({ resumedFrame: context.resumeData.frame }) } } })
  const step = { id: 'render', action: action('dsh-tool-intent', { tool: 'motion_render' }), requiredCapabilities: ['integration:dsh-drawai', 'tool:motion_render'] }
  const result = await dispatcher.resumeStep(step, { resumeData: { frame: 480 }, idempotencyKey: 'render-2' })
  assert.equal(result.result.resumedFrame, 480)
})

test('plugin exposes opt-in worker and adapter API; queued DrawAI step executes only after explicit registration', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-dispatch-worker-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const ctx = { tools: { register() {} }, effect(fn) { fn() }, logger: { info() {} } }
  const app = apply(ctx, { dataRoot: root })
  await app.ready
  await app.store.writeSettings({ execution: { mode: 'autopilot', autopilot: { enabled: true, allowedSideEffects: ['none'], maxRiskLevel: 'low', allowedCapabilities: ['integration:dsh-drawai', 'tool:motion_project'] } } })
  await app.store.createTask({ id: 'drawai-job', steps: [{ id: 'project', action: action('dsh-tool-intent', { tool: 'motion_project' }), sideEffect: 'none', riskLevel: 'low', approvalPolicy: 'on-risk', requiredCapabilities: ['integration:dsh-drawai', 'tool:motion_project'] }] })
  const inspect = app.tools.find(item => item.name === 'creative_tool_dispatch_inspect')
  assert.equal((await inspect.execute({ id: 'drawai-job' })).steps[0].available, false)
  let calls = 0
  app.registerToolAdapter('dsh-drawai', { tools: { motion_project: async input => { calls++; return { projectId: input.projectId } } } })
  const worker = app.createWorker({ workerId: 'dispatch-worker' })
  assert.deepEqual(await worker.runOnce(), { status: 'completed', taskId: 'drawai-job' })
  assert.equal(calls, 1)
  assert.equal((await app.store.getTask('drawai-job')).steps[0].output.result.projectId, 'demo')
})

test('manual workflow steps are never auto-dispatched', async () => {
  const dispatcher = createToolDispatcher()
  dispatcher.registerProvider('dsh-drawai', { tools: { motion_project: async () => ({}) } })
  const step = { id: 'approval', action: JSON.stringify({ kind: 'dsh-tool-intent', integration: 'dsh-drawai', tool: 'motion_project', manual: true }) }
  await assert.rejects(() => dispatcher.executeStep(step, {}), /manual workflow step/)
})

test('native DSH workflow tools are explicitly allowlisted and dispatched through the same bridge', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-native-dispatch-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const app = apply({ tools: { register() {} }, effect(fn) { fn() }, logger: { info() {} } }, { dataRoot: root })
  await app.ready
  const caps = ['integration:native', 'tool:creative_director_plan']
  await app.store.writeSettings({ execution: { mode: 'autopilot', autopilot: { enabled: true, allowedSideEffects: ['none'], maxRiskLevel: 'low', allowedCapabilities: caps } } })
  await app.store.createTask({ id: 'native-director', steps: [{ id: 'director', action: JSON.stringify({ kind: 'dsh-tool-intent', integration: 'native', tool: 'creative_director_plan', inputBindings: { topic: 'A quiet city at dawn', durationSec: 8, fps: 24 } }), sideEffect: 'none', riskLevel: 'low', approvalPolicy: 'on-risk', requiredCapabilities: caps }] })
  const worker = app.createWorker({ workerId: 'native-worker' })
  assert.deepEqual(await worker.runOnce(), { status: 'completed', taskId: 'native-director' })
  const task = await app.store.getTask('native-director')
  assert.equal(task.steps[0].output.providerId, 'native')
  assert.ok(task.steps[0].output.result)
})

test('manual workflow gates consume explicit approval and complete without invoking a tool', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-manual-gate-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const app = apply({ tools: { register() {} }, effect(fn) { fn() }, logger: { info() {} } }, { dataRoot: root })
  await app.ready
  await app.store.createTask({ id: 'manual-gate-job', steps: [{ id: 'prototype', action: JSON.stringify({ kind: 'dsh-tool-intent', integration: 'native', manual: true, description: 'Confirm the prototype' }), sideEffect: 'none', riskLevel: 'low', approvalPolicy: 'always', requiredCapabilities: [] }] })
  const worker = app.createWorker({ workerId: 'manual-gate-worker' })
  assert.equal((await worker.runOnce()).status, 'awaiting-approval')
  await app.store.decideStepApproval('manual-gate-job', 'prototype', 'approved', 'reviewer', 'Prototype accepted')
  assert.deepEqual(await worker.runOnce(), { status: 'completed', taskId: 'manual-gate-job' })
  const step = (await app.store.getTask('manual-gate-job')).steps[0]
  assert.equal(step.output.manualApproval, true)
  assert.equal(step.output.reviewer, 'reviewer')
})

test('input bindings resolve only completed prior-step outputs and reject unresolved references', async () => {
  const dispatcher = createToolDispatcher()
  let consumed
  dispatcher.registerProvider('pipeline', { tools: {
    produce: async () => ({ assetId: 'asset-42', frames: [1, 2, 3] }),
    consume: async input => { consumed = input; return { accepted: true } },
  } })
  const source = { id: 'source', status: 'completed', output: { providerId: 'pipeline', result: { assetId: 'asset-42', frames: [1, 2, 3] } } }
  const task = { steps: [source] }
  const target = { id: 'target', action: JSON.stringify({ kind: 'dsh-tool-intent', integration: 'pipeline', tool: 'consume', inputBindings: { assetId: { $ref: 'steps.source.output.result.assetId' }, frames: { $ref: 'steps.source.output.result.frames' } } }), requiredCapabilities: ['integration:pipeline', 'tool:consume'] }
  await dispatcher.executeStep(target, { task })
  assert.deepEqual(consumed, { assetId: 'asset-42', frames: [1, 2, 3] })
  const unresolved = { ...target, action: JSON.stringify({ kind: 'dsh-tool-intent', integration: 'pipeline', tool: 'consume', inputBindings: { assetId: { $ref: 'steps.missing.output.result.assetId' } } }) }
  await assert.rejects(() => dispatcher.executeStep(unresolved, { task }), /source is not completed/)
})

test('worker propagates completed outputs to later workflow steps through safe input references', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-dispatch-bindings-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const app = apply({ tools: { register() {} }, effect(fn) { fn() }, logger: { info() {} } }, { dataRoot: root })
  await app.ready
  const caps = ['integration:flow', 'tool:produce', 'tool:consume']
  await app.store.writeSettings({ execution: { mode: 'autopilot', autopilot: { enabled: true, allowedSideEffects: ['none'], maxRiskLevel: 'low', allowedCapabilities: caps } } })
  let received
  app.registerToolAdapter('flow', { tools: {
    produce: async () => ({ assetId: 'scene-007' }),
    consume: async input => { received = input; return { delivered: true } },
  } })
  await app.store.createTask({ id: 'binding-flow', steps: [
    { id: 'produce', action: JSON.stringify({ kind: 'dsh-tool-intent', integration: 'flow', tool: 'produce', inputBindings: {} }), sideEffect: 'none', riskLevel: 'low', approvalPolicy: 'on-risk', requiredCapabilities: ['integration:flow', 'tool:produce'] },
    { id: 'consume', action: JSON.stringify({ kind: 'dsh-tool-intent', integration: 'flow', tool: 'consume', inputBindings: { assetId: { $ref: 'steps.produce.output.result.assetId' } } }), sideEffect: 'none', riskLevel: 'low', approvalPolicy: 'on-risk', requiredCapabilities: ['integration:flow', 'tool:consume'] },
  ] })
  const worker = app.createWorker({ workerId: 'binding-worker' })
  assert.deepEqual(await worker.runOnce(), { status: 'completed', taskId: 'binding-flow' })
  assert.deepEqual(received, { assetId: 'scene-007' })
})

test('prompt-instruction steps route through the registered LLC PV skill with the phase identifier', async () => {
  const dispatcher = createToolDispatcher()
  let received
  dispatcher.registerProvider('llc-pv-skill', { skills: { 'llc-pv-skill': async (input, context) => { received = { input, context }; return { phaseDone: true } } } })
  const step = { id: 'observe', action: JSON.stringify({ kind: 'prompt-instruction', integration: 'llc-pv-skill', skill: 'llc-pv-skill', prompt: 'observe', description: 'Observe full reference', inputBindings: { reference: 'ref.mp4' } }), requiredCapabilities: ['integration:llc-pv-skill', 'skill:llc-pv-skill'], sideEffect: 'none' }
  const result = await dispatcher.executeStep(step, {})
  assert.equal(result.result.phaseDone, true)
  assert.equal(received.context.actionKind, 'prompt-instruction')
  assert.equal(received.context.promptId, 'observe')
})

test('manual gate cannot bypass human approval even if its generic step policy says never', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-manual-never-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const app = apply({ tools: { register() {} }, effect(fn) { fn() }, logger: { info() {} } }, { dataRoot: root })
  await app.ready
  await app.store.createTask({ id: 'manual-never', steps: [{ id: 'confirm', action: JSON.stringify({ kind: 'dsh-tool-intent', integration: 'native', manual: true }), sideEffect: 'none', riskLevel: 'low', approvalPolicy: 'never', requiredCapabilities: [] }] })
  const worker = app.createWorker({ workerId: 'manual-never-worker' })
  const result = await worker.runOnce()
  assert.equal(result.status, 'awaiting-approval')
  assert.equal(result.reason, 'manual-gate-requires-approval')
  assert.equal((await app.store.getTask('manual-never')).steps[0].status, 'pending')
})

test('LLC PV workflow tasks retain skill and phase identity for one registered skill adapter', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-llc-workflow-dispatch-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const app = apply({ tools: { register() {} }, effect(fn) { fn() }, logger: { info() {} } }, { dataRoot: root })
  await app.ready
  const create = app.tools.find(item => item.name === 'creative_workflow_task_create')
  const result = await create.execute({ id: 'llc-pv-high-fidelity', taskId: 'llc-phase-task' })
  assert.equal(result.ok, true)
  const task = await app.store.getTask('llc-phase-task')
  const observe = task.steps.find(step => step.id === 'observe')
  const action = JSON.parse(observe.action)
  assert.equal(action.kind, 'prompt-instruction')
  assert.equal(action.skill, 'llc-pv-skill')
  assert.equal(action.prompt, 'observe')
  app.registerToolAdapter('llc-pv-skill', { skills: { 'llc-pv-skill': async (input, context) => ({ phase: context.promptId, description: context.description }) } })
  const inspect = app.tools.find(item => item.name === 'creative_tool_dispatch_inspect')
  const readiness = await inspect.execute({ id: 'llc-phase-task' })
  assert.equal(readiness.steps.find(step => step.id === 'observe').available, true)
})

test('provider timeout aborts the handler signal instead of merely abandoning its promise', async () => {
  const dispatcher = createToolDispatcher()
  let observedSignal
  dispatcher.registerProvider('slow-provider', { tools: { slow: { timeoutMs: 100, execute: async (_input, context) => {
    observedSignal = context.signal
    await new Promise(resolve => setTimeout(resolve, 500))
    return { tooLate: true }
  } } } })
  const step = { id: 'slow', action: JSON.stringify({ kind: 'dsh-tool-intent', integration: 'slow-provider', tool: 'slow', inputBindings: {} }), sideEffect: 'none', requiredCapabilities: ['integration:slow-provider', 'tool:slow'] }
  await assert.rejects(() => dispatcher.executeStep(step, {}), /timed out after 100ms/)
  assert.equal(observedSignal.aborted, true)
})

test('dispatcher runs explicit input/output validators and provider health checks', async () => {
  const dispatcher = createToolDispatcher()
  let calls = 0
  dispatcher.registerProvider('validated', {
    label: 'Validated provider',
    health: async () => ({ connected: true }),
    tools: {
      echo: {
        execute: async input => ({ value: input.value }),
        validateInput: input => typeof input.value === 'string' || 'value must be a string',
        validateOutput: output => output?.value === 'ok' || 'unexpected output',
      },
      counter: {
        execute: async () => { calls++; return { value: 'bad' } },
        validateOutput: () => 'blocked output',
      },
    },
  })
  const health = await dispatcher.checkProviders()
  assert.equal(health[0].health.status, 'healthy')
  await assert.rejects(() => dispatcher.executeStep({ id: 's1', action: { kind: 'dsh-tool-intent', integration: 'validated', tool: 'echo', inputBindings: { value: 1 } } }, {}), /input rejected/)
  const good = await dispatcher.executeStep({ id: 's2', action: { kind: 'dsh-tool-intent', integration: 'validated', tool: 'echo', inputBindings: { value: 'ok' } } }, {})
  assert.equal(good.result.value, 'ok')
  await assert.rejects(() => dispatcher.executeStep({ id: 's3', action: { kind: 'dsh-tool-intent', integration: 'validated', tool: 'counter' } }, {}), /output rejected/)
  assert.equal(calls, 1)
})
