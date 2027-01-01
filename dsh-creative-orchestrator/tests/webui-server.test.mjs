import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { apply } from '../index.js'
import { request as httpRequest } from 'node:http'

test('creative-orchestrator starts Web UI on startup, logs port to terminal logger, serves studio HTML/API and disposes cleanly', async t => {
  const root = await mkdtemp(join(tmpdir(), 'dsh-webui-'))
  t.after(() => rm(root, { recursive: true, force: true }))
  const logs = []
  const registeredTools = new Map()
  const registeredRoutes = []
  const promptSections = []
  const promptContexts = []
  const ctx = {
    logger: { info: msg => logs.push(String(msg)), warn: msg => logs.push(String(msg)) },
    tools: { register: tool => { registeredTools.set(tool.name, tool); return () => registeredTools.delete(tool.name) } },
    systemPrompt: {
      section: sec => { promptSections.push(sec); return () => {} },
      context: c => { promptContexts.push(c); return () => {} },
    },
    inject: (deps, cb) => cb({
      connection: { fetch: { register: route => { registeredRoutes.push(route); return () => {} } } },
    }),
  }

  const api = apply(ctx, { dataRoot: root, enableWebUI: true, webUiPort: 0, pipelineMode: 'studio' })
  t.after(() => api.dispose())

  const status = await api.webUiReady
  assert.equal(status.ok, true)
  assert.ok(Number.isInteger(status.port) && status.port > 0)
  assert.match(status.url, /^http:\/\/127\.0\.0\.1:\d+\/$/)
  assert.ok(logs.some(line => line.includes('Web UI listening on') && line.includes(String(status.port))))

const staticAssets = [
  ['dsh-styles-core.css', 'text/css; charset=utf-8'],
  ['dsh-styles-panels.css', 'text/css; charset=utf-8'],
  ['dsh-core.js', 'application/javascript; charset=utf-8'],
  ['dsh-panels.js', 'application/javascript; charset=utf-8'],
  ['dsh-panel-index.js', 'application/javascript; charset=utf-8'],
  ...Array.from(
    { length: 8 },
    (_, i) => [
      `dsh-panel-shard-${i}.js`,
      'application/javascript; charset=utf-8',
    ]
  ),
  ['dsh-data-index.js', 'application/javascript; charset=utf-8'],
  ...Array.from(
    { length: 8 },
    (_, i) => [
      `dsh-data-shard-${i}.js`,
      'application/javascript; charset=utf-8',
    ]
  ),
]

assert.equal(staticAssets.length, 22)

for (const [file, expectedMime] of staticAssets) {
  const url = new URL(file, status.url).href

  const getResponse = await fetch(url)
  assert.equal(getResponse.status, 200, `GET ${file}`)
  assert.equal(
    getResponse.headers.get('content-type'),
    expectedMime,
    `GET MIME ${file}`
  )
  assert.equal(
    getResponse.headers.get('x-content-type-options'),
    'nosniff',
    `GET nosniff ${file}`
  )

  const headResponse = await fetch(url, { method: 'HEAD' })
  assert.equal(headResponse.status, 200, `HEAD ${file}`)
  assert.equal(
    headResponse.headers.get('content-type'),
    expectedMime,
    `HEAD MIME ${file}`
  )
  assert.equal(
    headResponse.headers.get('x-content-type-options'),
    'nosniff',
    `HEAD nosniff ${file}`
  )
}

const missingStaticAssets = [
  'dsh-static-data.js',
  'dsh-styles.css',
  'dsh-panel-templates.js',
  'dsh-panel-shard-8.js',
  'dsh-data-shard-8.js',
]

for (const file of missingStaticAssets) {
  const response = await fetch(new URL(file, status.url))
  assert.equal(response.status, 404, `GET retired ${file}`)
  assert.match(
    response.headers.get('content-type') || '',
    /application\/json/i,
    `404 JSON MIME ${file}`
  )
  assert.deepEqual(
    await response.json(),
    { ok: false, error: 'static asset not found' },
    `404 JSON body ${file}`
  )
}

// 编码斜杠，避免 URL 构造器在请求发出前先规范化 ../。
const traversalResponse = await fetch(
  new URL('/%2e%2e%2fdsh-core.js', status.url)
)
assert.equal(traversalResponse.status, 404, 'encoded traversal')
assert.match(
  traversalResponse.headers.get('content-type') || '',
  /application\/json/i,
  'encoded traversal JSON MIME'
)
// GPT r14-1: encoded traversal unified to the static-asset 404 body.
assert.deepEqual(
  await traversalResponse.json(),
  { ok: false, error: 'static asset not found' },
  'encoded traversal JSON body'
)

const staticTraversalPaths = [
  '/%2e%2e%2fdsh-core.js',
  '/%2e%2e/dsh-core.js',
  '/ui%2fstatic%2fdsh-core.js',
  '/ui/static/%2e%2e/dsh-core.js',
  '/%252e%252e%252fdsh-core.js',
];

// Adaptation (merge-time): fetch/URL normalizes '/%2e%2e/dsh-core.js' to
// '/dsh-core.js' before sending (legit 200), so GPT's paths must go over
// raw HTTP to reach the server encoded as written.
async function rawGet(path) {
  const base = new URL(status.url);
  return await new Promise((resolvePromise, reject) => {
    const req = httpRequest(
      { hostname: base.hostname, port: base.port, path, method: 'GET' },
      (res) => {
        const chunks = [];
        res.on('data', (chunk) => chunks.push(chunk));
        res.on('end', () => resolvePromise({
          status: res.statusCode,
          json: async () => JSON.parse(Buffer.concat(chunks).toString('utf8')),
        }));
      },
    );
    req.on('error', reject);
    req.end();
  });
}

for (const path of staticTraversalPaths) {
  const response = await rawGet(path);

  assert.equal(response.status, 404, path);
  assert.deepEqual(await response.json(), {
    ok: false,
    error: 'static asset not found',
  });
}

const ordinaryUnknownPaths = [
  '/api/definitely-not-a-real-route',
  '/definitely-not-a-real-page',
];

for (const path of ordinaryUnknownPaths) {
  const response = await fetch(new URL(path, status.url));

  assert.equal(response.status, 404, path);
  assert.deepEqual(await response.json(), {
    ok: false,
    error: 'not found',
  });
}

// GPT r14 schemastery guard B: production sources must not reference the
// test-only stub URL (normal schemastery import stays allowed).
for (const file of [
  'modules/atomstudy/index.js',
  'modules/svg-motion/index.js',
]) {
  // Adaptation (merge-time): this file imports async readFile only and
  // has no ORCH_ROOT; resolve relative to the test file instead.
  const source = await readFile(resolve(import.meta.dirname, '..', file), 'utf8');

  assert.doesNotMatch(
    source,
    /mock-schemastery:\/\//,
    `${file} must not reference the test-only Schemastery stub`,
  );
}

  const toolResult = await registeredTools.get('creative_webui_status').execute({})
  assert.equal(toolResult.port, status.port)
  assert.equal(toolResult.settingsSectionId, 'creative-studio')

  const htmlRes = await fetch(status.url)
  assert.equal(htmlRes.status, 200)
  const html = await htmlRes.text()
  assert.match(html, /DSH Ultimate/)
  assert.match(html, /DSHDashboardBridge/)

  const pluginsRes = await fetch(`${status.url}api/studio/plugins`)
  assert.equal(pluginsRes.status, 200)
  const pluginsData = await pluginsRes.json()
  assert.equal(pluginsData.pluginCount, 5)

  const boardRes = await fetch(`${status.url}api/studio/board`)
  assert.equal(boardRes.status, 200)

  // Verify host connection bridge routes for Settings match deepseek-harness Connection.fetch.register contract
  const routeKey = route =>
    `${[...(route.methods || [])].map(m => String(m).toUpperCase()).sort().join(',')} ${route.path}`
  const routeKeys = registeredRoutes.map(routeKey)
  assert.equal(
    new Set(routeKeys).size,
    routeKeys.length,
    'duplicate route registrations detected'
  )
  const requiredRoutes = [
    '/api/dsh-creative-orchestrator/update',
    '/api/dsh-creative-orchestrator/webui',
    '/api/dsh-creative-orchestrator/asset',
    '/api/dsh-creative-orchestrator/studio',
    '/api/dsh-creative-orchestrator/studio-api',
  ]
  for (const route of requiredRoutes) {
    assert.ok(
      registeredRoutes.some(r => r.path === route),
      `required route missing: ${route}`
    )
  }
  for (const r of registeredRoutes) {
    assert.ok(r.path.startsWith('/api/'), `route path must start with /api/: ${r.path}`)
    assert.ok(Array.isArray(r.methods) && r.methods.length > 0, `route must declare methods: ${r.path}`)
    assert.equal(r.requestBody, 'buffered', `route must declare requestBody='buffered': ${r.path}`)
  }
  const { existsSync } = await import('node:fs')
  const hasCozyWebp = existsSync(resolve(new URL('../assets/themes/nachoneko/characters/cozy-frame.webp', import.meta.url).pathname))
  const cozyRes = await fetch(`${status.url}assets/themes/nachoneko/characters/cozy-frame.webp`)
  if (hasCozyWebp) {
    assert.equal(cozyRes.status, 200)
    assert.match(cozyRes.headers.get('content-type') || '', /image\/webp/)
  } else {
    assert.equal(cozyRes.status, 404)
  }

  for (const vidPath of ['assets/themes/nachoneko/videos/standee-loop.mp4', 'assets/themes/nachoneko/videos/assistant-live.mp4']) {
    const hasVid = existsSync(resolve(new URL(`../${vidPath}`, import.meta.url).pathname))
    const vRes = await fetch(`${status.url}${vidPath}`)
    if (hasVid) {
      assert.equal(vRes.status, 200)
      assert.match(vRes.headers.get('content-type') || '', /video\/mp4/)
      const rangeRes = await fetch(`${status.url}${vidPath}`, { headers: { Range: 'bytes=0-1023' } })
      assert.equal(rangeRes.status, 206)
      assert.match(rangeRes.headers.get('content-range') || '', /^bytes 0-1023\/\d+$/)
    } else {
      assert.equal(vRes.status, 404)
    }
  }

  const webuiRoute = registeredRoutes.find(r => r.path === '/api/dsh-creative-orchestrator/webui')
  assert.ok(webuiRoute)
  const routeRes = await webuiRoute.fetch(new Request('http://localhost/api/dsh-creative-orchestrator/webui'))
  const routeJson = await routeRes.json()
  assert.equal(routeJson.port, status.port)

  const assetRoute = registeredRoutes.find(r => r.path === '/api/dsh-creative-orchestrator/asset')
  assert.ok(assetRoute)
  const hasHeroAsset = existsSync(resolve(new URL('../assets/themes/nachoneko/characters/hero-welcome.webp', import.meta.url).pathname))
  const heroAssetRes = await assetRoute.fetch(new Request('http://localhost/api/dsh-creative-orchestrator/asset?file=characters/hero-welcome.webp'))
  assert.equal(heroAssetRes.status, hasHeroAsset ? 200 : 404)
  if (hasHeroAsset) assert.match(heroAssetRes.headers.get('content-type') || '', /image\/webp/)

  const studioRoute = registeredRoutes.find(r => r.path === '/api/dsh-creative-orchestrator/studio')
  const studioHtml = await (await studioRoute.fetch(new Request('http://localhost/api/dsh-creative-orchestrator/studio'))).text()
  assert.match(studioHtml, /\/api\/dsh-creative-orchestrator\/asset\?file=characters\/hero-welcome\.webp/)
  assert.ok(!studioHtml.includes("from '/ui/theme/"))

  const studioApiRoute = registeredRoutes.find(r => r.path === '/api/dsh-creative-orchestrator/studio-api')
  assert.ok(studioApiRoute)
  const apiProxyRes = await studioApiRoute.fetch(new Request('http://localhost/api/dsh-creative-orchestrator/studio-api?endpoint=/api/studio/plugins'))
  assert.equal(apiProxyRes.status, 200)
  assert.equal((await apiProxyRes.json()).pluginCount, 5)

  // Verify client.js registers Creative Studio settings section
  const clientSrc = await readFile(resolve(import.meta.url.replace(/^file:\/\//, ''), '..', '..', 'client.js'), 'utf8')
  assert.match(clientSrc, /settings\.section/)
  assert.match(clientSrc, /creative-studio/)
  assert.match(clientSrc, /Creative Studio/)
  assert.ok(promptSections.some(s => s.name === 'dsh-creative-orchestrator-director' && String(typeof s.text === 'function' ? s.text() : s.text).includes('DSH Ultimate 3.0')))
  assert.ok(promptContexts.some(c => c.name === 'dsh-creative-orchestrator-live' && typeof c.text === 'function' && c.text().includes('[DSH Live Status]')))
})
