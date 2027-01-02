import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  checkForUpdate,
  clearGithubUpdaterCache,
  compareVersions,
  createGithubUpdater,
  isPrerelease,
  parseReleasesAtom,
} from '../lib/github-updater.js'

test('github-updater ae116: compareVersions treats aeNNN as build suffix above plain release', () => {
  assert.equal(compareVersions('3.1.0', '3.0.0'), 1)
  assert.equal(compareVersions('3.1.0-ae116', '3.1.0-ae115'), 1)
  assert.equal(compareVersions('3.1.0-ae115', '3.1.0-ae116'), -1)
  assert.equal(compareVersions('3.1.0-ae116', '3.1.0-ae116'), 0)
  assert.equal(compareVersions('3.1.0-ae115', '3.1.0'), 1)
  assert.equal(compareVersions('3.1.0', '3.1.0-ae115'), -1)
  assert.equal(compareVersions('3.1.0-ae115', '3.1.0-beta'), 1)
  assert.equal(compareVersions('3.0.0', '3.0.0-beta'), 1)
  assert.equal(compareVersions('3.0.0-beta', '3.0.0'), -1)
  assert.equal(isPrerelease('3.1.0-ae116'), false)
  assert.equal(isPrerelease('3.1.0'), false)
  assert.equal(isPrerelease('3.0.0-beta'), true)
})

test('github-updater ae116: parseReleasesAtom keeps aeNNN tags and filters true prereleases when allowPrerelease=false', () => {
  const atomXml = `<?xml version="1.0" encoding="UTF-8"?>
  <feed xmlns="http://www.w3.org/2005/Atom">
    <entry>
      <id>tag:github.com,2008:Repository/1/v3.2.0-beta.1</id>
      <updated>2027-01-02T12:10:00Z</updated>
      <link rel="alternate" type="text/html" href="https://github.com/acme/dsh-filmworks/releases/tag/v3.2.0-beta.1"/>
      <title>v3.2.0-beta.1</title>
    </entry>
    <entry>
      <id>tag:github.com,2008:Repository/1/v3.1.0-ae115</id>
      <updated>2027-01-02T12:00:00Z</updated>
      <link rel="alternate" type="text/html" href="https://github.com/acme/dsh-filmworks/releases/tag/v3.1.0-ae115"/>
      <title>v3.1.0-ae115</title>
    </entry>
    <entry>
      <id>tag:github.com,2008:Repository/1/v3.1.0-ae116</id>
      <updated>2027-01-02T12:30:00Z</updated>
      <link rel="alternate" type="text/html" href="https://github.com/acme/dsh-filmworks/releases/tag/v3.1.0-ae116"/>
      <title>v3.1.0-ae116</title>
    </entry>
  </feed>`
  const selected = parseReleasesAtom(atomXml, 'acme/dsh-filmworks', { allowPrerelease: false })
  assert.ok(selected)
  assert.equal(selected.version, '3.1.0-ae116')
  assert.equal(selected.prerelease, false)
})

test('github-updater ae116: releases list filtering keeps aeNNN even if marked prerelease on GitHub', async () => {
  clearGithubUpdaterCache()
  const fetchImpl = async (url) => {
    const s = String(url)
    if (s.endsWith('/releases/latest')) {
      return new Response('not found', { status: 404 })
    }
    if (s.includes('/releases?per_page=')) {
      return new Response(JSON.stringify([
        { tag_name: 'v3.2.0-beta.1', name: 'v3.2.0-beta.1', prerelease: true, draft: false, assets: [] },
        { tag_name: 'v3.1.0-ae116', name: 'v3.1.0-ae116', prerelease: true, draft: false, assets: [] },
        { tag_name: 'v3.1.0-ae115', name: 'v3.1.0-ae115', prerelease: false, draft: false, assets: [] },
        { tag_name: 'v3.1.0', name: 'v3.1.0', prerelease: false, draft: false, assets: [] },
      ]), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    return new Response('not found', { status: 404 })
  }
  const res = await checkForUpdate({
    repo: 'acme/dsh-ae-list',
    currentVersion: '3.1.0-ae115',
    allowPrerelease: false,
    fetchImpl,
    noCache: true,
  })
  assert.equal(res.ok, true)
  assert.equal(res.currentVersion, '3.1.0-ae115')
  assert.equal(res.latestVersion, '3.1.0-ae116')
  assert.equal(res.updateAvailable, true)
})

test('github-updater ae116: updater.check returns updateAvailable=true when current=3.0.0 and latest=3.1.0', async () => {
  clearGithubUpdaterCache()
  const root = await mkdtemp(join(tmpdir(), 'dsh-updater-ae116-'))
  const pkgRoot = join(root, 'pkg')
  await mkdir(pkgRoot, { recursive: true })
  await writeFile(join(pkgRoot, 'package.json'), JSON.stringify({ name: 'dsh-ultimate-creative-orchestrator', version: '3.0.0' }))
  const fetchImpl = async (url) => {
    if (String(url).endsWith('/releases/latest')) {
      return new Response(JSON.stringify({
        tag_name: 'v3.1.0',
        name: 'v3.1.0',
        html_url: 'https://github.com/acme/dsh-ae116/releases/tag/v3.1.0',
        published_at: '2027-01-02T12:30:00Z',
        prerelease: false,
        draft: false,
        body: 'release 3.1.0',
        assets: [],
      }), { status: 200, headers: { 'content-type': 'application/json' } })
    }
    return new Response('not found', { status: 404 })
  }
  const updater = createGithubUpdater({ dataRoot: join(root, 'data'), packageRoot: pkgRoot, repo: 'acme/dsh-ae116' })
  const res = await updater.check({ fetchImpl })
  assert.equal(res.ok, true)
  assert.equal(res.currentVersion, '3.0.0')
  assert.equal(res.latestVersion, '3.1.0')
  assert.equal(res.updateAvailable, true)
})
