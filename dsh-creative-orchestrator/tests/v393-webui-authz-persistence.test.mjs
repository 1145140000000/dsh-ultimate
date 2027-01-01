import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm, readFile, writeFile, unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { WEBUI_ROUTE_POLICY, WEBUI_ROUTE_CAPABILITIES, RENDER_CAPABLE_ROUTES, classifyWebuiRoute, authorizeWebuiRoute } from '../lib/webui-route-policy.js'
import { createAuthorizationStore, validateLegacyEntry, matchLegacyAllowlist, BOOT_ID } from '../lib/authorization-store.js'
import { renderPrecheck, resumeAuthorization } from '../lib/compact-gateway.js'
import { assertRenderSideEffect, runWithExecutionContext, getExecutionContext } from '../lib/execution-context.js'
import { saveThinkingManifest } from '../lib/thinking-flow.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

test('v393 webui route coverage: every route literal classified, capabilities pinned', async () => {
  const src = await readFile(join(root, 'lib/webui-server.js'), 'utf8')
  const routes = new Set()
  for (const m of src.matchAll(/path === '([^']+)'|path\.startsWith\('([^']+)'\)/g)) routes.add(m[1] || m[2])
  assert.ok(routes.size >= 50)
  for (const route of routes) {
    assert.ok(classifyWebuiRoute(route), `unclassified webui route: ${route}`)
  }
  for (const [route, cls] of Object.entries(WEBUI_ROUTE_POLICY)) {
    if (cls !== 'read-only') assert.ok(WEBUI_ROUTE_CAPABILITIES[route]?.length, `no capability for ${route} (${cls})`)
  }
  // Render-capable routes cross the authorization gate in source, and
  // produce-reel keeps render forced off over HTTP.
  for (const route of RENDER_CAPABLE_ROUTES) assert.ok(src.includes('authorizeWebuiRoute'), route)
  assert.match(src, /dryRun: true,\s*\n\s*render: false/)
  assert.equal(classifyWebuiRoute('/api/studio/skills'), 'read-only')
  assert.equal(classifyWebuiRoute('/api/studio/produce-reel'), 'render-dry-run')
  assert.equal(classifyWebuiRoute('/api/studio/segment-rerender'), 'preview-only')
  assert.equal(classifyWebuiRoute('/nope'), null)
})

test('v393 webui gate: preview runs in ALS with audit; unclassified denies', async () => {
  const audit = []
  const gate = await authorizeWebuiRoute('/api/studio/segment-rerender', { audit }, async () => {
    assert.equal(getExecutionContext().toolName, '/api/studio/segment-rerender')
    return 'html'
  })
  assert.equal(gate.ok, true)
  assert.equal(gate.policy, 'legacy_allowlisted')
  assert.equal(gate.result, 'html')
  assert.ok(audit.some(e => e.action === 'legacy_allowlisted_render' && e.legacyReason))
  const bad = await authorizeWebuiRoute('/api/studio/unknown', { audit }, async () => 'x')
  assert.equal(bad.ok, false)
  assert.equal(bad.code, 'webui-route-unclassified')
})

test('v393 persisted authorization: revoke/completed survive restart, corrupt fails closed', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-authz-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const s1 = createAuthorizationStore({ dir })
  assert.equal((await s1.ready()).ok, true)
  await Promise.all([s1.revoke('auth-a', 'test'), s1.revoke('auth-b', 'test'), s1.complete('auth-c')])
  await s1.addLegacyEntry({ toolName: 'creative_render_execute', reason: 'migration window', owner: 'human', expiresAt: Date.now() + 60000 })
  // Simulated restart: fresh store instance over same dir.
  const s2 = createAuthorizationStore({ dir })
  assert.equal(await s2.isRevoked('auth-a'), true)
  assert.equal(await s2.isRevoked('auth-b'), true)
  assert.equal(await s2.isCompleted('auth-c'), true)
  assert.equal((await s2.legacyEntries()).length, 1)
  const snap = await s2.snapshot()
  assert.ok(snap.generation >= 1 && snap.instanceEpoch)
  // Corrupt state: fail closed.
  await writeFile(join(dir, 'authorization-state.json'), '{broken')
  const s3 = createAuthorizationStore({ dir })
  assert.equal((await s3.ready()).ok, false)
  assert.equal(await s3.isRevoked('anything'), true)
  const denied = await renderPrecheck('creative_render_execute', {}, { dir, audit: [], store: s3 })
  assert.equal(denied.ok, false)
  assert.equal(denied.code, 'authorization-state-corrupt')
  // Missing store after initialization: also fail closed.
  await unlink(join(dir, 'authorization-state.json'))
  const s4 = createAuthorizationStore({ dir })
  assert.equal((await s4.ready()).ok, false)
})

test('v393 resume: boot mismatch revalidates and reissues; revoked/completed/missing/hash deny', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-resume-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await saveThinkingManifest(dir, { projectId: 'p1', revision: 1, state: 'approved', planHash: 'x', inputsHash: 'hash-1', waiver: null, approvedAt: 1 })
  const check = await renderPrecheck('creative_render_execute', { projectId: 'p1' }, { dir, audit: [] })
  assert.equal(check.ok, true)
  assert.equal(check.authorization.bootId, BOOT_ID)
  // Old-boot authorization cannot be used directly at the boundary.
  const oldBoot = { ...check.authorization, bootId: 'boot-previous' }
  await runWithExecutionContext({ projectId: 'p1', authorization: oldBoot }, async () => {
    assert.equal(assertRenderSideEffect('render-executor', { audit: [] }).code, 'authorization-unbranded') // R14: spread copy is a forgery; resume re-brands after revalidation
  })
  // Resume revalidates manifest+hash and reissues under current boot.
  const resumed = await resumeAuthorization(oldBoot, { dir, inputsHash: 'hash-1', audit: [] })
  assert.equal(resumed.ok, true)
  assert.notEqual(resumed.authorization.authorizationId, oldBoot.authorizationId)
  assert.equal(resumed.authorization.bootId, BOOT_ID)
  assert.equal((await resumeAuthorization(oldBoot, { dir, inputsHash: 'hash-2' })).code, 'inputs-hash-mismatch')
  assert.equal((await resumeAuthorization({ ...oldBoot, projectId: 'gone' }, { dir })).code, 'manifest-missing')
  const store = createAuthorizationStore({ dir })
  await store.revoke(check.authorization.authorizationId, 'test')
  assert.equal((await resumeAuthorization(check.authorization, { dir, store })).code, 'authorization-revoked')
  await store.complete(resumed.authorization.authorizationId)
  assert.equal((await resumeAuthorization(resumed.authorization, { dir, store })).code, 'authorization-completed-replay')
})

test('v393 legacy allowlist: entry validation, expiry, scoping, no wildcard bypass', () => {
  const now = Date.now()
  assert.equal(validateLegacyEntry({ toolName: 'x', owner: 'h', expiresAt: now + 1000 }).ok, false) // no reason
  assert.equal(validateLegacyEntry({ toolName: 'x', reason: 'long enough reason', owner: 'h', expiresAt: now - 1 }).code, 'legacy-entry-expired')
  const entries = [{ toolName: 'creative_render_execute', projectId: 'p1', reason: 'migration window', owner: 'human', expiresAt: now + 60000 }]
  assert.ok(matchLegacyAllowlist(entries, { toolName: 'creative_render_execute', projectId: 'p1' }, now))
  assert.equal(matchLegacyAllowlist(entries, { toolName: 'creative_render_execute', projectId: 'p2' }, now), null)
  assert.equal(matchLegacyAllowlist(entries, { toolName: 'other_tool', projectId: 'p1' }, now), null)
  assert.equal(matchLegacyAllowlist(entries, { toolName: 'creative_render_execute', projectId: 'p1' }, now + 120000), null)
})
