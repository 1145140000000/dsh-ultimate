import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  SCULPT_MULTIRES_DEFAULTS,
  computeSculptMultiresValue,
  computeSculptMultiresFinite,
  sanitizeSculptMultiresParam,
  validateSculptMultires,
  buildSculptMultiresSnapshot,
} from '../lib/sculpt-multires.js'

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
  const ids = ['sculptMultiresPanel', 'sculptMultiresAdvisoryBadge', 'sculptMultiresModelBadge', 'sculptMultiresStatusBadge', 'sculptMultiresSpecGrid', 'sculptMultiresCurveBox', 'sculptMultiresAlertsBox']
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
    assert.equal(SCULPT_MULTIRES_DEFAULTS.advisoryOnly, true)
    assert.equal(SCULPT_MULTIRES_DEFAULTS.hardBlock, false)
    assert.equal(SCULPT_MULTIRES_DEFAULTS.sourceTier, 'prior')
    assert.equal(SCULPT_MULTIRES_DEFAULTS.version, '3.0.536')
  })

  t('value formula', () => { assert.ok(Math.abs(computeSculptMultiresValue(2000000, 500000) - (4)) < 0.01) })
  t('finite guard', () => { assert.equal(computeSculptMultiresFinite(2000000, 500000), true) })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateSculptMultires({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateSculptMultires({ normalBakeError: 0.8, silhouetteKeepRatio: 0.2 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateSculptMultires({ ...{ normalBakeError: 0.8, silhouetteKeepRatio: 0.2 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeSculptMultiresParam({ subdivLevels: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.subdivLevels < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildSculptMultiresSnapshot({ normalBakeError: 0.8, silhouetteKeepRatio: 0.2 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, dark theme CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssIdx = htmlA.indexOf('/* v3.0.536 ')
    const prevCssIdx = htmlA.indexOf('/* v3.0.535 ')
    assert.ok(cssIdx !== -1 && prevCssIdx !== -1 && cssIdx < prevCssIdx, 'CSS marker order')
    const css = htmlA.slice(cssIdx, prevCssIdx)
    assert.ok(css.includes('var(--surface-solid)') && css.includes('var(--ink)') && css.includes('var(--ink2)') && !css.includes('#ffffff'))
    assert.ok(!css.includes('linear-gradient'))
    const p = htmlA.indexOf('id="sculptMultiresPanel"')
    const prev = htmlA.indexOf('id="crosshatchTaperPanel"')
    assert.ok(p !== -1 && prev !== -1 && p < prev, 'panel order')
    const anchor = htmlA.indexOf("document.getElementById('sculptMultiresPanel')")
    assert.ok(anchor !== -1)
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const body = htmlA.slice(scriptStart, scriptEnd)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const anchor = htmlA.indexOf("document.getElementById('sculptMultiresPanel')")
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const tagClose = htmlA.indexOf('>', scriptStart)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const code = htmlA.slice(tagClose + 1, scriptEnd)
    const mockDoc = createMockDocument()
    const sandbox = { document: mockDoc, window: {} }
    vm.runInNewContext(code, sandbox)
    assert.equal(typeof sandbox.window.renderSculptMultiresPanel, 'function')
    const snap = buildSculptMultiresSnapshot({ normalBakeError: 0.8, silhouetteKeepRatio: 0.2 })
    const res = sandbox.window.renderSculptMultiresPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('sculptMultiresStatusBadge').textContent, 'warn')
  })

  console.log('v876-sculpt-multires: ' + passed + '/' + passed + ' passed')
}

run()
