import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  SHOT_ALLOCATION_TYPES,
  SHOT_ALLOCATION_PRESETS,
  sanitizeShotAllocationParam,
  lookupShotAllocationPreset,
  filterShotAllocationPresets,
  validateShotAllocation,
  recommendShotReallocation,
  buildShotAllocationSnapshot,
} from '../lib/short-video-shot-allocation.js'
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
    value: '',
    children: [],
    listeners: {},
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
    addEventListener(type, fn) {
      this.listeners[type] = this.listeners[type] || []
      this.listeners[type].push(fn)
    },
  }
}

function createMockDocument() {
  const ids = [
    'shotAllocationPanel',
    'saAdvisoryBadge',
    'saStatusBadge',
    'saFormatFilter',
    'saDominantFilter',
    'saTypeGrid',
    'saAlertsBox',
    'saReallocBox',
    'saPresetGrid',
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

  t('4 shot types and 6 format presets with prior tier', () => {
    assert.equal(SHOT_ALLOCATION_TYPES.length, 4)
    assert.deepEqual(
      SHOT_ALLOCATION_TYPES.map((x) => x.id),
      ['live_host', 'live_broll', 'ai_generated', 'code_motion']
    )
    assert.equal(SHOT_ALLOCATION_PRESETS.length, 6)
    for (const p of SHOT_ALLOCATION_PRESETS) {
      assert.equal(p.sourceTier, 'prior')
      assert.ok(p.ratioBands && p.functionPreferences && p.costTimeBand && p.consistencyConstraints)
      assert.ok(Array.isArray(p.riskFlags) && p.maxConsecutiveSameType >= 1)
    }
  })

  t('lookup and filter presets by format / dominantType', () => {
    assert.equal(lookupShotAllocationPreset('talking_head')?.name, '口播讲解')
    assert.equal(lookupShotAllocationPreset('数据解读')?.id, 'data_briefing')
    assert.equal(lookupShotAllocationPreset('missing'), null)
    const codePresets = filterShotAllocationPresets({ dominantType: 'code_motion' })
    assert.equal(codePresets.length, 2)
    const brand = filterShotAllocationPresets({ format: 'brand_mood' })
    assert.equal(brand.length, 1)
    assert.equal(brand[0].dominantType, 'ai_generated')
  })

  t('missing data honestly reports not_evaluated', () => {
    const res = validateShotAllocation({})
    assert.equal(res.status, 'not_evaluated')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    assert.equal(res.evaluatedCount, 0)
  })

  t('validation warnings: ratio, hook mismatch, disclosure, consecutive, transition, untagged', () => {
    const res = validateShotAllocation({
      format: 'talking_head',
      ratios: { ai_generated: 0.5, live_host: 0.2 },
      shots: [
        { type: 'ai_generated', fn: 'hook' },
        { type: 'ai_generated' },
        { type: 'ai_generated' },
        { type: 'ai_generated' },
        { type: 'live_host' },
        { type: '' },
      ],
      aiGeneratedLabel: false,
      brollLicensed: false,
      portraitConsent: false,
    })
    assert.equal(res.status, 'warn')
    assert.equal(res.advisoryOnly, true)
    assert.equal(res.hardBlock, false)
    const codes = res.warnings.map((w) => w.code)
    assert.ok(codes.includes('RATIO_OUT_OF_BAND'))
    assert.ok(codes.includes('HOOK_TYPE_MISMATCH'))
    assert.ok(codes.includes('CONSECUTIVE_SAME_TYPE_EXCEEDED'))
    assert.ok(codes.includes('MISSING_SWITCH_TRANSITION'))
    assert.ok(codes.includes('INCOMPLETE_SHOT_TAGS'))
    assert.ok(codes.includes('MISSING_AI_LABEL'))
    assert.ok(codes.includes('MISSING_BROLL_LICENSE'))
    assert.ok(codes.includes('MISSING_PORTRAIT_CONSENT'))
  })

  t('declaredIntent exemption leaves trace', () => {
    const res = validateShotAllocation({
      format: 'talking_head',
      ratios: { ai_generated: 0.5 },
      declaredIntent: ['RATIO_OUT_OF_BAND'],
    })
    assert.equal(res.status, 'pass')
    assert.equal(res.exempted, true)
    assert.equal(res.exemptions.length, 1)
    assert.equal(res.exemptions[0].exempted, true)
  })

  t('parameter sanitization clamps ratios and cleans strings', () => {
    const p = sanitizeShotAllocationParam({
      format: 'unknown',
      ratios: { ai_generated: 2.5, live_host: -0.3 },
      declaredIntent: ['<b>RATIO_OUT_OF_BAND</b>'],
    })
    assert.equal(p.format, '')
    assert.equal(p.ratios.ai_generated, 1)
    assert.equal(p.ratios.live_host, 0)
    assert.ok(!p.declaredIntent[0].includes('<'))
  })

  t('reallocation suggestions & snapshot aggregation', () => {
    const realloc = recommendShotReallocation({
      format: 'talking_head',
      ratios: { ai_generated: 0.5, live_host: 0.2 },
    })
    assert.ok(realloc.suggestions.some((s) => s.type === 'ai_generated' && s.direction === 'reduce'))
    assert.ok(realloc.suggestions.some((s) => s.type === 'live_host' && s.direction === 'increase'))

    const snap = buildShotAllocationSnapshot({ format: 'data_briefing', ratios: { code_motion: 0.65 } })
    assert.equal(snap.version, 'v3.0.134')
    assert.equal(snap.totalPresets, 6)
    assert.equal(snap.filteredPresetCount, 1)
    assert.equal(snap.validation.status, 'pass')
    assert.equal(snap.advisoryOnly, true)
    assert.equal(snap.hardBlock, false)
  })

  t('dashboard mirrors, CSS slice zero gradient, panel order, script isolation, no CDN', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const htmlB = fs.readFileSync(dashB, 'utf8')
    assert.equal(htmlA, htmlB, 'HTML mirrors must be byte-identical')

    const cssSlice = extractOrderedCssRangeFromSources(
      '/* v3.0.134 short-video-shot-allocation */',
      '/* v3.0.133 avatar-single-image-pipeline */',
      { root: path.resolve(__dirname, '..'), label: 'v454-short-video-shot-allocation.test.mjs CSS' },
    )
    assert.ok(!/(linear|radial|conic)-gradient/.test(cssSlice), 'v134 CSS must not use gradients')

    const p134 = panelTemplateOrder('shotAllocationPanel', { uiDir: path.resolve(__dirname, '../ui') })
    const p133 = panelTemplateOrder('avatarPipelinePanel', { uiDir: path.resolve(__dirname, '../ui') })
    assert.ok(p134 < p133, '#shotAllocationPanel must precede #avatarPipelinePanel')

    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const scriptBody = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'shotAllocationPanel'))
    assert.ok(scriptBody.includes("document.getElementById('shotAllocationPanel')"), 'missing shotAllocationPanel script anchor')
    assert.ok(!scriptBody.toLowerCase().includes('</body>'), 'script must not contain </body>')
    assert.ok(!/https?:\/\/(cdn\.|unpkg\.|jsdelivr\.|fonts\.googleapis)/.test(scriptBody), 'no external CDN')
    assert.ok(!scriptBody.includes('innerHTML'), 'pure DOM rendering without innerHTML')
  })

  t('mock DOM smoke test for window.renderShotAllocationPanel', () => {
    const htmlA = fs.readFileSync(dashA, 'utf8')
    const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
    const code = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'shotAllocationPanel'))
    assert.ok(code.includes("document.getElementById('shotAllocationPanel')"), 'missing shotAllocationPanel script anchor')

    const mockDoc = createMockDocument()
    const runtime = loadCorePanelRuntime({ coreSource, panelId: 'shotAllocationPanel', createSandbox: () => ({ document: mockDoc, window: {} }) })
    const sandbox = runtime.sandbox
    assert.equal(typeof sandbox.window.renderShotAllocationPanel, 'function')

    const res = sandbox.window.renderShotAllocationPanel(
      buildShotAllocationSnapshot({ format: 'talking_head', ratios: { ai_generated: 0.4 } })
    )
    assert.equal(res.renderedPresets, 1)
    assert.equal(res.status, 'warn')
    assert.equal(mockDoc.getElementById('saStatusBadge').textContent, 'warn')
    assert.ok(mockDoc.getElementById('saReallocBox').children.length >= 2)
  })

  console.log(`v454-short-video-shot-allocation: ${passed}/${passed} passed`)
}

run()
