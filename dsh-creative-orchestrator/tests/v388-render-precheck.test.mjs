import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { renderPrecheck, RENDER_TOOLS, RENDER_EXEMPT } from '../lib/compact-gateway.js'
import { saveThinkingManifest } from '../lib/thinking-flow.js'

test('v388 render precheck: legacy denied without allowlist, deny stale/missing, allow approved', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-render-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const audit = []
  assert.equal((await renderPrecheck('creative_director_plan', {}, { dir, audit })).policy, 'not_applicable')
  const noProject = await renderPrecheck('creative_render_execute', {}, { dir, audit })
  assert.equal(noProject.ok, false)
  assert.equal(noProject.code, 'legacy-not-allowlisted')
  const entry = { toolName: 'creative_render_execute', reason: 'migration test entry', owner: 'test', expiresAt: Date.now() + 60000 }
  assert.equal((await renderPrecheck('creative_render_execute', {}, { dir, audit, legacyEntries: [entry] })).policy, 'legacy_allowlisted')
  const missing = await renderPrecheck('creative_render_execute', { projectId: 'p1' }, { dir, audit, legacyEntries: [entry] })
  assert.equal(missing.ok, false)
  assert.equal(missing.code, 'manifest-missing')
  await saveThinkingManifest(dir, { projectId: 'p1', revision: 1, state: 'stale', planHash: 'x', inputsHash: 'y', waiver: null, approvedAt: null })
  const denied = await renderPrecheck('creative_render_execute', { projectId: 'p1' }, { dir, audit })
  assert.equal(denied.ok, false)
  assert.equal(denied.code, 'manifest-stale')
  await saveThinkingManifest(dir, { projectId: 'p1', revision: 2, state: 'approved', planHash: 'x', inputsHash: 'y', waiver: null, approvedAt: 1 }, 1)
  assert.equal((await renderPrecheck('creative_render_execute', { projectId: 'p1' }, { dir, audit })).ok, true)
  assert.ok(audit.some(e => e.action === 'legacy_allowlisted_render'))
  assert.ok(audit.some(e => e.action === 'render_denied'))
})
test('v388 render registry: exempt audit/plan tools are not render-gated', () => {
  for (const name of RENDER_EXEMPT) assert.equal(RENDER_TOOLS.has(name), false)
  assert.ok(RENDER_TOOLS.has('creative_video_timeline_render'))
})
