import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../index.js'

test('subtitle burn-in workflow steps are filesystem side effects and always require approval', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-subtitle-approval-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const app = apply({ tools: { register() {} }, effect(fn) { fn() }, logger: { info() {} } }, { dataRoot: root })
  const save = app.tools.find(item => item.name === 'creative_workflow_save')
  const create = app.tools.find(item => item.name === 'creative_workflow_task_create')
  const saved = await save.execute({ manifest: {
    id: 'subtitle-delivery', name: 'Subtitle delivery', category: 'video',
    steps: [{ id: 'burnin', type: 'tool', tool: 'creative_subtitle_burnin_render', description: 'Burn approved captions' }],
  } })
  assert.equal(saved.ok, true)
  const queued = await create.execute({ id: 'subtitle-delivery', taskId: 'subtitle-delivery-task' })
  assert.equal(queued.ok, true)
  assert.equal(queued.execution.started, false)
  assert.deepEqual(queued.execution.approvalGates, ['burnin'])
  const task = await app.store.getTask('subtitle-delivery-task')
  assert.equal(task.steps[0].sideEffect, 'filesystem')
  assert.equal(task.steps[0].approvalPolicy, 'always')
})
