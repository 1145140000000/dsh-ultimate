import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime, panelTemplateOrder } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  VERLET_ROPE_DEFAULTS,
  computeStretchRatio,
  computeVerletStep,
  sanitizeVerletRopeParam,
  validateVerletRope,
  buildVerletRopeSnapshot,
} from '../lib/verlet-rope-chain.js'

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
  const ids = ['verletRopePanel', 'verletRopeAdvisoryBadge', 'verletRopeModelBadge', 'verletRopeStatusBadge', 'verletRopeSpecGrid', 'verletRopeCurveBox', 'verletRopeAlertsBox']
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
    assert.equal(VERLET_ROPE_DEFAULTS.advisoryOnly, true)
    assert.equal(VERLET_ROPE_DEFAULTS.hardBlock, false)
    assert.equal(VERLET_ROPE_DEFAULTS.sourceTier, 'prior')
    assert.equal(VERLET_ROPE_DEFAULTS.version, '3.0.195')
  })

  t('stretch ratio', () => {
    assert.ok(Math.abs(computeStretchRatio(1.03, 1) - 0.03) < 1e-9)
    assert.equal(computeStretchRatio(1, 0), null)
  })

  t('verlet step keeps momentum with damping', () => {
    const free = computeVerletStep(1, 0.9, 0, 0.016, 0)
    const damped = computeVerletStep(1, 0.9, 0, 0.016, 0.1)
    assert.ok(Math.abs(free - 1.1) < 1e-9)
    assert.ok(damped < free && damped > 1)
  })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateVerletRope({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateVerletRope({ iterations: 3, damping: 0.02, stretchRatio: 0.2 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateVerletRope({ ...{ iterations: 3, damping: 0.02, stretchRatio: 0.2 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeVerletRopeParam({ iterations: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.iterations < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildVerletRopeSnapshot({ iterations: 3, damping: 0.02, stretchRatio: 0.2 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssSource = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const css = extractOrderedCssRange(cssSource, { startMarker: '/* v3.0.195 ', endMarker: '/* v3.0.194 ', label: 'v518-verlet-rope-chain.test.mjs CSS' })
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const panelPosition = panelTemplateOrder('verletRopePanel', { uiDir: path.join(orchRoot, 'ui') })
    const previousPosition = panelTemplateOrder('fftOceanPanel', { uiDir: path.join(orchRoot, 'ui') })
    assert.ok(panelPosition < previousPosition, 'panel order')
    const shardSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-data-shard-0.js'), 'utf8')
    const registrationStart = shardSource.indexOf('reg("verletRopePanel"')
    assert.notEqual(registrationStart, -1, 'panel registration missing')
    const nextRegistration = shardSource.indexOf('\n  reg(', registrationStart + 1)
    const body = shardSource.slice(registrationStart, nextRegistration === -1 ? shardSource.length : nextRegistration)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()
    const runtime = loadDataShardRuntime({ shardId: 0, shardPath: 'ui/dsh-data-shard-0.js', root: orchRoot, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-data-shard-0.js' })
    const renderFn = getDataShardFunction(runtime, { panelId: 'verletRopePanel', functionName: 'renderVerletRopePanel' })
    const sandbox = { window: { renderVerletRopePanel: renderFn } }
    assert.equal(typeof sandbox.window.renderVerletRopePanel, 'function')
    const snap = buildVerletRopeSnapshot({ iterations: 3, damping: 0.02, stretchRatio: 0.2 })
    const res = sandbox.window.renderVerletRopePanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('verletRopeStatusBadge').textContent, 'warn')
  })

  console.log('v518-verlet-rope-chain: ' + passed + '/' + passed + ' passed')
}

run()
