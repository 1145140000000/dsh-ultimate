import { assertPanelTemplate } from './helpers/panel-shard-templates.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  DEFAULT_KARAOKE_SPEC,
  DEFAULT_OCIO_PLAN,
  DEFAULT_VECTOR_PLAN,
  sanitizeKaraokeParam,
  buildKaraokeAssPlan,
  validateOcioAcesPlan,
  validateLocalVectorPlan,
} from '../lib/karaoke-color-search.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..', '..')

test('v3.0.100 clean-room notice & sanitizeKaraokeParam', async () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'dsh-creative-orchestrator/lib/karaoke-color-search.js'),
    'utf8',
  )
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.equal(sanitizeKaraokeParam('<script>javascript:alert(1)</script>;{url(x)}'), 'scriptalert(1)/scriptx)')
  assert.equal(sanitizeKaraokeParam('g'.repeat(200), 14).length, 14)
})

test('v3.0.100 ASS karaoke monotonic timing, \\k centiseconds, max 2 lines, 170px safe margin & not_evaluated', async () => {
  const ok = buildKaraokeAssPlan(DEFAULT_KARAOKE_SPEC)
  assert.equal(ok.valid, true)
  assert.equal(ok.alignmentStatus, 'aligned')
  assert.equal(ok.tokens.map((t) => t.centiseconds).join(','), '25,30,25,40')
  assert.equal(ok.assLine, '{\\k25}你{\\k30}好{\\k25}世{\\k40}界')

  const noWords = buildKaraokeAssPlan({
    words: [],
    lineCount: 1,
    bottomMarginPx: 180,
  })
  assert.equal(noWords.valid, true)
  assert.equal(noWords.alignmentStatus, 'not_evaluated')
  assert.equal(noWords.assLine, null)
  assert.equal(noWords.tokens.length, 0)

  const badTiming = buildKaraokeAssPlan({
    words: [
      { word: 'A', startMs: 0, endMs: 500 },
      { word: 'B', startMs: 400, endMs: 700 },
    ],
    lineCount: 3,
    bottomMarginPx: 120,
    outlinePx: 10,
    shadowPx: -1,
  })
  assert.equal(badTiming.valid, false)
  assert.equal(badTiming.alignmentStatus, 'invalid_timing')
  const fields = badTiming.violations.map((v) => v.field)
  assert.ok(fields.includes('lineCount'))
  assert.ok(fields.includes('bottomMarginPx'))
  assert.ok(fields.includes('outlinePx'))
  assert.ok(fields.includes('shadowPx'))
})

test('v3.0.100 OCIO/ACES transform chain order, LUT/OCIO mutual exclusion & calibration not_evaluated', async () => {
  const ok = validateOcioAcesPlan(DEFAULT_OCIO_PLAN)
  assert.equal(ok.valid, true)
  assert.equal(ok.calibrationStatus, 'not_evaluated')

  const conflict = validateOcioAcesPlan({
    ...DEFAULT_OCIO_PLAN,
    ocioEnabled: true,
    lutEnabled: true,
    transformOrder: ['output', 'working', 'input'],
    inputSpace: 'UnknownSpace',
    calibration: { profileId: 'rec709-d65' },
  })
  assert.equal(conflict.valid, false)
  assert.equal(conflict.calibrationStatus, 'calibrated')
  const reasons = conflict.violations.map((v) => v.reason)
  assert.ok(reasons.includes('lut_ocio_mutually_exclusive'))
  assert.ok(reasons.includes('invalid_aces_transform_order'))
  assert.ok(reasons.includes('unsupported_color_space'))
})

test('v3.0.100 local vector uniform dim, topK/threshold, unknown license, budget & networkAccess: false', async () => {
  const ok = validateLocalVectorPlan(DEFAULT_VECTOR_PLAN)
  assert.equal(ok.valid, true)
  assert.equal(ok.networkAccess, false)
  assert.equal(ok.uniformDim, 384)

  const bad = validateLocalVectorPlan({
    networkAccess: true,
    topK: 0,
    minScore: 1.5,
    budgetMB: 5000,
    entries: [
      { id: 'a', dim: 384, license: 'MIT' },
      { id: 'b', dim: 512, license: 'unknown' },
    ],
  })
  assert.equal(bad.valid, false)
  const reasons = bad.violations.map((v) => v.reason)
  assert.ok(reasons.includes('must_be_offline_false'))
  assert.ok(reasons.includes('dimension_mismatch_across_entries'))
  assert.ok(reasons.includes('unknown_or_missing_license'))
  assert.ok(reasons.includes('must_be_integer_in_1_to_100'))
  assert.ok(reasons.includes('must_be_in_0_to_1'))
  assert.ok(reasons.includes('must_be_in_0_to_2048'))
})

test('v3.0.100 dashboard panel, solid CSS slice (no gradients, before v99), mirrors, script placement & mock-DOM smoke', async () => {
  const dashPath = path.join(ROOT, 'dsh-creative-orchestrator/ui/production-dashboard.html')
  const mirrorPath = path.join(ROOT, 'ui/production-dashboard.html')
  const html = fs.readFileSync(dashPath, 'utf8')
  const mirror = fs.readFileSync(mirrorPath, 'utf8')

  assert.equal(html, mirror, 'dual production-dashboard.html mirrors must be byte-identical')
  const panelTpl = await assertPanelTemplate('karaokeColorSearchPanel', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  const coreSrc = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-core.js', import.meta.url)), 'utf8')
  const panelsCss = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-styles-panels.css', import.meta.url)), 'utf8')
  const cssStart = panelsCss.indexOf('/* v3.0.100 karaoke-color-search */')
  const cssEnd = panelsCss.indexOf('/* v3.0.99 tts-beat-license */')
  assert.ok(cssStart !== -1 && cssEnd !== -1 && cssStart < cssEnd, 'v3.0.100 CSS must strictly precede v3.0.99 marker')
  const cssSlice = panelsCss.slice(cssStart, cssEnd)
  assert.doesNotMatch(cssSlice, /linear-gradient|radial-gradient|conic-gradient/i, 'v3.0.100 CSS must not use gradients')

  assert.doesNotMatch(html, /https?:\/\/(cdn\.|unpkg\.com|fonts\.googleapis\.com)/i, 'no external CDN')

  const lastBodyClose = html.lastIndexOf('</body>')
  // GPT r32: slice by Core module boundary, not next version marker (none after v93; old slice ran to EOF)
  const moduleMarker = '/* --- Core module #20 ('
  const moduleStart = coreSrc.indexOf(moduleMarker)
  assert.notEqual(moduleStart, -1, 'missing Core module #20 marker')
  const nextModule = /\/\* --- Core module #\d+ \(/g
  nextModule.lastIndex = moduleStart + moduleMarker.length
  const nextModuleMatch = nextModule.exec(coreSrc)
  const scriptBody = coreSrc.slice(moduleStart, nextModuleMatch ? nextModuleMatch.index : coreSrc.length)
  assert.ok(scriptBody.includes("document.getElementById('karaokeColorSearchPanel')"), 'module #20 must resolve karaokeColorSearchPanel')
  assert.ok(!scriptBody.includes('</body>'), 'injected script must not contain </body>')
  assert.doesNotMatch(scriptBody, /\.innerHTML\b/, 'v3.0.100 script must use pure DOM textContent')
  assert.match(scriptBody, /\.textContent\s*=/, 'v3.0.100 script must assign text through textContent')

  // Mock-DOM smoke test
  const elements = new Map()
  const makeEl = (id, tag = 'div') => {
    const el = {
      id,
      tagName: tag.toUpperCase(),
      value: id === 'kcsMarginInput' ? '180' : '',
      checked: id === 'kcsOcioCheck',
      textContent: '',
      className: '',
      children: [],
      listeners: {},
      appendChild(child) {
        this.children.push(child)
        return child
      },
      replaceChildren(...nodes) {
        this.children = nodes
      },
      addEventListener(type, fn) {
        this.listeners[type] = fn
      },
    }
    if (id) elements.set(id, el)
    return el
  }

  for (const id of [
    'karaokeColorSearchPanel',
    'kcsMarginInput',
    'kcsNoWordsCheck',
    'kcsKaraokeList',
    'kcsKaraokeBadge',
    'kcsKaraokeNote',
    'kcsOcioCheck',
    'kcsLutCheck',
    'kcsOcioList',
    'kcsOcioBadge',
    'kcsOcioNote',
    'kcsDimMismatchCheck',
    'kcsVectorList',
    'kcsVectorBadge',
    'kcsVectorNote',
  ]) {
    makeEl(id)
  }

  const sandbox = {
    __dshRun: (moduleNumber, fn) => fn(),
    document: {
      getElementById: (id) => elements.get(id) || null,
      createElement: (tag) => makeEl('', tag),
    },
    Number,
    String,
    Boolean,
  }
  vm.runInNewContext(scriptBody, sandbox)

  assert.equal(elements.get('kcsKaraokeList').children.length, 4)
  assert.match(elements.get('kcsKaraokeBadge').textContent, /逐词已对齐/)
  assert.match(elements.get('kcsOcioBadge').textContent, /not_evaluated/)
  assert.match(elements.get('kcsVectorBadge').textContent, /dim 384/)

  // Missing words -> not_evaluated
  elements.get('kcsNoWordsCheck').checked = true
  elements.get('kcsNoWordsCheck').listeners.change()
  assert.match(elements.get('kcsKaraokeBadge').textContent, /not_evaluated/)

  // OCIO + LUT conflict
  elements.get('kcsLutCheck').checked = true
  elements.get('kcsLutCheck').listeners.change()
  assert.match(elements.get('kcsOcioBadge').textContent, /冲突/)

  // Dimension mismatch
  elements.get('kcsDimMismatchCheck').checked = true
  elements.get('kcsDimMismatchCheck').listeners.change()
  assert.match(elements.get('kcsVectorBadge').textContent, /维度不一致/)
})
