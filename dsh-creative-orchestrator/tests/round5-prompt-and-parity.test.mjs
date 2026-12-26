import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { apply } from '../index.js'

function capturePromptSection(mode, dataRoot) {
  const sections = []
  const tools = []
  const api = apply({
    logger: { info: () => {}, warn: () => {} },
    tools: { register: t => { tools.push(t); return () => {} } },
    systemPrompt: {
      section: s => { sections.push(s); return () => {} },
      context: () => () => {},
    },
  }, { dataRoot, enableWebUI: false, pipelineMode: mode, toolSurface: 'full' })
  const dir = sections.find(s => s.name === 'dsh-creative-orchestrator-director')
  const text = typeof dir?.text === 'function' ? dir.text() : String(dir?.text || '')
  return { api, text, toolNames: new Set(tools.map(t => t.name)) }
}

test('round5: director prompt section accurately reflects guided vs studio pipelineMode', async t => {
  const r1 = await mkdtemp(join(tmpdir(), 'dsh-r5-guided-'))
  const r2 = await mkdtemp(join(tmpdir(), 'dsh-r5-studio-'))
  t.after(() => Promise.all([rm(r1, { recursive: true, force: true }), rm(r2, { recursive: true, force: true })]))

  const guided = capturePromptSection('guided', r1)
  t.after(() => guided.api.dispose())
  const studio = capturePromptSection('studio', r2)
  t.after(() => studio.api.dispose())

  assert.match(guided.text, /当前模式：严格流水线（guided · 默认）/)
  assert.doesNotMatch(guided.text, /当前模式：自由工作站（studio）/)

  assert.match(studio.text, /当前模式：自由工作站（studio）/)
  assert.doesNotMatch(studio.text, /当前模式：严格流水线（guided · 默认）/)

  assert.ok(studio.toolNames.has('creative_video_render_pipeline'), 'extracted tool must remain registered')
})

test('round5: dsh-creative-orchestrator/index.js stays below 120 KB Phase 31 budget', async () => {
  const idxPath = resolve(new URL('../index.js', import.meta.url).pathname)
  const st = await stat(idxPath)
  assert.ok(st.size < 120_000, `Expected index.js < 120000 bytes, got ${st.size}`)
})
