import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { generatePluginInventory, verifyPluginLoadIntegrity } from '../lib/plugin-integrity.js'
import { createEgressPermit, commitEgressPermit, guardedEgress, revokeEgressPermit } from '../lib/egress-guard.js'
import {
  appendAuditDurable, createAuditChain, recoverAuditChain, verifyAuditChain, withDurableAudit,
} from '../lib/side-effect-boundary.js'
import { createExecutionPermit, commitExecutionPermit } from '../lib/execution-integrity.js'

const tmp = () => mkdtempSync(join(tmpdir(), 'dsh-r12-'))
const publicLookup = async () => [{ address: '93.184.216.34', family: 4 }]

function fakePlugin() {
  const root = tmp()
  mkdirSync(join(root, 'lib', 'sub'), { recursive: true })
  mkdirSync(join(root, 'modules'), { recursive: true })
  writeFileSync(join(root, 'modules', 'fixture-module.js'), 'export const fixtureModule = {}\n')
  writeFileSync(join(root, 'package.json'), JSON.stringify({ version: '3.0.0' }))
  writeFileSync(join(root, 'lib', 'a.js'), 'export const a = 1\n')
  writeFileSync(join(root, 'lib', 'sub', 'b.js'), 'export const b = 2\n')
  const gen = generatePluginInventory({ pluginRoot: root, version: '3.0.0' })
  assert.equal(gen.ok, true)
  writeFileSync(join(root, 'plugin-integrity-inventory.json'), JSON.stringify(gen.inventory))
  return { root, inventory: gen.inventory }
}

test('11.3 plugin integrity: verified, missing inventory/version/tamper/extra/symlink fail closed', () => {
  const { root, inventory } = fakePlugin()
  const ok = verifyPluginLoadIntegrity({ pluginRoot: root })
  assert.equal(ok.status, 'integrity_verified')
  assert.equal(ok.trust, 'local_inventory_only')
  assert.equal(verifyPluginLoadIntegrity({ pluginRoot: root, expectedDigest: inventory.digest }).trust, 'host_pinned_digest')
  assert.equal(verifyPluginLoadIntegrity({ pluginRoot: root, expectedDigest: 'f'.repeat(64) }).code, 'inventory-digest-not-host-pinned')
  assert.equal(verifyPluginLoadIntegrity({ pluginRoot: root, inventoryPath: join(root, 'nope.json') }).code, 'inventory-missing')
  assert.equal(verifyPluginLoadIntegrity({ pluginRoot: root, expectedVersion: '9.9.9' }).code, 'inventory-version-mismatch')
  writeFileSync(join(root, 'lib', 'a.js'), 'export const a = 666\n')
  const tampered = verifyPluginLoadIntegrity({ pluginRoot: root })
  assert.equal(tampered.status, 'integrity_failed')
  assert.deepEqual(tampered.changed, ['lib/a.js'])
  writeFileSync(join(root, 'lib', 'a.js'), 'export const a = 1\n')
  writeFileSync(join(root, 'lib', 'evil.js'), 'x')
  assert.deepEqual(verifyPluginLoadIntegrity({ pluginRoot: root }).extra, ['lib/evil.js'])
})

test('11.3 symlinked lib file refuses; inventory digest tamper refuses', () => {
  const { root } = fakePlugin()
  symlinkSync(join(root, 'lib', 'a.js'), join(root, 'lib', 'link.js'))
  assert.equal(verifyPluginLoadIntegrity({ pluginRoot: root }).status, 'integrity_failed')
  const second = fakePlugin()
  const inv = JSON.parse(readFileSync(join(second.root, 'plugin-integrity-inventory.json'), 'utf8'))
  inv.files[0].sha256 = 'a'.repeat(64)
  writeFileSync(join(second.root, 'plugin-integrity-inventory.json'), JSON.stringify(inv))
  assert.equal(verifyPluginLoadIntegrity({ pluginRoot: second.root }).code, 'inventory-digest')
})

test('11.5 egress permit: single-use, origin/destination/method binding, revocation, expiry', () => {
  const a = createEgressPermit({ authorizationId: 'auth-1', purpose: 'asset-download', url: 'https://example.com/x.png', method: 'GET' }).permit
  assert.equal(commitEgressPermit(a.permitId, { url: 'https://example.com/x.png', method: 'GET' }).ok, true)
  assert.equal(commitEgressPermit(a.permitId, { url: 'https://example.com/x.png' }).code, 'egress-permit-replay')
  const b = createEgressPermit({ authorizationId: 'auth-1', purpose: 'p', url: 'https://example.com/x.png' }).permit
  assert.equal(commitEgressPermit(b.permitId, { url: 'https://evil.example/x.png' }).code, 'egress-permit-origin-mismatch')
  assert.equal(commitEgressPermit(b.permitId, { url: 'https://example.com/other.png' }).code, 'egress-permit-destination-mismatch')
  revokeEgressPermit(b.permitId)
  assert.equal(commitEgressPermit(b.permitId, { url: 'https://example.com/x.png' }).code, 'egress-permit-revoked')
  const c = createEgressPermit({ authorizationId: 'auth-1', purpose: 'p', url: 'https://example.com/x.png', ttlMs: -1 }).permit
  assert.equal(commitEgressPermit(c.permitId, { url: 'https://example.com/x.png' }).code, 'egress-permit-expired')
  assert.equal(createEgressPermit({ purpose: 'p', url: 'https://example.com/' }).ok, false)
})

test('11.5 guardedEgress: redirect re-authorizes per hop, strips credentials cross-origin, downgrade and private redirect refuse', async () => {
  const seen = []
  const chain = createAuditChain()
  const resp = await guardedEgress({
    url: 'https://example.com/start', purpose: 'asset-download', authorizationId: 'auth-1',
    headers: { authorization: 'Bearer secret', 'x-keep': '1' },
    lookupFn: publicLookup, audit: chain,
    testTransport: async ({ url, headers, permit }) => {
      seen.push({ url: url.toString(), headers: { ...headers }, hop: permit.redirectHop })
      if (url.pathname === '/start') return { status: 302, ok: false, headers: { get: k => k === 'location' ? 'https://cdn.example.net/file.png' : null }, body: Buffer.alloc(0) }
      return { status: 200, ok: true, headers: { get: () => null }, body: Buffer.from('ok'), text: async () => 'ok' }
    },
  })
  assert.equal(resp.ok, true)
  assert.equal(resp.hops, 1)
  assert.equal(seen.length, 2)
  assert.equal(seen[1].headers.authorization, undefined)
  assert.equal(seen[1].headers['x-keep'], '1')
  const events = chain.records().map(r => r.event.event)
  assert.equal(events.filter(e => e === 'execution.permit_issued').length, 2)
  assert.equal(events.filter(e => e === 'execution.permit_committed').length, 2)
  assert.equal(verifyAuditChain(chain.records()).ok, true)

  const downgrade = await guardedEgress({
    url: 'https://example.com/start', purpose: 'p', authorizationId: 'auth-1', lookupFn: publicLookup,
    testTransport: async () => ({ status: 302, ok: false, headers: { get: () => 'http://example.com/file' }, body: Buffer.alloc(0) }),
  })
  assert.equal(downgrade.code, 'egress-redirect-downgrade-refused')

  const priv = await guardedEgress({
    url: 'https://example.com/start', purpose: 'p', authorizationId: 'auth-1', lookupFn: publicLookup,
    testTransport: async () => ({ status: 302, ok: false, headers: { get: () => 'https://169.254.169.254/latest' }, body: Buffer.alloc(0) }),
  })
  assert.equal(priv.code, 'egress-ssrf-blocked')

  const loop = await guardedEgress({
    url: 'https://example.com/start', purpose: 'p', authorizationId: 'auth-1', lookupFn: publicLookup, maxRedirects: 2,
    testTransport: async () => ({ status: 302, ok: false, headers: { get: () => 'https://example.com/start' }, body: Buffer.alloc(0) }),
  })
  assert.equal(loop.code, 'egress-redirect-limit')

  const mixedDns = await guardedEgress({
    url: 'https://example.com/start', purpose: 'p', authorizationId: 'auth-1',
    lookupFn: async () => [{ address: '93.184.216.34', family: 4 }, { address: '10.0.0.1', family: 4 }],
    testTransport: async () => { throw new Error('must not connect') },
  })
  assert.equal(mixedDns.code, 'egress-dns-blocked-address')
})

test('11.7 audit: durable intent failure blocks effect; checkpoint truncation/extension recovery', () => {
  const broken = { append() { throw Object.assign(new Error('disk full'), { code: 'ENOSPC' }) } }
  let ran = false
  const blocked = withDurableAudit({ sink: broken, intent: { event: 'execution.permit_commit_intent' }, effect: () => { ran = true } })
  assert.equal(blocked.code, 'AUDIT_UNAVAILABLE')
  assert.equal(ran, false)
  assert.equal(appendAuditDurable(broken, { event: 'x' }).ok, false)

  const dir = tmp()
  const file = join(dir, 'audit.jsonl')
  const checkpointFile = join(dir, 'audit.checkpoint.json')
  const chain = createAuditChain({ file, checkpointFile })
  chain.append({ event: 'execution.permit_issued', permitId: 'p1' })
  chain.append({ event: 'execution.permit_committed', permitId: 'p1' })
  const reopened = createAuditChain({ file, checkpointFile })
  assert.equal(reopened.records().length, 2)
  // Tail truncation below checkpoint fails closed on reopen.
  const lines = readFileSync(file, 'utf8').trim().split('\n')
  writeFileSync(file, `${lines[0]}\n`)
  assert.throws(() => createAuditChain({ file, checkpointFile }), /audit-truncated-below-checkpoint/)
  // Valid extension beyond checkpoint recovers by advancing it.
  writeFileSync(file, `${lines.join('\n')}\n`)
  writeFileSync(checkpointFile, JSON.stringify({ schema: 1, length: 1, head: JSON.parse(lines[0]).hash, updatedAt: 0 }))
  const recovered = createAuditChain({ file, checkpointFile })
  assert.equal(recovered.records().length, 2)
  assert.equal(JSON.parse(readFileSync(checkpointFile, 'utf8')).length, 2)
  assert.equal(recoverAuditChain(recovered.records(), null).action, 'no-checkpoint')
})

test('11.7 permit lifecycle events enter hash chain; audit failure refuses commit without consuming', () => {
  const chain = createAuditChain()
  const created = createExecutionPermit({ authorizationId: 'auth-1', purpose: 'spawn:ffmpeg', artifact: { path: '/bin/ffmpeg', sha256: 'a'.repeat(64) }, audit: chain })
  assert.equal(created.ok, true)
  let ran = false
  const committed = commitExecutionPermit(created.permit.permitId, { effect: () => { ran = true; return 1 }, audit: chain })
  assert.equal(committed.ok, true)
  assert.equal(ran, true)
  const events = chain.records().map(r => r.event.event)
  assert.deepEqual(events, [
    'execution.permit_issued', 'execution.permit_commit_intent',
    'execution.permit_committed', 'execution.operation_completed',
  ])
  assert.equal(verifyAuditChain(chain.records()).ok, true)
  assert.equal(JSON.stringify(chain.records()).includes('/bin/ffmpeg'), false)

  const broken = { append() { throw new Error('ENOSPC') } }
  const p2 = createExecutionPermit({ authorizationId: 'auth-1', purpose: 'spawn:ffmpeg' }).permit
  let ran2 = false
  const refused = commitExecutionPermit(p2.permitId, { effect: () => { ran2 = true }, audit: broken })
  assert.equal(refused.code, 'AUDIT_UNAVAILABLE')
  assert.equal(ran2, false)
  assert.equal(p2.consumed, false)
})

// Egress completeness: every transport call site in lib/ + index.js must
// be classified with a reason and a pinned count; a new unclassified site
// (or count growth in a classified file) fails. Classifications are
// honest: 'guarded' = permit+pin transport, 'pinned-legacy' = own DNS
// pinning pending permit migration, 'injected' = caller-supplied
// transport (test/provider seam), 'loopback' = local CDP/WebUI only,
// 'browser-string' = code shipped to the browser, not Node egress.
const EGRESS_CLASSIFICATION = {
  'lib/asset-fetcher.js': { count: 4, class: 'pinned-legacy', reason: 'own per-hop redirect validation + DNS-pinned transport; permit migration pending' },
  'lib/asset-pipeline.js': { count: 1, class: 'injected', reason: 'delegates to asset-fetcher' },
  'lib/chromium-webgl-renderer.js': { count: 1, class: 'loopback', reason: 'CDP http://127.0.0.1 only' },
  'lib/deepseek-web.js': { count: 1, class: 'guarded', reason: 'default guardedFetchAdapter purpose=deepseek-web; fetchImpl test seam only (Round 13)' },
  'lib/egress-guard.js': { count: 1, class: 'policy', reason: 'guarded transport definition (comment mention)' },
  'lib/external-providers.js': { count: 1, class: 'guarded', reason: 'default guardedFetchAdapter purpose=external-provider; fetchImpl test seam only (Round 13)' },
  'lib/frame-capture-runner.js': { count: 1, class: 'loopback', reason: 'CDP http://127.0.0.1 only' },
  'lib/asset-generation-pipeline.js': { count: 1, class: 'guarded', reason: 'default guardedFetchAdapter purpose=asset-generation-pipeline; fetchImpl test seam only (Batch 15)' },
  'lib/full-3d-workflow.js': { count: 1, class: 'injected', reason: 'delegates to asset-fetcher' },
  'lib/github-updater.js': { count: 4, class: 'guarded', reason: 'default guardedFetchAdapter purpose=github-updater, per-hop manual re-entry; fetchImpl test seam only (Round 13)' },
  'lib/im-notifier.js': { count: 1, class: 'guarded', reason: 'default guardedEgress; fetchFn is test adapter' },
  'lib/motion-libs.js': { count: 3, class: 'guarded', reason: 'default guardedFetchAdapter purpose=motion-libs; fetchFn test seam only (Round 13)' },
  'lib/multi-ai-webchannel.js': { count: 3, class: 'loopback', reason: 'CDP /json/list via loopback guarded adapter + CDP WebSocket (Round 13)' },
  'lib/tools-panel.js': { count: 2, class: 'browser-string', reason: 'dashboard browser JS, same-origin API only' },
  'lib/tsov-bridge.js': { count: 1, class: 'loopback', reason: 'loopback health probe via guarded adapter (Round 13)' },
  'lib/webui-server.js': { count: 1, class: 'browser-string', reason: 'dashboard client JS fetch to own API' },
  'index.js': { count: 2, class: 'guarded', reason: 'creative_asset_acquire Gemini & stock download via guardedFetchAdapter purpose=creative-asset-acquire (Batch 16)' },
}
test('11.5 egress completeness: no unclassified transport call sites', () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..')
  const re = /(?<![\w.])(fetch|fetchFn|fetchImpl)\s*\(|globalThis\.fetch|https?\.request\s*\(|https?\.get\s*\(|net\.connect\s*\(|tls\.connect\s*\(|new WebSocket\s*\(/g
  const found = {}
  const scan = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      const p = join(dir, name)
      if (statSync(p).isDirectory()) { scan(p); continue }
      if (!p.endsWith('.js')) continue
      const m = readFileSync(p, 'utf8').match(re)
      if (m) found[relative(root, p).split('\\').join('/')] = m.length
    }
  }
  scan(join(root, 'lib'))
  const indexCount = (readFileSync(join(root, 'index.js'), 'utf8').match(re) || []).length
  if (indexCount) found['index.js'] = indexCount
  for (const [file, count] of Object.entries(found)) {
    assert.ok(EGRESS_CLASSIFICATION[file], `unclassified egress site file: ${file} (${count})`)
    assert.equal(count, EGRESS_CLASSIFICATION[file].count,
      `${file} egress site count changed ${EGRESS_CLASSIFICATION[file].count} -> ${count}; classify the new site`)
  }
})

test('Batch 15 regression: asset-generation-pipeline routes default stock fetch through guardedFetchAdapter', () => {
  const src = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'lib', 'asset-generation-pipeline.js'), 'utf8')
  assert.match(src, /import\s+\{\s*guardedFetchAdapter\s*\}\s+from\s+['"]\.\/egress-guard\.js['"]/)
  assert.match(src, /guardedFetchAdapter\(\s*\{[\s\S]*?purpose:\s*['"]asset-generation-pipeline['"]/)
  assert.equal(/fetchImpl\s*=\s*fetch\b/.test(src), false)
  assert.equal(/deps\.fetchImpl\s*\|\|\s*fetch\b/.test(src), false)
})
