import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

test('upstream registry API routes status, check, update, rollback, config, method and CSRF handling', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-upstream-route-'))
  const calls = []
  let savedConfig = null

  const upstreamRegistry = {
    status: async () => ({
      ok: true,
      schema: 1,
      revision: 0,
      count: 0,
      entries: [],
      cacheEntries: 0,
    }),
    check: async body => {
      calls.push({ method: 'check', body })
      return { ok: true, checkedAt: '2027-01-01T00:00:00.000Z', results: [] }
    },
    update: async body => {
      calls.push({ method: 'update', body })
      return { status: 501, body: { ok: false, error: 'not-implemented' } }
    },
    rollback: async body => {
      calls.push({ method: 'rollback', body })
      return { status: 501, body: { ok: false, error: 'not-implemented' } }
    },
    configure: async body => {
      calls.push({ method: 'config', body })
      savedConfig = body
      return { ok: true, revision: 1, config: savedConfig }
    },
  }

  const srv = await startCreativeWebUiServer({
    host: '127.0.0.1',
    port: 0,
    dataRoot: dir,
    upstreamRegistry,
    createDashboardBridge: () => ({
      getProductionBoard: async () => ({ ok: true, tasks: [] }),
      listProjects: async () => ({ ok: true, projects: [] }),
    }),
  })

  const baseUrl = srv.url.replace(/\/+$/, '')

  try {
    const toolsHtml = await (await fetch(`${baseUrl}/tools`)).text()
    const csrfMatch = toolsHtml.match(/window\.__DSH_CSRF_TOKEN__\s*=\s*"([a-f0-9]+)"/)
    assert.ok(csrfMatch, 'dashboard HTML must expose the CSRF token to the frontend bridge')

    const csrfHeaders = {
      'content-type': 'application/json',
      'x-dsh-csrf-token': csrfMatch[1],
    }

    const statusRes = await fetch(`${baseUrl}/api/studio/upstream/status`)
    assert.equal(statusRes.status, 200)
    const statusJson = await statusRes.json()
    assert.equal(statusJson.ok, true)
    assert.equal(statusJson.count, 0)
    assert.deepEqual(statusJson.entries, [])

    const checkBody = { ids: [] }
    const checkRes = await fetch(`${baseUrl}/api/studio/upstream/check`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify(checkBody),
    })
    assert.equal(checkRes.status, 200)
    const checkJson = await checkRes.json()
    assert.equal(checkJson.ok, true)
    assert.deepEqual(checkJson.results, [])
    assert.deepEqual(calls.find(call => call.method === 'check')?.body, checkBody)

    const updateRes = await fetch(`${baseUrl}/api/studio/upstream/update`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({ id: 'demo' }),
    })
    assert.equal(updateRes.status, 501)
    assert.deepEqual(await updateRes.json(), {
      ok: false,
      error: 'not-implemented',
    })

    const rollbackRes = await fetch(`${baseUrl}/api/studio/upstream/rollback`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify({ id: 'demo' }),
    })
    assert.equal(rollbackRes.status, 501)
    assert.deepEqual(await rollbackRes.json(), {
      ok: false,
      error: 'not-implemented',
    })

    const configBody = {
      upsert: [{
        id: 'demo',
        name: 'Demo upstream',
        repo: 'owner/demo',
        kind: 'tool',
        channel: 'stable',
      }],
    }
    const configRes = await fetch(`${baseUrl}/api/studio/upstream/config`, {
      method: 'POST',
      headers: csrfHeaders,
      body: JSON.stringify(configBody),
    })
    assert.equal(configRes.status, 200)
    const configJson = await configRes.json()
    assert.equal(configJson.ok, true)
    assert.equal(configJson.revision, 1)
    assert.deepEqual(savedConfig, configBody)
    assert.deepEqual(calls.find(call => call.method === 'config')?.body, configBody)

    const wrongMethod = await fetch(`${baseUrl}/api/studio/upstream/check`)
    assert.equal(wrongMethod.status, 405)
    assert.match(wrongMethod.headers.get('allow') || '', /POST/)

    const csrfRejected = await fetch(`${baseUrl}/api/studio/upstream/config`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(configBody),
    })
    assert.equal(csrfRejected.status, 403)
    const csrfRejectedJson = await csrfRejected.json()
    assert.equal(csrfRejectedJson.ok, false)
    assert.equal(csrfRejectedJson.error, 'invalid or missing csrf token')
  } finally {
    await srv.close()
    fs.rmSync(dir, { recursive: true, force: true })
  }
})
