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

test('github-updater: 403 rate limit falls back to releases.atom without extra REST calls', async () => {
  const { checkForUpdate, clearGithubUpdaterCache } = await import('../lib/github-updater.js')
  clearGithubUpdaterCache()
  const seenUrls = []
  const atomXml = `<?xml version="1.0" encoding="UTF-8"?>
  <feed xmlns="http://www.w3.org/2005/Atom">
    <entry>
      <id>tag:github.com,2008:Repository/1/v3.2.0</id>
      <updated>2026-12-26T10:00:00Z</updated>
      <link rel="alternate" type="text/html" href="https://github.com/acme/dsh-ultimate/releases/tag/v3.2.0"/>
      <title>v3.2.0 Release</title>
      <content type="html">&lt;p&gt;Fix 403 rate limit fallback&lt;/p&gt;</content>
    </entry>
  </feed>`
  const fetchImpl = async (url) => {
    const s = String(url)
    seenUrls.push(s)
    if (s.includes('api.github.com/repos/acme/dsh-ultimate/releases/latest')) {
      return new Response('{"message":"API rate limit exceeded"}', {
        status: 403,
        headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 1800) },
      })
    }
    if (s === 'https://github.com/acme/dsh-ultimate/releases.atom') {
      return new Response(atomXml, { status: 200, headers: { 'content-type': 'application/atom+xml' } })
    }
    return new Response('unexpected', { status: 500 })
  }
  const res = await checkForUpdate({ repo: 'acme/dsh-ultimate', currentVersion: '3.0.0', fetchImpl, noCache: true })
  assert.equal(res.ok, true)
  assert.equal(res.latestVersion, '3.2.0')
  assert.equal(res.updateAvailable, true)
  assert.equal(res.sourceKind, 'atom-fallback')
  assert.equal(res.rateLimitFallback, true)
  assert.match(res.notice || '', /releases\.atom/)
  assert.equal(seenUrls.some(u => u.includes('/releases?per_page=') || u.includes('/tags?per_page=')), false)
})

test('github-updater: ETag / If-None-Match 304 cache hit and TTL cache', async () => {
  const { checkForUpdate, clearGithubUpdaterCache } = await import('../lib/github-updater.js')
  clearGithubUpdaterCache()
  let callCount = 0
  let sentIfNoneMatch = null
  const fetchImpl = async (_url, init) => {
    callCount += 1
    sentIfNoneMatch = init?.headers?.['if-none-match'] || null
    if (callCount === 1) {
      return new Response(JSON.stringify({
        tag_name: 'v3.1.0', name: 'v3.1.0', html_url: 'https://github.com/acme/dsh-etag/releases/tag/v3.1.0',
        published_at: '2026-12-26T00:00:00Z', prerelease: false, draft: false, body: 'etag test', assets: [],
      }), { status: 200, headers: { 'content-type': 'application/json', etag: '"abc123"' } })
    }
    if (sentIfNoneMatch === '"abc123"') return new Response(null, { status: 304 })
    return new Response('missing if-none-match', { status: 500 })
  }
  // Fake clock: TTL expiry is deterministic, no wall-clock sleep.
  let fakeNow = 1_000_000
  const now = () => fakeNow
  const r1 = await checkForUpdate({ repo: 'acme/dsh-etag', currentVersion: '3.0.0', fetchImpl, cacheTtlMs: 10, now })
  assert.equal(r1.ok, true)
  assert.equal(r1.latestVersion, '3.1.0')
  assert.equal(callCount, 1)

  // Immediate 2nd call hits TTL cache (still 1 HTTP call)
  const r2 = await checkForUpdate({ repo: 'acme/dsh-etag', currentVersion: '3.0.0', fetchImpl, cacheTtlMs: 60000, now })
  assert.equal(r2.ok, true)
  assert.equal(r2.cacheHit, 'ttl')
  assert.equal(callCount, 1)

  fakeNow += 11 // past TTL -> sends If-None-Match and receives 304
  const r3 = await checkForUpdate({ repo: 'acme/dsh-etag', currentVersion: '3.0.0', fetchImpl, cacheTtlMs: 10, now })
  assert.equal(r3.ok, true)
  assert.equal(sentIfNoneMatch, '"abc123"')
  assert.equal(r3.cacheHit, 'etag-304')
  assert.equal(r3.latestVersion, '3.1.0')
  assert.equal(callCount, 2)
})

test('github-updater: GH_TOKEN env var sets Bearer header without persisting or leaking', async () => {
  const { clearGithubUpdaterCache } = await import('../lib/github-updater.js')
  clearGithubUpdaterCache()
  const prevGh = process.env.GH_TOKEN
  const prevGt = process.env.GITHUB_TOKEN
  const prevDsh = process.env.DSH_ULTIMATE_GITHUB_TOKEN
  process.env.GH_TOKEN = 'ghp_test_secret_token_do_not_leak'
  delete process.env.GITHUB_TOKEN
  delete process.env.DSH_ULTIMATE_GITHUB_TOKEN
  try {
    const root = await mkdtemp(join(tmpdir(), 'dsh-updater-tok-'))
    const pkgRoot = join(root, 'pkg')
    await mkdir(pkgRoot, { recursive: true })
    await writeFile(join(pkgRoot, 'package.json'), JSON.stringify({ name: 'dsh-creative-orchestrator', version: '3.0.0' }))
    let seenAuth = null
    const fetchImpl = async (_url, init) => {
      seenAuth = init?.headers?.authorization || null
      return new Response(JSON.stringify({
        tag_name: 'v3.0.0', name: 'v3.0.0', html_url: 'https://github.com/acme/dsh-tok/releases/tag/v3.0.0',
        published_at: '2026-12-26T00:00:00Z', prerelease: false, draft: false, body: '', assets: [],
      }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    const updater = createGithubUpdater({ dataRoot: join(root, 'data'), packageRoot: pkgRoot, repo: 'acme/dsh-tok' })
    const res = await updater.check({ fetchImpl, noCache: true })
    assert.equal(seenAuth, 'Bearer ghp_test_secret_token_do_not_leak')
    assert.equal(res.ok, true)
    assert.equal(JSON.stringify(res).includes('ghp_test_secret_token_do_not_leak'), false)
    const saved = await readFile(join(root, 'data', 'updater', 'state.json'), 'utf8')
    assert.equal(saved.includes('ghp_test_secret_token_do_not_leak'), false)
  } finally {
    if (prevGh === undefined) delete process.env.GH_TOKEN; else process.env.GH_TOKEN = prevGh
    if (prevGt === undefined) delete process.env.GITHUB_TOKEN; else process.env.GITHUB_TOKEN = prevGt
    if (prevDsh === undefined) delete process.env.DSH_ULTIMATE_GITHUB_TOKEN; else process.env.DSH_ULTIMATE_GITHUB_TOKEN = prevDsh
  }
})

test('github-updater: rate limit + failed fallbacks returns friendly Chinese reset message', async () => {
  const { checkForUpdate, clearGithubUpdaterCache } = await import('../lib/github-updater.js')
  clearGithubUpdaterCache()
  const resetTs = 1798286400 // deterministic unix timestamp
  const fetchImpl = async (url) => {
    const s = String(url)
    if (s.includes('api.github.com')) {
      return new Response('{"message":"API rate limit exceeded"}', {
        status: 403,
        headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(resetTs) },
      })
    }
    return new Response('unavailable', { status: 503 })
  }
  const res = await checkForUpdate({ repo: 'acme/dsh-fail', currentVersion: '3.0.0', fetchImpl, noCache: true })
  assert.equal(res.ok, false)
  assert.equal(res.rateLimited, true)
  assert.match(res.error, /触发限流/)
  assert.match(res.error, /GITHUB_TOKEN/)
  assert.equal(res.error.includes('API rate limit exceeded'), false)
  assert.ok(res.resetAt)
})

test('github-updater: rollback rejects backupDir outside backupsRoot', async () => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-updater-rb-'))
  const pkgRoot = join(root, 'pkg')
  const outsideDir = join(root, 'outside')
  await mkdir(pkgRoot, { recursive: true })
  await mkdir(outsideDir, { recursive: true })
  await writeFile(join(pkgRoot, 'package.json'), JSON.stringify({ name: 'dsh-creative-orchestrator', version: '3.0.0' }))
  await writeFile(join(outsideDir, 'package.json'), JSON.stringify({ name: 'evil', version: '0.0.1' }))
  const updater = createGithubUpdater({ dataRoot: join(root, 'data'), packageRoot: pkgRoot, repo: 'acme/dsh-rb' })
  const res = await updater.rollback({ backupDir: outsideDir })
  assert.equal(res.ok, false)
  assert.match(res.error, /backupsRoot/)
})
