import { assertPanelTemplate } from './helpers/panel-shard-templates.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  GENERATOR_VERSION,
  MAX_ASSET_WARNING_MB,
  MAX_CAMERA_ANGULAR_VEL_DEG,
  ASSET_SOURCES,
  SAMPLE_ASSET_INDEX,
  SEARCH_FALLBACK_CHAIN,
  sanitizeStudioParam,
  validateAssetEntry,
  createMulberry32,
  validateSceneLayout,
  buildTerrainPlan,
  validateCameraOneShot,
  maskCredential,
  validateSearchEngineConfig,
  detectSilentSearchFailure,
  validateSearchResults,
  createInFlightDeduper,
} from '../lib/model-search-studio.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ORCH_ROOT = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(ORCH_ROOT, '..')

test('v3.0.85 model-search-studio header notice & offline safety', async () => {
  const src = fs.readFileSync(path.join(ORCH_ROOT, 'lib/model-search-studio.js'), 'utf8')
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.doesNotMatch(src, /\bfetch\s*\(/)
  assert.doesNotMatch(src, /child_process/)
  assert.doesNotMatch(src, /https?:\/\//)
  assert.equal(GENERATOR_VERSION, 'dsh-scene-plan-v1')
  assert.equal(MAX_ASSET_WARNING_MB, 100)
  assert.equal(MAX_CAMERA_ANGULAR_VEL_DEG, 60)
})

test('v3.0.85 dual-source asset index & license/attribution/size gates', async () => {
  assert.ok(ASSET_SOURCES.megascans && ASSET_SOURCES.simready)
  assert.equal(ASSET_SOURCES.megascans.allowRawRedistribution, false)
  assert.equal(ASSET_SOURCES.simready.requiresAttribution, true)
  assert.equal(SAMPLE_ASSET_INDEX.length, 2)
  for (const item of SAMPLE_ASSET_INDEX) {
    const res = validateAssetEntry(item)
    assert.equal(res.ok, true, `sample ${item.id} should pass: ${res.violations.join('; ')}`)
  }
  const missingAttr = validateAssetEntry({
    id: 'sr-missing-attr',
    source: 'simready',
    license: 'CC BY 4.0',
    attribution: '',
    sizeMB: 40,
  })
  assert.equal(missingAttr.ok, false)
  assert.ok(missingAttr.violations.some((v) => /attribution/i.test(v)))

  const unknownLic = validateAssetEntry({
    id: 'x-unknown-lic',
    source: 'megascans',
    license: 'unknown',
    sizeMB: 10,
  })
  assert.equal(unknownLic.ok, false)

  const redist = validateAssetEntry({
    id: 'ms-raw-redist',
    source: 'megascans',
    license: 'Megascans-Commercial-Free',
    redistributeRaw: true,
    sizeMB: 10,
  })
  assert.equal(redist.ok, false)
  assert.ok(redist.violations.some((v) => /redistribution/i.test(v)))

  const huge = validateAssetEntry({
    id: 'sr-huge-asset',
    source: 'simready',
    license: 'CC BY 4.0',
    attribution: 'NVIDIA SimReady',
    sizeMB: 150,
  })
  assert.equal(huge.ok, true)
  assert.ok(huge.warnings.some((w) => /150MB/.test(w)))

  const badId = validateAssetEntry({
    id: '__proto__',
    source: 'megascans',
    license: 'Megascans-Commercial-Free',
    sizeMB: 5,
  })
  assert.equal(badId.ok, false)
})

test('v3.0.85 deterministic PRNG, scene layout validator & terrain plan', async () => {
  const a = createMulberry32(42)
  const b = createMulberry32(42)
  assert.deepEqual(
    [a.next(), a.next(), a.next()],
    [b.next(), b.next(), b.next()],
  )
  const s1 = createMulberry32(42).deriveStream('trees')
  const s2 = createMulberry32(42).deriveStream('rocks')
  assert.notEqual(s1.next(), s2.next())

  const goodLayout = validateSceneLayout({
    objects: [
      { id: 'table', pose: { position: { x: 0, y: 0.5, z: 0 } }, bounds: { w: 2, h: 1, d: 2 } },
      { id: 'lamp', pose: { position: { x: 0, y: 1.5, z: 0 } }, bounds: { w: 0.5, h: 1, d: 0.5 } },
      { id: 'chair', pose: { position: { x: 2.5, y: 0.5, z: 0 } }, bounds: { w: 1, h: 1, d: 1 } },
    ],
    relations: [
      { type: 'onTopOf', a: 'lamp', b: 'table' },
      { type: 'rightOf', a: 'chair', b: 'table' },
      { type: 'near', a: 'chair', b: 'table', maxDist: 4 },
    ],
  })
  assert.equal(goodLayout.ok, true)
  assert.equal(goodLayout.collisions, 0)
  assert.equal(goodLayout.outOfBounds, 0)
  assert.equal(goodLayout.relationSatisfactionRate, 1)

  const badLayout = validateSceneLayout({
    objects: [
      { id: 'a', pose: { position: { x: 0, y: 0.5, z: 0 } }, bounds: { w: 2, h: 1, d: 2 } },
      { id: 'b', pose: { position: { x: 0.5, y: 0.5, z: 0 } }, bounds: { w: 2, h: 1, d: 2 } },
      { id: 'c', pose: { position: { x: 50, y: 0.5, z: 0 } }, bounds: { w: 1, h: 1, d: 1 } },
    ],
    relations: [
      { type: 'leftOf', a: 'c', b: 'a' },
    ],
  })
  assert.equal(badLayout.ok, false)
  assert.equal(badLayout.collisions, 1)
  assert.equal(badLayout.outOfBounds, 1)
  assert.equal(badLayout.relationSatisfactionRate, 0)

  const terrain = buildTerrainPlan({ seed: 99, octaves: 12, erosionSteps: 10, chunkSize: 128 })
  assert.equal(terrain.generatorVersion, GENERATOR_VERSION)
  assert.equal(terrain.octaves, 8)
  assert.equal(terrain.meshIncluded, false)
  assert.equal(terrain.deterministic, true)
})

test('v3.0.85 3D camera one-shot QA gate', async () => {
  const pass = validateCameraOneShot({
    cuts: 0,
    maxAngularVelDegPerSec: 32,
    subjectCoverageMin: 0.25,
    subjectCoverageMax: 0.65,
    deterministicSeek: true,
  })
  assert.equal(pass.ok, true)

  const fail = validateCameraOneShot({
    cuts: 2,
    maxAngularVelDegPerSec: 95,
    subjectCoverageMin: 0.05,
    subjectCoverageMax: 0.95,
    deterministicSeek: false,
  })
  assert.equal(fail.ok, false)
  assert.equal(fail.violations.length, 4)
})

test('v3.0.85 search fallback chain, masking, silent failure & deduper', async () => {
  assert.equal(SEARCH_FALLBACK_CHAIN[0].tier, 'no-key')
  assert.equal(SEARCH_FALLBACK_CHAIN[0].requiresKey, false)
  assert.equal(maskCredential('sk-1234567890abcd'), 'sk-***cd')
  assert.equal(maskCredential('env:SEARCH_API_KEY'), 'env:SEARCH_API_KEY')
  assert.equal(maskCredential('short'), '***')

  const plainRejected = validateSearchEngineConfig({ requiresKey: true, apiKey: 'secret-plain-key' })
  assert.equal(plainRejected.ok, false)
  assert.ok(plainRejected.violations.some((v) => /plaintext/i.test(v)))

  const refAccepted = validateSearchEngineConfig({ requiresKey: true, keyRef: 'env:BRAVE_KEY' })
  assert.equal(refAccepted.ok, true)
  assert.equal(refAccepted.maskedKeyRef, 'env:BRAVE_KEY')

  assert.equal(detectSilentSearchFailure({ statusCode: 200, body: 'ok' }).failed, true)
  assert.equal(detectSilentSearchFailure({ statusCode: 200, body: 'Please verify you are human - cloudflare challenge '.repeat(3) }).failed, true)
  assert.equal(detectSilentSearchFailure({ statusCode: 429, body: 'x'.repeat(120) }).failed, true)
  assert.equal(detectSilentSearchFailure({ statusCode: 200, body: 'normal search result content '.repeat(6) }).failed, false)

  const resCheck = validateSearchResults([
    { url: 'https://example.org/post', domain: 'example.org', publishedAt: '2026-12-01', title: 'Valid <script>' },
    { url: 'javascript:alert(1)', domain: '', publishedAt: '' },
  ])
  assert.equal(resCheck.ok, false)
  assert.equal(resCheck.valid.length, 1)
  assert.equal(resCheck.violations.length, 1)
  assert.doesNotMatch(resCheck.valid[0].title, /[<>]/)

  const deduper = createInFlightDeduper()
  let calls = 0
  const task = () => new Promise((resolve) => {
    calls += 1
    setTimeout(() => resolve('ok-value'), 15)
  })
  const [r1, r2, r3] = await Promise.all([
    deduper.run('q:1', task),
    deduper.run('q:1', task),
    deduper.run('q:1', task),
  ])
  assert.equal(calls, 1)
  assert.equal(r1, 'ok-value')
  assert.equal(r2, 'ok-value')
  assert.equal(r3, 'ok-value')
  assert.equal(deduper.size(), 0)

  assert.equal(sanitizeStudioParam('a<b>;javascript:x\0'), 'abx')
})

test('v3.0.85 dashboard panel, mirror sync, script placement & mock-DOM smoke', async () => {
  const dashPath = path.join(ORCH_ROOT, 'ui/production-dashboard.html')
  const mirrorPath = path.join(REPO_ROOT, 'ui/production-dashboard.html')
  const dash = fs.readFileSync(dashPath, 'utf8')
  const mirror = fs.readFileSync(mirrorPath, 'utf8')

  assert.equal(Buffer.compare(Buffer.from(dash), Buffer.from(mirror)), 0, 'dual HTML mirrors must be byte-identical')
  const panelTpl = await assertPanelTemplate('modelSearchStudioPanel', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  assert.match(panelTpl, /id="mssAssetGrid"/)
  assert.match(panelTpl, /id="mssSceneGrid"/)
  assert.match(panelTpl, /id="mssSearchChain"/)
  assert.doesNotMatch(dash, /https?:\/\/(?:cdn|unpkg|jsdelivr|fonts\.googleapis|cdnjs)/i)

  const core = fs.readFileSync(path.join(ORCH_ROOT, 'ui/dsh-core.js'), 'utf8')
  const scriptMarker = '// v3.0.85 Model / Scene / Search Studio'
  const idxScript = core.indexOf(scriptMarker)
  const lastBody = dash.lastIndexOf('</body>')
  assert.ok(idxScript > 0, 'v3.0.85 script block must exist in dsh-core.js')
  const coreScriptTag = /<script\b(?=[^>]*\bsrc\s*=\s*["'][^"']*dsh-core\.js(?:[?#][^"']*)?["'])[^>]*>/i.exec(dash)
  assert.ok(coreScriptTag && coreScriptTag.index < lastBody, 'dsh-core.js script tag must appear before last </body>')
  assert.ok(lastBody > dash.length - 30, 'last </body> must be at document tail')
  assert.ok(core.indexOf('fitScript + \'</body>\'') < idxScript, 'v3.0.85 script must not be injected into earlier JS string literal')

  // Execute dsh-core.js (script boundary is the file) in a minimal mock DOM
  const code = core
  const els = new Map()
  const makeEl = (id = '') => ({
    id,
    className: '',
    textContent: '',
    children: [],
    firstChild: null,
    appendChild(child) { this.children.push(child); this.firstChild = this.children[0] || null },
    removeChild(child) { this.children = this.children.filter((c) => c !== child); this.firstChild = this.children[0] || null },
  })
  for (const id of ['mssAssetGrid', 'mssSceneGrid', 'mssSearchChain', 'mssSearchGrid']) {
    els.set(id, makeEl(id))
  }
  const win = {}
  const ctx = {
    window: win,
    document: {
      getElementById: (id) => els.get(id) || null,
      createElement: () => makeEl(),
    },
    setTimeout: () => 0,
  }
  vm.runInNewContext(code, ctx)
  assert.equal(typeof win.__dshRenderModelSearchStudio, 'function')
  win.__dshRenderModelSearchStudio()
  assert.equal(els.get('mssAssetGrid').children.length, 3)
  assert.equal(els.get('mssSceneGrid').children.length, 3)
  assert.equal(els.get('mssSearchGrid').children.length, 3)
  assert.ok(els.get('mssSearchChain').children.length >= 3)
})
