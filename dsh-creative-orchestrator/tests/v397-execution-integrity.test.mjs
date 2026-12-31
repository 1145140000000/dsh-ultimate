import assert from 'node:assert/strict'
import { chmodSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'
import { createTempDir } from './helpers/test-fixtures.mjs'
import {
  atomicSwitchDirectory, commitExecutionPermit, createExecutionPermit,
  hashFileByFd, resolveExecutablePath, revokeExecutionPermit,
  stageVerifiedExecutable, verifyExecutable, verifyTreeAgainstManifestFiles,
  writeFileAtomicContained,
} from '../lib/execution-integrity.js'
import { runProcess } from '../lib/process-supervisor.js'

const tmp = () => createTempDir('dsh-r11-')

test('permit is single-use: replay, revocation and expiry refuse', () => {
  const a = createExecutionPermit({ authorizationId: 'auth-1', purpose: 'spawn:ffmpeg' }).permit
  assert.equal(commitExecutionPermit(a.permitId, { authorize: () => ({ ok: true }), effect: () => 'ran' }).ok, true)
  assert.equal(commitExecutionPermit(a.permitId, {}).code, 'permit-replay')
  const b = createExecutionPermit({ authorizationId: 'auth-1', purpose: 'spawn:ffmpeg' }).permit
  revokeExecutionPermit(b.permitId)
  assert.equal(commitExecutionPermit(b.permitId, {}).code, 'permit-revoked')
  const c = createExecutionPermit({ authorizationId: 'auth-1', purpose: 'x', ttlMs: -1 }).permit
  assert.equal(commitExecutionPermit(c.permitId, {}).code, 'permit-expired')
})

test('joint commit: revocation or artifact substitution between check and commit refuses, effect never runs', () => {
  let ran = false
  const p = createExecutionPermit({ authorizationId: 'auth-2', purpose: 'spawn', artifact: { path: '/bin/tool', sha256: 'a'.repeat(64), ino: 42 } }).permit
  const denied = commitExecutionPermit(p.permitId, {
    authorize: () => ({ ok: false, code: 'authorization-revoked' }),
    verifyArtifact: () => ({ ok: true, sha256: 'a'.repeat(64), ino: 42 }),
    effect: () => { ran = true },
  })
  assert.equal(denied.code, 'authorization-revoked')
  assert.equal(ran, false)
  const p2 = createExecutionPermit({ authorizationId: 'auth-2', purpose: 'spawn', artifact: { path: '/bin/tool', sha256: 'a'.repeat(64), ino: 42 } }).permit
  const swapped = commitExecutionPermit(p2.permitId, {
    authorize: () => ({ ok: true }),
    verifyArtifact: () => ({ ok: true, sha256: 'b'.repeat(64), ino: 43 }),
    effect: () => { ran = true },
  })
  assert.equal(swapped.code, 'artifact-substituted')
  assert.equal(ran, false)
})

test('executable verification: pin mismatch and unpinned refuse; relative PATH entries ignored', () => {
  const dir = tmp()
  const tool = join(dir, 'mytool')
  writeFileSync(tool, '#!/bin/sh\necho hi\n'); chmodSync(tool, 0o755)
  const digest = hashFileByFd(tool).sha256
  assert.equal(verifyExecutable({ command: tool, pinnedSha256: digest }).integrity, 'verified')
  assert.equal(verifyExecutable({ command: tool, pinnedSha256: 'f'.repeat(64) }).code, 'executable-digest-mismatch')
  assert.equal(verifyExecutable({ command: tool }).code, 'integrity-unverified')
  assert.equal(verifyExecutable({ command: tool, allowUnverified: true }).integrity, 'integrity_unverified')
  assert.equal(resolveExecutablePath('./mytool').code, 'command-relative-path')
  assert.equal(resolveExecutablePath('mytool', { pathEnv: `.:${dir}` }).resolvedPath.endsWith('mytool'), true)
  assert.equal(resolveExecutablePath('mytool', { pathEnv: '.' }).code, 'command-not-found')
})

test('staged copy is immune to source substitution after staging', async () => {
  const dir = tmp()
  const tool = join(dir, 'tool.sh')
  writeFileSync(tool, '#!/bin/sh\necho original\n'); chmodSync(tool, 0o755)
  const digest = hashFileByFd(tool).sha256
  const staged = stageVerifiedExecutable({ resolvedPath: tool, expectedSha256: digest, stagingRoot: dir })
  assert.equal(staged.ok, true)
  writeFileSync(tool, '#!/bin/sh\necho substituted\n')
  assert.match(readFileSync(staged.stagedPath, 'utf8'), /original/)
  const result = await runProcess(tool, [], {
    renderSideEffect: false,
    integrity: { pinnedSha256: digest, stagingRoot: dir },
  }).catch(e => e)
  // Source now differs from pin: commit-point verification must refuse.
  assert.equal(result.code, 'executable-digest-mismatch')
  staged.cleanup()
})

test('supervisor executes staged copy when pin matches (real child)', async () => {
  const dir = tmp()
  const tool = join(dir, 'echo-tool.sh')
  writeFileSync(tool, '#!/bin/sh\necho staged-ok\n'); chmodSync(tool, 0o755)
  const digest = hashFileByFd(tool).sha256
  const permit = createExecutionPermit({ authorizationId: 'auth-3', purpose: 'spawn:echo-tool', artifact: { path: tool, sha256: digest } }).permit
  const result = await runProcess(tool, [], {
    renderSideEffect: false, permitId: permit.permitId,
    integrity: { pinnedSha256: digest, stagingRoot: dir },
  })
  assert.match(result.stdout, /staged-ok/)
  const replay = await runProcess(tool, [], {
    renderSideEffect: false, permitId: permit.permitId,
    integrity: { pinnedSha256: digest, stagingRoot: dir },
  }).catch(e => e)
  assert.equal(replay.code, 'permit-replay')
})

test('contained atomic write refuses symlink target and escape', () => {
  const dir = tmp()
  const outside = join(tmp(), 'outside.txt')
  writeFileSync(outside, 'secret')
  symlinkSync(outside, join(dir, 'link.txt'))
  assert.equal(writeFileAtomicContained({ root: dir, target: join(dir, 'link.txt'), data: 'x' }).code, 'symlink-target-refused')
  assert.equal(readFileSync(outside, 'utf8'), 'secret')
  assert.equal(writeFileAtomicContained({ root: dir, target: join(dir, 'ok.txt'), data: 'hello' }).ok, true)
  assert.equal(readFileSync(join(dir, 'ok.txt'), 'utf8'), 'hello')
  assert.equal(writeFileAtomicContained({ root: dir, target: join(dir, '..', 'escape.txt'), data: 'x' }).ok, false)
})

test('tree vs manifest: extra/changed/missing refuse', () => {
  const dir = tmp()
  writeFileSync(join(dir, 'a.js'), 'aaa')
  const files = [{ path: 'a.js', sha256: hashFileByFd(join(dir, 'a.js')).sha256 }]
  assert.equal(verifyTreeAgainstManifestFiles(dir, files).ok, true)
  writeFileSync(join(dir, 'evil.js'), 'evil')
  assert.equal(verifyTreeAgainstManifestFiles(dir, files).code, 'tree-manifest-mismatch')
})

test('atomic switch rolls back on post-verify failure', () => {
  const dir = tmp()
  const target = join(dir, 'pkg'), staging = join(dir, 'staging'), backup = join(dir, 'backup')
  mkdirSync(target); writeFileSync(join(target, 'v.txt'), 'old')
  mkdirSync(staging); writeFileSync(join(staging, 'v.txt'), 'new')
  const failed = atomicSwitchDirectory({ stagingDir: staging, targetDir: target, backupDir: backup, postVerify: () => ({ ok: false, code: 'health-check-failed' }) })
  assert.equal(failed.code, 'health-check-failed')
  assert.equal(readFileSync(join(target, 'v.txt'), 'utf8'), 'old')
  const staging2 = join(dir, 'staging2')
  mkdirSync(staging2); writeFileSync(join(staging2, 'v.txt'), 'new')
  const ok = atomicSwitchDirectory({ stagingDir: staging2, targetDir: target, backupDir: join(dir, 'backup2'), postVerify: () => ({ ok: true }) })
  assert.equal(ok.ok, true)
  assert.equal(readFileSync(join(target, 'v.txt'), 'utf8'), 'new')
  assert.equal(existsSync(join(dir, 'backup2', 'v.txt')), true)
})
