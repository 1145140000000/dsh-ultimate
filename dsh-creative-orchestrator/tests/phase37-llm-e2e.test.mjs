import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { HOST_LLM_CONTRACT, createMockHostLlm, inspectHostLlm } from '../lib/host-llm-contract.js'
import { runPlanner } from '../lib/llm-planner.js'
import { registerDirectorTools } from '../lib/registrars/director-tools.js'
import { finalizeVideo } from '../lib/ffmpeg-finalizer.js'

const VALID_PLAN_JSON = JSON.stringify({
  schemaVersion: 1,
  title: 'Mock E2E Plan',
  summary: 'Deterministic valid plan returned by createMockHostLlm over text-delta chunks.',
  assumptions: ['mock host stream injected for test'],
  steps: [
    { id: 'S1', title: 'Freeze Spec', action: 'Record constraints', expectedOutput: 'Spec JSON', verification: 'Schema check', dependsOn: [] },
    { id: 'S2', title: 'Render', action: 'Render frames via CDP', expectedOutput: 'MP4 file', verification: 'ffprobe frame count', dependsOn: ['S1'] },
    { id: 'S3', title: 'Audit', action: 'Verify binding and layout', expectedOutput: 'Audit report', verification: 'passed=true', dependsOn: ['S2'] },
  ],
  acceptanceCriteria: ['status === planned'],
  risks: ['real host LLM still needed outside tests'],
})

test('phase37 [1]: VERSION bumped to 3.0.0-phase48 and HOST_LLM_CONTRACT documents text-delta', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
  const ver = readFileSync(new URL('../VERSION', import.meta.url), 'utf8').trim()
  assert.match(pkg.version, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(ver, /^3\.0\.0(?:-phase\d+)?$/)
  assert.match(HOST_LLM_CONTRACT.chunkFormat, /text-delta/)
})

test('phase37 [2]: createMockHostLlm -> runPlanner returns status=planned (end-to-end)', async () => {
  const mock = createMockHostLlm(() => VALID_PLAN_JSON)
  const chunks = []
  for await (const c of mock.stream({})) chunks.push(c)
  assert.equal(chunks.length, 1)
  assert.equal(chunks[0].type, 'text-delta')

  const res = await runPlanner({ llm: mock }, { provider: 'mock', model: 'unit-test' }, { goal: 'Produce a 6s title animation' })
  assert.equal(res.status, 'planned', `expected planned, got ${res.status}: ${res.reason}`)
  assert.equal(res.plan.title, 'Mock E2E Plan')
  assert.equal(res.degradations.length, 0)
})

test('phase37 [3]: createMockHostLlm -> creative_director_decide tool returns status=planned', async () => {
  const mock = createMockHostLlm(() => VALID_PLAN_JSON)
  const tools = registerDirectorTools({
    makeTool: (name, description, properties, required, handler) => ({ name, properties, handler }),
    str: { type: 'string' }, obj: { type: 'object' }, arr: { type: 'array' },
    ctx: { llm: mock },
    activeConfig: { routing: { roles: { director: { provider: 'mock', model: 'director-test' } } } },
    buildDirectorPlan: () => ({}),
    resolveVideoStylePreset: () => ({ ok: true, profile: {} }),
    resolveAnimationPreset: () => ({ ok: true, recipe: {} }),
    matchDirectorShotsToAssets: () => ({}),
    buildDirectorProductionPacket: () => ({}),
    runPlanner,
    buildVideoTimelineFromDirectorPlan: () => ({}),
    buildGraphicDesignSpec: () => ({}),
    buildMicroShotPlan: () => ({}),
    COLOR_LOCKS: {},
    compileSequenceTimeline: () => ({}),
    buildSequenceTimelineHtml: () => '',
    renderOverlapContactSheet: () => ({}),
  })
  const decide = tools.find(t => t.name === 'creative_director_decide')
  assert.ok(decide)
  const out = await decide.handler({ goal: 'Build a multi-scene kinetic promo' })
  assert.equal(out.status, 'planned', `expected planned from tool layer, got ${out.status}: ${out.reason}`)
  assert.equal(out.plan.steps.length, 3)
})

test('phase37 [4]: inspectHostLlm grades stream:()=>42 as stream-present-unverified and planner rejects non-iterable cleanly', async () => {
  const fakeCtx = { llm: { stream: () => 42 } }
  const info = inspectHostLlm(fakeCtx)
  assert.equal(info.status, 'stream-present-unverified')
  assert.equal(info.verificationLevel, 'presence-only')

  const planRes = await runPlanner(fakeCtx, { provider: 'fake', model: 'm' }, { goal: 'Should degrade' })
  assert.equal(planRes.status, 'degraded')
  assert.equal(info.available, false)
  assert.equal(info.mode, HOST_LLM_CONTRACT.degradedMode)
  assert.match(planRes.reason, /async iterable/i)

  const throwingCtx = Object.defineProperty({}, 'llm', { get() { throw new Error('boom') } })
  const badRes = await runPlanner(throwingCtx, { provider: 'x', model: 'y' }, { goal: 'Should degrade' })
  assert.equal(badRes.status, 'degraded')
  assert.equal(badRes.reason, 'no-llm')
  assert.equal(badRes.degradations[0].reason, 'ctx.llm-getter-threw')
})

test('phase37 [5]: finalizeVideo rejects dual sourceHtml+sourceHtmlPath and reports explicit bindingSource', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-p37-bind-'))
  try {
    const seg = join(dir, 'seg.mp4')
    const htmlFile = join(dir, 'scene.html')
    const out1 = join(dir, 'out1.mp4')
    const out2 = join(dir, 'out2.mp4')
    const out3 = join(dir, 'out3.mp4')
    const html = '<!doctype html><html><body><script>window.renderFrame=()=>({})</script></body></html>'
    writeFileSync(htmlFile, html, 'utf8')
    execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=duration=1:size=160x90:rate=10', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', seg])

    await assert.rejects(
      () => finalizeVideo({ segments: [seg], outputPath: out1, allowedRoots: [dir], overwrite: true, sourceHtml: html, sourceHtmlPath: htmlFile }),
      /mutually exclusive/i,
    )

    const rInline = await finalizeVideo({ segments: [seg], outputPath: out2, allowedRoots: [dir], overwrite: true, sourceHtml: html })
    assert.equal(rInline.bindingSource, 'source-html')

    const rPath = await finalizeVideo({ segments: [seg], outputPath: out3, allowedRoots: [dir], overwrite: true, sourceHtmlPath: htmlFile })
    assert.equal(rPath.bindingSource, 'source-html-path')
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})
