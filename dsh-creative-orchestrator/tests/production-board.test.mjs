import test from 'node:test'
import assert from 'node:assert/strict'
import { summarizeProductionBoard, summarizeProductionTask } from '../lib/production-board.js'

test('production board derives progress, phases, blockers and active step from durable task records', () => {
  const task = { id: 'pv-1', title: 'PV', status: 'paused', revision: 8, steps: [
    { id: 'script', title: 'Write script', status: 'completed' },
    { id: 'render', title: 'Render pilot', status: 'checkpointed', attempts: 2 },
    { id: 'qa', title: 'Final QA', status: 'pending', approval: { status: 'pending', reason: 'needs review' } },
  ], events: [{ type: 'created' }, { type: 'checkpoint' }] }
  const summary = summarizeProductionTask(task)
  assert.equal(summary.progress.percent, 33)
  assert.equal(summary.activeStep.id, 'render')
  assert.equal(summary.blockers.approvals[0].stepId, 'qa')
  assert.equal(summary.phases.prototype.running, 1)
  const board = summarizeProductionBoard([task, { id: 'pv-2', status: 'completed', steps: [] }])
  assert.equal(board.counts.total, 2)
  assert.equal(board.counts.awaitingApproval, 1)
  assert.equal(board.counts.completed, 1)
})
