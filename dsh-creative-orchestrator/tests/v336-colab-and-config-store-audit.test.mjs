import assert from 'node:assert/strict'
import test from 'node:test'
import http from 'node:http'
import { mkdtempSync, readFileSync, rmSync, statSync, symlinkSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

import { createColabWorkerServer } from '../../scripts/colab-worker-server.mjs'
import { createRemoteJobPacket, signRemotePacket, verifyRemotePacket } from '../lib/remote-worker-protocol.js'
import {
  loadStudioConfig,
  updateStudioConfig,
  persistRuleToggle,
  ensureOutputSubfolders,
  getStudioConfig,
  getStudioConfigPath,
} from '../lib/studio-config-store.js'

const REPO_ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)))
const TEST_SECRET = 'unit-test-worker-secret-0123456789'

function httpRequest(port, method, path, body = null, headers = {}) {
  return new Promise((resolvePromise, reject) => {
    const req = http.request({ host: '127.0.0.1', port, method, path, headers }, (res) => {
      const chunks = []
      res.on('data', c => chunks.push(c))
      res.on('end', () => {
        const text = Buffer.concat(chunks).toString('utf8')
        let json = null
        try { json = JSON.parse(text) } catch {}
        resolvePromise({ status: res.statusCode, headers: res.headers, text, json })
      })
    })
    req.on('error', reject)
    if (body !== null) req.write(body)
    req.end()
  })
}

test('v336 colab-worker-server enforces 413, 400 non-object JSON, 409 duplicate jobId, and redacts errors', async (t) => {
  const workRoot = mkdtempSync(join(tmpdir(), 'dsh-v336-worker-'))
  const srv = createColabWorkerServer({
    secret: TEST_SECRET,
    workRoot,
    executeJob: async ({ packet, outFile }) => {
      if (packet.projectId === 'fail-leak') {
        throw new Error(`upstream failed with secret=${TEST_SECRET} Bearer abc.def.ghi ghp_1234567890abcdef`)
      }
      if (packet.projectId === 'symlink-out') {
        const target = join(workRoot, 'secret-target.txt')
        writeFileSync(target, 'not-a-video', 'utf8')
        symlinkSync(target, outFile)
        return
      }
      writeFileSync(outFile, Buffer.from('mp4-ok'))
    },
  })
  await new Promise(r => srv.listen(0, '127.0.0.1', r))
  const port = srv.address().port
  t.after(() => {
    srv.close()
    rmSync(workRoot, { recursive: true, force: true })
  })

  // 413 via Content-Length header
  const tooLarge = await httpRequest(port, 'POST', '/jobs', '{}', {
    'content-type': 'application/json',
    'content-length': String(11 * 1024 * 1024),
  }).catch(() => ({ status: 413 }))
  assert.equal(tooLarge.status, 413)

  // 400 on JSON array
  const arrRes = await httpRequest(port, 'POST', '/jobs', '[1,2,3]', { 'content-type': 'application/json' })
  assert.equal(arrRes.status, 400)
  assert.equal(arrRes.json?.error, 'invalid-json-object')

  // 400 on malformed JSON
  const badJson = await httpRequest(port, 'POST', '/jobs', '{bad', { 'content-type': 'application/json' })
  assert.equal(badJson.status, 400)

  // 400 on leading-dot jobId
  const dotPkt = { ...createRemoteJobPacket({ projectId: 'dot', manifestHash: 'h1' }), jobId: '.hidden' }
  const dotSigned = signRemotePacket(dotPkt, TEST_SECRET)
  const dotRes = await httpRequest(port, 'POST', '/jobs', JSON.stringify(dotSigned), { 'content-type': 'application/json' })
  assert.equal(dotRes.status, 400)
  assert.equal(dotRes.json?.error, 'invalid-job-id')

  // 202 then 409 duplicate jobId
  const okPkt = createRemoteJobPacket({ projectId: 'ok', manifestHash: 'h2' })
  const okSigned = signRemotePacket(okPkt, TEST_SECRET)
  const first = await httpRequest(port, 'POST', '/jobs', JSON.stringify(okSigned), { 'content-type': 'application/json' })
  assert.equal(first.status, 202)
  const dup = await httpRequest(port, 'POST', '/jobs', JSON.stringify(okSigned), { 'content-type': 'application/json' })
  assert.equal(dup.status, 409)
  assert.equal(dup.json?.error, 'duplicate-job-id')

  // Failed job redacts secret + tokens in GET /jobs/:id
  const failPkt = createRemoteJobPacket({ projectId: 'fail-leak', manifestHash: 'h3' })
  const failSigned = signRemotePacket(failPkt, TEST_SECRET)
  const failPost = await httpRequest(port, 'POST', '/jobs', JSON.stringify(failSigned), { 'content-type': 'application/json' })
  assert.equal(failPost.status, 202)
  let failState = null
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, 25))
    failState = (await httpRequest(port, 'GET', `/jobs/${failPkt.jobId}`)).json
    if (failState?.state === 'failed') break
  }
  assert.equal(failState?.state, 'failed')
  assert.ok(!String(failState?.error || '').includes(TEST_SECRET))
  assert.ok(!String(failState?.error || '').includes('abc.def.ghi'))
  assert.ok(!String(failState?.error || '').includes('ghp_1234567890abcdef'))
  assert.ok(String(failState?.error || '').includes('[REDACTED]'))

  // Symlinked output.mp4 fails verification instead of exposing target
  const symPkt = createRemoteJobPacket({ projectId: 'symlink-out', manifestHash: 'h4' })
  const symSigned = signRemotePacket(symPkt, TEST_SECRET)
  await httpRequest(port, 'POST', '/jobs', JSON.stringify(symSigned), { 'content-type': 'application/json' })
  let symState = null
  for (let i = 0; i < 40; i++) {
    await new Promise(r => setTimeout(r, 25))
    symState = (await httpRequest(port, 'GET', `/jobs/${symPkt.jobId}`)).json
    if (symState?.state === 'failed' || symState?.state === 'completed') break
  }
  assert.equal(symState?.state, 'failed')
  assert.match(String(symState?.error || ''), /regular file/i)
})

test('v336 verifyRemotePacket rejects non-object packets and non-finite expiresAtMs', () => {
  assert.equal(verifyRemotePacket(signRemotePacket('not-an-object', TEST_SECRET), TEST_SECRET).ok, false)
  assert.equal(verifyRemotePacket(signRemotePacket([1, 2], TEST_SECRET), TEST_SECRET).ok, false)
  const badExp = signRemotePacket({ jobId: 'j1', expiresAtMs: 'never' }, TEST_SECRET)
  assert.equal(verifyRemotePacket(badExp, TEST_SECRET).reason, 'packet-expired')
})

test('v336 studio-config-store hardens prototype pollution, subfolder traversal, endpoint URLs, and symlinks', (t) => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-v336-cfg-'))
  const outRoot = join(dir, 'outputs')
  t.after(() => rmSync(dir, { recursive: true, force: true }))

  loadStudioConfig(dir)

  // Non-object patch rejected
  assert.throws(() => updateStudioConfig([], dir), /plain object/i)
  assert.throws(() => updateStudioConfig(null, dir), /plain object/i)

  // Null-byte outputDir rejected
  assert.throws(() => updateStudioConfig({ outputDir: `${outRoot}\0bad` }, dir), /null byte/i)

  // Strict colab.endpoint validation
  assert.throws(() => updateStudioConfig({ colab: { endpoint: 'http://' } }, dir), /valid|http/i)
  assert.throws(() => updateStudioConfig({ colab: { endpoint: 'javascript:alert(1)' } }, dir), /http/i)
  assert.throws(() => updateStudioConfig({ colab: { endpoint: 'https://example.com\nX:1' } }, dir), /control/i)

  // Prototype pollution keys and non-boolean values stripped
  const polluted = JSON.parse('{"__proto__":{"polluted":true},"constructor":{"bad":true},"prototype":{"bad":true},"safeRule":true,"strRule":"nope"}')
  updateStudioConfig({ outputDir: outRoot, colab: { endpoint: 'https://worker.example.com' }, rules: polluted }, dir)
  persistRuleToggle('__proto__', true, dir)
  persistRuleToggle('good\0rule', true, dir)

  assert.equal(({}).polluted, undefined)
  const cfg = getStudioConfig()
  assert.equal(cfg.rules.safeRule, true)
  assert.equal(Object.prototype.hasOwnProperty.call(cfg.rules, 'strRule'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(cfg.rules, 'constructor'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(cfg.rules, 'prototype'), false)
  assert.equal(Object.prototype.hasOwnProperty.call(cfg.rules, 'good\0rule'), false)

  // File mode is 0600 on POSIX
  const cfgPath = getStudioConfigPath(dir)
  if (process.platform !== 'win32') {
    assert.equal(statSync(cfgPath).mode & 0o777, 0o600)
  }

  // Traversal subfolders sanitized
  const subRes = ensureOutputSubfolders(outRoot, ['../../escape', 'renders', 'bad/name', '..'])
  assert.deepEqual(subRes.subfolders, ['renders'])
  assert.equal(existsSync(join(dir, '..', 'escape')), false)

  // Array JSON config file on disk ignored cleanly
  writeFileSync(cfgPath, '["not","an","object"]', 'utf8')
  const loaded = loadStudioConfig(dir)
  assert.equal(Array.isArray(loaded), false)
  assert.equal(loaded.colab.endpoint, 'https://worker.example.com')

  // Symlinked config file refused on atomic write
  const realTarget = join(dir, 'outside.json')
  writeFileSync(realTarget, '{"untouched":true}', 'utf8')
  rmSync(cfgPath, { force: true })
  symlinkSync(realTarget, cfgPath)
  updateStudioConfig({ rules: { safeRule: false } }, dir)
  assert.equal(readFileSync(realTarget, 'utf8'), '{"untouched":true}')
})

test('v336 dual HTML mirrors remain byte-identical with zero external CDNs', () => {
  const pairs = [
    ['ui/preset-showcase.html', 'dsh-creative-orchestrator/ui/preset-showcase.html'],
    ['ui/production-dashboard.html', 'dsh-creative-orchestrator/ui/production-dashboard.html'],
  ]
  for (const [a, b] of pairs) {
    const bufA = readFileSync(join(REPO_ROOT, a))
    const bufB = readFileSync(join(REPO_ROOT, b))
    assert.equal(bufA.length, bufB.length, `${a} vs ${b} length mismatch`)
    assert.equal(
      createHash('sha256').update(bufA).digest('hex'),
      createHash('sha256').update(bufB).digest('hex'),
      `${a} vs ${b} sha256 mismatch`
    )
    const html = bufA.toString('utf8')
    assert.equal(/https?:\/\/(?:cdn\.|unpkg\.com|fonts\.googleapis\.com|cdnjs\.)/i.test(html), false, `${a} contains external CDN`)
  }
})
