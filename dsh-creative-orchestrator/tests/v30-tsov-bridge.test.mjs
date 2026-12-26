import test from 'node:test'
import assert from 'node:assert/strict'
import {
  TSOV_DEFAULT_WEB_URL,
  TSOV_EXTERNAL_LICENSE,
  buildTsovMcpServerConfig,
  buildTsovWebStartArgs,
  resolveTsovScorePath,
  probeTsovWebHealth,
} from '../lib/tsov-bridge.js'

test('tsov MCP config defaults to read-only and only adds --allow-write when explicitly enabled', () => {
  const ro = buildTsovMcpServerConfig({ tsovRoot: 'C:/tools/tsov' })
  assert.equal(ro.tsov.readOnly, true)
  assert.equal(ro.tsov.license, TSOV_EXTERNAL_LICENSE)
  assert.deepEqual(ro.tsov.args, ['-m', 'tsov.cli', 'mcp'])
  assert.equal(ro.tsov.cwd, 'C:/tools/tsov')

  const rw = buildTsovMcpServerConfig({ pythonPath: 'python', allowWrite: true })
  assert.equal(rw.tsov.readOnly, false)
  assert.deepEqual(rw.tsov.args, ['-m', 'tsov.cli', 'mcp', '--allow-write'])
  assert.throws(() => buildTsovMcpServerConfig({ pythonPath: 'python\nrm -rf /' }), /valid non-empty/)
})

test('tsov web args and score.json resolver enforce loopback binding and safe project names', () => {
  assert.deepEqual(buildTsovWebStartArgs({}), ['web', '--host', '127.0.0.1', '--port', '8790'])
  assert.throws(() => buildTsovWebStartArgs({ host: '0.0.0.0' }), /non-loopback/)
  assert.throws(() => buildTsovWebStartArgs({ port: 99999 }), /\[1, 65535\]/)

  assert.equal(
    resolveTsovScorePath({ tsovRoot: 'C:/tools/tsov/', projectName: 'Creation-Carnival' }),
    'C:/tools/tsov/output/Creation-Carnival/score.json',
  )
  assert.throws(() => resolveTsovScorePath({ tsovRoot: 'C:/tools/tsov', projectName: '../evil' }), /Unsafe tsov projectName/)
})

test('tsov web health probe rejects remote hosts and degrades cleanly when offline', async () => {
  await assert.rejects(() => probeTsovWebHealth({ baseUrl: 'https://example.com' }), /non-loopback/)

  const online = await probeTsovWebHealth({
    baseUrl: TSOV_DEFAULT_WEB_URL,
    fetchImpl: async () => ({ status: 200 }),
  })
  assert.equal(online.ok, true)
  assert.equal(online.status, 'running')
  assert.equal(online.turnBasedSync, true)

  const offline = await probeTsovWebHealth({
    baseUrl: TSOV_DEFAULT_WEB_URL,
    fetchImpl: async () => { throw new Error('ECONNREFUSED') },
  })
  assert.equal(offline.ok, false)
  assert.equal(offline.status, 'skipped-unreachable')
})
