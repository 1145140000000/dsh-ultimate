import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { startLocalAssetServer } from '../lib/local-asset-server.js'
import { buildSequentialPhysicsTrailsHtml } from '../lib/sequential-renderer.js'

test('DSH 3.0 package.json declares modern npm dependencies (three r170+, gsap, matter-js, roughjs, lottie-web, fontsource)', async () => {
  const pkg = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'))
  assert.match(pkg.version, /^3\.0\.0(?:-|$)/)
  assert.ok(pkg.dependencies.three)
  assert.ok(pkg.dependencies.gsap)
  assert.ok(pkg.dependencies.animejs)
  assert.ok(pkg.dependencies['matter-js'])
  assert.ok(pkg.dependencies.roughjs)
  assert.ok(pkg.dependencies['lottie-web'])
  assert.ok(pkg.dependencies['@fontsource/inter'])
  assert.ok(pkg.dependencies['@fontsource/noto-sans-sc'])
})

test('local-asset-server: serves static assets over 127.0.0.1 and blocks path traversal', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh3-asset-srv-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await writeFile(join(dir, 'sample.txt'), 'hello-dsh-3', 'utf8')

  const srv = await startLocalAssetServer({ roots: { assets: dir } })
  t.after(() => srv.close())

  const okRes = await fetch(`${srv.baseUrl}/assets/sample.txt`)
  assert.equal(okRes.status, 200)
  assert.equal(await okRes.text(), 'hello-dsh-3')

  const travRes = await fetch(`${srv.baseUrl}/assets/..%2Fetc%2Fpasswd`)
  assert.ok(travRes.status === 403 || travRes.status === 404)
})

test('sequential-renderer: generates window.stepFrame(dt) stateful particle trail scene', () => {
  const html = buildSequentialPhysicsTrailsHtml({ title: 'MOMENTUM 3.0', durationSec: 4 })
  assert.ok(html.includes('window.stepFrame'))
  assert.ok(html.includes('window.renderFrame'))
  assert.ok(html.includes('rgba(8, 9, 12, 0.14)'))
})

test('local-asset-server: enforces per-session token and omits wildcard CORS', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh3-asset-auth-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  await writeFile(join(dir, 'secret.txt'), 'token-ok', 'utf8')

  const srv = await startLocalAssetServer({ roots: { assets: dir } })
  t.after(() => srv.close())

  const unauthRes = await fetch(`${srv.rawBaseUrl}/assets/secret.txt`)
  assert.equal(unauthRes.status, 401)

  const okRes = await fetch(`${srv.baseUrl}/assets/secret.txt`)
  assert.equal(okRes.status, 200)
  assert.equal(okRes.headers.get('access-control-allow-origin'), null)
  assert.equal(await okRes.text(), 'token-ok')
})

test('asset-fetcher: blocks SSRF redirects, private DNS records, and oversized streams', async t => {
  const { fetchPublicAssetToMediaRoot, isBlockedIpAddress } = await import('../lib/asset-fetcher.js')
  const dir = await mkdtemp(join(tmpdir(), 'dsh3-ssrf-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  assert.equal(isBlockedIpAddress('::ffff:127.0.0.1'), true)
  assert.equal(isBlockedIpAddress('::ffff:7f00:1'), true)
  assert.equal(isBlockedIpAddress('10.0.0.1'), true)
  assert.equal(isBlockedIpAddress('93.184.216.34'), false)

  await assert.rejects(
    () => fetchPublicAssetToMediaRoot({
      url: 'https://public.example.com/start.png',
      allowedRoots: [dir],
      enforceDns: false,
      fetchImpl: async () => new Response('', {
        status: 302,
        headers: { location: 'http://127.0.0.1:8080/internal.png' },
      }),
    }),
    /blocked private or loopback/,
  )

  await assert.rejects(
    () => fetchPublicAssetToMediaRoot({
      url: 'https://rebind.example.com/a.png',
      allowedRoots: [dir],
      enforceDns: true,
      lookupFn: async () => [{ address: '10.10.0.8', family: 4 }],
      fetchImpl: async () => new Response('ok'),
    }),
    /blocked private or loopback/,
  )

  // R14-03: injection seam removed; hostile fetchImpl ignored, DNS enforced
  await assert.rejects(
    () => fetchPublicAssetToMediaRoot({
      url: 'https://cdn.example.com/huge.png',
      allowedRoots: [dir],
      maxBytes: 16,
      enforceDns: false,
      fetchImpl: async () => new Response(new Uint8Array(64), {
        status: 200,
        headers: { 'content-type': 'image/png' },
      }),
    }),
    /blocked private or loopback|DNS resolution/,
  )
})

test('visual-narrative-composer: handles full-bleed-footage explicitly and flags unbound degradation', async () => {
  const { composeVisualNarrativeHtml } = await import('../lib/visual-narrative-composer.js')
  const plan = {
    title: 'Footage Test',
    rendererContract: { fps: 30, frames: 60 },
    shots: [
      { id: 'S1', title: 'Real Shot', purpose: 'Show footage', visualMetaphor: 'city', startFrame: 0, endFrameExclusive: 30, visualGrammar: { mode: 'full-bleed-footage' } },
      { id: 'S2', title: 'Missing Shot', purpose: 'Fallback', visualMetaphor: 'sky', startFrame: 30, endFrameExclusive: 60, visualGrammar: { mode: 'full-bleed-footage' } },
    ],
  }
  const res = composeVisualNarrativeHtml(plan, {
    shotContent: {
      S1: { imageDataUri: 'data:image/png;base64,AAAA' },
    },
  })
  assert.equal(res.degraded, true)
  assert.equal(res.degradedShots.length, 1)
  assert.equal(res.degradedShots[0].id, 'S2')
  assert.ok(res.html.includes("mode === 'full-bleed-footage'"))
  assert.ok(res.html.includes('<image href='))
})
