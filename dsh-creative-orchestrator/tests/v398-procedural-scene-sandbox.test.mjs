import { assertPanelTemplate } from './helpers/panel-shard-templates.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  SCENE_RELATIONS,
  SANDBOX_CAPABILITIES,
  DEFAULT_WORLD_SPEC,
  sanitizeSceneSandboxParam,
  buildProceduralWorldPlan,
  parseAndValidateTextLayout,
  evaluateSandboxCapabilities,
} from '../lib/procedural-scene-sandbox.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..', '..')

test('v3.0.98 clean-room notice & sanitizeSceneSandboxParam', async () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'dsh-creative-orchestrator/lib/procedural-scene-sandbox.js'),
    'utf8',
  )
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.equal(sanitizeSceneSandboxParam('<script>javascript:alert(1)</script>;{url(x)}'), 'scriptalert(1)/scriptx)')
  assert.equal(sanitizeSceneSandboxParam('e'.repeat(200), 16).length, 16)
})

test('v3.0.98 procedural world determinism, meshIncluded: false, city & foliage validation', async () => {
  const p1 = buildProceduralWorldPlan(DEFAULT_WORLD_SPEC)
  const p2 = buildProceduralWorldPlan(DEFAULT_WORLD_SPEC)
  const p3 = buildProceduralWorldPlan({ ...DEFAULT_WORLD_SPEC, seed: 99999 })

  assert.equal(p1.valid, true)
  assert.equal(p1.meshIncluded, false)
  assert.match(p1.determinismDigest, /^sha256:[0-9a-f]{64}$/)
  assert.equal(p1.determinismDigest, p2.determinismDigest)
  assert.notEqual(p1.determinismDigest, p3.determinismDigest)

  const bad = buildProceduralWorldPlan({
    seed: 1,
    terrain: { octaves: 20, erosionSteps: -1, chunkSize: 2 },
    city: { cols: -2, rows: 100, minHeightM: 50, maxHeightM: 10 },
    foliage: { density: 1.5, maxSlopeDeg: 95, elevMin: 100, elevMax: 20 },
  })
  assert.equal(bad.valid, false)
  assert.equal(bad.meshIncluded, false)
  const fields = bad.violations.map((v) => v.field)
  assert.ok(fields.includes('terrain.octaves'))
  assert.ok(fields.includes('cityGrid'))
  assert.ok(fields.includes('buildingHeightRange'))
  assert.ok(fields.includes('foliageDensity'))
  assert.ok(fields.includes('maxSlopeDeg'))
  assert.ok(fields.includes('elevationRange'))
})

test('v3.0.98 text layout parsing, collisions, outOfBounds & explicit unresolved instructions', async () => {
  assert.deepEqual([...SCENE_RELATIONS], ['leftOf', 'rightOf', 'onTopOf', 'facing', 'near'])

  const res = parseAndValidateTextLayout(
    ['chair leftOf desk', 'lamp onTopOf desk', 'float magically'],
    [
      { id: 'chair', pose: { x: -2, y: 0, z: 0 }, size: 1 },
      { id: 'desk', pose: { x: 2, y: 0, z: 0 }, size: 2 },
      { id: 'lamp', pose: { x: 2, y: 2, z: 0 }, size: 0.5 },
    ],
  )
  assert.equal(res.parsed.length, 2)
  assert.equal(res.unresolved.length, 1)
  assert.equal(res.unresolved[0].command, 'float magically')
  assert.equal(res.collisions.length, 0)
  assert.equal(res.outOfBounds.length, 0)
  assert.equal(res.relationSatisfactionRate, 1)
  assert.equal(res.valid, false)

  const badLayout = parseAndValidateTextLayout(
    ['boxA leftOf boxB'],
    [
      { id: 'boxA', pose: { x: 0, y: 0, z: 0 }, size: 2 },
      { id: 'boxB', pose: { x: 0.5, y: 0, z: 0 }, size: 2 },
      { id: 'farObj', pose: { x: 999, y: 0, z: 0 }, size: 1 },
    ],
  )
  assert.equal(badLayout.collisions.length, 1)
  assert.deepEqual(badLayout.outOfBounds, ['farObj'])
  assert.equal(badLayout.relationSatisfactionRate, 1)
})

test('v3.0.98 sandbox capability gating defaults read-only, requires consent for elevation & rejects unknown', async () => {
  assert.deepEqual([...SANDBOX_CAPABILITIES], ['read-only', 'write-project', 'network', 'exec'])

  const def = evaluateSandboxCapabilities({ pluginId: 'p1' })
  assert.equal(def.allowed, true)
  assert.equal(def.effectiveLevel, 'read-only')
  assert.deepEqual(def.granted, ['read-only'])

  const denied = evaluateSandboxCapabilities({
    pluginId: 'p2',
    capabilities: ['write-project', 'network'],
    userConsent: false,
  })
  assert.equal(denied.allowed, false)
  assert.equal(denied.effectiveLevel, 'read-only')
  assert.equal(denied.reason, 'elevation_requires_explicit_user_consent')

  const elevated = evaluateSandboxCapabilities({
    pluginId: 'p3',
    capabilities: ['read-only', 'exec'],
    userConsent: true,
  })
  assert.equal(elevated.allowed, true)
  assert.equal(elevated.effectiveLevel, 'exec')
  assert.equal(elevated.audit.required, true)

  const unknown = evaluateSandboxCapabilities({
    pluginId: 'p4',
    capabilities: ['sudo-all'],
    userConsent: true,
  })
  assert.equal(unknown.allowed, false)
  assert.equal(unknown.effectiveLevel, 'none')
  assert.match(unknown.reason, /unknown_capability:sudo-all/)
})

test('v3.0.98 dashboard panel, solid CSS slice (no gradients, before v97), mirrors, script placement & mock-DOM smoke', async () => {
  const dashPath = path.join(ROOT, 'dsh-creative-orchestrator/ui/production-dashboard.html')
  const mirrorPath = path.join(ROOT, 'ui/production-dashboard.html')
  const html = fs.readFileSync(dashPath, 'utf8')
  const mirror = fs.readFileSync(mirrorPath, 'utf8')

  assert.equal(html, mirror, 'dual production-dashboard.html mirrors must be byte-identical')
  const panelTpl = await assertPanelTemplate('proceduralSceneSandboxPanel', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  const coreSrc = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-core.js', import.meta.url)), 'utf8')
  const panelsCss = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-styles-panels.css', import.meta.url)), 'utf8')
  const cssStart = panelsCss.indexOf('/* v3.0.98 procedural-scene-sandbox */')
  const cssEnd = panelsCss.indexOf('/* v3.0.97 audio-relight-repair */')
  assert.ok(cssStart !== -1 && cssEnd !== -1 && cssStart < cssEnd, 'v3.0.98 CSS must strictly precede v3.0.97 marker')
  const cssSlice = panelsCss.slice(cssStart, cssEnd)
  assert.doesNotMatch(cssSlice, /linear-gradient|radial-gradient|conic-gradient/i, 'v3.0.98 CSS must not use gradients')

  assert.doesNotMatch(html, /https?:\/\/(cdn\.|unpkg\.com|fonts\.googleapis\.com)/i, 'no external CDN')

  const lastBodyClose = html.lastIndexOf('</body>')
  // GPT r32: slice by Core module boundary, not next version marker (none after v93; old slice ran to EOF)
  const moduleMarker = '/* --- Core module #18 ('
  const moduleStart = coreSrc.indexOf(moduleMarker)
  assert.notEqual(moduleStart, -1, 'missing Core module #18 marker')
  const nextModule = /\/\* --- Core module #\d+ \(/g
  nextModule.lastIndex = moduleStart + moduleMarker.length
  const nextModuleMatch = nextModule.exec(coreSrc)
  const scriptBody = coreSrc.slice(moduleStart, nextModuleMatch ? nextModuleMatch.index : coreSrc.length)
  assert.ok(scriptBody.includes("document.getElementById('proceduralSceneSandboxPanel')"), 'module #18 must resolve proceduralSceneSandboxPanel')
  assert.ok(!scriptBody.includes('</body>'), 'injected script must not contain </body>')
  assert.doesNotMatch(scriptBody, /\.innerHTML\b/, 'v3.0.98 script must use pure DOM textContent')
  assert.match(scriptBody, /\.textContent\s*=/, 'v3.0.98 script must assign text through textContent')

  // Mock-DOM smoke test
  const elements = new Map()
  const makeEl = (id, tag = 'div') => {
    const el = {
      id,
      tagName: tag.toUpperCase(),
      value: id === 'pssSeedInput' ? '20261229' : id === 'pssFoliageInput' ? '0.45' : id === 'pssCapSelect' ? 'read-only' : '',
      checked: false,
      textContent: '',
      className: '',
      children: [],
      listeners: {},
      appendChild(child) {
        this.children.push(child)
        return child
      },
      replaceChildren(...nodes) {
        this.children = nodes
      },
      addEventListener(type, fn) {
        this.listeners[type] = fn
      },
    }
    if (id) elements.set(id, el)
    return el
  }

  for (const id of [
    'proceduralSceneSandboxPanel',
    'pssSeedInput',
    'pssFoliageInput',
    'pssWorldList',
    'pssWorldBadge',
    'pssWorldNote',
    'pssIncludeUnresolved',
    'pssLayoutList',
    'pssLayoutBadge',
    'pssLayoutNote',
    'pssCapSelect',
    'pssConsentCheck',
    'pssSandboxList',
    'pssSandboxBadge',
    'pssSandboxNote',
  ]) {
    makeEl(id)
  }

  const sandbox = {
    __dshRun: (moduleNumber, fn) => fn(),
    document: {
      getElementById: (id) => elements.get(id) || null,
      createElement: (tag) => makeEl('', tag),
    },
    Number,
    String,
    Boolean,
  }
  vm.runInNewContext(scriptBody, sandbox)

  assert.equal(elements.get('pssWorldList').children.length, 4)
  assert.match(elements.get('pssWorldBadge').textContent, /确定性种子就绪/)
  assert.match(elements.get('pssSandboxBadge').textContent, /read-only/)

  // Toggle unresolved instruction
  elements.get('pssIncludeUnresolved').checked = true
  elements.get('pssIncludeUnresolved').listeners.change()
  assert.match(elements.get('pssLayoutBadge').textContent, /含未解析指令/)

  // Request elevation without consent
  elements.get('pssCapSelect').value = 'exec'
  elements.get('pssCapSelect').listeners.change()
  assert.match(elements.get('pssSandboxBadge').textContent, /拒绝升权/)

  // Grant consent
  elements.get('pssConsentCheck').checked = true
  elements.get('pssConsentCheck').listeners.change()
  assert.match(elements.get('pssSandboxBadge').textContent, /exec \(已授权\)/)
})
