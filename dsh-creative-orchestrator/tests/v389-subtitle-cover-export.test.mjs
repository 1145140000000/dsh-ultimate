import { assertPanelTemplate } from './helpers/panel-shard-templates.mjs'
import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  TARGET_AUDIO_LUFS,
  TARGET_TRUE_PEAK_DBTP,
  PLATFORM_EXPORT_SPECS,
  sanitizeExportParam,
  validateChineseSdhSubtitle,
  validateCoverAndFirstFrame,
  validateExportPlan,
} from '../lib/subtitle-cover-export.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ORCH_ROOT = path.resolve(__dirname, '..')
const REPO_ROOT = path.resolve(ORCH_ROOT, '..')

test('v3.0.89 header notice, offline safety & param sanitization', async () => {
  const src = fs.readFileSync(path.join(ORCH_ROOT, 'lib/subtitle-cover-export.js'), 'utf8')
  assert.match(src, /Third-party Reference Notice/)
  assert.match(src, /2026-12-29/)
  assert.doesNotMatch(src, /\bfetch\s*\(/)
  assert.doesNotMatch(src, /child_process/)
  assert.doesNotMatch(src, /https?:\/\//)
  assert.equal(sanitizeExportParam('a<b>;javascript:c\0'), 'abc')
})

test('v3.0.89 Chinese SDH subtitle gates: positive & negative cases', async () => {
  const pass = validateChineseSdhSubtitle([
    {
      text: '【旁白】欢迎来到演示',
      startSec: 0,
      endSec: 2.5,
      bottomSafePx1080: 180,
      wordAlignments: [{ startSec: 0, endSec: 0.8 }, { startSec: 0.8, endSec: 2.0 }],
      assKaraokeTokens: [{ cs: 80 }, { cs: 120 }],
    },
  ])
  assert.equal(pass.ok, true, pass.violations.join('; '))
  assert.equal(pass.alignmentStatus, 'evaluated')
  assert.equal(pass.alignmentCoverage, 1)

  const noAlign = validateChineseSdhSubtitle({ text: '简短字幕', startSec: 0, endSec: 2 })
  assert.equal(noAlign.ok, true)
  assert.equal(noAlign.alignmentStatus, 'not_evaluated')
  assert.equal(noAlign.alignmentCoverage, null)

  const bad = validateChineseSdhSubtitle({
    text: '【未闭合括号这一行超过十六个字数上限测试文本\n第二行也写很多内容测试\n第三行超出双行',
    startSec: 0,
    endSec: 0.5,
    bottomSafePx1080: 100,
    assKaraokeTokens: [{ cs: -5 }, { cs: 120 }],
  })
  assert.equal(bad.ok, false)
  assert.ok(bad.violations.some((v) => /line count/i.test(v)))
  assert.ok(bad.violations.some((v) => /maxCharsPerLine/i.test(v)))
  assert.ok(bad.violations.some((v) => /brackets/i.test(v)))
  assert.ok(bad.violations.some((v) => /duration/i.test(v)))
  assert.ok(bad.violations.some((v) => /bottomSafePx1080/i.test(v)))
  assert.ok(bad.violations.some((v) => /ASS karaoke/i.test(v)))

  const highCps = validateChineseSdhSubtitle({
    text: '一二三四五六七八九十甲乙',
    startSec: 0,
    endSec: 1.0,
  })
  assert.equal(highCps.ok, false)
  assert.ok(highCps.violations.some((v) => /CPS/i.test(v)))
})

test('v3.0.89 cover / first-frame legibility & UI safe-zone gates', async () => {
  const pass = validateCoverAndFirstFrame({
    subjectRatio: 0.45,
    title: '三分钟看懂动效',
    titleFontPx: 64,
    threeColorCoverage: 0.94,
    contrastRatio: 7.2,
    keywordCutTestPassed: true,
    safeZones: { topPx: 140, bottomPx: 240, rightPx: 140 },
    firstFrameCoverageRatio: 0.78,
  })
  assert.equal(pass.ok, true, pass.violations.join('; '))
  assert.equal(pass.firstFrameCoverageHint, 'ok-stage-filled')

  const fail = validateCoverAndFirstFrame({
    subjectRatio: 0.1,
    title: '这个封面标题明显太长超过十四个字数限制了',
    titleFontPx: 28,
    threeColorCoverage: 0.6,
    contrastRatio: 2.5,
    keywordCutTestPassed: false,
    safeZones: { topPx: 40, bottomPx: 80, rightPx: 30 },
    firstFrameCoverageRatio: 0.3,
  })
  assert.equal(fail.ok, false)
  assert.equal(fail.firstFrameCoverageHint, 'sparse-first-frame')
  assert.ok(fail.violations.length >= 8)
})

test('v3.0.89 four-platform export specs & validation', async () => {
  assert.deepEqual(Object.keys(PLATFORM_EXPORT_SPECS).sort(), ['bilibili', 'douyin', 'x', 'youtube'])
  assert.equal(TARGET_AUDIO_LUFS, -14)
  assert.equal(TARGET_TRUE_PEAK_DBTP, -1)

  const ok = validateExportPlan({
    platform: 'douyin',
    resolution: '1080x1920',
    fps: 60,
    bitrateMbps: 16,
    audioLufs: -14,
    truePeakDbtp: -1,
  })
  assert.equal(ok.ok, true, ok.violations.join('; '))
  assert.equal(ok.subtitleBurnIn, true)

  const unknown = validateExportPlan({ platform: 'unknown-app' })
  assert.equal(unknown.ok, false)
  assert.ok(unknown.violations.some((v) => /unknown platform/i.test(v)))

  const bad = validateExportPlan({
    platform: 'youtube',
    resolution: '640x360',
    fps: 15,
    bitrateMbps: 200,
    audioLufs: -8,
    truePeakDbtp: 0.5,
  })
  assert.equal(bad.ok, false)
  assert.equal(bad.violations.length, 5)
})

test('v3.0.89 dashboard panel, solid CSS (no gradients), mirror sync, script placement & mock-DOM smoke', async () => {
  const dash = fs.readFileSync(path.join(ORCH_ROOT, 'ui/production-dashboard.html'), 'utf8')
  const mirror = fs.readFileSync(path.join(REPO_ROOT, 'ui/production-dashboard.html'), 'utf8')
  assert.equal(Buffer.compare(Buffer.from(dash), Buffer.from(mirror)), 0)
  const panelTpl = await assertPanelTemplate('subtitleCoverExportPanel', { uiDir: fileURLToPath(new URL('../ui/', import.meta.url)) })
  const coreSrc = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-core.js', import.meta.url)), 'utf8')
  const coreCss = fs.readFileSync(fileURLToPath(new URL('../ui/dsh-styles-core.css', import.meta.url)), 'utf8') // GPT r32: v89-v92 rules live in core.css
  assert.match(panelTpl, /id="sceSdhGrid"/)
  assert.match(panelTpl, /id="sceCoverGrid"/)
  assert.match(panelTpl, /id="scePlatformGrid"/)
  assert.doesNotMatch(dash, /https?:\/\/(?:cdn|unpkg|jsdelivr|fonts\.googleapis|cdnjs)/i)

  // Verify newly added v3.0.89 CSS contains ZERO gradients
  // GPT r32: ordered range in core.css; end marker searched after start (markers repeat)
  const cssStart = coreCss.indexOf('/* v3.0.3463')
  const cssEnd = cssStart === -1 ? -1 : coreCss.indexOf('/* v3.0.88 Render Progress', cssStart)
  assert.ok(cssStart !== -1 && cssEnd > cssStart, 'v3.0.89 CSS marker boundary must exist in core.css')
  const newCss = coreCss.slice(cssStart, cssEnd)
  assert.match(newCss, /\.dsh-sce-/)
  assert.doesNotMatch(newCss, /(?:linear|radial|conic)-gradient\s*\(/i)

  const scriptMarker = '// v3.0.89 Subtitle / Cover / Export Specs'
  const idxScript = coreSrc.indexOf(scriptMarker)
  const lastBody = dash.lastIndexOf('</body>')
  assert.ok(idxScript > 0)
  assert.ok(lastBody > dash.length - 30)
  assert.ok(coreSrc.indexOf("fitScript + '</body>'") < idxScript)

  // GPT r32 module-boundary slice (marker slice included trailing __dshRun close)
  const moduleMarker = '/* --- Core module #9 ('
  const moduleStart = coreSrc.indexOf(moduleMarker)
  assert.notEqual(moduleStart, -1, 'missing Core module #9 marker')
  assert.ok(moduleStart < idxScript)
  const nextModule = /\/\* --- Core module #\d+ \(/g
  nextModule.lastIndex = moduleStart + moduleMarker.length
  const nextModuleMatch = nextModule.exec(coreSrc)
  const code = coreSrc.slice(moduleStart, nextModuleMatch ? nextModuleMatch.index : coreSrc.length)
  assert.equal(code.includes('</body>'), false)

  const els = new Map()
  const makeEl = (id = '') => ({
    id,
    className: '',
    textContent: '',
    children: [],
    firstChild: null,
    appendChild(child) { this.children.push(child); this.firstChild = this.children[0] || null },
    removeChild(child) { this.children = this.children.filter((c) => c !== child); this.firstChild = this.children[0] || null },
  })
  for (const id of ['sceSdhGrid', 'sceCoverGrid', 'scePlatformGrid']) {
    els.set(id, makeEl(id))
  }
  const win = {}
  vm.runInNewContext(code, {
    __dshRun: (moduleNumber, fn) => fn(),
    window: win,
    document: { getElementById: (id) => els.get(id) || null, createElement: () => makeEl() },
    setTimeout: () => 0,
  })
  assert.equal(typeof win.__dshRenderSubtitleCoverExport, 'function')
  win.__dshRenderSubtitleCoverExport()
  assert.equal(els.get('sceSdhGrid').children.length, 3)
  assert.equal(els.get('sceCoverGrid').children.length, 3)
  assert.equal(els.get('scePlatformGrid').children.length, 4)
})
