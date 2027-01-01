import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  sanitizeCtaLoopHookParam,
  HOOK_TEXT_STRUCTURE_TYPES,
  HOOK_VISUAL_DEVICES,
  CTA_LOOP_HOOK_PRIORS,
  evaluateCtaPlacement,
  evaluateLoopSeam,
  validateHook3C,
  buildCtaLoopHookSnapshot,
} from '../lib/cta-loop-hook.js'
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

test('v442 enums, priors and sanitizeCtaLoopHookParam', () => {
  assert.equal(HOOK_TEXT_STRUCTURE_TYPES.length, 15)
  assert.equal(HOOK_VISUAL_DEVICES.length, 5)
  assert.deepEqual([...HOOK_VISUAL_DEVICES], ['closeup', 'contrast', 'anomaly', 'number', 'face_pointing'])
  assert.equal(CTA_LOOP_HOOK_PRIORS.sourceTier, 'prior')

  const cleaned = sanitizeCtaLoopHookParam('  test<script>javascript:x;url(y){}</script>\r\n\0 ', 30)
  assert.ok(!cleaned.includes('<'))
  assert.ok(!/javascript:/i.test(cleaned))
  assert.ok(!/url\(/i.test(cleaned))
  assert.ok(!cleaned.includes(';'))
  assert.ok(cleaned.length <= 30)
})

test('v442 evaluateCtaPlacement covers single/multi conflict, payoff gap, early/late, exemption & missing data', () => {
  const missing = evaluateCtaPlacement({})
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.advisoryOnly, true)
  assert.equal(missing.hardBlock, false)

  const ok = evaluateCtaPlacement({ durationSec: 60, payoffSec: 52, ctaStartSec: 55 })
  assert.equal(ok.status, 'ok')
  assert.equal(ok.secondsBeforeEnd, 5)
  assert.equal(ok.gapAfterPayoffSec, 3)
  assert.equal(ok.singleCtaPreferred, true)

  const warn = evaluateCtaPlacement({
    durationSec: 60,
    payoffSec: 40,
    ctas: [
      { id: 'c1', startSec: 30 },
      { id: 'c2', startSec: 59.5 },
    ],
  })
  assert.equal(warn.status, 'warning')
  assert.ok(warn.warnings.some((w) => w.type === 'multiple_cta_conflict'))
  assert.ok(warn.warnings.some((w) => w.type === 'cta_before_payoff_early_interrupt'))
  assert.ok(warn.warnings.some((w) => w.type === 'cta_too_early_from_end'))

  const late = evaluateCtaPlacement({ durationSec: 30, payoffSec: 25, ctaStartSec: 29.2 })
  assert.ok(late.warnings.some((w) => w.type === 'cta_too_late_unreadable'))

  const exempt = evaluateCtaPlacement({
    durationSec: 30,
    payoffSec: 25,
    ctaStartSec: 29.2,
    declaredIntent: 'loop_endcard_cut',
  })
  assert.equal(exempt.status, 'ok')
  assert.equal(exempt.exemptionApplied, true)
  assert.equal(exempt.declaredIntent, 'loop_endcard_cut')
})

test('v442 evaluateLoopSeam covers similarity tiering, audio seam, semantic closure & black/freeze frames', () => {
  assert.equal(evaluateLoopSeam({}).status, 'not_evaluated')

  const good = evaluateLoopSeam({
    compositionSimilarity: 0.9,
    audioSeamDb: 1.2,
    crossfadeMs: 80,
    semanticClosure: true,
    blackFrameMs: 0,
    freezeFrameMs: 100,
  })
  assert.equal(good.status, 'ok')
  assert.equal(good.similarityTier, 'seamless')

  const bad = evaluateLoopSeam({
    compositionSimilarity: 0.4,
    audioSeamDb: 6.5,
    crossfadeMs: 10,
    semanticClosure: false,
    blackFrameMs: 300,
    freezeFrameMs: 800,
  })
  assert.equal(bad.status, 'warning')
  assert.equal(bad.similarityTier, 'jarring')
  assert.ok(bad.warnings.some((w) => w.type === 'low_composition_similarity'))
  assert.ok(bad.warnings.some((w) => w.type === 'audio_seam_level_jump'))
  assert.ok(bad.warnings.some((w) => w.type === 'audio_crossfade_too_short'))
  assert.ok(bad.warnings.some((w) => w.type === 'semantic_closure_missing'))
  assert.ok(bad.warnings.some((w) => w.type === 'black_frame_gap_detected'))
  assert.ok(bad.warnings.some((w) => w.type === 'freeze_frame_tail_detected'))
})

test('v442 validateHook3C covers 3D evidence, missing warnings, payoffMismatch & enum checks', () => {
  assert.equal(validateHook3C({}).status, 'not_evaluated')

  const ok = validateHook3C({
    curiosity: 'Opens with an unresolved metric gap',
    clarity: 'States topic in first sentence',
    credibility: 'Shows benchmark screenshot source',
    titleText: 'ffmpeg audio ducking recipe',
    payoffText: 'step-by-step ffmpeg audio ducking settings',
    structureType: 'quantified_promise',
    visualDevices: ['closeup', 'number'],
  })
  assert.equal(ok.status, 'ok')
  assert.equal(ok.presentCount, 3)
  assert.equal(ok.payoffMismatch, false)
  assert.equal(ok.structureValid, true)
  assert.equal(ok.invalidVisualDevices.length, 0)

  const bad = validateHook3C({
    curiosity: 'Only curiosity provided',
    titleText: 'secret quantum camera trick',
    payoffText: 'basic tripod height adjustment',
    structureType: 'not_a_real_type',
    visualDevices: ['closeup', 'sparkle_magic'],
  })
  assert.equal(bad.status, 'warning')
  assert.deepEqual(bad.missingDimensions, ['clarity', 'credibility'])
  assert.equal(bad.payoffMismatch, true)
  assert.equal(bad.structureValid, false)
  assert.deepEqual(bad.invalidVisualDevices, ['sparkle_magic'])
})

test('v442 buildCtaLoopHookSnapshot aggregates all three modules', () => {
  const snap = buildCtaLoopHookSnapshot({
    ctaSpec: { durationSec: 60, payoffSec: 50, ctaStartSec: 55 },
    seamSpec: { compositionSimilarity: 0.88, semanticClosure: true },
    hookSpec: {
      curiosity: 'gap',
      clarity: 'topic',
      credibility: 'proof',
      structureType: 'open_question',
      visualDevices: ['contrast'],
    },
  })
  assert.equal(snap.version, '3.0.124')
  assert.equal(snap.sourceTier, 'prior')
  assert.equal(snap.advisoryOnly, true)
  assert.equal(snap.hardBlock, false)
  assert.equal(snap.enums.structureTypeCount, 15)
  assert.equal(snap.enums.visualDeviceCount, 5)
  assert.equal(snap.evaluation.cta.status, 'ok')
  assert.equal(snap.evaluation.loopSeam.status, 'ok')
  assert.equal(snap.evaluation.hook3C.status, 'ok')
})

test('v442 dashboard CSS slice, panel order, mirror parity, script isolation & mock DOM smoke', async () => {
  const htmlA = fs.readFileSync(DASH_A, 'utf8')
  const htmlB = fs.readFileSync(DASH_B, 'utf8')
  assert.equal(htmlA, htmlB, 'Dual HTML mirrors must be byte-identical')

  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.124 cta-loop-hook */',
    '/* v3.0.123 sfx-beat-ducking */',
    { root: path.resolve(__dirname, '..'), label: 'v442-cta-loop-hook.test.mjs CSS' },
  )
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'No gradients allowed in v3.0.124 CSS')

  const p124 = panelTemplateOrder('ctaLoopHookPanel', { uiDir: path.resolve(__dirname, '../ui') })
  const p123 = panelTemplateOrder('sfxBeatDuckingPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(p124 < p123, 'ctaLoopHookPanel must precede sfxBeatDuckingPanel')

  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'ctaLoopHookPanel'))
  assert.ok(scriptCode.includes("document.getElementById('ctaLoopHookPanel')"), 'missing ctaLoopHookPanel script anchor')
  assert.ok(!scriptCode.includes('</body>'), 'Script must not contain </body>')
  assert.ok(!scriptCode.includes('innerHTML'), 'Script must not use innerHTML')

  const panelSlice = await assertDecodedPanelTemplate('ctaLoopHookPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(!/https?:\/\//i.test(panelSlice + scriptCode), 'Zero external CDN URLs in panel or script')

  const document = makeMockDoc(panelSlice)
  const windowObj = {}
  loadCorePanelRuntime({ coreSource, panelId: 'ctaLoopHookPanel', createSandbox: () => ({ document, window: windowObj }) })
  assert.equal(typeof windowObj.renderCtaLoopHookPanel, 'function')

  const snap = buildCtaLoopHookSnapshot({
    ctaSpec: { durationSec: 60, payoffSec: 50, ctaStartSec: 55 },
    seamSpec: { compositionSimilarity: 0.88, semanticClosure: true, audioSeamDb: 1.0 },
    hookSpec: {
      curiosity: 'gap',
      clarity: 'topic',
      credibility: 'proof',
      structureType: 'open_question',
      visualDevices: ['contrast'],
    },
  })
  windowObj.renderCtaLoopHookPanel(snap)
  assert.equal(document.getElementById('clhOverviewGrid').children.length, 4)
  assert.equal(document.getElementById('clhStatusList').children.length, 3)
})
