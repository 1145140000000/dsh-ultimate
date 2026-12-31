import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  LR_SCHEDULE_DEFAULTS,
  computeCosineLr,
  computeWarmupSteps,
  sanitizeLrScheduleParam,
  validateLrSchedule,
  buildLrScheduleSnapshot,
} from '../lib/lr-warmup-cosine.js'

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
  const ids = ['lrSchedulePanel', 'lrScheduleAdvisoryBadge', 'lrScheduleModelBadge', 'lrScheduleStatusBadge', 'lrScheduleSpecGrid', 'lrScheduleCurveBox', 'lrScheduleAlertsBox']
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
    assert.equal(LR_SCHEDULE_DEFAULTS.advisoryOnly, true)
    assert.equal(LR_SCHEDULE_DEFAULTS.hardBlock, false)
    assert.equal(LR_SCHEDULE_DEFAULTS.sourceTier, 'prior')
    assert.equal(LR_SCHEDULE_DEFAULTS.version, '3.0.305')
  })

  t('cosine endpoints', () => {
    assert.ok(Math.abs(computeCosineLr(0.1, 0.1, 0) - 0.1) < 1e-12)
    assert.ok(Math.abs(computeCosineLr(0.1, 0.1, 1) - 0.01) < 1e-12)
  })
  t('warmup steps', () => { assert.equal(computeWarmupSteps(10000, 0.03), 300) })


  t('missing data honestly reports not_evaluated', () => {
    const v = validateLrSchedule({})
    assert.equal(v.status, 'not_evaluated')
    assert.equal(v.advisoryOnly, true)
    assert.equal(v.hardBlock, false)
  })

  t('out of band warns', () => {
    const v = validateLrSchedule({ warmupRatio: 0.4, peakLr: 0.5 })
    assert.equal(v.status, 'warn')
    assert.ok(v.warnings.length >= 1)
  })

  t('declaredIntent exemption leaves trace', () => {
    const v = validateLrSchedule({ ...{ warmupRatio: 0.4, peakLr: 0.5 }, declaredIntent: 'artistic choice' })
    assert.equal(v.status, 'pass')
    assert.equal(v.exemptions.length, 1)
  })

  t('sanitize clamps and strips', () => {
    const s = sanitizeLrScheduleParam({ peakLr: 1e9, declaredIntent: '<b>x</b>' })
    assert.ok(s.peakLr < 1e9)
    assert.ok(!s.declaredIntent.includes('<'))
  })

  t('snapshot cards', () => {
    const snap = buildLrScheduleSnapshot({ warmupRatio: 0.4, peakLr: 0.5 })
    assert.equal(snap.cards.length, 3)
    assert.equal(snap.status, 'warn')
  })

  t('dashboard mirrors, light neutral CSS, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB)
    const cssIdx = htmlA.indexOf('/* v3.0.305 ')
    const prevCssIdx = htmlA.indexOf('/* v3.0.304 ')
    assert.ok(cssIdx !== -1 && prevCssIdx !== -1 && cssIdx < prevCssIdx, 'CSS marker order')
    const css = htmlA.slice(cssIdx, prevCssIdx)
    assert.ok(css.includes('var(--ink)') && css.includes('var(--ink2)') && css.includes('var(--surface-solid)'))
    assert.ok(!css.includes('linear-gradient'))
    const p = htmlA.indexOf('id="lrSchedulePanel"')
    const prev = htmlA.indexOf('id="weightDecayPanel"')
    assert.ok(p !== -1 && prev !== -1 && p < prev, 'panel order')
    const anchor = htmlA.indexOf("document.getElementById('lrSchedulePanel')")
    assert.ok(anchor !== -1)
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const body = htmlA.slice(scriptStart, scriptEnd)
    assert.ok(!body.includes('innerHTML'))
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.)/.test(body))
  })

  t('mock DOM smoke test', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const anchor = htmlA.indexOf("document.getElementById('lrSchedulePanel')")
    const scriptStart = htmlA.lastIndexOf('<script', anchor)
    const tagClose = htmlA.indexOf('>', scriptStart)
    const scriptEnd = htmlA.indexOf('</script>', anchor)
    const code = htmlA.slice(tagClose + 1, scriptEnd)
    const mockDoc = createMockDocument()
    const sandbox = { document: mockDoc, window: {} }
    vm.runInNewContext(code, sandbox)
    assert.equal(typeof sandbox.window.renderLrSchedulePanel, 'function')
    const snap = buildLrScheduleSnapshot({ warmupRatio: 0.4, peakLr: 0.5 })
    const res = sandbox.window.renderLrSchedulePanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('lrScheduleStatusBadge').textContent, 'warn')
  })

  console.log('v628-lr-warmup-cosine: ' + passed + '/' + passed + ' passed')
}

run()
