import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime, panelTemplateOrder } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  DICE_IOU_DEFAULTS,
  computeDice,
  computeIou,
  sanitizeDiceIouParam,
  validateDiceIou,
  buildDiceIouSnapshot,
} from '../lib/dice-iou.js'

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
  const ids = ['dicePanel', 'diceAdvisoryBadge', 'diceModelBadge', 'diceStatusBadge', 'diceSpecGrid', 'diceCurveBox', 'diceAlertsBox']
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
    assert.equal(DICE_IOU_DEFAULTS.advisoryOnly, true)
    assert.equal(DICE_IOU_DEFAULTS.hardBlock, false)
    assert.equal(DICE_IOU_DEFAULTS.sourceTier, 'prior')
    assert.equal(DICE_IOU_DEFAULTS.version, '3.0.308')
  })

  t('dice iou relation', () => {
    const iou = computeIou(80, 10, 10)
    assert.ok(Math.abs(computeDice(80, 10, 10) - (2 * iou) / (1 + iou)) < 1e-12)
  })
  t('perfect and empty', () => {
    assert.equal(computeDice(10, 0, 0), 1)
    assert.equal(computeIou(0, 0, 0), 1)
  })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateDiceIou({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateDiceIou({ diceScore: 0.1, iouScore: 0.05 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateDiceIou({ ...{ diceScore: 0.1, iouScore: 0.05 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeDiceIouParam({ truePos: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.truePos < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildDiceIouSnapshot({ diceScore: 0.1, iouScore: 0.05 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssSource = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const css = extractOrderedCssRange(cssSource, { startMarker: '/* v3.0.308 ', endMarker: '/* v3.0.307 ', label: 'v631-dice-iou.test.mjs CSS' })
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const panelPosition = panelTemplateOrder('dicePanel', { uiDir: path.join(orchRoot, 'ui') })
    const previousPosition = panelTemplateOrder('focalPanel', { uiDir: path.join(orchRoot, 'ui') })
    assert.ok(panelPosition < previousPosition, 'panel order')
    const shardSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-data-shard-0.js'), 'utf8')
    const registrationStart = shardSource.indexOf('reg("dicePanel"')
    assert.notEqual(registrationStart, -1, 'panel registration missing')
    const nextRegistration = shardSource.indexOf('\n  reg(', registrationStart + 1)
    const body = shardSource.slice(registrationStart, nextRegistration === -1 ? shardSource.length : nextRegistration)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()
    const runtime = loadDataShardRuntime({ shardId: 0, shardPath: 'ui/dsh-data-shard-0.js', root: orchRoot, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-data-shard-0.js' })
    const renderFn = getDataShardFunction(runtime, { panelId: 'dicePanel', functionName: 'renderDiceIouPanel' })
    const sandbox = { window: { renderDiceIouPanel: renderFn } }
    assert.equal(typeof sandbox.window.renderDiceIouPanel, 'function')
    const snap = buildDiceIouSnapshot({ diceScore: 0.1, iouScore: 0.05 })
    const res = sandbox.window.renderDiceIouPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('diceStatusBadge').textContent, 'warn')
  })

  console.log('v631-dice-iou: ' + passed + '/' + passed + ' passed')
}

run()
