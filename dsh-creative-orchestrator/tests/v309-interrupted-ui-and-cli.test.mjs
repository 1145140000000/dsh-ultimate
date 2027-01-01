import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { redactSecrets, checkForUpdate, clearGithubUpdaterCache } from '../lib/github-updater.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const pkgRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(pkgRoot, '..')

const readText = (p) => fs.readFileSync(p, 'utf8')

test('v3.0.9 production-dashboard handles interrupted status in CSS, filter, labels, and excludes from ACTIVE JOBS', () => {
  for (const name of ['production-dashboard.html', 'preset-showcase.html']) {
    const a = fs.readFileSync(path.join(repoRoot, 'ui', name))
    const b = fs.readFileSync(path.join(pkgRoot, 'ui', name))
    assert.equal(Buffer.compare(a, b), 0, `${name} mirrors must stay byte-identical`)
  }
  const pd = readText(path.join(pkgRoot, 'ui', 'production-dashboard.html'))
  const styleSrc = readText(path.join(pkgRoot, 'ui', 'dsh-styles-core.css')) + '\n' + readText(path.join(pkgRoot, 'ui', 'dsh-styles-panels.css'))
  assert.match(styleSrc, /\.badge\.interrupted\s*,\s*\.badge\.stale/)
  assert.match(pd, /<option value="interrupted">已中断<\/option>/)
  assert.match(pd, /fmtStatusLabel\s*=\s*\(s\)\s*=>\s*\(s === 'interrupted' \|\| s === 'stale'\)\s*\?\s*'已中断'/)
  assert.match(pd, /visCliRuns\.filter\(c => c\.status === 'running'\)\.length/)
  assert.match(pd, /id="updatePanel"/)
})

test('v3.0.9 bin/dsh-studio.mjs handles unhandledRejection and has no unclosed running commands', () => {
  const cli = readText(path.join(pkgRoot, 'bin', 'dsh-studio.mjs'))
  assert.match(cli, /process\.on\('unhandledRejection'/)
  assert.match(cli, /\[异步异常:/)
  // Ensure every command writing status: 'running' also records terminal statuses
  const runningCmds = [...cli.matchAll(/command:\s*'([^']+)'[^}\n]*status:\s*'running'/g)].map((m) => m[1])
  assert.deepEqual([...new Set(runningCmds)].sort(), ['quick-mv', 'render'])
})

test('v3.0.9 github-updater redacts tokens and Authorization headers from errors', async () => {
  const fakeTok = 'ghp_1234567890abcdefghijklmnopqrstuv'
  const redacted = redactSecrets(`fail Authorization: Bearer ${fakeTok} and raw ${fakeTok}`, fakeTok)
  assert.equal(redacted.includes(fakeTok), false)
  assert.match(redacted, /\[REDACTED\]/)

  clearGithubUpdaterCache()
  await assert.rejects(
    () => checkForUpdate({
      repo: 'owner/v309-redact',
      currentVersion: '3.0.8',
      token: fakeTok,
      fetchImpl: async () => new Response(`bad creds: Bearer ${fakeTok}`, { status: 401 }),
    }),
    (err) => {
      const msg = String(err?.message || err)
      assert.equal(msg.includes(fakeTok), false, 'error must not leak token')
      assert.match(msg, /\[REDACTED\]/)
      return true
    }
  )
})
