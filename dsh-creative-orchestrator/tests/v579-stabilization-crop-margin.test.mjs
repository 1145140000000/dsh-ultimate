import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime, panelTemplateOrder } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  STAB_CROP_DEFAULTS,
  computeStabilizationScale,
  computeRetainedAreaRatio,
  sanitizeStabCropParam,
  validateStabCrop,
  buildStabCropSnapshot,
} from '../lib/stabilization-crop-margin.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '../..')
const dashA = path.join(rootDir, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const dashB = path.join(rootDir, 'ui/production-dashboard.html')
const orchRoot = path.join(rootDir, 'dsh-creative-orchestrator')

function createMockElement(tag, id = '') {
  return {
    tagName: String(tag).toUpperCase(), id, className: '', textContent: '', children: [],
    get firstChild() { return this.children[0] || null },
    appendChild(child) { this.children.push(child); return child },
    removeChild(child) { const i = this.children.indexOf(child); if (i >= 0) this.children.splice(i, 1); return child },
    replaceChildren(...nodes) { this.children = [...nodes] },
  }
}

function createMockDocument() {
  const ids = ['stabCropPanel', 'stabCropAdvisoryBadge', 'stabCropModelBadge', 'stabCropStatusBadge', 'stabCropSpecGrid', 'stabCropCurveBox', 'stabCropAlertsBox']
  const map = new Map(ids.map((id) => [id, createMockElement('div', id)]))
  return {
    getElementById(id) { return map.get(id) || null },
    createElement(tag) { return createMockElement(tag) },
  }
}

let passed = 0
function t(name, fn) { fn(); passed += 1; console.log('[PASS] ' + name) }

function run() {
  t('defaults advisoryOnly hardBlock false prior', () => {
    assert.equal(STAB_CROP_DEFAULTS.advisoryOnly, true)
    assert.equal(STAB_CROP_DEFAULTS.hardBlock, false)
    assert.equal(STAB_CROP_DEFAULTS.sourceTier, 'prior')
    assert.equal(STAB_CROP_DEFAULTS.version, '3.0.256')
  })

  t('ten percent margin scale 1.25', () => {
    assert.ok(Math.abs(computeStabilizationScale(0.1) - 1.25) < 1e-9)
    assert.ok(Math.abs(computeRetainedAreaRatio(0.1) - 0.64) < 1e-9)
  })
  t('zero margin no crop', () => {
    assert.equal(computeStabilizationScale(0), 1)
    assert.equal(computeStabilizationScale(0.5), null)
  })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateStabCrop({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateStabCrop({ marginFraction: 0.35, scaleFactor: 3.33, retainedArea: 0.09 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateStabCrop({ ...{ marginFraction: 0.35, scaleFactor: 3.33, retainedArea: 0.09 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeStabCropParam({ marginFraction: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.marginFraction < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildStabCropSnapshot({ marginFraction: 0.35, scaleFactor: 3.33, retainedArea: 0.09 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssSource = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const css = extractOrderedCssRange(cssSource, { startMarker: '/* v3.0.256 ', endMarker: '/* v3.0.255 ', label: 'v579-stabilization-crop-margin.test.mjs CSS' })
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const panelPosition = panelTemplateOrder('stabCropPanel', { uiDir: path.join(orchRoot, 'ui') })
    const previousPosition = panelTemplateOrder('planarTrackPanel', { uiDir: path.join(orchRoot, 'ui') })
    assert.ok(panelPosition < previousPosition, 'panel order')
    const shardSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-data-shard-0.js'), 'utf8')
    const registrationStart = shardSource.indexOf('reg("stabCropPanel"')
    assert.notEqual(registrationStart, -1, 'panel registration missing')
    const nextRegistration = shardSource.indexOf('\n  reg(', registrationStart + 1)
    const body = shardSource.slice(registrationStart, nextRegistration === -1 ? shardSource.length : nextRegistration)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()
    const runtime = loadDataShardRuntime({ shardId: 0, shardPath: 'ui/dsh-data-shard-0.js', root: orchRoot, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-data-shard-0.js' })
    const renderFn = getDataShardFunction(runtime, { panelId: 'stabCropPanel', functionName: 'renderStabCropPanel' })
    const sandbox = { window: { renderStabCropPanel: renderFn } }
    assert.equal(typeof sandbox.window.renderStabCropPanel, 'function')
    const snap = buildStabCropSnapshot({ marginFraction: 0.35, scaleFactor: 3.33, retainedArea: 0.09 })
    const res = sandbox.window.renderStabCropPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('stabCropStatusBadge').textContent, 'warn')
  })

  console.log('v579-stabilization-crop-margin: ' + passed + '/' + passed + ' passed')
}

run()
