import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  sanitizeSkeletalMotionParam,
  SKELETAL_SEVEN_METHODS,
  evaluateJointRomLimits,
  evaluateIkFootAndHipFk,
  evaluateCounterRotationAndLagChain,
  buildSkeletalSelfCheckList,
  composeSkeletalMotionPromptFragments,
  buildSkeletalMotionSnapshot,
} from '../lib/skeletal-motion-prompt.js'
import { extractOrderedCssRangeFromSources, panelTemplateOrder, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime, assertDecodedPanelTemplate } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DASH_A = path.join(ROOT, 'ui', 'production-dashboard.html')
const DASH_B = path.resolve(ROOT, '..', 'ui', 'production-dashboard.html')

function makeMockDoc(html) {
  const nodes = new Map()
  const makeNode = (id, tag = 'div') => ({
    id,
    tagName: tag.toUpperCase(),
    className: '',
    textContent: '',
    children: [],
    firstChild: null,
    appendChild(child) {
      this.children.push(child)
      this.firstChild = this.children[0] || null
      return child
    },
    removeChild(child) {
      this.children = this.children.filter((c) => c !== child)
      this.firstChild = this.children[0] || null
      return child
    },
    replaceChildren(...next) {
      this.children = [...next]
      this.firstChild = this.children[0] || null
    },
  })
  for (const m of html.matchAll(/id="([^"]+)"/g)) {
    nodes.set(m[1], makeNode(m[1]))
  }
  return {
    getElementById(id) {
      return nodes.get(id) || null
    },
    createElement(tag) {
      return makeNode('', tag)
    },
  }
}

test('v448 seven-method registry, prior tags & sanitizeSkeletalMotionParam', () => {
  assert.equal(SKELETAL_SEVEN_METHODS.length, 7)
  for (const m of SKELETAL_SEVEN_METHODS) {
    assert.equal(m.sourceTier, 'prior')
  }

  const cleaned = sanitizeSkeletalMotionParam('  knee<script>javascript:x;url(y){}</script>\r\n\0 ', 24)
  assert.ok(!cleaned.includes('<'))
  assert.ok(!/javascript:/i.test(cleaned))
  assert.ok(!/url\(/i.test(cleaned))
  assert.ok(!cleaned.includes(';'))
  assert.ok(cleaned.length <= 24)
})

test('v448 evaluateJointRomLimits flags ROM violations, hyperextensions & supports exemption', () => {
  assert.equal(evaluateJointRomLimits([]).status, 'not_evaluated')

  const ok = evaluateJointRomLimits([
    { joint: 'shoulder', angleDeg: 90 },
    { joint: 'elbow', angleDeg: 45 },
    { joint: 'knee', angleDeg: 30 },
  ])
  assert.equal(ok.status, 'ok')
  assert.equal(ok.advisoryOnly, true)
  assert.equal(ok.hardBlock, false)

  const bad = evaluateJointRomLimits([
    { joint: 'elbow', angleDeg: -10 },
    { joint: 'shoulder', angleDeg: 210 },
  ])
  assert.equal(bad.status, 'warning')
  assert.equal(bad.violations.length, 2)
  assert.equal(bad.hyperextensions.length, 1)

  const exempt = evaluateJointRomLimits(
    [{ joint: 'elbow', angleDeg: -10 }],
    { declaredIntent: 'stylized_cartoon_snap' }
  )
  assert.equal(exempt.status, 'ok')
  assert.equal(exempt.exempted, true)
})

test('v448 evaluateIkFootAndHipFk & evaluateCounterRotationAndLagChain', () => {
  assert.equal(evaluateIkFootAndHipFk({}).status, 'not_evaluated')
  assert.equal(evaluateIkFootAndHipFk({ footIkLocked: true, hipFkDriven: true, supportFootSlideMs: 0.008 }).status, 'ok')
  assert.equal(evaluateIkFootAndHipFk({ footIkLocked: false, hipFkDriven: false, supportFootSlideMs: 0.05 }).status, 'warning')

  assert.equal(evaluateCounterRotationAndLagChain({}).status, 'not_evaluated')
  const okChain = evaluateCounterRotationAndLagChain({
    counterRotationPhaseDeg: 180,
    shoulderDelayMs: 0,
    elbowDelayMs: 50,
    wristDelayMs: 110,
  })
  assert.equal(okChain.status, 'ok')
  assert.equal(okChain.lagChainMonotonic, true)

  const badChain = evaluateCounterRotationAndLagChain({
    counterRotationPhaseDeg: 90,
    shoulderDelayMs: 80,
    elbowDelayMs: 40,
    wristDelayMs: 20,
  })
  assert.equal(badChain.status, 'warning')
  assert.equal(badChain.lagChainMonotonic, false)
  assert.ok(badChain.warnings.some((w) => w.type === 'counter_rotation_phase_out_of_band'))
  assert.ok(badChain.warnings.some((w) => w.type === 'lag_chain_not_monotonic'))
})

test('v448 self-check list, parameterized prompt fragments & snapshot', () => {
  assert.equal(buildSkeletalSelfCheckList({}).status, 'not_evaluated')
  const chk = buildSkeletalSelfCheckList({ footSlideM: 0.01, jointPopDeg: 20, loopGapM: 0.01 })
  assert.equal(chk.status, 'warning')
  assert.equal(chk.items.length, 3)
  assert.equal(chk.items.find((i) => i.id === 'jointPop').status, 'warning')

  const pf = composeSkeletalMotionPromptFragments(
    { cadenceHz: 1.8, strideLengthM: 0.9, counterRotationPhaseDeg: 180, shoulderDelayMs: 0, elbowDelayMs: 50, wristDelayMs: 110 },
    { forbiddenTerms: ['naruto', 'miku'] }
  )
  assert.equal(pf.status, 'ok')
  assert.equal(pf.containsCharacterOrIpName, false)
  assert.ok(pf.text.includes('gait cadence=1.8Hz'))

  const snap = buildSkeletalMotionSnapshot({
    joints: [{ joint: 'knee', angleDeg: 25 }],
    rigSpec: { footIkLocked: true, hipFkDriven: true, supportFootSlideMs: 0.005 },
    chainSpec: { counterRotationPhaseDeg: 180, shoulderDelayMs: 0, elbowDelayMs: 50, wristDelayMs: 110 },
    metrics: { footSlideM: 0.01, jointPopDeg: 5, loopGapM: 0.005 },
  })
  assert.equal(snap.version, '3.0.128')
  assert.equal(snap.methodCount, 7)
  assert.equal(snap.sourceTier, 'prior')
  assert.equal(snap.advisoryOnly, true)
  assert.equal(snap.hardBlock, false)
})

test('v448 dashboard CSS slice, panel order, mirror parity, script isolation & mock DOM smoke', async () => {
  const htmlA = fs.readFileSync(DASH_A, 'utf8')
  const htmlB = fs.readFileSync(DASH_B, 'utf8')
  assert.equal(htmlA, htmlB, 'Dual HTML mirrors must be byte-identical')

  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.128 skeletal-motion-prompt */',
    '/* v3.0.127 opencv-3d-acceptance */',
    { root: path.resolve(__dirname, '..'), label: 'v448-skeletal-motion-prompt.test.mjs CSS' },
  )
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'No gradients allowed in v3.0.128 CSS')

  const p128 = panelTemplateOrder('skeletalMotionPanel', { uiDir: path.resolve(__dirname, '../ui') })
  const p127 = panelTemplateOrder('opencv3dAcceptancePanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(p128 < p127, 'skeletalMotionPanel must precede opencv3dAcceptancePanel')

  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'skeletalMotionPanel'))
  assert.ok(scriptCode.includes("document.getElementById('skeletalMotionPanel')"), 'missing skeletalMotionPanel script anchor')
  assert.ok(!scriptCode.includes('</body>'), 'Script must not contain </body>')
  assert.ok(!scriptCode.includes('innerHTML'), 'Script must not use innerHTML')

  const panelSlice = await assertDecodedPanelTemplate('skeletalMotionPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(!/https?:\/\//i.test(panelSlice + scriptCode), 'Zero external CDN URLs in panel or script')

  const document = makeMockDoc(panelSlice)
  const windowObj = {}
  loadCorePanelRuntime({ coreSource, panelId: 'skeletalMotionPanel', createSandbox: () => ({ document, window: windowObj }) })
  assert.equal(typeof windowObj.renderSkeletalMotionPanel, 'function')

  const snap = buildSkeletalMotionSnapshot({
    joints: [{ joint: 'knee', angleDeg: 25 }],
    rigSpec: { footIkLocked: true, hipFkDriven: true, supportFootSlideMs: 0.005 },
    chainSpec: { counterRotationPhaseDeg: 180, shoulderDelayMs: 0, elbowDelayMs: 50, wristDelayMs: 110 },
    metrics: { footSlideM: 0.01, jointPopDeg: 5, loopGapM: 0.005 },
  })
  windowObj.renderSkeletalMotionPanel(snap)
  assert.equal(document.getElementById('skmOverviewGrid').children.length, 4)
  assert.equal(document.getElementById('skmStatusList').children.length, 4)
})
