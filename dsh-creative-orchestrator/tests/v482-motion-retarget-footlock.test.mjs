import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  MOTION_RETARGET_DEFAULTS,
  sanitizeRetargetFootlockParam,
  computeRootMotionScale,
  detectFootContact,
  validateMotionRetargetFootlock,
  buildRetargetFootlockSnapshot,
} from '../lib/motion-retarget-footlock.js'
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
    'retargetFootlockPanel',
    'rfAdvisoryBadge',
    'rfContactBadge',
    'rfStatusBadge',
    'rfSpecGrid',
    'rfScaleBox',
    'rfAlertsBox',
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

  t('defaults match motion retargeting and foot-lock thresholds', () => {
    assert.deepEqual(
      MOTION_RETARGET_DEFAULTS.requiredBones,
      ['hips', 'spine', 'thigh', 'shin', 'foot', 'toe']
    )
    assert.equal(MOTION_RETARGET_DEFAULTS.footContactHeightMaxM, 0.02)
    assert.equal(MOTION_RETARGET_DEFAULTS.footContactSpeedMaxMps, 0.1)
    assert.equal(MOTION_RETARGET_DEFAULTS.ikBlendInBandSec.min, 0.1)
    assert.equal(MOTION_RETARGET_DEFAULTS.ikBlendInBandSec.max, 0.2)
    assert.equal(MOTION_RETARGET_DEFAULTS.ikBlendOutBandSec.min, 0.1)
    assert.equal(MOTION_RETARGET_DEFAULTS.ikBlendOutBandSec.max, 0.2)
    assert.equal(MOTION_RETARGET_DEFAULTS.sourceTier, 'prior')
  })

  t('computeRootMotionScale computes leg-length ratio and guards invalid values', () => {
    assert.equal(computeRootMotionScale(0.8, 1.0), 1.25)
    assert.equal(computeRootMotionScale(0.9, 0.9), 1)
    assert.equal(computeRootMotionScale(0, 1.0), null)
    assert.equal(computeRootMotionScale(0.8, -1), null)
  })

  t('detectFootContact enforces height < 0.02 m and speed < 0.1 m/s', () => {
    assert.equal(detectFootContact(0.015, 0.08).inContact, true)
    assert.equal(detectFootContact(0.02, 0.05).inContact, false)
    assert.equal(detectFootContact(0.01, 0.1).inContact, false)
    assert.equal(detectFootContact(null, 0.05).status, 'not_evaluated')
  })

  t('missing data honestly reports not_evaluated with advisoryOnly=true hardBlock=false', () => {
    const res = validateMotionRetargetFootlock({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('semantic bone mapping detects missing required joints', () => {
    const bad = validateMotionRetargetFootlock({
      boneMapping: { hips: 'Pelvis', spine: 'Spine1', thigh: 'UpLeg_L' },
    })
    assert.equal(bad.status, 'warn')
    assert.ok(bad.missingBones.includes('foot'))
    assert.ok(bad.missingBones.includes('toe'))
    assert.ok(bad.warnings.some((w) => w.code === 'BONE_MAPPING_INCOMPLETE'))

    const ok = validateMotionRetargetFootlock({
      boneMapping: {
        hips: 'Pelvis',
        spine: 'Spine1',
        thigh: 'UpLeg',
        shin: 'Leg',
        foot: 'Foot',
        toe: 'ToeBase',
      },
    })
    assert.equal(ok.status, 'pass')
  })

  t('root motion scale mismatch, hip height offset & extreme ratio warn', () => {
    const bad = validateMotionRetargetFootlock({
      sourceLegLength: 0.8,
      targetLegLength: 1.0,
      rootMotionScale: 1.6,
      hipHeightOffsetM: 2.2,
    })
    assert.equal(bad.status, 'warn')
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('ROOT_MOTION_SCALE_MISMATCH'))
    assert.ok(codes.includes('HIP_HEIGHT_OFFSET_OUT_OF_BAND'))

    const extreme = validateMotionRetargetFootlock({
      sourceLegLength: 0.2,
      targetLegLength: 1.2,
    })
    assert.ok(extreme.warnings.some((w) => w.code === 'ROOT_MOTION_SCALE_EXTREME'))
  })

  t('contact-segment integrated foot slip & IK blend-in/out band checks', () => {
    const bad = validateMotionRetargetFootlock({
      footHeightM: 0.01,
      footSpeedMps: 0.04,
      integratedSlipM: 0.08,
      ikBlendInSec: 0.05,
      ikBlendOutSec: 0.35,
    })
    assert.equal(bad.status, 'warn')
    const codes = bad.warnings.map((w) => w.code)
    assert.ok(codes.includes('FOOT_SLIP_OVER_THRESHOLD'))
    assert.ok(codes.includes('IK_BLEND_IN_OUT_OF_BAND'))
    assert.ok(codes.includes('IK_BLEND_OUT_OUT_OF_BAND'))

    const ok = validateMotionRetargetFootlock({
      footHeightM: 0.01,
      footSpeedMps: 0.04,
      integratedSlipM: 0.01,
      ikBlendInSec: 0.15,
      ikBlendOutSec: 0.12,
    })
    assert.equal(ok.status, 'pass')
  })

  t('declaredIntent exemption leaves trace & parameter sanitization', () => {
    const p = sanitizeRetargetFootlockParam({
      sourceLegLength: -2,
      integratedSlipM: -0.5,
      declaredIntent: ['<b>FOOT_SLIP_OVER_THRESHOLD</b>'],
    })
    assert.equal(p.sourceLegLength, null)
    assert.equal(p.integratedSlipM, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))

    const res = validateMotionRetargetFootlock(
      { footHeightM: 0.005, footSpeedMps: 0.02, integratedSlipM: 0.12 },
      { declaredIntent: ['FOOT_SLIP_OVER_THRESHOLD'] }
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
      '/* v3.0.159 motion-retarget-footlock */',
      '/* v3.0.158 gi-lightmap-probes */',
      { root: path.resolve(__dirname, '..'), label: 'v482-motion-retarget-footlock.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v159 CSS must not use gradients')
    assert.ok(cssSlice.includes('var(--ink)'), 'must use dark-theme primary text var')
    assert.ok(cssSlice.includes('var(--ink2)'), 'must use dark-theme secondary text var')
    assert.ok(cssSlice.includes('var(--surface-solid)'), 'must use dark-theme surface background')

    const p159 = panelTemplateOrder('retargetFootlockPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p158 = panelTemplateOrder('giLightmapPanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p159 < p158, '#retargetFootlockPanel must precede #giLightmapPanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'retargetFootlockPanel'))
    assert.ok(scriptBody.includes("document.getElementById('retargetFootlockPanel')"), 'missing retargetFootlockPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderRetargetFootlockPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'retargetFootlockPanel'))
    assert.ok(code.includes("document.getElementById('retargetFootlockPanel')"), 'missing retargetFootlockPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'retargetFootlockPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderRetargetFootlockPanel, 'function')

    const snap = buildRetargetFootlockSnapshot({
      footHeightM: 0.01,
      footSpeedMps: 0.05,
      integratedSlipM: 0.09,
      ikBlendInSec: 0.05,
    })
    const res = sandbox.window.renderRetargetFootlockPanel(snap)
    assert.equal(res.status, 'warn')
    assert.equal(res.cardCount, 2)
    assert.equal(mockDoc.getElementById('rfStatusBadge').textContent, 'warn')
  })

  console.log(`v482-motion-retarget-footlock: ${passed}/${passed} passed`)
}

run()
