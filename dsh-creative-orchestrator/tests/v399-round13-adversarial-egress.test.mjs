import assert from 'node:assert/strict'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { guardedFetchAdapter } from '../lib/egress-guard.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const loopbackAdapter = (extra = {}) => guardedFetchAdapter({
  purpose: 'test-loopback', allowPrivateNetwork: true, allowHttp: true, timeoutMs: 5000, ...extra,
})

async function withServer(handler, fn) {
  const server = createServer(handler)
  await new Promise(r => server.listen(0, '127.0.0.1', r))
  try { return await fn(`http://127.0.0.1:${server.address().port}`) }
  finally { server.close() }
}

test('R13 adapter: authorizationId must be purpose-bound', () => {
  assert.throws(() => guardedFetchAdapter({ purpose: 'a', authorizationId: 'webhook-notifier' }), /purpose-bound/)
  assert.throws(() => guardedFetchAdapter({ purpose: 'a', authorizationId: 'ab' }), /purpose-bound/)
  assert.equal(typeof guardedFetchAdapter({ purpose: 'a', authorizationId: 'a:task-1' }), 'function')
  assert.equal(typeof guardedFetchAdapter({ purpose: 'a' }), 'function')
})

test('R13 adapter: redirect error/manual/follow semantics', async () => {
  await withServer((req, res) => {
    if (req.url === '/redir') { res.writeHead(302, { location: '/ok' }); res.end() }
    else { res.writeHead(200, { 'content-type': 'text/plain' }); res.end('ok') }
  }, async (base) => {
    const f = loopbackAdapter()
    await assert.rejects(() => f(`${base}/redir`, { redirect: 'error' }), e => e.code === 'egress-redirect-refused')
    const manual = await f(`${base}/redir`, { redirect: 'manual' })
    assert.equal(manual.status, 302)
    assert.equal(manual.headers.get('location'), '/ok')
    const followed = await f(`${base}/redir`)
    assert.equal(followed.status, 200)
    assert.equal(await followed.text(), 'ok')
  })
})

test('R13 adapter: body cap enforced during receive, abort pre-check', async () => {
  await withServer((req, res) => { res.writeHead(200); res.end('x'.repeat(100000)) }, async (base) => {
    const f = loopbackAdapter({ maxBodyBytes: 1024 })
    await assert.rejects(() => f(`${base}/big`), e => e.code === 'egress-body-too-large')
    const ac = new AbortController(); ac.abort()
    await assert.rejects(() => loopbackAdapter()(`${base}/big`, { signal: ac.signal }), e => e.code === 'egress-aborted')
  })
})

test('R13 adapter: private destination refused without explicit allowPrivateNetwork', async () => {
  const f = guardedFetchAdapter({ purpose: 'test-public', allowHttp: true, timeoutMs: 3000 })
  await assert.rejects(() => f('http://127.0.0.1:9/'), e => typeof e.code === 'string' && e.code.startsWith('egress'))
})

test('R13 migration: no global fetch default anywhere (R14 closed asset-fetcher)', () => {
  const offenders = []
  const scan = (dir) => {
    for (const name of readdirSync(dir).sort()) {
      const p = join(dir, name)
      if (statSync(p).isDirectory()) { scan(p); continue }
      if (!p.endsWith('.js')) continue
      if (readFileSync(p, 'utf8').includes('globalThis.fetch')) offenders.push(relative(root, p))
    }
  }
  scan(join(root, 'lib'))
  assert.deepEqual(offenders, []) // R14-03: asset-fetcher seam removed too
  for (const f of ['lib/external-providers.js', 'lib/deepseek-web.js', 'lib/github-updater.js',
    'lib/motion-libs.js', 'lib/multi-ai-webchannel.js', 'lib/tsov-bridge.js',
    'lib/registrars/post-and-pipeline-tools.js']) {
    assert.match(readFileSync(join(root, f), 'utf8'), /guardedFetchAdapter/, `${f} must default to guarded adapter`)
  }
})

test('R13 registration: createTools alternate entry enforces integrity gate', () => {
  const src = readFileSync(join(root, 'index.js'), 'utf8')
  assert.match(src, /integrityGate/)
  assert.match(src, /if \(!gate\.ok\) return \[\]/)
})
