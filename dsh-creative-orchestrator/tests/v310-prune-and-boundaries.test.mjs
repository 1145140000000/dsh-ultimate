import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const pkgRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(pkgRoot, '..')

const readText = (p) => fs.readFileSync(p, 'utf8')

async function getCsrfToken(baseUrl) {
  const html = await (await fetch(`${baseUrl}tools`)).text()
  const m = html.match(/window\.__DSH_CSRF_TOKEN__\s*=\s*"([a-f0-9]+)"/)
  assert.ok(m, 'dashboard HTML must embed CSRF token')
  return m[1]
}

test('v3.0.10 POST /api/studio/cli-runs/prune enforces CSRF, handles missing file, backs up .bak, and prunes only probes/zombies', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-v310-prune-'))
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
    // 1. Missing CSRF must be rejected with 403
    const noCsrf = await fetch(`${server.url}api/studio/cli-runs/prune`, { method: 'POST' })
    assert.equal(noCsrf.status, 403)

    const token = await getCsrfToken(server.url)
    const headers = { 'x-dsh-csrf-token': token }

    // 2. Missing cli-runs.json returns safely with 0 removed
    const missingRes = await (await fetch(`${server.url}api/studio/cli-runs/prune`, { method: 'POST', headers })).json()
    assert.equal(missingRes.ok, true)
    assert.equal(missingRes.removed, 0)
    assert.equal(missingRes.remaining, 0)
    assert.equal(missingRes.backupPath, null)

    // 3. Mixed records: prune ONLY probe + dead-PID zombie
    const cliFile = path.join(tmp, 'cli-runs.json')
    const bakFile = path.join(tmp, 'cli-runs.json.bak')
    const records = [
      { id: 'p-1', command: 'quick-mv', topic: 'blender-probe', status: 'completed', pid: process.pid },
      { id: 'z-1', command: 'quick-mv', topic: 'real-mv', status: 'running', pid: 9999999, stage: '[4/4 渲染]' },
      { id: 'live-1', command: 'quick-mv', topic: 'active-mv', status: 'running', pid: process.pid, stage: '[2/4 合成]' },
      { id: 'ok-1', command: 'quick-mv', topic: 'done-mv', status: 'completed', pid: 9999999 },
      { id: 'fail-1', command: 'render', topic: 'err-mv', status: 'failed', pid: 9999999 },
    ]
    const rawOriginal = JSON.stringify(records, null, 2)
    fs.writeFileSync(cliFile, rawOriginal, 'utf8')

    const pruneRes = await (await fetch(`${server.url}api/studio/cli-runs/prune`, { method: 'POST', headers })).json()
    assert.equal(pruneRes.ok, true)
    assert.equal(pruneRes.removed, 2)
    assert.equal(pruneRes.remaining, 3)
    assert.equal(pruneRes.backupPath, bakFile)
    assert.equal(fs.existsSync(bakFile), true)
    assert.equal(fs.readFileSync(bakFile, 'utf8'), rawOriginal)

    const remaining = JSON.parse(fs.readFileSync(cliFile, 'utf8'))
    assert.deepEqual(remaining.map((x) => x.id), ['live-1', 'ok-1', 'fail-1'])
  } finally {
    await server.close()
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.10 dashboard prune buttons, dual mirrors, and updater catch redaction are wired', () => {
  for (const name of ['production-dashboard.html', 'preset-showcase.html']) {
    const a = fs.readFileSync(path.join(repoRoot, 'ui', name))
    const b = fs.readFileSync(path.join(pkgRoot, 'ui', name))
    assert.equal(Buffer.compare(a, b), 0, `${name} mirrors must stay byte-identical`)
  }
  const pd = readText(path.join(pkgRoot, 'ui', 'production-dashboard.html'))
  assert.match(pd, /id="pruneRunsTaskBtn"/)
  assert.match(pd, /id="pruneRunsMonitorBtn"/)
  assert.match(pd, /\/api\/studio\/cli-runs\/prune/)
  assert.match(pd, /id="updatePanel"/)

  const gu = readText(path.join(pkgRoot, 'lib', 'github-updater.js'))
  const applyCatch = gu.match(/error:\s*redactSecrets\(error\?\.message\s*\|\|\s*error,\s*resolveToken\(options\)\)/g) || []
  assert.ok(applyCatch.length >= 2, 'checkForUpdate and apply() catch blocks must redact errors')
  assert.match(gu, /return\s*\{\s*ok:\s*false,\s*error:\s*redactSecrets\(error\?\.message\s*\|\|\s*error,\s*resolveToken\(\{\}\)\),\s*backupDir:\s*chosen\.dir\s*\}/)
})
