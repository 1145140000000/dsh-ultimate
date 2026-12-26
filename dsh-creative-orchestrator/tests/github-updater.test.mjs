import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile, readFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  compareVersions,
  normalizeRepo,
  parseSemver,
  pickUpdateAsset,
  parseChecksums,
  assertSafeArchiveEntry,
  createGithubUpdater,
} from '../lib/github-updater.js'

test('github-updater: semver, repo and archive helpers', () => {
  assert.equal(compareVersions('3.1.0', '3.0.0'), 1)
  assert.equal(compareVersions('3.0.0', '3.0.0'), 0)
  assert.equal(compareVersions('v3.0.0', '3.1.0'), null)
  assert.equal(normalizeRepo(' owner/repo '), 'owner/repo')
  assert.throws(() => normalizeRepo('bad repo'))
  assert.deepEqual(parseSemver('1.2.3-rc.1'), { major: 1, minor: 2, patch: 3, prerelease: 'rc.1' })
  assert.equal(pickUpdateAsset([{ name: 'x.zip' }, { name: 'dsh-ultimate-v1.tar.gz' }]).name, 'dsh-ultimate-v1.tar.gz')
  assert.deepEqual(parseChecksums('a'.repeat(64) + '  foo.tar.gz\n'), { 'foo.tar.gz': 'a'.repeat(64) })
  assert.equal(assertSafeArchiveEntry('dsh-creative-orchestrator/index.js'), 'dsh-creative-orchestrator/index.js')
  assert.throws(() => assertSafeArchiveEntry('../evil'))
  assert.throws(() => assertSafeArchiveEntry('/abs'))
})

test('github-updater: status + check with mocked GitHub response', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-updater-test-'))
  const pkgRoot = join(root, 'pkg')
  await mkdir(pkgRoot, { recursive: true })
  await writeFile(join(pkgRoot, 'package.json'), JSON.stringify({ name: 'dsh-creative-orchestrator', version: '3.0.0' }))
  const fetchImpl = async (url) => {
    if (String(url).endsWith('/releases/latest')) {
      return new Response(JSON.stringify({
        tag_name: 'v3.1.0', name: 'v3.1.0', html_url: 'https://github.com/acme/dsh-ultimate/releases/tag/v3.1.0',
        published_at: '2026-12-26T00:00:00Z', prerelease: false, draft: false, body: '- hot update fix',
        assets: [{ name: 'dsh-ultimate-v3.1.0.tar.gz', size: 123, browser_download_url: 'https://example.invalid/a.tar.gz', digest: 'sha256:' + 'b'.repeat(64) }],
      }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    return new Response('not found', { status: 404 })
  }
  const updater = createGithubUpdater({ dataRoot: join(root, 'data'), packageRoot: pkgRoot, repo: 'acme/dsh-ultimate', fetchImpl })
  const st = await updater.status()
  assert.equal(st.currentVersion, '3.0.0')
  assert.equal(st.repo, 'acme/dsh-ultimate')
  const checked = await updater.check({ fetchImpl })
  assert.equal(checked.ok, true)
  assert.equal(checked.currentVersion, '3.0.0')
  assert.equal(checked.latestVersion, '3.1.0')
  assert.equal(checked.updateAvailable, true)
  assert.match(checked.release.body, /hot update fix/)
  const saved = JSON.parse(await readFile(join(root, 'data', 'updater', 'state.json'), 'utf8'))
  assert.equal(saved.lastCheck.latestVersion, '3.1.0')
})

test('update-route: GET status and POST actions delegate to updater', async () => {
  const { createUpdateRoute } = await import('../lib/update-route.js')
  const calls = []
  const fake = {
    status: async () => { calls.push('status'); return { ok: true, currentVersion: '3.0.0' } },
    check: async (o) => { calls.push(['check', o.includeNotes]); return { ok: true, updateAvailable: true, latestVersion: '3.1.0' } },
    apply: async (o) => { calls.push(['apply', o.dryRun]); return { ok: true, applied: true, toVersion: '3.1.0' } },
    rollback: async (o) => { calls.push(['rollback', o.backupDir]); return { ok: true, rolledBack: true, toVersion: '3.0.0' } },
  }
  const route = createUpdateRoute(fake)
  assert.equal(route.path, '/api/dsh-creative-orchestrator/update')
  assert.deepEqual(route.methods, ['GET', 'POST'])
  const getRes = await route.fetch({ method: 'GET' })
  assert.equal((await getRes.json()).currentVersion, '3.0.0')
  const post = async (body) => {
    const res = await route.fetch({ method: 'POST', text: async () => JSON.stringify(body) })
    return res.json()
  }
  assert.equal((await post({ action: 'check' })).latestVersion, '3.1.0')
  assert.equal((await post({ action: 'apply', dryRun: true })).applied, true)
  assert.equal((await post({ action: 'rollback' })).rolledBack, true)
  assert.deepEqual(calls, ['status', ['check', true], ['apply', true], ['rollback', undefined]])
})

test('dashboard and settings client expose update controls', async () => {
  const { readFile } = await import('node:fs/promises')
  const { fileURLToPath } = await import('node:url')
  const root = fileURLToPath(new URL('..', import.meta.url))
  const html = await readFile(join(root, 'ui', 'production-dashboard.html'), 'utf8')
  const client = await readFile(join(root, 'client.js'), 'utf8')
  assert.match(html, /id="updatePanel"/)
  assert.match(html, /id="updateCheckBtn"/)
  assert.match(html, /id="updateApplyBtn"/)
  assert.match(html, /loadUpdate\(\)/)
  assert.match(client, /UPDATE_URL = "\/api\/dsh-creative-orchestrator\/update"/)
  assert.match(client, /runUpdate\("check"/)
})
