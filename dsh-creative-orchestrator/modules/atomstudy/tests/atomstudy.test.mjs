import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'

test('atomstudy builtin module entrypoint exports valid contract (merged into orchestrator)', async () => {
  const pkg = JSON.parse(await readFile(new URL('../../../package.json', import.meta.url), 'utf8'))
  assert.equal(pkg.name, 'dsh-ultimate-creative-orchestrator')
  assert.equal(pkg.files.includes('modules'), true)
  const ver = pkg.peerDependencies?.['@deepseek-ai/schemastery'] || pkg.dependencies?.['@deepseek-ai/schemastery']
  assert.ok(ver && ver !== '*', 'schemastery version must be locked')

  const mod = await import('../index.js')
  assert.equal(typeof mod.apply, 'function')
  assert.ok(Array.isArray(mod.inject))
})

import { parseCloudflareLog, tunnelAction, tunnelStatus } from '../src/tunnel.js'

test('atomstudy_tunnel supports cloudflare log parsing, frpc status, login guide, and confirm gate', async () => {
  const parsed = parseCloudflareLog('INF +--- https://bright-star-2026.trycloudflare.com ---+')
  assert.equal(parsed.publicUrl, 'https://bright-star-2026.trycloudflare.com')

  const cfSt = await tunnelStatus({ provider: 'cloudflare', localPort: 3081 })
  assert.equal(cfSt.provider, 'cloudflare')
  assert.equal(cfSt.localPort, 3081)

  const frpSt = await tunnelStatus({ provider: 'frpc' })
  assert.equal(frpSt.provider, 'frpc')

  const blocked = await tunnelAction('stop', { provider: 'mefrp' })
  assert.equal(blocked.code, 'confirm-required')

  const loginGuide = await tunnelAction('login', { provider: 'mefrp' })
  assert.equal(loginGuide.ok, true)
  assert.equal(loginGuide.consoleUrl, 'https://www.mefrp.com/')
})
