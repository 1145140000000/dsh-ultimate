import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const pkgRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(pkgRoot, '..')

const readText = (p) => fs.readFileSync(p, 'utf8')

test('v3.0.11 dashboard mutating requests consistently carry CSRF token and surface HTTP errors', () => {
  const pd = readText(path.join(pkgRoot, 'ui', 'production-dashboard.html'))
  const ws = readText(path.join(pkgRoot, 'lib', 'webui-server.js'))

  // Bridge injects x-dsh-csrf-token on mutating methods and throws on !r.ok
  assert.match(ws, /headers\['x-dsh-csrf-token'\]\s*=\s*csrfToken/)
  assert.match(ws, /post:\s*\(ep,\s*body\)\s*=>\s*req\(ep,\s*\{\s*method:\s*'POST'/)

  // Dashboard high-level actions use api.post
  assert.match(pd, /api\.post\('\/api\/studio\/update'/)
  assert.match(pd, /api\.post\('\/api\/studio\/cli-runs\/prune'\)/)

  // apiFetch uses b.req (not non-existent b.get), attaches CSRF header, and throws on !r.ok
  const coreSrc = readText(path.join(pkgRoot, 'ui', 'dsh-core.js'))
  const m = coreSrc.match(/const apiFetch = async \(url, opts\) => \{[\s\S]*?\n  \};/)
  assert.ok(m, 'apiFetch must exist')
  const body = m[0]
  assert.equal(body.includes('b.get('), false, 'apiFetch must not call non-existent bridge.get()')
  assert.match(body, /typeof b\.req === 'function'/)
  assert.match(body, /headers\['x-dsh-csrf-token'\] = window\.__DSH_CSRF_TOKEN__/)
  assert.match(body, /if \(!r\.ok\)/)
  assert.match(body, /throw new Error\(msg\)/)
})

test('v3.0.11 preset-showcase <-> dashboard postMessage passes copied status and same-origin targetOrigin', () => {
  for (const name of ['production-dashboard.html', 'preset-showcase.html']) {
    const a = fs.readFileSync(path.join(repoRoot, 'ui', name))
    const b = fs.readFileSync(path.join(pkgRoot, 'ui', name))
    assert.equal(Buffer.compare(a, b), 0, `${name} mirrors must stay byte-identical`)
  }
  const ps = readText(path.join(pkgRoot, 'ui', 'preset-showcase.html'))
  const pd = readText(path.join(pkgRoot, 'ui', 'production-dashboard.html'))

  assert.match(ps, /window\.location\?\.origin && window\.location\.origin !== 'null'/)
  assert.match(ps, /postMessage\(\{ type: 'dsh-preset-prompt', prompt: text, copied: Boolean\(ok\) \}, targetOrigin\)/)
  assert.match(pd, /e\.data\.copied === false/)
  assert.match(pd, /id="updatePanel"/)
})
