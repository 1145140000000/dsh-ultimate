import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  IK_FK_BLEND_DEFAULTS,
  sanitizeIkFkBlendParam,
  computeSmoothstepWeight,
  validateIkFkBlend,
  buildIkFkBlendSnapshot,
} from '../lib/ik-fk-blend.js'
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
    'ikFkBlendPanel',
    'ikfkAdvisoryBadge',
    'ikfkStretchBadge',
    'ikfkStatusBadge',
    'ikfkSpecGrid',
    'ikfkCurveBox',
    'ikfkAlertsBox',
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

  t('defaults match IK/FK stretch band, smoothstep curve & hyperextension limits', () => {
    assert.equal(IK_FK_BLEND_DEFAULTS.stretchSquashBand.min, 0.9)
    assert.equal(IK_FK_BLEND_DEFAULTS.stretchSquashBand.max, 1.1)
    assert.equal(IK_FK_BLEND_DEFAULTS.blendCurveType, 'smoothstep')
    assert.equal(IK_FK_BLEND_DEFAULTS.maxExtensionAngleDeg, 175)
    assert.equal(IK_FK_BLEND_DEFAULTS.maxExtensionCeilingDeg, 178)
    assert.equal(IK_FK_BLEND_DEFAULTS.sourceTier, 'prior')
  })

  t('computeSmoothstepWeight computes t^2*(3-2*t) with clamp & guards', () => {
    assert.equal(computeSmoothstepWeight(0), 0)
    assert.equal(computeSmoothstepWeight(0.25), 0.15625)
    assert.equal(computeSmoothstepWeight(0.5), 0.5)
    assert.equal(computeSmoothstepWeight(1), 1)
    assert.equal(computeSmoothstepWeight(2), 1)
    assert.equal(computeSmoothstepWeight(-1), 0)
    assert.equal(computeSmoothstepWeight('bad'), null)
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateIkFkBlend({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('pole vector flip & low alignment dot checks', () => {
    const flip = validateIkFkBlend({ poleFlipDetected: true })
    assert.ok(flip.warnings.some((w) => w.code === 'POLE_VECTOR_FLIP'))

    const lowDot = validateIkFkBlend({ poleAlignmentDot: 0.05 })
    assert.ok(lowDot.warnings.some((w) => w.code === 'POLE_ALIGNMENT_TOO_LOW'))

    const ok = validateIkFkBlend({ poleFlipDetected: false, poleAlignmentDot: 0.8 })
    assert.equal(ok.status, 'pass')
  })

  t('stretch/squash band [0.9, 1.1] validation', () => {
    const tooLong = validateIkFkBlend({ stretchScale: 1.25 })
    assert.ok(tooLong.warnings.some((w) => w.code === 'STRETCH_SQUASH_OUT_OF_BAND'))
    const tooShort = validateIkFkBlend({ stretchScale: 0.75 })
    assert.ok(tooShort.warnings.some((w) => w.code === 'STRETCH_SQUASH_OUT_OF_BAND'))
    assert.equal(validateIkFkBlend({ stretchScale: 1.02 }).status, 'pass')
  })

  t('smoothstep curve enforcement & weight mismatch detection', () => {
    const bad = validateIkFkBlend({
      blendCurve: 'linear',
      blendT: 0.25,
      reportedWeight: 0.25,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('BLEND_CURVE_NOT_SMOOTHSTEP'))
    assert.ok(codes.includes('BLEND_WEIGHT_CURVE_MISMATCH'))

    const ok = validateIkFkBlend({
      blendCurve: 'smoothstep',
      blendT: 0.25,
      reportedWeight: 0.15625,
    })
    assert.equal(ok.status, 'pass')
  })

  t('hyperextension protection & end-effector error budget', () => {
    const bad = validateIkFkBlend({
      hyperextensionProtected: false,
      jointAngleDeg: 182,
      endEffectorErrorM: 0.05,
    })
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('HYPEREXTENSION_UNPROTECTED'))
    assert.ok(codes.includes('JOINT_HYPEREXTENSION_DETECTED'))
    assert.ok(codes.includes('END_EFFECTOR_ERROR_HIGH'))

    const ok = validateIkFkBlend({
      hyperextensionProtected: true,
      jointAngleDeg: 170,
      endEffectorErrorM: 0.002,
    })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeIkFkBlendParam({
      poleAlignmentDot: -5,
      endEffectorErrorM: -2,
      declaredIntent: ['<b>STRETCH_SQUASH_OUT_OF_BAND</b>'],
    })
    assert.equal(p.poleAlignmentDot, -1)
    assert.equal(p.endEffectorErrorM, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateIkFkBlend(
      { stretchScale: 1.4 },
      { declaredIntent: ['STRETCH_SQUASH_OUT_OF_BAND'] }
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
      '/* v3.0.165 ik-fk-blend */',
      '/* v3.0.164 rigidbody-ccd-sleep */',
      { root: path.resolve(__dirname, '..'), label: 'v488-ik-fk-blend.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v165 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p165 = panelTemplateOrder('ikFkBlendPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p164 = panelTemplateOrder('rigidbodyCcdPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p165 < p164, '#ikFkBlendPanel must precede #rigidbodyCcdPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'ikFkBlendPanel'))
    assert.ok(scriptBody.includes("document.getElementById('ikFkBlendPanel')"), 'missing ikFkBlendPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderIkFkBlendPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'ikFkBlendPanel'))
    assert.ok(code.includes("document.getElementById('ikFkBlendPanel')"), 'missing ikFkBlendPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'ikFkBlendPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderIkFkBlendPanel, 'function')

    const snap = buildIkFkBlendSnapshot({
      poleFlipDetected: true,
      stretchScale: 1.3,
      endEffectorErrorM: 0.04,
    })
    const res = sandbox.window.renderIkFkBlendPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 3)
    assert.equal(mockDoc.getElementById('ikfkStatusBadge').textContent, 'warn')
  })

  console.log(`v488-ik-fk-blend: ${passed}/${passed} passed`)
}

run()
