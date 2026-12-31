// Round 17: pre-captured callbacks / activation-integrity race /
// alias collision after registration / stale invocation after unload.
// GPT R17 verdict: three real bypasses + integrity trust-model limit.
// Effect counters, not error strings, are the assertion currency.
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, readdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { apply } from '../index.js'
import { compileToolAccessPolicy, createToolAccessGate } from '../lib/tool-taxonomy.js'
import { createDispatchGate } from '../lib/compact-gateway.js'

const here = dirname(fileURLToPath(import.meta.url))

function fakeCtx(registered) {
  return {
    logger: { info() {}, warn() {}, error() {} },
    tools: { register(tool) { registered.push(tool); return () => {} } },
    systemPrompt: { section: () => () => {}, context: () => () => {} },
  }
}

test('R17 alias collision fails policy compilation, never silent overwrite', () => {
  assert.throws(
    () => compileToolAccessPolicy([{ name: 'creative-foo' }, { name: 'creative_foo' }]),
    /tool-name-collision/)
  assert.throws(
    () => createToolAccessGate([{ name: 'Creative_Foo' }, { name: 'creative_foo' }]),
    /tool-name-collision/)
  assert.throws(
    () => compileToolAccessPolicy([{ name: 'creative_foo' }, { name: 'creative_foo' }]),
    /tool-name-collision/)
})

test('R17 dispatch gate: no blanket creative_* allowance, exact delegation only', () => {
  const gate = createDispatchGate(
    [{ name: 'creative_director_plan' }],
    { delegatedNames: ['creative_atomstudy_core'] })
  assert.equal(gate.check('creative_director_plan').ok, true)
  assert.equal(gate.check('creative_atomstudy_core').ok, true)
  assert.equal(gate.check('creative_atomstudy_core').delegated, true)
  assert.equal(gate.check('creative_evil_unknown').ok, false)
  assert.equal(gate.check('creative_atomstudy_core_evil').ok, false)
  assert.equal(gate.check('other_tool').ok, false)
})

test('R17 api.tools are gated (render precheck) and inert after dispose', async () => {
  const root = mkdtempSync(join(tmpdir(), 'dsh-r17-'))
  const registered = []
  const out = apply(fakeCtx(registered), { dataRoot: root, pipelineMode: 'studio', enableWebUI: false })
  assert.equal(out.registered, true)
  // Pre-captured public reference still passes through render precheck:
  // render tool without project/manifest must be denied, zero execution.
  const render = out.tools.find(x => x.name === 'creative_render_execute')
  const denied = await render.execute({})
  assert.equal(denied.ok, false)
  assert.equal(denied.code, 'legacy-not-allowlisted')
  // Captured host proxy + public tool both go inert after dispose;
  // effect counter = saved workflow files on disk.
  const save = out.tools.find(x => x.name === 'creative_workflow_save')
  const hostSave = registered.find(x => x.name === 'creative_workflow_save')
  const before = await save.execute({ manifest: { id: 'r17-flow', name: 'R17', category: 'video', steps: [{ id: 'review', type: 'manual' }] } })
  assert.equal(before.ok, true)
  out.dispose()
  const stalePublic = await save.execute({ manifest: { id: 'r17-flow-2', name: 'R17b', category: 'video', steps: [{ id: 'review', type: 'manual' }] } })
  assert.equal(stalePublic.ok, false)
  assert.equal(stalePublic.code, 'plugin-disposed')
  const staleHost = await hostSave.execute({ manifest: { id: 'r17-flow-3', name: 'R17c', category: 'video', steps: [{ id: 'review', type: 'manual' }] } })
  assert.equal(staleHost.ok, false)
  assert.equal(staleHost.code, 'plugin-disposed')
  // Registration entry points also refuse after unload.
  assert.throws(() => out.registerRenderer({ id: 'late' }), /plugin disposed/)
  assert.throws(() => out.createWorker({ workerId: 'late' }), /plugin disposed/)
  assert.throws(() => out.registerExternalSecretProvider(() => null), /plugin disposed/)
})

test('R17 integrity recheck binds commit point; trust limit stays named', () => {
  const src = readFileSync(join(here, '..', 'index.js'), 'utf8')
  const recheckAt = src.indexOf('integrity-recheck-failed')
  const registerAt = src.indexOf('for (const item of toolsToRegister)')
  assert.ok(recheckAt > 0 && registerAt > recheckAt, 'recheck must precede registration loop')
  assert.ok(src.includes('does not prove loaded-code identity'))
  assert.ok(!src.includes('tools, config: activeConfig'), 'raw tools must not be exposed on api')
  const doc = readFileSync(join(here, '..', '..', 'SECURITY-BOUNDARY-CLOSURE.md'), 'utf8')
  assert.ok(doc.includes('Round 17'), 'closure doc must record R17')
})
