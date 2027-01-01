import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  SUBTITLE_ASPECT_PROFILES,
  SUBTITLE_CPS_LIMITS,
  SUBTITLE_TIMING_LIMITS,
  sanitizeSubtitleLayoutParam,
  deriveSubtitlePxMetrics,
  evaluateSubtitleSafeZone,
  evaluateSubtitleTimingAndCps,
  evaluateSubtitleLineBreaks,
  evaluateSubtitleContrastAndWeight,
  evaluateSubtitleLayout,
  buildSubtitleLayoutSnapshot,
} from '../lib/subtitle-layout.js'
import { extractOrderedCssRangeFromSources, panelTemplateOrder, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../..')
const pkgDashPath = path.join(repoRoot, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const rootDashPath = path.join(repoRoot, 'ui/production-dashboard.html')

function createMockElement(tag, id = '') {
  return {
    tagName: String(tag).toUpperCase(),
    id,
    className: '',
    textContent: '',
    children: [],
    get firstChild() {
      return this.children[0] ?? null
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

test('v423 aspect profiles, separated ratios, canvas px derivation, and measured width overflow', () => {
  assert.ok(SUBTITLE_ASPECT_PROFILES.landscape.lineHeightRatioRange.min >= 0.07)
  assert.ok(SUBTITLE_ASPECT_PROFILES.landscape.lineHeightRatioRange.max <= 0.08)
  assert.equal(SUBTITLE_ASPECT_PROFILES.landscape.widthRatio, 0.68)
  assert.equal(SUBTITLE_ASPECT_PROFILES.landscape.charsPerLineRef.max, 16)

  assert.equal(SUBTITLE_ASPECT_PROFILES.portrait.lineHeightRatioRange.min, 0.039)
  assert.equal(SUBTITLE_ASPECT_PROFILES.portrait.lineHeightRatioRange.max, 0.045)
  assert.equal(SUBTITLE_ASPECT_PROFILES.portrait.widthRatio, 0.9)

  assert.equal(SUBTITLE_ASPECT_PROFILES.square.widthRatio, 0.9)

  const px1080 = deriveSubtitlePxMetrics('landscape', 1080, { measuredWidth: 900, safeWidth: 800 })
  assert.equal(px1080.status, 'evaluated')
  assert.equal(px1080.ratiosSeparated, true)
  assert.equal(px1080.hardcodedPxAllowed, false)
  assert.equal(px1080.widthCheckBasis, 'measured_width_over_safe_width')
  assert.equal(px1080.widthOverflow, true)
  assert.equal(px1080.lineHeightPx, 81)
  assert.equal(px1080.glyphHeightPx, 54)

  const missing = deriveSubtitlePxMetrics('portrait', null)
  assert.equal(missing.status, 'not_evaluated')
})

test('v423 safe zones (Meta/Reels 14/35/6/6), prior honesty, and face/mouth/chin intersection', () => {
  const reels = evaluateSubtitleSafeZone({
    platform: 'reels',
    aspect: 'portrait',
    subtitleBox: { x: 0.1, y: 0.7, width: 0.8, height: 0.08 },
    mouthBox: { x: 0.4, y: 0.68, width: 0.2, height: 0.06 },
  })
  assert.equal(reels.safeZone.top, 0.14)
  assert.equal(reels.safeZone.bottom, 0.35)
  assert.equal(reels.safeZone.left, 0.06)
  assert.equal(reels.safeZone.right, 0.06)
  assert.equal(reels.sourceTier, 'official')
  assert.equal(reels.verified, true)
  assert.ok(reels.faceCollisions.includes('mouth'))
  assert.ok(reels.uiOcclusionRatio > 0)
  assert.equal(reels.status, 'warning')

  const dy = evaluateSubtitleSafeZone({ platform: 'douyin', aspect: 'portrait' })
  assert.equal(dy.sourceTier, 'prior')
  assert.equal(dy.verified, false)

  const unknown = evaluateSubtitleSafeZone({ platform: 'mystery_app', aspect: 'portrait' })
  assert.equal(unknown.status, 'not_evaluated')
  assert.equal(unknown.sourceTier, 'prior')
  assert.equal(unknown.verified, false)

  const exempted = evaluateSubtitleSafeZone({
    platform: 'meta',
    aspect: 'portrait',
    subtitleBox: { x: 0.1, y: 0.72, width: 0.8, height: 0.08 },
    declaredIntent: '风格化贴底标题',
  })
  assert.equal(exempted.exempted, true)
  assert.equal(exempted.status, 'exempted')
})

test('v423 CPS dual-tier, timing bounds, line-break checks, contrast sampling, and font weight', () => {
  assert.equal(SUBTITLE_CPS_LIMITS['zh-CN'].cpsComfort, 6)
  assert.equal(SUBTITLE_CPS_LIMITS['zh-CN'].cpsCeiling, 9)
  assert.equal(SUBTITLE_CPS_LIMITS.en.cpsCeiling, 20)
  assert.ok(Math.abs(SUBTITLE_TIMING_LIMITS.minDurationSec - 5 / 6) < 1e-6)
  assert.equal(SUBTITLE_TIMING_LIMITS.maxDurationSec, 7)
  assert.equal(SUBTITLE_TIMING_LIMITS.minGapFrames, 2)

  const zhStrong = evaluateSubtitleTimingAndCps({
    lang: 'zh-CN',
    text: '一二三四五六七八九十十一十二',
    durationSec: 1.0,
    gapFrames: 1,
    audioOffsetFrames: -5,
  })
  assert.equal(zhStrong.cpsStatus, 'strong_warn')
  assert.equal(zhStrong.gapStatus, 'too_tight')
  assert.equal(zhStrong.offsetStatus, 'out_of_range')

  const enOk = evaluateSubtitleTimingAndCps({
    lang: 'en',
    charCount: 16,
    durationSec: 1.0,
    gapFrames: 2,
    audioOffsetFrames: 3,
  })
  assert.equal(enOk.cpsStatus, 'warn') // 16 > 15 comfort, <= 20 ceiling
  assert.equal(enOk.gapStatus, 'ok')
  assert.equal(enOk.offsetStatus, 'ok')

  const shortDur = evaluateSubtitleTimingAndCps({ lang: 'zh-CN', text: '嗨', durationSec: 0.5 })
  assert.equal(shortDur.durationStatus, 'too_short')

  const lbZh = evaluateSubtitleLineBreaks(['我真的不', '想去这里。'], { lang: 'zh-CN' })
  assert.equal(lbZh.approximation, true)
  assert.ok(lbZh.confidence > 0 && lbZh.confidence < 0.8)
  assert.ok(lbZh.warnings.some((w) => w.type === 'zh_trailing_punctuation'))
  assert.ok(lbZh.warnings.some((w) => w.type === 'unbreakable_split_risk'))

  const lbEn = evaluateSubtitleLineBreaks(['We decided to go', 'home'], { lang: 'en', semanticAnnotated: true })
  assert.equal(lbEn.approximation, false)
  assert.ok(lbEn.warnings.some((w) => w.type === 'en_orphan_word_line'))

  const noSamples = evaluateSubtitleContrastAndWeight({ fontWeight: 300 })
  assert.equal(noSamples.status, 'not_evaluated')
  assert.equal(noSamples.weightRisk, true)

  const lowContrast = evaluateSubtitleContrastAndWeight({ frameContrasts: [6.2, 3.1, 4.8], fontWeight: 600 })
  assert.equal(lowContrast.worstFrameContrast, 3.1)
  assert.equal(lowContrast.sampleCount, 3)
  assert.equal(lowContrast.contrastOk, false)
  assert.ok(lowContrast.recommendation.includes('70–80%'))

  const largeOk = evaluateSubtitleContrastAndWeight({ frameContrasts: [3.2, 4.0], isLargeText: true, fontWeight: 600 })
  assert.equal(largeOk.contrastOk, true)

  const cleaned = sanitizeSubtitleLayoutParam('javascript:alert(1); url(x){}<>`ok\r\n')
  assert.ok(!/javascript:|url\(|[;{}<>`\r\n]/i.test(cleaned))

  const emptyEval = evaluateSubtitleLayout({})
  assert.equal(emptyEval.advisoryOnly, true)
  assert.equal(emptyEval.hardBlock, false)
})

test('v423 dashboard mirrors, solid CSS ordering, script placement, zero CDN, and mock DOM smoke', () => {
  const pkgBuf = fs.readFileSync(pkgDashPath)
  const rootBuf = fs.readFileSync(rootDashPath)
  assert.ok(pkgBuf.equals(rootBuf), 'Dual dashboard mirrors must be byte-identical')

  const html = pkgBuf.toString('utf8')
  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.116 subtitle-layout */',
    '/* v3.0.115 color-match-anchors */',
    { root: path.resolve(__dirname, '..'), label: 'v423-subtitle-layout.test.mjs CSS' },
  )
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'New CSS must not use gradients')

  const v116PanelIdx = panelTemplateOrder('subtitleLayoutPanel', { uiDir: path.resolve(__dirname, '../ui') })
  const v115PanelIdx = panelTemplateOrder('colorMatchAnchorsPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(v116PanelIdx < v115PanelIdx)

  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'subtitleLayoutPanel'))
  assert.ok(scriptCode.includes("document.getElementById('subtitleLayoutPanel')"), 'missing subtitleLayoutPanel script anchor')
  assert.ok(!scriptCode.includes('</body>'))
  assert.ok(!scriptCode.includes('innerHTML'))
  assert.ok(!/https?:\/\//i.test(scriptCode))

  const ids = ['subtitleLayoutPanel', 'subOverviewGrid', 'subStatusList', 'subAdvisoryBadge', 'subSourceBadge']
  const map = new Map(ids.map((id) => [id, createMockElement('div', id)]))
  const sandbox = {
    window: {},
    document: {
      getElementById: (id) => map.get(id) ?? null,
      createElement: (tag) => createMockElement(tag),
    },
  }
  loadCorePanelRuntime({ coreSource, panelId: 'subtitleLayoutPanel', createSandbox: () => (sandbox) })
  assert.equal(map.get('subOverviewGrid').children.length, 5)

  const snap = buildSubtitleLayoutSnapshot({
    aspect: 'portrait',
    canvasHeight: 1920,
    platform: 'reels',
    lines: ['今天不', '出门了'],
    frameContrasts: [5.1, 3.8],
    fontWeight: 500,
    text: '今天不出门了',
    durationSec: 1.5,
  })
  sandbox.window.renderSubtitleLayoutPanel(snap)
  assert.equal(map.get('subStatusList').children.length, 3)
})
