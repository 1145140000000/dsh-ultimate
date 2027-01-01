import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, readFile, readdir, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  assertFsDelete, assertProcessSpawn, assertEgress, isBlockedSsrfHost,
  createAuditChain, verifyAuditChain, readAuditChainFile,
} from '../lib/side-effect-boundary.js'
import { deleteVideoProject } from '../lib/project-cleanup.js'
import { sendRenderWebhook } from '../lib/im-notifier.js'
import { runProcess } from '../lib/process-supervisor.js'

// Every module with a delete/unlink site must be classified; a new site
// fails until audited. Contained deletes cross assertFsDelete; tmp cleanup
// removes only self-created temp paths.
const DELETE_CLASSIFICATION = {
  'blender-renderer.js': 'tmp-cleanup: own render work dir',
  'chromium-webgl-renderer.js': 'tmp-cleanup: own capture work dir',
  'cli-run-tracker.js': 'tmp-cleanup: own atomic-write tmp file',
  'edge-tts-synth.js': 'tmp-cleanup: own synthesis tmp dir',
  'execution-integrity.js': 'tmp-cleanup: own staged-exec dir + atomic-write tmp + failed-switch dir',
  'ffmpeg-finalizer.js': 'tmp-cleanup: own concat/temp output',
  'frame-capture-runner.js': 'tmp-cleanup: own mkdtemp browser profile',
  'frame-pixel-audit.js': 'tmp-cleanup: own mkdtemp audit dir',
  'fs-profile.js': 'tmp-cleanup: own throwaway probe scratch subdir only, never production state (round 46)',
  'github-updater.js': 'contained: staging/backup under updater roots',
  'image-cutout.js': 'tmp-cleanup: own cutout tmp dir',
  'kinetic-primitives.js': 'tmp-cleanup: own mkdtemp capability probe',
  'ledger-recovery.js': 'tmp-cleanup: own writer lock file only, never ledger records',
  'durability-qualification.js': 'tmp-cleanup: own throwaway probe subdir only, never production state',
  'linear-dof-postprocess.js': 'tmp-cleanup: own postprocess tmp dir',
  'linux-enhance-bridge.js': 'tmp-cleanup: own bridge work dir',
  'module-config-store.js': 'tmp-cleanup: removes only its own atomic-write temporary files, backup temporary files, and module-config lock directories during release or stale-lock recovery',
  'media-toolkit.js': 'tmp-cleanup: transform temp outputs',
  'motion-canvas-adapter.js': 'tmp-cleanup: own render work dir',
  'pro-video-pipeline.js': 'tmp-cleanup: own pipeline work dir',
  'portable-evidence-export.js': 'tmp-cleanup: own atomic-export tmp file only, never source store or existing archive',
  'production-commit.js': 'contained: own staging/txn/quarantine/claim under destRoot, never committed production',
  'project-cleanup.js': 'contained: assertFsDelete renders-root boundary',
  'python-anim-renderer.js': 'tmp-cleanup: own render work dir',
  'reel-job-state-machine.js': 'tmp-cleanup: own tmp + lock file',
  'render-job-history.js': 'contained: prune/delete/cleanup-corrupt/quarantine-rename own prefix-matched history backups in history dir only, retention newest survives (round 87-91)',
  'reel-pipeline.js': 'tmp-cleanup: own atomic-write tmp file',
  'repair-gate-tool.js': 'tmp-cleanup: own ledger lock file only, never committed production',
  'stage-scaffold.js': 'tmp-cleanup: own atomic-write tmp file',
  'store.js': 'contained: own lock/quarantine dirs under dataRoot',
  'studio-config-store.js': 'tmp-cleanup: own atomic-write tmp file',
  'video-timeline-renderer.js': 'tmp-cleanup: own temp render outputs',
}
// Every module with an outbound fetch site must be classified by egress kind.
const EGRESS_CLASSIFICATION = {
  'chromium-webgl-renderer.js': 'loopback: local chromium CDP',
  'frame-capture-runner.js': 'loopback: local chromium CDP',
  'post-and-pipeline-tools.js': 'worker: HMAC-signed remote worker dispatch',
  'tools-panel.js': 'panel: local studio API proxy',
  'webui-server.js': 'panel: local studio API proxy + webhook route via im-notifier',
  'index.js': 'proxy: theme/studio upstream proxy',
  'egress-guard.js': 'guarded: egress permit + DNS-pinned no-pool transport definition (round 12)',
}

test('v394 delete + egress inventories: every site classified with reason', async () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..')
  const walk = async dir => {
    const out = []
    for (const e of await readdir(join(root, dir), { withFileTypes: true })) {
      if (e.isDirectory()) out.push(...await walk(join(dir, e.name)))
      else if (e.name.endsWith('.js')) out.push([join(dir, e.name), e.name])
    }
    return out
  }
  const files = [...await walk('lib'), ['index.js', 'index.js']]
  for (const [rel, base] of files) {
    const src = await readFile(join(root, rel), 'utf8')
    if (/\brmSync\(|\brm\(|unlinkSync|rmdirSync/.test(src) && base !== 'side-effect-boundary.js') {
      assert.ok(DELETE_CLASSIFICATION[base]?.length > 10, `${rel} deletes files but is unclassified`)
    }
    if (/\bfetch\(|https?\.request\(/.test(src) && base !== 'side-effect-boundary.js') {
      assert.ok(EGRESS_CLASSIFICATION[base]?.length > 10, `${rel} has egress but is unclassified`)
    }
  }
})

test('v394 fs delete boundary: containment, root, symlink, escape refused', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-v394-'))
  const root = join(base, 'renders'); const proj = join(root, 'p1'); const outside = join(base, 'outside')
  await mkdir(proj, { recursive: true }); await mkdir(outside, { recursive: true })
  await writeFile(join(proj, 'a.txt'), 'x')
  assert.equal(assertFsDelete({ root, target: proj }).ok, true)
  assert.equal(assertFsDelete({ root, target: root }).code, 'fs-delete-root-refused')
  assert.equal(assertFsDelete({ root, target: outside }).code, 'fs-delete-escapes-root')
  await symlink(outside, join(root, 'link'))
  assert.equal(assertFsDelete({ root, target: join(root, 'link') }).code, 'fs-delete-symlink-refused')
  assert.equal(assertFsDelete({ root, target: join(root, 'nope') }).code, 'fs-delete-target-missing')
  // project-cleanup routes through the boundary end to end
  const dataRoot = base
  await assert.rejects(() => deleteVideoProject({ dataRoot, name: 'p1', confirm: 'wrong' }), /confirm/)
  const done = await deleteVideoProject({ dataRoot, name: 'p1', confirm: 'p1' })
  assert.equal(done.ok, true)
})

test('v394 process boundary: shell + interpreters refused, supervisor enforces', async () => {
  assert.equal(assertProcessSpawn({ command: 'ffmpeg', args: ['-version'] }).ok, true)
  assert.equal(assertProcessSpawn({ command: 'ffmpeg', shell: true }).code, 'process-shell-refused')
  assert.equal(assertProcessSpawn({ command: '/bin/bash', args: ['-c', 'id'] }).code, 'process-shell-interpreter-refused')
  assert.equal(assertProcessSpawn({ command: 'bash', args: [], allowShellInterpreter: true }).ok, true)
  assert.throws(() => runProcess('bash', ['-c', 'id']), /process-shell-interpreter-refused/)
})

test('v394 egress boundary: scheme, credentials, SSRF; webhook routes through it', async () => {
  assert.equal(assertEgress({ url: 'https://hooks.example.com/x?token=secret' }).ok, true)
  assert.equal(assertEgress({ url: 'http://hooks.example.com/x' }).code, 'egress-scheme-refused')
  assert.equal(assertEgress({ url: 'https://user:pass@hooks.example.com/x' }).code, 'egress-credentials-in-url')
  assert.equal(assertEgress({ url: 'https://169.254.169.254/latest' }).code, 'egress-ssrf-blocked')
  assert.equal(isBlockedSsrfHost('::ffff:127.0.0.1'), true)
  let called = false
  const blocked = await sendRenderWebhook({ webhookUrl: 'http://127.0.0.1:9999/hook', fetchFn: async () => { called = true } })
  assert.equal(blocked.ok, false); assert.equal(blocked.code, 'ssrf-blocked'); assert.equal(called, false)
  const ok = await sendRenderWebhook({
    webhookUrl: 'https://hooks.example.com/hook',
    fetchFn: async () => ({ ok: true, status: 200 }),
  })
  assert.equal(ok.ok, true)
})

test('v394 audit chain: hash-linked, tamper/reorder/truncation detected, file round-trip', async () => {
  const base = await mkdtemp(join(tmpdir(), 'dsh-v394-audit-'))
  const file = join(base, 'audit.jsonl')
  const chain = createAuditChain({ file, now: () => 1700000000000 })
  chain.append({ boundary: 'fs.delete', decision: 'allow' })
  chain.append({ boundary: 'network.egress', decision: 'deny', code: 'egress-ssrf-blocked' })
  const records = readAuditChainFile(file)
  assert.equal(verifyAuditChain(records).ok, true)
  assert.equal(verifyAuditChain(records, { expectHead: chain.head(), expectLength: 2 }).ok, true)
  const tampered = records.map(r => ({ ...r, event: { ...r.event } }))
  tampered[0].event.decision = 'deny'
  assert.equal(verifyAuditChain(tampered).code, 'audit-hash-mismatch')
  assert.equal(verifyAuditChain([records[1], records[0]]).ok, false)
  assert.equal(verifyAuditChain(records.slice(0, 1), { expectLength: 2 }).code, 'audit-length-mismatch')
  // Reopening a corrupt chain fails closed instead of silently resetting.
  await writeFile(file, `${JSON.stringify(tampered[0])}\n`)
  assert.throws(() => createAuditChain({ file }), /audit chain corrupt/)
})
