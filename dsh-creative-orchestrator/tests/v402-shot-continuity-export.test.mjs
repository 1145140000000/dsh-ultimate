import { assertPanelTemplate } from './helpers/panel-shard-templates.mjs'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import test from 'node:test'
import { fileURLToPath } from 'node:url'

import {
  PLATFORM_CONTINUITY_EXPORT_SPECS,
  DEFAULT_EXPORT_PLAN_YOUTUBE,
  DEFAULT_COVER_SAFE_SPEC,
  sanitizeContinuityParam,
  evaluateShotContinuity,
  validatePlatformExportSpec,
  validateCoverTitleSafeArea,
} from '../lib/shot-continuity-export.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..', '..')

test('v3.0.102 clean-room notice & sanitizeContinuityParam', async () => {
  const src = fs.readFileSync(
    path.join(ROOT, 'dsh-creative-orchestrator/lib/shot-continuity-export.js'),
    'utf8',
  )
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.equal(sanitizeContinuityParam('<script>javascript:alert(1)</script>;{url(x)}'), 'scriptalert(1)/scriptx)')
  assert.equal(sanitizeContinuityParam('k'.repeat(200), 12).length, 12)
})

test('v3.0.102 shot continuity axis/cutaway, eyeline, action phase, jump cut & not_evaluated', async () => {
  const ok = evaluateShotContinuity(
    { cameraSide: 'left', eyelineDir: 'right', eyelineHeight: 0.5, actionPhase: 0.4, motionDir: 'lr', shotSize: 'MS', angleDeg: 10 },
    { cameraSide: 'left', eyelineDir: 'left', eyelineHeight: 0.55, actionPhase: 0.45, motionDir: 'lr', shotSize: 'CU', angleDeg: 50 },
  )
  assert.equal(ok.status, 'pass')
  assert.equal(ok.valid, true)

  const crossFail = evaluateShotContinuity(
    { cameraSide: 'left', eyelineDir: 'right', motionDir: 'lr', shotSize: 'MS', angleDeg: 10 },
    { cameraSide: 'right', eyelineDir: 'right', motionDir: 'rl', shotSize: 'MS', angleDeg: 20 },
  )
  assert.equal(crossFail.status, 'fail')
  assert.equal(crossFail.valid, false)
  const codes = crossFail.violations.map((v) => v.code)
  assert.ok(codes.includes('axis_180_cross'))
  assert.ok(codes.includes('eyeline_mismatch'))
  assert.ok(codes.includes('motion_direction_flip'))
  assert.ok(codes.includes('jump_cut_warning'))

  const crossWithCutaway = evaluateShotContinuity(
    { cameraSide: 'left', eyelineDir: 'right' },
    { cameraSide: 'right', eyelineDir: 'left' },
    { hasCutaway: true },
  )
  assert.equal(crossWithCutaway.status, 'pass')

  const missing = evaluateShotContinuity({ cameraSide: 'left' }, {})
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.valid, false)
})

test('v3.0.102 four-platform export specs, GOP=fps/2, loudness, unknown platform & observed label', async () => {
  assert.deepEqual(Object.keys(PLATFORM_CONTINUITY_EXPORT_SPECS).sort(), ['bilibili', 'douyin', 'xiaohongshu', 'youtube'])

  const ok = validatePlatformExportSpec(DEFAULT_EXPORT_PLAN_YOUTUBE)
  assert.equal(ok.valid, true)
  assert.equal(ok.expectedGop, 15)
  assert.equal(ok.sourceKind, 'observed')
  assert.equal(ok.needsVerification, true)

  const badGop = validatePlatformExportSpec({
    ...DEFAULT_EXPORT_PLAN_YOUTUBE,
    gopFrames: 60,
    measuredLufs: -8.0,
    measuredTruePeakDb: 0.2,
  })
  assert.equal(badGop.valid, false)
  const fields = badGop.violations.map((v) => v.field)
  assert.ok(fields.includes('gopFrames'))
  assert.ok(fields.includes('measuredLufs'))
  assert.ok(fields.includes('measuredTruePeakDb'))

  const unknown = validatePlatformExportSpec({ platform: 'tiktok-unknown' })
  assert.equal(unknown.valid, false)
  assert.equal(unknown.sourceKind, 'unknown')
})

test('v3.0.102 cover title safe area, overlap, readability score & not_evaluated', async () => {
  const ok = validateCoverTitleSafeArea(DEFAULT_COVER_SAFE_SPEC)
  assert.equal(ok.status, 'pass')
  assert.equal(ok.valid, true)
  assert.equal(ok.readabilityScore, 89)

  const bad = validateCoverTitleSafeArea({
    title: '这是一段非常非常非常非常非常非常非常非常长的封面标题文案超过限制',
    lineCount: 3,
    marginRatio: 0.02,
    subjectOverlapPct: 25,
    fontSizePx: 24,
  })
  assert.equal(bad.status, 'fail')
  assert.equal(bad.valid, false)
  const fields = bad.violations.map((v) => v.field)
  assert.ok(fields.includes('title'))
  assert.ok(fields.includes('lineCount'))
  assert.ok(fields.includes('marginRatio'))
  assert.ok(fields.includes('subjectOverlapPct'))

  const missing = validateCoverTitleSafeArea({ title: '缺测量' })
  assert.equal(missing.status, 'not_evaluated')
  assert.equal(missing.readabilityScore, null)
})

test('v3.0.102 dashboard panel, solid CSS slice (no gradients, before v101), mirrors, script placement & mock-DOM smoke', async () => {
  const dashPath = path.join(ROOT, 'dsh-creative-orchestrator/ui/production-dashboard.html')
  const mirrorPath = path.join(ROOT, 'ui/production-dashboard.html')
  const html = fs.readFileSync(dashPath, 'utf8')
  const mirror = fs.readFileSync(mirrorPath, 'utf8')

  assert.equal(html, mirror, 'dual production-dashboard.html mirrors must be byte-identical')
  const panelTpl = await assertPanelTemplate('shotContinuityExportPanel', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  const coreSrc = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-core.js', import.meta.url)), 'utf8')
  const panelsCss = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-styles-panels.css', import.meta.url)), 'utf8')
  const cssStart = panelsCss.indexOf('/* v3.0.102 shot-continuity-export */')
  const cssEnd = panelsCss.indexOf('/* v3.0.101 av-sync-consistency */')
  assert.ok(cssStart !== -1 && cssEnd !== -1 && cssStart < cssEnd, 'v3.0.102 CSS must strictly precede v3.0.101 marker')
  const cssSlice = panelsCss.slice(cssStart, cssEnd)
  assert.doesNotMatch(cssSlice, /linear-gradient|radial-gradient|conic-gradient/i, 'v3.0.102 CSS must not use gradients')

  assert.doesNotMatch(html, /https?:\/\/(cdn\.|unpkg\.com|fonts\.googleapis\.com)/i, 'no external CDN')

  const lastBodyClose = html.lastIndexOf('</body>')
  // GPT r32: slice by Core module boundary, not next version marker (none after v93; old slice ran to EOF)
  const moduleMarker = '/* --- Core module #22 ('
  const moduleStart = coreSrc.indexOf(moduleMarker)
  assert.notEqual(moduleStart, -1, 'missing Core module #22 marker')
  const nextModule = /\/\* --- Core module #\d+ \(/g
  nextModule.lastIndex = moduleStart + moduleMarker.length
  const nextModuleMatch = nextModule.exec(coreSrc)
  const scriptBody = coreSrc.slice(moduleStart, nextModuleMatch ? nextModuleMatch.index : coreSrc.length)
  assert.ok(scriptBody.includes("document.getElementById('shotContinuityExportPanel')"), 'module #22 must resolve shotContinuityExportPanel')
  assert.ok(!scriptBody.includes('</body>'), 'injected script must not contain </body>')
  assert.doesNotMatch(scriptBody, /\.innerHTML\b/, 'v3.0.102 script must use pure DOM textContent')
  assert.match(scriptBody, /\.textContent\s*=/, 'v3.0.102 script must assign text through textContent')

  // Mock-DOM smoke test
  const elements = new Map()
  const makeEl = (id, tag = 'div') => {
    const el = {
      id,
      tagName: tag.toUpperCase(),
      value: id === 'scePlatformSelect' ? 'youtube' : id === 'sceFontSizeInput' ? '64' : id === 'sceOverlapInput' ? '4' : '',
      checked: false,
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
    'shotContinuityExportPanel',
    'sceAxisCrossCheck',
    'sceCutawayCheck',
    'sceContList',
    'sceContBadge',
    'sceContNote',
    'scePlatformSelect',
    'sceExportList',
    'sceExportBadge',
    'sceExportNote',
    'sceFontSizeInput',
    'sceOverlapInput',
    'sceCoverList',
    'sceCoverBadge',
    'sceCoverNote',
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
    Math,
  }
  vm.runInNewContext(scriptBody, sandbox)

  assert.equal(elements.get('sceContList').children.length, 4)
  assert.match(elements.get('sceContBadge').textContent, /连续性通过/)
  assert.match(elements.get('sceExportBadge').textContent, /observed/)
  assert.match(elements.get('sceCoverBadge').textContent, /可读性 89/)

  // Axis cross without cutaway -> fail
  elements.get('sceAxisCrossCheck').checked = true
  elements.get('sceAxisCrossCheck').listeners.change()
  assert.match(elements.get('sceContBadge').textContent, /越轴阻断/)

  // With cutaway -> ok
  elements.get('sceCutawayCheck').checked = true
  elements.get('sceCutawayCheck').listeners.change()
  assert.match(elements.get('sceContBadge').textContent, /连续性通过/)

  // Switch platform to douyin
  elements.get('scePlatformSelect').value = 'douyin'
  elements.get('scePlatformSelect').listeners.change()
  assert.match(elements.get('sceExportBadge').textContent, /douyin/)
})
