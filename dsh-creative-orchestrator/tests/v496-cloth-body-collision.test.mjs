import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  CLOTH_COLLISION_DEFAULTS,
  computeEffectiveCapsuleRadius,
  sanitizeClothCollisionParam,
  validateClothBodyCollision,
  buildClothCollisionSnapshot,
} from '../lib/cloth-body-collision.js'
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
    'clothCollisionPanel',
    'cbcAdvisoryBadge',
    'cbcRadiusBadge',
    'cbcStatusBadge',
    'cbcSpecGrid',
    'cbcSummaryBox',
    'cbcAlertsBox',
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

  t('defaults match capsule margin, depenetration max, friction [0.05, 0.8] & self-collision', () => {
    assert.deepEqual(CLOTH_COLLISION_DEFAULTS.frictionCoeffBand, [0.05, 0.8])
    assert.equal(CLOTH_COLLISION_DEFAULTS.depenetrationSpeedMaxMps, 8.0)
    assert.equal(CLOTH_COLLISION_DEFAULTS.capsuleMarginBandM.default, 0.006)
    assert.equal(CLOTH_COLLISION_DEFAULTS.sourceTier, 'prior')
  })

  t('computeEffectiveCapsuleRadius computes r_capsule + margin with guards', () => {
    assert.equal(computeEffectiveCapsuleRadius(0.1, 0.006), 0.106)
    assert.equal(computeEffectiveCapsuleRadius(0, 0.006), null)
    assert.equal(computeEffectiveCapsuleRadius(0.1, -0.01), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateClothBodyCollision({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('capsule radius & cloth margin clearance checks', () => {
    const bad = validateClothBodyCollision({ capsuleRadiusM: 0.005, capsuleMarginM: 0.05 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('CAPSULE_RADIUS_OUT_OF_BAND'))
    assert.ok(codes.includes('CAPSULE_MARGIN_OUT_OF_BAND'))

    const ok = validateClothBodyCollision({ capsuleRadiusM: 0.1, capsuleMarginM: 0.006 })
    assert.equal(ok.status, 'pass')
  })

  t('depenetration speed & friction coefficient checks', () => {
    const slow = validateClothBodyCollision({ depenetrationSpeedMps: 0.1, frictionCoeff: 0.01 })
    assert.ok(slow.warnings.some((w) => w.code === 'DEPENETRATION_TOO_SLOW'))
    assert.ok(slow.warnings.some((w) => w.code === 'FRICTION_OUT_OF_BAND'))

    const fast = validateClothBodyCollision({ depenetrationSpeedMps: 15, frictionCoeff: 1.2 })
    assert.ok(fast.warnings.some((w) => w.code === 'DEPENETRATION_TOO_FAST'))
    assert.ok(fast.warnings.some((w) => w.code === 'FRICTION_OUT_OF_BAND'))

    const ok = validateClothBodyCollision({ depenetrationSpeedMps: 3.0, frictionCoeff: 0.35 })
    assert.equal(ok.status, 'pass')
  })

  t('self-collision thickness vs rest edge length checks', () => {
    const small = validateClothBodyCollision({
      selfCollisionEnabled: true,
      selfCollisionThicknessM: 0.0002,
      restEdgeLengthM: 0.02,
    })
    assert.ok(small.warnings.some((w) => w.code === 'SELF_COLLISION_THICKNESS_TOO_SMALL'))

    const huge = validateClothBodyCollision({
      selfCollisionEnabled: true,
      selfCollisionThicknessM: 0.03,
      restEdgeLengthM: 0.02,
    })
    assert.ok(huge.warnings.some((w) => w.code === 'SELF_COLLISION_EXCEEDS_EDGE'))

    const ok = validateClothBodyCollision({
      selfCollisionEnabled: true,
      selfCollisionThicknessM: 0.004,
      restEdgeLengthM: 0.02,
    })
    assert.equal(ok.status, 'pass')
  })

  t('collision substeps & jitter amplitude checks', () => {
    const bad = validateClothBodyCollision({ collisionSubsteps: 1, jitterAmplitudeM: 0.02 })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('COLLISION_SUBSTEPS_OUT_OF_BAND'))
    assert.ok(codes.includes('COLLISION_JITTER_HIGH'))

    const ok = validateClothBodyCollision({ collisionSubsteps: 6, jitterAmplitudeM: 0.002 })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeClothCollisionParam({
      frictionCoeff: 5,
      collisionSubsteps: -3,
      declaredIntent: ['<b>COLLISION_JITTER_HIGH</b>'],
    })
    assert.equal(p.frictionCoeff, 2)
    assert.equal(p.collisionSubsteps, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateClothBodyCollision(
      { jitterAmplitudeM: 0.02 },
      { declaredIntent: ['COLLISION_JITTER_HIGH'] }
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
      '/* v3.0.173 cloth-body-collision */',
      '/* v3.0.172 cascaded-shadow-maps */',
      { root: path.resolve(__dirname, '..'), label: 'v496-cloth-body-collision.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v173 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p173 = panelTemplateOrder('clothCollisionPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p172 = panelTemplateOrder('csmShadowPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p173 < p172, '#clothCollisionPanel must precede #csmShadowPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'clothCollisionPanel'))
    assert.ok(scriptBody.includes("document.getElementById('clothCollisionPanel')"), 'missing clothCollisionPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderClothCollisionPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'clothCollisionPanel'))
    assert.ok(code.includes("document.getElementById('clothCollisionPanel')"), 'missing clothCollisionPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'clothCollisionPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderClothCollisionPanel, 'function')

    const snap = buildClothCollisionSnapshot({
      depenetrationSpeedMps: 12,
      frictionCoeff: 0.95,
      jitterAmplitudeM: 0.02,
    })
    const res = sandbox.window.renderClothCollisionPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('cbcStatusBadge').textContent, 'warn')
  })

  console.log(`v496-cloth-body-collision: ${passed}/${passed} passed`)
}

run()
