import test from 'node:test'
import assert from 'node:assert/strict'
import { auditRenderSources } from '../lib/render-source-audit.js'
import { GUIDED_CORE_TOOLS, resolvePipelineMode } from '../lib/pipeline-mode.js'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { apply } from '../index.js'
import { selectAtomstudyToolsForMode } from '../modules/atomstudy/src/pipeline-mode.js'

test('guided mode is the safe default and exposes exactly nine core tools', () => {
  assert.equal(resolvePipelineMode({}), 'guided')
  assert.equal(GUIDED_CORE_TOOLS.length, 9)
  assert.equal(new Set(GUIDED_CORE_TOOLS).size, 9)
})
test('render source audit inspects actual HTML and catches black starfield anti-pattern', () => {
  const result = auditRenderSources({ html: '<div style="background:#000">starfield</div>' })
  assert.equal(result.ok, false)
  assert.ok(result.findings.some(x => x.ruleId === 'pure-black-starfield'))
})
test('render source audit does not block a restrained scene', () => {
  const result = auditRenderSources({ html: '<main style="background:#20252d;color:#e8edf2">Editorial scene</main>' })
  assert.equal(result.ok, true)
  assert.equal(result.scannedSources, 1)
})

test('Guided apply physically registers only local GUIDED_CORE_TOOLS; no dynamic bypass tools', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-guided-registration-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const registered = []
  const ctx = { tools: { register(tool) { registered.push(tool) } }, effect(fn) { fn() }, logger: { info() {}, warn() {}, error() {} } }
  const runtime = apply(ctx, { dataRoot: root, pipelineMode: 'guided' })
  const names = registered.map(tool => tool.name)
  assert.equal(names.length, 11) // Merged package: 8 local guided + 1 AtomStudy guided + 2 SVG Motion guided.
  assert.ok(names.every(name => GUIDED_CORE_TOOLS.includes(name) || name === 'svg_motion_profile' || name === 'svg_motion_plan'))
  assert.ok(!names.includes('creative_catalog_search'))
  assert.ok(!names.includes('creative_tool_describe'))
  assert.ok(!names.includes('creative_tool_invoke'))
  assert.equal(runtime.registrationTracker?.getReport?.().surface ?? 'guided', 'guided')
})

test('Guided render executor blocks high-risk source before invoking adapter', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-guided-render-audit-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const outputDir = join(root, 'out')
  const { mkdir, writeFile } = await import('node:fs/promises')
  await mkdir(outputDir, { recursive: true })
  const { createRenderManifest } = await import('../lib/render-manifest.js')
  const { createRenderExecutor } = await import('../lib/render-executor.js')
  const project = { id: 'anti-pattern', html: '<main style="position:fixed;inset:0;background:#000">starfield</main>' }
  const manifest = createRenderManifest({ fps: 10, durationSec: 1, segmentFrames: 10, rendererId: 'audit-test', project })
  let invoked = false
  const adapter = { id: 'audit-test', capabilities: async () => ({ formats: ['test'] }), validate: async () => ({ ok: true }), renderFrame: async () => ({ ok: true }), renderSegment: async (_segment, { outputPath }) => { invoked = true; await writeFile(outputPath, 'bad') } }
  const executor = createRenderExecutor({ adapter, manifest, outputDir, project, pipelineMode: 'guided' })
  const result = await executor.run()
  assert.equal(invoked, false)
  assert.equal(result.ok, false)
  assert.equal(result.errors[0].error.includes('source audit blocked'), true)
})

test('sibling AtomStudy physically exposes only the guided Moodreel tool in Guided mode', () => {
  const tools = ['atomstudy_probe','atomstudy_learn_video','atomstudy_todo','atomstudy_skill_pack','atomstudy_review','atomstudy_tunnel','atomstudy_credential','atomstudy_open','atomstudy_moodreel_distill','atomstudy_moodreel_compare'].map(name => ({ name }))
  assert.deepEqual(selectAtomstudyToolsForMode(tools, 'guided').map(x => x.name), ['atomstudy_moodreel_distill'])
  assert.equal(selectAtomstudyToolsForMode(tools, 'studio').length, 10)
})
