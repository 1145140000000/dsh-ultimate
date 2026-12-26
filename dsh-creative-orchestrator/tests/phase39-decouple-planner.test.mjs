import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { HOST_LLM_CONTRACT } from '../lib/host-llm-contract.js'
import { diagnoseEnvironment } from '../lib/diagnostics.js'
import { runPlanner } from '../lib/llm-planner.js'

const VALID_PLAN_JSON = JSON.stringify({
  schemaVersion: 1,
  title: 'Decoupled Stream Plan',
  summary: 'Verifies planner attempts presence-only () => gen() while diagnose keeps it non-ready.',
  assumptions: ['arrow wrapper around async generator'],
  steps: [
    { id: 'S1', title: 'Spec', action: 'Freeze scope', expectedOutput: 'Spec', verification: 'ok', dependsOn: [] },
    { id: 'S2', title: 'Render', action: 'Render frames', expectedOutput: 'MP4', verification: 'ok', dependsOn: ['S1'] },
    { id: 'S3', title: 'Audit', action: 'Audit output', expectedOutput: 'Report', verification: 'ok', dependsOn: ['S2'] },
  ],
  acceptanceCriteria: ['status === planned'],
  risks: ['none'],
})

test('phase39 [1]: VERSION bumped to 3.0.0-phase48 and contract restores () => AsyncIterable', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const ver = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim()
  assert.match(pkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(ver, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(HOST_LLM_CONTRACT.required[0], /function returning AsyncIterable/i)
})

test('phase39 [2]: () => 42 stays NOT ready in diagnose and degrades in planner', async () => {
  const fakeCtx = { llm: { stream: () => 42 } }
  const env = await diagnoseEnvironment({ ffmpegPath: 'missing-bin', ffprobePath: 'missing-bin' }, fakeCtx)
  const check = env.checks.find(c => c.id === 'host-llm-stream')
  assert.equal(check.ok, false)
  assert.equal(check.verificationLevel, 'presence-only')
  assert.equal(check.mode, HOST_LLM_CONTRACT.degradedMode)
  assert.equal(env.ready, 0)

  const res = await runPlanner(fakeCtx, { provider: 'fake', model: 'm' }, { goal: 'Must degrade' })
  assert.equal(res.status, 'degraded')
  assert.match(res.reason, /async iterable/i)
})

test('phase39 [3]: () => gen() stays NOT ready in diagnose yet returns planned in planner', async () => {
  async function* gen() {
    yield { type: 'text-delta', text: VALID_PLAN_JSON }
  }
  const arrowCtx = { llm: { stream: () => gen() } }
  const env = await diagnoseEnvironment({ ffmpegPath: 'missing-bin', ffprobePath: 'missing-bin' }, arrowCtx)
  const check = env.checks.find(c => c.id === 'host-llm-stream')
  assert.equal(check.ok, false)
  assert.equal(check.verificationLevel, 'presence-only')

  const res = await runPlanner(arrowCtx, { provider: 'sdk-wrapper', model: 'm' }, { goal: 'Arrow wrapper should plan' })
  assert.equal(res.status, 'planned', `expected planned, got ${res.status}: ${res.reason}`)
  assert.equal(res.plan.title, 'Decoupled Stream Plan')
})

test('phase39 [4]: () => badChunkGen() degrades with explicit unsupported chunk shape reason', async () => {
  async function* badGen() {
    yield { foo: 'bar' }
  }
  const badCtx = { llm: { stream: () => badGen() } }
  const res = await runPlanner(badCtx, { provider: 'bad-chunk', model: 'm' }, { goal: 'Bad chunk shape' })
  assert.equal(res.status, 'degraded')
  assert.match(res.reason, /unsupported chunk shape/i)
})

test('phase39 [5]: async *stream is green in both diagnose and planner', async () => {
  const ctx = {
    llm: {
      async *stream() {
        yield { type: 'text-delta', text: VALID_PLAN_JSON }
      },
    },
  }
  const env = await diagnoseEnvironment({ ffmpegPath: 'missing-bin', ffprobePath: 'missing-bin' }, ctx)
  const check = env.checks.find(c => c.id === 'host-llm-stream')
  assert.equal(check.ok, true)
  assert.equal(check.verificationLevel, 'async-generator-shape')
  assert.equal(check.mode, HOST_LLM_CONTRACT.liveMode)

  const res = await runPlanner(ctx, { provider: 'host', model: 'm' }, { goal: 'Async generator host' })
  assert.equal(res.status, 'planned')
})
