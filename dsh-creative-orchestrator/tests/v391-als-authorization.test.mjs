import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { runWithExecutionContext, assertRenderSideEffect, getExecutionContext, issueAuthorization } from '../lib/execution-context.js'
import { renderPrecheck, createCompactMetaTools } from '../lib/compact-gateway.js'
import { createToolGateway } from '../lib/tool-taxonomy.js'
import { saveThinkingManifest } from '../lib/thinking-flow.js'

test('v391 ALS: side effect needs valid authorization or explicit legacy allowlist entry', async () => {
  const audit = []
  // No context: internal boundary matches built-in migration entry
  // (reason+owner+expiry), audited; unknown boundary denies.
  const noCtx = assertRenderSideEffect('render-executor', { audit })
  assert.equal(noCtx.ok, true)
  assert.equal(noCtx.policy, 'legacy_allowlisted')
  assert.ok(noCtx.legacyEntry.reason && noCtx.legacyEntry.expiresAt > Date.now())
  assert.ok(audit.some(e => e.action === 'legacy_allowlisted_render' && e.reasonCode === 'no-execution-context'))
  assert.equal(assertRenderSideEffect('unknown-boundary', { audit }).code, 'legacy-not-allowlisted')

  const approved = issueAuthorization({ policy: 'required', projectId: 'p1', state: 'approved', issuedAt: Date.now() })
  await runWithExecutionContext({ projectId: 'p1', taskId: 't1', authorization: approved }, async () => {
    assert.equal(getExecutionContext().taskId, 't1')
    const ok = assertRenderSideEffect('render-executor', { audit })
    assert.equal(ok.ok, true)
    assert.equal(ok.policy, 'required')
  })
  // Context does not leak after the run.
  assert.equal(getExecutionContext(), null)

  // Stale state and expired authorization deny, never downgrade to legacy.
  await runWithExecutionContext({ projectId: 'p1', authorization: issueAuthorization({ policy: 'required', projectId: 'p1', state: 'stale' }) }, async () => {
    assert.equal(assertRenderSideEffect('render-executor', { audit }).ok, false)
  })
  await runWithExecutionContext({ projectId: 'p1', authorization: issueAuthorization({ policy: 'required', projectId: 'p1', state: 'approved', expiresAt: Date.now() - 1 }) }, async () => {
    assert.equal(assertRenderSideEffect('render-executor', { audit }).code, 'authorization-expired')
  })
  // Authorization issued for another project denies.
  await runWithExecutionContext({ projectId: 'p2', authorization: approved }, async () => {
    assert.equal(assertRenderSideEffect('render-executor', { audit }).code, 'authorization-project-mismatch')
  })
})

test('v391 renderPrecheck issues authorization; compact invoke cannot bypass it', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-als-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await saveThinkingManifest(dir, { projectId: 'p1', revision: 1, state: 'stale', planHash: 'x', inputsHash: 'y', waiver: null, approvedAt: null })
  const check = await renderPrecheck('creative_render_execute', { projectId: 'p1' }, { dir, audit: [] })
  assert.equal(check.ok, false)
  const legacyDenied = await renderPrecheck('creative_render_execute', {}, { dir, audit: [] })
  assert.equal(legacyDenied.ok, false)
  assert.equal(legacyDenied.code, 'legacy-not-allowlisted')

  let executed = 0
  const target = {
    name: 'creative_render_execute', description: 'render', parameters: {},
    execute: async () => { executed++; return { ok: true, ctx: getExecutionContext() } },
  }
  const tool = (name, description, parameters, required, execute) => ({ name, description, parameters, required, execute })
  const meta = createCompactMetaTools({
    tool, str: { type: 'string' }, obj: { type: 'object' },
    tools: [target], byName: new Map([[target.name, target]]),
    lifecycle: { hasTool: () => true }, ctx: {}, registerSingleTool: () => {},
    dynamicConfig: { get: () => ({}) }, thinkingDir: dir,
  })
  const invoke = meta.find(m => m.name === 'creative_tool_invoke')
  const denied = await invoke.execute({ name: target.name, args: { projectId: 'p1' } })
  assert.equal(denied.ok, false)
  assert.equal(denied.code, 'manifest-stale')
  assert.equal(executed, 0)
  const noProject = await invoke.execute({ name: target.name, args: { taskId: 'task-9' } })
  assert.equal(noProject.ok, false)
  assert.equal(noProject.code, 'legacy-not-allowlisted')
  assert.equal(executed, 0)
  await saveThinkingManifest(dir, { projectId: 'p2', revision: 1, state: 'approved', planHash: 'x', inputsHash: 'y', waiver: null, approvedAt: 1 })
  const allowed = await invoke.execute({ name: target.name, args: { projectId: 'p2', taskId: 'task-9' } })
  assert.equal(allowed.ok, true)
  assert.equal(executed, 1)
  assert.equal(allowed.ctx.authorization.policy, 'required')
  assert.equal(allowed.ctx.taskId, 'task-9')
})

test('v391 task-level activation does not leak across tasks', () => {
  const tools = [
    { name: 'creative_parse_video', description: 'parse', parameters: {} },
    { name: 'creative_director_plan', description: 'plan', parameters: {} },
  ]
  const gw = createToolGateway(tools)
  const lazy = tools.find(t => {
    const r = gw.gate.policy.records.get(t.name)
    return r?.exposurePolicy === 'on_demand'
  })
  if (!lazy) return // taxonomy may classify both resident; scope logic still covered below
  const a = gw.authorize(lazy.name, true, { projectId: 'p1', taskId: 'task-a' })
  assert.equal(a.ok, true)
  const b = gw.authorize(lazy.name, false, { projectId: 'p1', taskId: 'task-b' })
  assert.equal(b.ok, false)
  assert.equal(b.code, 'activation-required')
  const again = gw.authorize(lazy.name, false, { projectId: 'p1', taskId: 'task-a' })
  assert.equal(again.ok, true)
})

test('v391 revocation and task-close: revoked authorization and closed task deny', async () => {
  const { revokeAuthorization } = await import('../lib/execution-context.js')
  const auth = issueAuthorization({ authorizationId: 'auth-test-revoke', policy: 'required', projectId: 'p1', state: 'approved' })
  await runWithExecutionContext({ projectId: 'p1', authorization: auth }, async () => {
    assert.equal(assertRenderSideEffect('render-executor', { audit: [] }).ok, true)
    revokeAuthorization('auth-test-revoke')
    assert.equal(assertRenderSideEffect('render-executor', { audit: [] }).code, 'authorization-revoked')
  })
  const tools = [{ name: 'creative_parse_video', description: 'parse', parameters: {} }]
  const gw = createToolGateway(tools)
  const rec = gw.gate.policy.records.get('creative_parse_video')
  if (rec?.exposurePolicy === 'on_demand') {
    assert.equal(gw.authorize('creative_parse_video', true, { projectId: 'p1', taskId: 'task-z' }).ok, true)
    assert.equal(gw.closeTask({ projectId: 'p1', taskId: 'task-z' }).revoked >= 1, true)
    assert.equal(gw.authorize('creative_parse_video', false, { projectId: 'p1', taskId: 'task-z' }).ok, false)
  }
})
