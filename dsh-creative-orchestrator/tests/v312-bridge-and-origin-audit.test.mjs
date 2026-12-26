import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const pkgRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(pkgRoot, '..')

const readText = (p) => fs.readFileSync(p, 'utf8')

test('v3.0.12 all DSHDashboardBridge/api method calls match exposed surface', () => {
  const ws = readText(path.join(pkgRoot, 'lib', 'webui-server.js'))
  const pd = readText(path.join(pkgRoot, 'ui', 'production-dashboard.html'))

  const m = ws.match(/window\.DSHDashboardBridge\s*=\s*\{([\s\S]*?)\n  \};/)
  assert.ok(m, 'DSHDashboardBridge definition must exist')
  const exposed = new Set([...m[1].matchAll(/^\s{4}([A-Za-z_][A-Za-z0-9_]*)\s*[,:]/gm)].map((x) => x[1]))

  const used = new Set()
  for (const pat of [
    /\bDSHDashboardBridge\.([A-Za-z_][A-Za-z0-9_]*)/g,
    /\bapi\?\.([A-Za-z_][A-Za-z0-9_]*)/g,
    /\bapi\.([A-Za-z_][A-Za-z0-9_]*)/g,
  ]) {
    for (const hit of pd.matchAll(pat)) used.add(hit[1])
  }
  const missing = [...used].filter((k) => !exposed.has(k))
  assert.deepEqual(missing, [], `Missing bridge methods called by dashboard: ${missing.join(', ')}`)
})

test('v3.0.12 /api/studio/renders uses api.req() and postMessage validates origin and source', () => {
  for (const name of ['production-dashboard.html', 'preset-showcase.html']) {
    const a = fs.readFileSync(path.join(repoRoot, 'ui', name))
    const b = fs.readFileSync(path.join(pkgRoot, 'ui', name))
    assert.equal(Buffer.compare(a, b), 0, `${name} mirrors must stay byte-identical`)
  }
  const pd = readText(path.join(pkgRoot, 'ui', 'production-dashboard.html'))
  assert.equal(pd.includes("fetch('/api/studio/renders')"), false, 'renders fetch must go through api.req() for host-proxy compatibility')
  assert.match(pd, /api\.req\('\/api\/studio\/renders'\)/)
  assert.match(pd, /const frame = document\.getElementById\('presetShowcaseFrame'\)/)
  assert.match(pd, /e\.origin === 'null' && location\.origin === 'null'/)
  assert.match(pd, /e\.source === frame\.contentWindow/)
  assert.match(pd, /id="updatePanel"/)
})
