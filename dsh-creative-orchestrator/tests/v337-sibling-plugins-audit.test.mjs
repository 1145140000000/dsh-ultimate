import assert from 'node:assert/strict'
import test from 'node:test'
import { readFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'

import { renderChatUiHtml } from '../modules/svg-motion/chat-ui-presets.js'
import { createSvgMotionBridge } from '../modules/svg-motion/bridge.js'
import { createAtomstudyRoutes, atomstudyEvents } from '../modules/atomstudy/src/webui.js'
import { credentialExport, CONFIRM_TOKEN } from '../modules/atomstudy/src/credential.js'
import { productMapping, tunnelAction } from '../modules/atomstudy/src/tunnel.js'

const REPO_ROOT = resolve(fileURLToPath(new URL('../..', import.meta.url)))

function makePostRequest(url, body, headers = {}) {
  return new Request(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body,
  })
}

test('v337 dsh-svg-motion chat-ui-presets escapes </script> and line separators in inline JSON payload', () => {
  const html = renderChatUiHtml({
    contactName: '</script><script>alert(1)</script>',
    modelBadge: 'v1\u2028\u2029&test',
    events: [{ type: 'bot_reply', text: 'hello </script> world' }],
  })
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/)
  assert.ok(scriptMatch)
  assert.equal(html.includes('</script><script>alert(1)</script>'), false)
  assert.equal(scriptMatch[1].includes('\\u003c/script\\u003e'), true)
  assert.equal(scriptMatch[1].includes('\u2028'), false)
  assert.equal(scriptMatch[1].includes('\u2029'), false)
})

test('v337 dsh-svg-motion bridge enforces 413 oversized payload and 400 non-object JSON', async () => {
  const settings = {
    writable: true,
    describe: () => [{ ns: 'dsh-svg-motion', revision: 1, value: { style: 'default' } }],
    mutate: async () => {},
  }
  const routes = createSvgMotionBridge(settings)
  const mutateRoute = routes.find((r) => r.path.endsWith('/mutate'))
  assert.ok(mutateRoute)

  const bigBody = JSON.stringify({ pad: 'a'.repeat(70 * 1024) })
  const resBig = await mutateRoute.fetch(makePostRequest('http://127.0.0.1/api/dsh-svg-motion-settings/mutate', bigBody))
  assert.equal(resBig.status, 413)

  const resArr = await mutateRoute.fetch(makePostRequest('http://127.0.0.1/api/dsh-svg-motion-settings/mutate', '[1,2,3]'))
  assert.equal(resArr.status, 400)
})

test('v337 dsh-atomstudy webui enforces 413, 400 non-object JSON, and strips CRLF in SSE event type', async () => {
  const routes = createAtomstudyRoutes({})
  const todoRoute = routes.find((r) => r.path.endsWith('/panel/todo'))
  const eventsRoute = routes.find((r) => r.path.endsWith('/events'))
  assert.ok(todoRoute && eventsRoute)

  const bigBody = JSON.stringify({ action: 'list', pad: 'x'.repeat(70 * 1024) })
  const resBig = await todoRoute.fetch(makePostRequest('http://127.0.0.1/api/dsh-atomstudy/panel/todo', bigBody))
  assert.equal(resBig.status, 413)

  const resPrim = await todoRoute.fetch(makePostRequest('http://127.0.0.1/api/dsh-atomstudy/panel/todo', '"str"'))
  assert.equal(resPrim.status, 400)

  const controller = new AbortController()
  const sseRes = eventsRoute.fetch(new Request('http://127.0.0.1/api/dsh-atomstudy/events', { signal: controller.signal }))
  const reader = sseRes.body.getReader()
  const firstChunk = await reader.read()
  assert.ok(firstChunk.value)
  atomstudyEvents.publish('ok\r\ndata: injected', { test: true })
  const secondChunk = await reader.read()
  const sseText = new TextDecoder().decode(secondChunk.value)
  controller.abort()
  assert.equal(sseText.includes('event: okdata: injected'), true)
  assert.equal(sseText.includes('event: ok\r\n'), false)
})

test('v337 dsh-atomstudy credentialExport rejects homedir prefix bypass and null bytes', async () => {
  const home = homedir()
  const bypass = `${home}2/evil.db`
  const r1 = await credentialExport({ target: 'chromium-logins', confirm: CONFIRM_TOKEN, dbPath: bypass })
  assert.equal(r1.ok, false)
  assert.equal(r1.code, 'path-rejected')

  const r2 = await credentialExport({ target: 'chromium-logins', confirm: CONFIRM_TOKEN, dbPath: `${home}/a\0b.db` })
  assert.equal(r2.ok, false)
  assert.equal(r2.code, 'path-rejected')
})

test('v337 dsh-atomstudy tunnel rejects null-byte root and leading-dash frpc configPath', async () => {
  const m = await productMapping({ root: '/tmp/ok\0bad' })
  assert.equal(m.ok, false)
  assert.equal(m.code, 'invalid-root')

  const a = await tunnelAction('start', { provider: 'frpc', configPath: '-v' })
  assert.equal(a.ok, false)
  assert.equal(a.code, 'invalid-config-path')
})

test('v337 dual HTML mirrors remain byte-identical with zero external CDNs', () => {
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
