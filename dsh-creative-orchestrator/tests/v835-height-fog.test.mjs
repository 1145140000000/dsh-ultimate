import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  HEIGHT_FOG_DEFAULTS,
  computeHeightFogValue,
  computeHeightFogFinite,
  sanitizeHeightFogParam,
  validateHeightFog,
  buildHeightFogSnapshot,
} from '../lib/height-fog.js'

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
  const ids = ['heightFogDensityPanel', 'heightFogDensityAdvisoryBadge', 'heightFogDensityModelBadge', 'heightFogDensityStatusBadge', 'heightFogDensitySpecGrid', 'heightFogDensityCurveBox', 'heightFogDensityAlertsBox']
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
    assert.equal(HEIGHT_FOG_DEFAULTS.advisoryOnly, true)
    assert.equal(HEIGHT_FOG_DEFAULTS.hardBlock, false)
    assert.equal(HEIGHT_FOG_DEFAULTS.sourceTier, 'prior')
    assert.equal(HEIGHT_FOG_DEFAULTS.version, '3.0.499')
  })

  t('value formula', () => { assert.ok(Math.abs(computeHeightFogValue(0.02, 100) - (0.1353)) < 0.01) })
  t('finite guard', () => { assert.equal(computeHeightFogFinite(0.02, 100), true) })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateHeightFog({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateHeightFog({ fogSkyMatchError: 0.9, fogDensity: 0.95 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateHeightFog({ ...{ fogSkyMatchError: 0.9, fogDensity: 0.95 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeHeightFogParam({ fogDensity: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.fogDensity < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildHeightFogSnapshot({ fogSkyMatchError: 0.9, fogDensity: 0.95 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssSource = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const css = extractOrderedCssRange(cssSource, { startMarker: '/* v3.0.499 ', endMarker: '/* v3.0.498 ', label: 'v835-height-fog.test.mjs CSS' })
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const coreSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-core.js'), 'utf8')
    const moduleStart = coreSource.indexOf('/* --- Core module #100 (')
    const nextModule = coreSource.indexOf('/* --- Core module #101 (', moduleStart)
    const body = coreSource.slice(moduleStart, nextModule)
    assert.ok(body.includes("document.getElementById('heightFogDensityPanel')"))
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const coreSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-core.js'), 'utf8')
    const mockDoc = createMockDocument()
    const runtime = loadCoreModuleRuntime({ source: coreSource, moduleNumber: 100, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-core-module-100.js' })
    const sandbox = { window: runtime.window }
    assert.equal(typeof sandbox.window.renderHeightFogDensityPanel, 'function')
    const snap = buildHeightFogSnapshot({ fogSkyMatchError: 0.9, fogDensity: 0.95 })
    const res = sandbox.window.renderHeightFogDensityPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('heightFogDensityStatusBadge').textContent, 'warn')
  })

  console.log('v835-height-fog: ' + passed + '/' + passed + ' passed')
}

run()
