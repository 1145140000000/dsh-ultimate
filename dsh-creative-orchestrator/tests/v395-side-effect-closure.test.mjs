import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, readdir, symlink, writeFile } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  assertFsWrite, assertFsRename, assertFsCopy,
  assertArchiveEntry, validateArchiveEntries, resolvePinnedEgress,
  createAuditChain, verifyAuditChain, readAuditChainFile,
} from '../lib/side-effect-boundary.js'
import { runProcess } from '../lib/process-supervisor.js'
import { createAuthorizationStore } from '../lib/authorization-store.js'

// Egress inventory: every lib module with an outbound-connection site must
// be classified; a new site fails until audited (round 9 dependency egress).
const EGRESS_CLASSIFICATION = {
  'asset-fetcher.js': 'pinned: validateAndPinPublicUrl + pinned lookup, redirect revalidation',
  'chromium-webgl-renderer.js': 'loopback-only: CDP on 127.0.0.1',
  'frame-capture-runner.js': 'loopback-only: CDP refuses non-loopback WS URL',
  'github-updater.js': 'checked-redirects: https + host allowlist + integrity fail-closed',
  'im-notifier.js': 'pinned: resolvePinnedEgress default transport, no redirect follow',
  'multi-ai-webchannel.js': 'loopback-only: local CDP webchannel',
  'side-effect-boundary.js': 'policy: assertEgress/resolvePinnedEgress definitions',
  'egress-guard.js': 'guarded: egress permit + DNS pin + fresh no-pool Agent transport definition (round 12)',
  'plugin-integrity.js': 'none: inventory verification only, no network',
  'tools-panel.js': 'panel-probe: user-configured tool endpoints, SSRF review pending',
  'webui-server.js': 'loopback-proxy: studio upstream on local interface',
  'index.js': 'loopback-proxy: studio theme/diagnostics upstream fetch',
  'registrars/post-and-pipeline-tools.js': 'user-worker: HMAC-signed AE worker dispatch to configured URL',
  'asset-generation-pipeline.js': 'delegates: delegates asset downloads through deps.download; other direct fetchImpl calls target fixed Google Generative Language, OpenAI Images, Openverse, and Wikimedia endpoints',
  'asset-pipeline.js': 'delegates: fetchFn is asset-fetcher pinned path',
  'full-3d-workflow.js': 'delegates: fetchFn is asset-fetcher pinned path',
  'config-guide.js': 'probe: user-configured source URL connectivity HEAD/GET',
  'deepseek-web.js': 'provider-api: fixed DeepSeek API base URL',
  'external-providers.js': 'provider-api: configured provider endpoints, redirect error',
  'motion-libs.js': 'cdn-assets: pinned motion library spec URLs',
  'tsov-bridge.js': 'probe: origin GET manual redirect',
}
const EGRESS_PATTERN = /\b(fetch|fetchFn|fetchImpl)\s*\(|\bmod\.request\s*\(|https?\.request|https?\.get\s*\(|new WebSocket|net\.connect|dgram\.createSocket|createConnection/

test('v395 egress inventory: every outbound site is classified', async () => {
  const rootDir = join(dirname(fileURLToPath(import.meta.url)), '..')
  const walk = async dir => {
    const out = []
    for (const entry of await readdir(dir, { withFileTypes: true })) {
      if (entry.isDirectory()) out.push(...await walk(join(dir, entry.name)))
      else if (entry.name.endsWith('.js')) out.push(join(dir, entry.name))
    }
    return out
  }
  const files = [...await walk(join(rootDir, 'lib')), join(rootDir, 'index.js')]
  const unclassified = []
  for (const file of files) {
    const rel = file.slice(rootDir.length + 1).replace(/^lib\//, '')
    const src = await readFile(file, 'utf8')
    if (EGRESS_PATTERN.test(src) && !EGRESS_CLASSIFICATION[rel]) unclassified.push(rel)
  }
  assert.deepEqual(unclassified, [], `unclassified egress sites: ${unclassified.join(', ')}`)
})

test('v395 fs write/rename/copy containment', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-r9-'))
  const outside = await mkdtemp(join(tmpdir(), 'dsh-r9-out-'))
  await mkdir(join(root, 'sub'))
  await writeFile(join(root, 'sub', 'a.txt'), 'x')
  await symlink(outside, join(root, 'link'))
  assert.equal(assertFsWrite({ root, target: join(root, 'sub', 'b.txt') }).ok, true)
  assert.equal(assertFsWrite({ root, target: join(root, 'new', 'deep', 'c.txt') }).ok, true, 'not-yet-existing parents inside root allowed')
  assert.equal(assertFsWrite({ root, target: root }).ok, false, 'root itself refused')
  assert.equal(assertFsWrite({ root, target: join(outside, 'evil.txt') }).ok, false)
  assert.equal(assertFsWrite({ root, target: join(root, '..', 'escape.txt') }).ok, false)
  assert.equal(assertFsWrite({ root, target: join(root, 'link', 'evil.txt') }).ok, false, 'symlink component refused')
  assert.equal(assertFsRename({ root, from: join(root, 'sub', 'a.txt'), to: join(root, 'sub', 'b.txt') }).ok, true)
  assert.equal(assertFsRename({ root, from: join(root, 'sub', 'a.txt'), to: join(outside, 'b.txt') }).ok, false)
  assert.equal(assertFsCopy({ root, from: join(outside, 'a.txt'), to: join(root, 'b.txt') }).ok, false, 'copy source outside refused')
})

test('v395 archive entry safety (zip-slip gate)', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-r9-zip-'))
  assert.equal(assertArchiveEntry({ root, entryName: 'a/b.txt' }).ok, true)
  assert.equal(assertArchiveEntry({ root, entryName: '../evil.txt' }).code, 'archive-entry-traversal')
  assert.equal(assertArchiveEntry({ root, entryName: 'a/../../evil.txt' }).ok, false)
  assert.equal(assertArchiveEntry({ root, entryName: '/etc/passwd' }).code, 'archive-entry-absolute')
  assert.equal(assertArchiveEntry({ root, entryName: 'C:\\evil.txt' }).ok, false)
  assert.equal(assertArchiveEntry({ root, entryName: '..\\evil.txt' }).ok, false, 'backslash traversal refused')
  assert.equal(assertArchiveEntry({ root, entryName: 'link', entryType: 'symlink' }).code, 'archive-link-entry-refused')
  assert.equal(validateArchiveEntries({ root, entries: [{ name: 'a.txt', size: 10 }] }).ok, true)
  assert.equal(validateArchiveEntries({ root, entries: [{ name: 'a.txt', size: 10 }], maxTotalBytes: 5 }).code, 'archive-too-large')
  assert.equal(validateArchiveEntries({ root, entries: [{ name: 'a.txt' }, { name: 'b.txt' }], maxEntries: 1 }).code, 'archive-too-many-entries')
})

test('v395 DNS pinning rejects mixed/blocked answers, pins validated IP', async () => {
  const mixed = await resolvePinnedEgress({
    url: 'https://hooks.example.com/x',
    lookupFn: async () => [{ address: '93.184.216.34', family: 4 }, { address: '127.0.0.1', family: 4 }],
  })
  assert.equal(mixed.ok, false)
  assert.equal(mixed.code, 'egress-dns-blocked-address')
  const rebinding = await resolvePinnedEgress({
    url: 'https://hooks.example.com/x',
    lookupFn: async () => [{ address: '169.254.169.254', family: 4 }],
  })
  assert.equal(rebinding.ok, false)
  const good = await resolvePinnedEgress({
    url: 'https://hooks.example.com/x',
    lookupFn: async () => [{ address: '93.184.216.34', family: 4 }],
  })
  assert.equal(good.ok, true)
  assert.equal(good.pinned.address, '93.184.216.34')
  const viaLookup = await new Promise((resolveP, rejectP) => good.lookup('anything', {}, (err, addr, fam) => err ? rejectP(err) : resolveP([addr, fam])))
  assert.deepEqual(viaLookup, ['93.184.216.34', 4], 'pinned lookup ignores re-resolution')
  const empty = await resolvePinnedEgress({ url: 'https://hooks.example.com/x', lookupFn: async () => [] })
  assert.equal(empty.code, 'egress-dns-empty')
})

test('v395 revocation at commit point refuses spawn', async () => {
  let revoked = false
  await assert.rejects(
    runProcess(process.execPath, ['-e', 'process.exit(0)'], {
      commitCheck: () => { revoked = true; return { ok: false, code: 'authorization-revoked' } },
    }),
    err => err.code === 'authorization-revoked' && err.terminationConfirmed === true,
  )
  assert.equal(revoked, true)
})

test('v395 process-group kill terminates descendants on timeout', { skip: process.platform === 'win32' }, async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-r9-proc-'))
  const marker = join(dir, 'grandchild-alive.txt')
  // Child spawns a grandchild that would write the marker after 1.5s;
  // timeout at 300ms must kill the whole group before that.
  const script = `const {spawn}=require('child_process');spawn(process.execPath,['-e',"setTimeout(()=>require('fs').writeFileSync(process.argv[1],'alive'),1500)",${JSON.stringify(marker)}],{stdio:'ignore'});setTimeout(()=>{},10000)`
  await assert.rejects(
    runProcess(process.execPath, ['-e', script], { timeoutMs: 300, terminationGraceMs: 500 }),
    err => err.code === 'PROCESS_TIMEOUT' && err.terminationConfirmed === true,
  )
  await new Promise(r => setTimeout(r, 1800))
  assert.equal(existsSync(marker), false, 'grandchild must not survive group kill')
})

test('v395 crash recovery: audit tail truncation vs checkpoint, store restart', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-r9-crash-'))
  const file = join(dir, 'audit.jsonl')
  const chain = createAuditChain({ file })
  chain.append({ boundary: 'fs.write', decision: 'allow' })
  chain.append({ boundary: 'network.egress', decision: 'deny', code: 'x' })
  const head = chain.head()
  const records = readAuditChainFile(file)
  assert.equal(verifyAuditChain(records, { expectHead: head, expectLength: 2 }).ok, true)
  const truncated = records.slice(0, 1)
  assert.equal(verifyAuditChain(truncated).ok, true, 'bare chain cannot see tail truncation (stated limit)')
  assert.equal(verifyAuditChain(truncated, { expectHead: head }).ok, false, 'checkpoint head detects truncation')
  assert.equal(verifyAuditChain(truncated, { expectLength: 2 }).code, 'audit-length-mismatch')
  // Authorization store: revoked/completed survive a fresh instance (restart).
  const storeDir = join(dir, 'authz')
  const store = createAuthorizationStore({ dir: storeDir })
  await store.recordIssued({ authorizationId: 'auth-r9-1', projectId: 'p1', state: 'approved', inputsHash: 'h1' })
  await store.revoke('auth-r9-1', 'round9 crash test')
  await store.complete('auth-r9-2')
  const reopened = createAuthorizationStore({ dir: storeDir })
  assert.equal(await reopened.isRevoked('auth-r9-1'), true, 'revocation survives restart')
  assert.equal(await reopened.isCompleted('auth-r9-2'), true, 'completion survives restart')
})
