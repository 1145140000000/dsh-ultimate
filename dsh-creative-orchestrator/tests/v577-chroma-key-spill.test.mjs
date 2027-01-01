import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime, panelTemplateOrder } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  CHROMA_KEY_DEFAULTS,
  computeSpillAmount,
  computeKeyAlpha,
  sanitizeChromaKeyParam,
  validateChromaKey,
  buildChromaKeySnapshot,
} from '../lib/chroma-key-spill.js'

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
  const ids = ['chromaKeyPanel', 'chromaKeyAdvisoryBadge', 'chromaKeyModelBadge', 'chromaKeyStatusBadge', 'chromaKeySpecGrid', 'chromaKeyCurveBox', 'chromaKeyAlertsBox']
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
    assert.equal(CHROMA_KEY_DEFAULTS.advisoryOnly, true)
    assert.equal(CHROMA_KEY_DEFAULTS.hardBlock, false)
    assert.equal(CHROMA_KEY_DEFAULTS.sourceTier, 'prior')
    assert.equal(CHROMA_KEY_DEFAULTS.version, '3.0.254')
  })

  t('pure green spill one alpha zero', () => {
    assert.equal(computeSpillAmount(0, 1, 0), 1)
    assert.equal(computeKeyAlpha(0, 1, 0, 0.3), 0)
  })
  t('skin tone alpha one', () => {
    assert.ok(computeSpillAmount(0.8, 0.55, 0.4) < 0)
    assert.equal(computeKeyAlpha(0.8, 0.55, 0.4, 0.3), 1)
  })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateChromaKey({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateChromaKey({ redLevel: 0.1, greenLevel: 0.9, blueLevel: 0.1, spillAmount: 0.8 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateChromaKey({ ...{ redLevel: 0.1, greenLevel: 0.9, blueLevel: 0.1, spillAmount: 0.8 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeChromaKeyParam({ redLevel: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.redLevel < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildChromaKeySnapshot({ redLevel: 0.1, greenLevel: 0.9, blueLevel: 0.1, spillAmount: 0.8 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssSource = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const css = extractOrderedCssRange(cssSource, { startMarker: '/* v3.0.254 ', endMarker: '/* v3.0.253 ', label: 'v577-chroma-key-spill.test.mjs CSS' })
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const panelPosition = panelTemplateOrder('chromaKeyPanel', { uiDir: path.join(orchRoot, 'ui') })
    const previousPosition = panelTemplateOrder('bayerPanel', { uiDir: path.join(orchRoot, 'ui') })
    assert.ok(panelPosition < previousPosition, 'panel order')
    const shardSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-data-shard-0.js'), 'utf8')
    const registrationStart = shardSource.indexOf('reg("chromaKeyPanel"')
    assert.notEqual(registrationStart, -1, 'panel registration missing')
    const nextRegistration = shardSource.indexOf('\n  reg(', registrationStart + 1)
    const body = shardSource.slice(registrationStart, nextRegistration === -1 ? shardSource.length : nextRegistration)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()
    const runtime = loadDataShardRuntime({ shardId: 0, shardPath: 'ui/dsh-data-shard-0.js', root: orchRoot, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-data-shard-0.js' })
    const renderFn = getDataShardFunction(runtime, { panelId: 'chromaKeyPanel', functionName: 'renderChromaKeyPanel' })
    const sandbox = { window: { renderChromaKeyPanel: renderFn } }
    assert.equal(typeof sandbox.window.renderChromaKeyPanel, 'function')
    const snap = buildChromaKeySnapshot({ redLevel: 0.1, greenLevel: 0.9, blueLevel: 0.1, spillAmount: 0.8 })
    const res = sandbox.window.renderChromaKeyPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('chromaKeyStatusBadge').textContent, 'warn')
  })

  console.log('v577-chroma-key-spill: ' + passed + '/' + passed + ' passed')
}

run()
