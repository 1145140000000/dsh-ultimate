import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { resolveCliRunDisplayStatus, startCreativeWebUiServer } from '../lib/webui-server.js'
import { clearGithubUpdaterCache, createGithubUpdater } from '../lib/github-updater.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const pkgRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(pkgRoot, '..')

const readText = (p) => fs.readFileSync(p, 'utf8')

test('v3.0.8 resolveCliRunDisplayStatus marks dead-PID running tasks interrupted without touching live/completed', () => {
  const dead = resolveCliRunDisplayStatus(
    { id: 'r1', status: 'running', pid: 999999, stage: '[4/4 渲染]' },
    { pidAliveFn: () => false }
  )
  assert.equal(dead.status, 'interrupted')
  assert.equal(dead.stale, true)
  assert.equal(dead.originalStatus, 'running')
  assert.match(dead.stage, /进程已退出/)

  const live = resolveCliRunDisplayStatus(
    { id: 'r2', status: 'running', pid: process.pid, stage: '[4/4 渲染]' },
    { pidAliveFn: () => true }
  )
  assert.equal(live.status, 'running')
  assert.equal(live.stale, undefined)

  const done = resolveCliRunDisplayStatus(
    { id: 'r3', status: 'completed', pid: 999999, stage: '[完成]' },
    { pidAliveFn: () => false }
  )
  assert.equal(done.status, 'completed')
})

test('v3.0.8 /api/studio/renders & projects-overview detect zombie CLI runs non-destructively', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-v308-zombie-'))
  const cliFile = path.join(tmp, 'cli-runs.json')
  const original = [
    { id: 'dead-1', command: 'quick-mv', topic: 'demo-a', status: 'running', pid: 9999999, stage: '[4/4 渲染]', percent: 75 },
    { id: 'live-1', command: 'quick-mv', topic: 'demo-b', status: 'running', pid: process.pid, stage: '[2/4 合成]', percent: 40 },
  ]
  const rawContent = JSON.stringify(original, null, 2)
  fs.writeFileSync(cliFile, rawContent, 'utf8')

  const server = await startCreativeWebUiServer({
    host: '127.0.0.1',
    port: 0,
    dataRoot: tmp,
    createDashboardBridge: () => ({
      getProductionBoard: async () => ({ ok: true, tasks: [] }),
      listProjects: async () => ({ ok: true, projects: [] }),
      listRenderJobs: async () => ({ ok: true, jobs: [] }),
      getTaskEvents: async () => ({ ok: true, events: [] }),
    }),
  })
  try {
    const r1 = await (await fetch(`${server.url}api/studio/renders`)).json()
    assert.equal(r1.ok, true)
    const deadRow = r1.cliRuns.find((x) => x.id === 'dead-1')
    const liveRow = r1.cliRuns.find((x) => x.id === 'live-1')
    assert.equal(deadRow?.status, 'interrupted')
    assert.equal(deadRow?.stale, true)
    assert.equal(liveRow?.status, 'running')

    const r2 = await (await fetch(`${server.url}api/studio/projects-overview`)).json()
    assert.equal(r2.ok, true)
    assert.equal(r2.activeRuns.length, 1, 'dead-PID zombie must not appear in activeRuns')
    assert.equal(r2.activeRuns[0].id, 'live-1')

    // Confirm disk file was not silently mutated
    assert.equal(fs.readFileSync(cliFile, 'utf8'), rawContent)
  } finally {
    await server.close()
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.8 bin/dsh-studio.mjs records pid, handles signals, and closes failed audits', () => {
  const cli = readText(path.join(pkgRoot, 'bin', 'dsh-studio.mjs'))
  assert.match(cli, /pid:\s*entry\.pid\s*\?\?\s*process\.pid/)
  assert.match(cli, /process\.on\('SIGINT'/)
  assert.match(cli, /process\.on\('SIGTERM'/)
  assert.match(cli, /process\.on\('uncaughtException'/)
  assert.match(cli, /\[审计未通过\]/)
  assert.match(cli, /\[渲染失败\]/)
})

test('v3.0.8 github-updater apply() blocks unverified atom-fallback updates and persists sourceKind', async () => {
  clearGithubUpdaterCache()
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-v308-upd-'))
  try {
    const updater = createGithubUpdater({
      dataRoot: tmp,
      packageRoot: pkgRoot,
      currentVersion: '3.0.7',
      repo: 'owner/v308-test',
    })
    const atomXml = `<?xml version="1.0" encoding="UTF-8"?>
      <feed xmlns="http://www.w3.org/2005/Atom">
        <entry>
          <id>tag:github.com,2008:Repository/1/v3.0.8</id>
          <title>Release v3.0.8</title>
          <updated>2026-12-26T00:00:00Z</updated>
          <link rel="alternate" type="text/html" href="https://github.com/owner/v308-test/releases/tag/v3.0.8"/>
          <content type="html">Update notes</content>
        </entry>
      </feed>`
    const mockFetch = async (url) => {
      const u = String(url)
      if (u.includes('api.github.com')) {
        return new Response('rate limit', {
          status: 403,
          headers: { 'x-ratelimit-remaining': '0', 'x-ratelimit-reset': String(Math.floor(Date.now() / 1000) + 600) },
        })
      }
      if (u.endsWith('/releases.atom')) {
        return new Response(atomXml, { status: 200, headers: { 'content-type': 'application/atom+xml' } })
      }
      throw new Error(`unexpected URL: ${u}`)
    }

    const res = await updater.apply({ fetchImpl: mockFetch })
    assert.equal(res.ok, false)
    assert.equal(res.stage, 'integrity-check')
    assert.equal(res.reason, 'fallback_missing_integrity')
    assert.equal(res.rateLimitFallback, true)
    assert.equal(res.sourceKind, 'atom-fallback')
    assert.match(res.error, /SHA-256/)

    const st = await updater.status()
    assert.equal(st.lastCheck?.sourceKind, 'atom-fallback')
    assert.equal(st.lastCheck?.rateLimitFallback, true)
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.8 README, CHANGELOG, and dual HTML mirrors are synced', () => {
  const readme = readText(path.join(repoRoot, 'README.md'))
  const changelog = readText(path.join(repoRoot, 'CHANGELOG.md'))
  assert.match(readme, /SEE_THROUGH_DIR/)
  assert.match(readme, /SEE_THROUGH_PYTHON/)
  assert.match(readme, /GH_TOKEN/)
  assert.match(changelog, /## \[3\.0\.8\]/)
  for (const name of ['production-dashboard.html', 'preset-showcase.html']) {
    const a = fs.readFileSync(path.join(repoRoot, 'ui', name))
    const b = fs.readFileSync(path.join(pkgRoot, 'ui', name))
    assert.equal(Buffer.compare(a, b), 0, `${name} mirrors must stay byte-identical`)
  }
})
