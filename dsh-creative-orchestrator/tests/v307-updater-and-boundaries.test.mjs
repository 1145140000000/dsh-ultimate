import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'
import { buildLayeredParallaxManifest } from '../lib/see-through-bridge.js'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const pkgRoot = path.resolve(__dirname, '..')
const repoRoot = path.resolve(pkgRoot, '..')

const readText = (p) => fs.readFileSync(p, 'utf8')

test('v3.0.7 renderUpdate discloses atom-fallback and redirect-fallback honestly + mirrors match', () => {
  for (const name of ['production-dashboard.html', 'preset-showcase.html']) {
    const a = fs.readFileSync(path.join(repoRoot, 'ui', name))
    const b = fs.readFileSync(path.join(pkgRoot, 'ui', name))
    assert.equal(Buffer.compare(a, b), 0, `${name} mirrors must stay byte-identical`)
  }
  const pd = readText(path.join(pkgRoot, 'ui', 'production-dashboard.html'))
  assert.match(pd, /id="updatePanel"/)
  assert.match(pd, /sourceKind === 'atom-fallback'/)
  assert.match(pd, /sourceKind === 'redirect-fallback'/)
  assert.match(pd, /rateLimitFallback/)
  assert.match(pd, /SHA-256/)

  // Run renderUpdate() in VM to confirm fallback notice renders without throwing
  const start = pd.indexOf('function renderUpdate(')
  const end = pd.indexOf('\nasync function loadUpdate()', start)
  assert.ok(start > 0 && end > start, 'renderUpdate function must exist')
  const fnSrc = pd.slice(start, end)
  const els = new Map()
  const getEl = (id) => {
    if (!els.has(id)) els.set(id, { textContent: '', innerHTML: '', style: {}, disabled: false })
    return els.get(id)
  }
  const sandbox = {
    $: getEl,
    esc: (v) => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'),
    fmtTime: (v) => String(v || ''),
    state: { update: null },
  }
  vm.runInNewContext(`${fnSrc}\nglobalThis.__renderUpdate = renderUpdate;`, sandbox)
  sandbox.__renderUpdate({
    ok: true,
    currentVersion: '3.0.6',
    latestVersion: '3.0.7',
    updateAvailable: true,
    sourceKind: 'atom-fallback',
    rateLimitFallback: true,
    release: { tag: 'v3.0.7', htmlUrl: 'https://github.com/1145140000000/dsh-ultimate/releases/tag/v3.0.7' },
  })
  assert.match(getEl('updateNotes').innerHTML, /Atom 订阅兜底/)
  assert.match(getEl('updateNotes').innerHTML, /SHA-256/)
  assert.match(getEl('updateMeta').textContent, /来源 atom-fallback/)

  sandbox.__renderUpdate({
    ok: true,
    currentVersion: '3.0.6',
    latestVersion: '3.0.7',
    updateAvailable: true,
    sourceKind: 'redirect-fallback',
    rateLimitFallback: true,
  })
  assert.match(getEl('updateNotes').innerHTML, /重定向兜底/)
  assert.match(getEl('updateMeta').textContent, /来源 redirect-fallback/)
})

test('v3.0.7 /api/studio/renders and /api/studio/projects-overview survive corrupted cli-runs.json', async () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'dsh-v307-corrupt-'))
  fs.writeFileSync(path.join(tmp, 'cli-runs.json'), '{broken json!!!')
  const server = await startCreativeWebUiServer({
    host: '127.0.0.1',
    port: 0,
    dataRoot: tmp,
    createDashboardBridge: () => ({
      getProductionBoard: async () => ({ ok: true, tasks: [] }),
      listProjects: async () => ({ ok: true, projects: [] }),
      listRenderJobs: async () => ({ ok: true, jobs: [] }),
      getTaskEvents: async () => ({ ok: true, events: [] }),
    }),
  })
  try {
    const r1 = await fetch(`${server.url}api/studio/renders`)
    assert.equal(r1.status, 200)
    const j1 = await r1.json()
    assert.equal(j1.ok, true)
    assert.deepEqual(j1.cliRuns, [])

    const r2 = await fetch(`${server.url}api/studio/projects-overview`)
    assert.equal(r2.status, 200)
    const j2 = await r2.json()
    assert.equal(j2.ok, true)
    assert.deepEqual(j2.activeRuns, [])
  } finally {
    await server.close()
    fs.rmSync(tmp, { recursive: true, force: true })
  }
})

test('v3.0.7 buildLayeredParallaxManifest handles non-finite/negative dims, zSpacing, and whitespace names', () => {
  const manifest = buildLayeredParallaxManifest({
    canvasWidth: Infinity,
    canvasHeight: -1080,
    zSpacing: -2,
    layers: [
      { id: '   ', name: '   ', depth: Number.NaN, width: 0, height: -5 },
      { name: 'fg', depth: Infinity, order: 1, opacity: 5 },
    ],
  })
  assert.equal(manifest.canvas.width, 1920)
  assert.equal(manifest.canvas.height, 1080)
  assert.equal(manifest.zSpacing, 0.25)
  assert.equal(manifest.layers.length, 2)
  assert.equal(manifest.layers[0].id, 'layer_0')
  assert.equal(manifest.layers[0].name, 'layer_0')
  assert.equal(Number.isFinite(manifest.layers[0].depth), true)
  assert.equal(manifest.layers[0].width, 1)
  assert.equal(manifest.layers[0].height, 1)
  assert.equal(Number.isFinite(manifest.layers[1].depth), true)
  assert.equal(manifest.layers[1].opacity, 1)
})
