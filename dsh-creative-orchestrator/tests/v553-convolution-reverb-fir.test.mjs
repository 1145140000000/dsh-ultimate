import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { readCssSource, extractOrderedCssRange, locateCssMarkersAcrossFiles, loadDataShardRuntime, getDataShardFunction, loadCoreModuleRuntime, panelTemplateOrder } from './helpers/source-adapters.mjs'
import { fileURLToPath } from 'node:url'

import {
  CONVOLUTION_DEFAULTS,
  computeConvolutionLength,
  computeFftBlockSize,
  sanitizeConvolutionParam,
  validateConvolution,
  buildConvolutionSnapshot,
} from '../lib/convolution-reverb-fir.js'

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
  const ids = ['convolutionPanel', 'convolutionAdvisoryBadge', 'convolutionModelBadge', 'convolutionStatusBadge', 'convolutionSpecGrid', 'convolutionCurveBox', 'convolutionAlertsBox']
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
    assert.equal(CONVOLUTION_DEFAULTS.advisoryOnly, true)
    assert.equal(CONVOLUTION_DEFAULTS.hardBlock, false)
    assert.equal(CONVOLUTION_DEFAULTS.sourceTier, 'prior')
    assert.equal(CONVOLUTION_DEFAULTS.version, '3.0.230')
  })

  t('linear convolution length', () => {
    assert.equal(computeConvolutionLength(1000, 500), 1499)
    assert.equal(computeConvolutionLength(1, 1), 1)
    assert.equal(computeConvolutionLength(0, 10), null)
  })

  t('fft block next power of two', () => {
    assert.equal(computeFftBlockSize(1000, 500), 2048)
    assert.equal(computeFftBlockSize(1024, 1024), 2048)
    assert.equal(computeFftBlockSize(1026, 1024), 4096)
  })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateConvolution({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateConvolution({ signalSamples: 48000, irSamples: 900000, sampleRateHz: 48000, blockSize: 1024, latencyMs: 10 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateConvolution({ ...{ signalSamples: 48000, irSamples: 900000, sampleRateHz: 48000, blockSize: 1024, latencyMs: 10 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeConvolutionParam({ signalSamples: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.signalSamples < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildConvolutionSnapshot({ signalSamples: 48000, irSamples: 900000, sampleRateHz: 48000, blockSize: 1024, latencyMs: 10 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssSource = readCssSource('ui/dsh-styles-panels.css', { root: orchRoot })
    const css = extractOrderedCssRange(cssSource, { startMarker: '/* v3.0.230 ', endMarker: '/* v3.0.229 ', label: 'v553-convolution-reverb-fir.test.mjs CSS' })
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const panelPosition = panelTemplateOrder('convolutionPanel', { uiDir: path.join(orchRoot, 'ui') })
    const previousPosition = panelTemplateOrder('fftPanel', { uiDir: path.join(orchRoot, 'ui') })
    assert.ok(panelPosition < previousPosition, 'panel order')
    const shardSource = fs.readFileSync(path.join(orchRoot, 'ui/dsh-data-shard-0.js'), 'utf8')
    const registrationStart = shardSource.indexOf('reg("convolutionPanel"')
    assert.notEqual(registrationStart, -1, 'panel registration missing')
    const nextRegistration = shardSource.indexOf('\n  reg(', registrationStart + 1)
    const body = shardSource.slice(registrationStart, nextRegistration === -1 ? shardSource.length : nextRegistration)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const mockDoc = createMockDocument()
    const runtime = loadDataShardRuntime({ shardId: 0, shardPath: 'ui/dsh-data-shard-0.js', root: orchRoot, createSandbox: () => ({ document: mockDoc, window: {} }), filename: 'dsh-data-shard-0.js' })
    const renderFn = getDataShardFunction(runtime, { panelId: 'convolutionPanel', functionName: 'renderConvolutionPanel' })
    const sandbox = { window: { renderConvolutionPanel: renderFn } }
    assert.equal(typeof sandbox.window.renderConvolutionPanel, 'function')
    const snap = buildConvolutionSnapshot({ signalSamples: 48000, irSamples: 900000, sampleRateHz: 48000, blockSize: 1024, latencyMs: 10 })
    const res = sandbox.window.renderConvolutionPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('convolutionStatusBadge').textContent, 'warn')
  })

  console.log('v553-convolution-reverb-fir: ' + passed + '/' + passed + ' passed')
}

run()
