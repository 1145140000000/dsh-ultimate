import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { request as httpRequest } from 'node:http'
import { startCreativeWebUiServer } from '../lib/webui-server.js'
import { apply } from '../index.js'

function rawGet(port, path, headers = {}) {
  return new Promise((resolve, reject) => {
    const req = httpRequest({ hostname: '127.0.0.1', port, path, method: 'GET', headers }, res => {
      let body = ''
      res.on('data', c => { body += c })
      res.on('end', () => resolve({ status: res.statusCode, body }))
    })
    req.on('error', reject)
    req.end()
  })
}

test('webui-server enforces loopback-only default, host/origin checks, method limits, path traversal block and clean errors', async t => {
  await assert.rejects(startCreativeWebUiServer({ host: '0.0.0.0', port: 0 }), /non-loopback/)

  const root = await mkdtemp(join(tmpdir(), 'dsh-sec-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const api = apply({ logger: { info: () => {}, warn: () => {} } }, { dataRoot: root, enableWebUI: true, webUiPort: 0 })
  t.after(() => api.dispose())
  const status = await api.webUiReady

  // Valid theme module & workflows & audio & health
  const themeRes = await fetch(`${status.url}ui/theme/theme-engine.js`)
  assert.equal(themeRes.status, 200)
  assert.match(await themeRes.text(), /createThemeEngine/)

  const wfRes = await fetch(`${status.url}api/studio/workflows`)
  assert.equal(wfRes.status, 200)
  assert.ok((await wfRes.json()).workflows.length > 0)

  const audioRes = await fetch(`${status.url}api/studio/audio`)
  assert.equal(audioRes.status, 200)
  assert.deepEqual((await audioRes.json()).projects, [])

  // Path traversal blocked
  const trav = await fetch(`${status.url}ui/theme/..%2F..%2Fpackage.json`)
  assert.equal(trav.status, 404)

  // Method not allowed
  const postRes = await fetch(`${status.url}api/studio/health`, { method: 'POST' })
  assert.equal(postRes.status, 405)

  // Forbidden Host / Origin
  const badHost = await rawGet(status.port, '/api/studio/health', { Host: 'evil.example.com' })
  assert.equal(badHost.status, 403)
  const badOrigin = await rawGet(status.port, '/api/studio/health', { Origin: 'https://evil.example.com' })
  assert.equal(badOrigin.status, 403)

  // Oversized URL
  const longUrl = await rawGet(status.port, '/api/studio/health?' + 'a'.repeat(2100))
  assert.equal(longUrl.status, 414)
})

test('webui-server serves allowlisted Nachoneko assets & manifest and blocks traversal', async t => {
  const { existsSync } = await import('node:fs')
  const { resolve } = await import('node:path')
  const root = await mkdtemp(join(tmpdir(), 'dsh-assets-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const api = apply({ logger: { info: () => {}, warn: () => {} } }, { dataRoot: root, enableWebUI: true, webUiPort: 0 })
  t.after(() => api.dispose())
  const status = await api.webUiReady

  const hasHeroWebp = existsSync(resolve(new URL('../assets/themes/nachoneko/characters/hero-welcome.webp', import.meta.url).pathname))
  const hero = await fetch(`${status.url}assets/themes/nachoneko/characters/hero-welcome.webp`)
  if (hasHeroWebp) {
    assert.equal(hero.status, 200)
    assert.equal(hero.headers.get('content-type'), 'image/webp')
    assert.ok((await hero.arrayBuffer()).byteLength > 10000)
    const portrait = await fetch(`${status.url}assets/themes/nachoneko/characters/assistant-portrait.webp`)
    assert.equal(portrait.status, 200)
  } else {
    // Open-source / reborn archives omit copyrighted character WebP binaries; route must fail closed (404).
    assert.equal(hero.status, 404)
  }

  const manifestRes = await fetch(`${status.url}assets/themes/nachoneko/manifest.json`)
  assert.equal(manifestRes.status, 200)
  const manifest = await manifestRes.json()
  assert.ok(Array.isArray(manifest.assets) && manifest.assets.length >= 6)
  for (const item of manifest.assets) {
    assert.equal(typeof item.exists, 'boolean')
    if (hasHeroWebp) assert.equal(existsSync(resolve(import.meta.dirname || new URL('.', import.meta.url).pathname, '..', '..', 'assets', 'themes', 'nachoneko', item.file)), true)
  }

  const trav = await fetch(`${status.url}assets/themes/nachoneko/..%2F..%2Fpackage.json`)
  assert.equal(trav.status, 404)
})
