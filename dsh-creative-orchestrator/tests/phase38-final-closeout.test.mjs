import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import { HOST_LLM_CONTRACT, inspectHostLlm } from '../lib/host-llm-contract.js'
import { diagnoseEnvironment } from '../lib/diagnostics.js'
import { runPlanner } from '../lib/llm-planner.js'

const VALID_PLAN_JSON = JSON.stringify({
  schemaVersion: 1,
  title: 'Legacy Text Chunk Plan',
  summary: 'Verifies backward compatibility with legacy {type:"text"} stream chunks.',
  assumptions: ['async generator stream injected'],
  steps: [
    { id: 'S1', title: 'Spec', action: 'Freeze scope', expectedOutput: 'Spec', verification: 'ok', dependsOn: [] },
    { id: 'S2', title: 'Render', action: 'Render frames', expectedOutput: 'MP4', verification: 'ok', dependsOn: ['S1'] },
    { id: 'S3', title: 'Audit', action: 'Audit video', expectedOutput: 'Report', verification: 'ok', dependsOn: ['S2'] },
  ],
  acceptanceCriteria: ['status === planned'],
  risks: ['none'],
})

test('phase38 [1]: VERSION bumped to 3.0.0-phase48 and chunkFormat includes text-delta and text', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const ver = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim()
  assert.match(pkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(ver, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(HOST_LLM_CONTRACT.chunkFormat, /text-delta/)
  assert.match(HOST_LLM_CONTRACT.chunkFormat, /'text'/)
})

test('phase38 [2]: diagnoseEnvironment propagates presence-only grading (stream:()=>42 is NOT ready and mode is degraded)', async () => {
  const fakeEnv = await diagnoseEnvironment(
    { ffmpegPath: 'missing-bin', ffprobePath: 'missing-bin' },
    { llm: { stream: () => 42 } },
  )
  const check = fakeEnv.checks.find(c => c.id === 'host-llm-stream')
  assert.equal(check.ok, false)
  assert.equal(check.status, 'stream-present-unverified')
  assert.equal(check.verificationLevel, 'presence-only')
  assert.equal(check.mode, HOST_LLM_CONTRACT.degradedMode)
  assert.equal(fakeEnv.hostLlm.available, false)
  assert.equal(fakeEnv.ready, 0)

  const asyncGenEnv = await diagnoseEnvironment(
    { ffmpegPath: 'missing-bin', ffprobePath: 'missing-bin' },
    { llm: { async *stream() { yield { type: 'text-delta', text: '{}' } } } },
  )
  const okCheck = asyncGenEnv.checks.find(c => c.id === 'host-llm-stream')
  assert.equal(okCheck.ok, true)
  assert.equal(okCheck.status, 'async-generator-present')
  assert.equal(okCheck.verificationLevel, 'async-generator-shape')
  assert.equal(okCheck.mode, HOST_LLM_CONTRACT.liveMode)
  assert.equal(asyncGenEnv.ready, 1)
})

test('phase38 [3]: runPlanner accepts legacy { type: "text", text } chunks and returns status=planned', async () => {
  const legacyCtx = {
    llm: {
      async *stream() {
        yield { type: 'text', text: VALID_PLAN_JSON }
      },
    },
  }
  const info = inspectHostLlm(legacyCtx)
  assert.equal(info.available, true)
  const res = await runPlanner(legacyCtx, { provider: 'legacy', model: 'm1' }, { goal: 'Legacy chunk compat test' })
  assert.equal(res.status, 'planned', `expected planned, got ${res.status}: ${res.reason}`)
  assert.equal(res.plan.title, 'Legacy Text Chunk Plan')
})
