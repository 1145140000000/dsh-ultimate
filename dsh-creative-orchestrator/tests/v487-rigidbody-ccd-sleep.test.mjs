import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  RIGIDBODY_CCD_DEFAULTS,
  sanitizeRigidbodyCcdParam,
  shouldEnableCcd,
  validateRigidbodyCcdSleep,
  buildRigidbodyCcdSnapshot,
} from '../lib/rigidbody-ccd-sleep.js'
import { extractOrderedCssRangeFromSources, panelTemplateOrder, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const rootDir = path.resolve(__dirname, '../..')
const dashA = path.join(rootDir, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const dashB = path.join(rootDir, 'ui/production-dashboard.html')

function createMockElement(tag, id = '') {
  return {
    tagName: String(tag).toUpperCase(),
    id,
    className: '',
    textContent: '',
    children: [],
    get firstChild() {
      return this.children[0] || null
    },
    appendChild(child) {
      this.children.push(child)
      return child
    },
    removeChild(child) {
      const idx = this.children.indexOf(child)
      if (idx >= 0) this.children.splice(idx, 1)
      return child
    },
    replaceChildren(...nodes) {
      this.children = [...nodes]
    },
  }
}

function createMockDocument() {
  const ids = [
    'rigidbodyCcdPanel',
    'rbAdvisoryBadge',
    'rbSleepBadge',
    'rbStatusBadge',
    'rbSpecGrid',
    'rbCcdBox',
    'rbAlertsBox',
  ]
  const map = new Map(ids.map((id) => [id, createMockElement('div', id)]))
  return {
    getElementById(id) {
      return map.get(id) || null
    },
    createElement(tag) {
      return createMockElement(tag)
    },
  }
}

function run() {
  let passed = 0
  const t = (name, fn) => {
    fn()
    passed += 1
    console.log(`[PASS] ${name}`)
  }

  t('defaults match rigidbody CCD, sleep thresholds & island budgets', () => {
    assert.equal(RIGIDBODY_CCD_DEFAULTS.ccdDisplacementSizeRatio, 0.5)
    assert.equal(RIGIDBODY_CCD_DEFAULTS.sleepLinearSpeedMps, 0.05)
    assert.equal(RIGIDBODY_CCD_DEFAULTS.sleepAngularBandRadps.min, 0.05)
    assert.equal(RIGIDBODY_CCD_DEFAULTS.sleepAngularBandRadps.max, 0.1)
    assert.equal(RIGIDBODY_CCD_DEFAULTS.wakePropagationEnabled, true)
    assert.equal(RIGIDBODY_CCD_DEFAULTS.sourceTier, 'prior')
  })

  t('shouldEnableCcd detects fast small bodies and guards invalid values', () => {
    const fast = shouldEnableCcd(20, 1 / 60, 0.1)
    assert.equal(fast.recommendCcd, true)
    assert.ok(fast.ratio >= 0.5)

    const slow = shouldEnableCcd(1.0, 1 / 60, 0.5)
    assert.equal(slow.recommendCcd, false)

    assert.equal(shouldEnableCcd(-1, 0.016, 0.2).status, 'not_evaluated')
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateRigidbodyCcdSleep({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('CCD tunneling warning when fast body disables CCD', () => {
    const bad = validateRigidbodyCcdSleep({
      speedMps: 15,
      dtSec: 1 / 60,
      minExtentM: 0.1,
      ccdEnabled: false,
    })
    assert.equal(bad.status, 'warn')
    assert.ok(bad.warnings.some((w) => w.code === 'CCD_REQUIRED_FOR_FAST_BODY'))

    const ok = validateRigidbodyCcdSleep({
      speedMps: 15,
      dtSec: 1 / 60,
      minExtentM: 0.1,
      ccdEnabled: true,
    })
    assert.equal(ok.status, 'pass')
  })

  t('speculative contact distance & penetration slop anti-jitter band', () => {
    const bad = validateRigidbodyCcdSleep({
      speculativeContactDistM: 0.5,
      penetrationSlopM: 0.1,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('SPECULATIVE_CONTACT_OUT_OF_BAND'))
    assert.ok(codes.includes('PENETRATION_SLOP_OUT_OF_BAND'))

    const ok = validateRigidbodyCcdSleep({
      speculativeContactDistM: 0.02,
      penetrationSlopM: 0.005,
    })
    assert.equal(ok.status, 'pass')
  })

  t('sleep linear (0.05 m/s) & angular (0.05-0.1 rad/s) thresholds', () => {
    const bad = validateRigidbodyCcdSleep({
      sleepLinearSpeedMps: 0.5,
      sleepAngularSpeedRadps: 0.4,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('SLEEP_LINEAR_OUT_OF_BAND'))
    assert.ok(codes.includes('SLEEP_ANGULAR_OUT_OF_BAND'))

    const ok = validateRigidbodyCcdSleep({
      sleepLinearSpeedMps: 0.05,
      sleepAngularSpeedRadps: 0.08,
    })
    assert.equal(ok.status, 'pass')
  })

  t('wake propagation & island solver budget checks', () => {
    const bad = validateRigidbodyCcdSleep({
      wakePropagationEnabled: false,
      islandBodyCount: 512,
      solverIterations: 32,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('WAKE_PROPAGATION_DISABLED'))
    assert.ok(codes.includes('ISLAND_BODY_BUDGET_EXCEEDED'))
    assert.ok(codes.includes('SOLVER_ITERATIONS_OVER_BUDGET'))

    const ok = validateRigidbodyCcdSleep({
      wakePropagationEnabled: true,
      islandBodyCount: 64,
      solverIterations: 8,
    })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeRigidbodyCcdParam({
      speedMps: -5,
      islandBodyCount: -10,
      declaredIntent: ['<b>WAKE_PROPAGATION_DISABLED</b>'],
    })
    assert.equal(p.speedMps, 0)
    assert.equal(p.islandBodyCount, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateRigidbodyCcdSleep(
      { wakePropagationEnabled: false },
      { declaredIntent: ['WAKE_PROPAGATION_DISABLED'] }
    )
    assert.equal(res.status, 'pass')
    assert.equal(res.exempted, true)
    assert.equal(res.exemptions.length, 1)
    assert.equal(res.exemptions[0].exempted, true)
  })

  t('dashboard mirrors, dark theme CSS vars, zero gradient, script isolation', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB, 'HTML mirrors must be byte-identical')

    const cssSlice = extractOrderedCssRangeFromSources(
      '/* v3.0.164 rigidbody-ccd-sleep */',
      '/* v3.0.163 pyro-smoke-simulation */',
      { root: path.resolve(__dirname, '..'), label: 'v487-rigidbody-ccd-sleep.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v164 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p164 = panelTemplateOrder('rigidbodyCcdPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p163 = panelTemplateOrder('pyroSmokePanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p164 < p163, '#rigidbodyCcdPanel must precede #pyroSmokePanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'rigidbodyCcdPanel'))
    assert.ok(scriptBody.includes("document.getElementById('rigidbodyCcdPanel')"), 'missing rigidbodyCcdPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderRigidbodyCcdPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'rigidbodyCcdPanel'))
    assert.ok(code.includes("document.getElementById('rigidbodyCcdPanel')"), 'missing rigidbodyCcdPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'rigidbodyCcdPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderRigidbodyCcdPanel, 'function')

    const snap = buildRigidbodyCcdSnapshot({
      speedMps: 20,
      dtSec: 1 / 60,
      minExtentM: 0.1,
      ccdEnabled: false,
      wakePropagationEnabled: false,
    })
    const res = sandbox.window.renderRigidbodyCcdPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 2)
    assert.equal(mockDoc.getElementById('rbStatusBadge').textContent, 'warn')
  })

  console.log(`v487-rigidbody-ccd-sleep: ${passed}/${passed} passed`)
}

run()
