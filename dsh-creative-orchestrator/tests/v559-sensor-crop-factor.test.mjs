import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  CROP_FACTOR_DEFAULTS,
  computeEquivalentFocalMm,
  computeCropFactor,
  sanitizeCropFactorParam,
  validateCropFactor,
  buildCropFactorSnapshot,
} from '../lib/sensor-crop-factor.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '../..')
const dashA = path.join(rootDir, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const dashB = path.join(rootDir, 'ui/production-dashboard.html')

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
  const ids = ['cropFactorPanel', 'cropFactorAdvisoryBadge', 'cropFactorModelBadge', 'cropFactorStatusBadge', 'cropFactorSpecGrid', 'cropFactorCurveBox', 'cropFactorAlertsBox']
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
    assert.equal(CROP_FACTOR_DEFAULTS.advisoryOnly, true)
    assert.equal(CROP_FACTOR_DEFAULTS.hardBlock, false)
    assert.equal(CROP_FACTOR_DEFAULTS.sourceTier, 'prior')
    assert.equal(CROP_FACTOR_DEFAULTS.version, '3.0.236')
  })

  t('aps-c 35mm acts like 52.5', () => {
    assert.equal(computeEquivalentFocalMm(35, 1.5), 52.5)
    assert.ok(Math.abs(computeCropFactor(28.3) - 1.53) < 0.02)
  })
  t('full frame crop one', () => {
    assert.ok(Math.abs(computeCropFactor(43.27) - 1) < 1e-9)
    assert.equal(computeEquivalentFocalMm(0, 1.5), null)
  })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateCropFactor({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateCropFactor({ focalMm: 50, cropFactor: 5, equivMm: 250 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateCropFactor({ ...{ focalMm: 50, cropFactor: 5, equivMm: 250 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeCropFactorParam({ focalMm: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.focalMm < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildCropFactorSnapshot({ focalMm: 50, cropFactor: 5, equivMm: 250 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, light neutral CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssIdx = htmlA.indexOf('/* v3.0.236 ')
    const prevCssIdx = htmlA.indexOf('/* v3.0.235 ')
    assert.ok(cssIdx !== -1 && prevCssIdx !== -1 && cssIdx < prevCssIdx, 'CSS marker order')
    const css = htmlA.slice(cssIdx, prevCssIdx)
    assert.ok(css.includes('var(--ink)') && css.includes('var(--ink2)') && css.includes('var(--surface-solid)'))
    assert.ok(!css.includes('linear-gradient'))
    const p = htmlA.indexOf('id="cropFactorPanel"')
    const prev = htmlA.indexOf('id="ndFilterPanel"')
    assert.ok(p !== -1 && prev !== -1 && p < prev, 'panel order')
    const anchor = htmlA.indexOf("document.getElementById('cropFactorPanel')")
    assert.ok(anchor !== -1)
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const body = htmlA.slice(scriptStart, scriptEnd)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const anchor = htmlA.indexOf("document.getElementById('cropFactorPanel')")
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const tagClose = htmlA.indexOf('>', scriptStart)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const code = htmlA.slice(tagClose + 1, scriptEnd)
    const mockDoc = createMockDocument()
    const sandbox = { document: mockDoc, window: {} }
    vm.runInNewContext(code, sandbox)
    assert.equal(typeof sandbox.window.renderCropFactorPanel, 'function')
    const snap = buildCropFactorSnapshot({ focalMm: 50, cropFactor: 5, equivMm: 250 })
    const res = sandbox.window.renderCropFactorPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('cropFactorStatusBadge').textContent, 'warn')
  })

  console.log('v559-sensor-crop-factor: ' + passed + '/' + passed + ' passed')
}

run()
