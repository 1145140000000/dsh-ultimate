import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  COVER_PLATFORM_PROFILES,
  COVER_CROP_PROFILES,
  sanitizeCoverSafezoneParam,
  computeDualSafezoneRects,
  evaluateCoverSafezone,
  evaluateCoverSubjectGeometry,
  evaluateCoverTextGeometry,
  evaluateCoverThumbnailAcceptance,
  buildCoverSafezoneSnapshot,
} from '../lib/cover-safezone.js'
import { extractOrderedCssRangeFromSources, panelTemplateOrder, findCoreModuleNumber, extractCoreModule, loadCorePanelRuntime } from './helpers/source-adapters.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(__dirname, '../..')
const pkgDashPath = path.join(repoRoot, 'dsh-creative-orchestrator/ui/production-dashboard.html')
const rootDashPath = path.join(repoRoot, 'ui/production-dashboard.html')
const libPath = path.join(repoRoot, 'dsh-creative-orchestrator/lib/cover-safezone.js')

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

test('v424 dual safezone intersections, universal_strict 810x960, right-rail asymmetry, and overflowEdges', () => {
  assert.equal(COVER_PLATFORM_PROFILES.tiktok.right, 0.19)
  assert.equal(COVER_PLATFORM_PROFILES.tiktok.sourceTier, 'prior')
  assert.equal(COVER_PLATFORM_PROFILES.tiktok.verified, false)

  assert.equal(COVER_PLATFORM_PROFILES.reels.top, 0.14)
  assert.equal(COVER_PLATFORM_PROFILES.reels.bottom, 0.35)
  assert.equal(COVER_PLATFORM_PROFILES.reels.left, 0.06)
  assert.equal(COVER_PLATFORM_PROFILES.reels.right, 0.17)
  assert.equal(COVER_PLATFORM_PROFILES.reels.sourceTier, 'official')
  assert.equal(COVER_PLATFORM_PROFILES.reels.rightSourceTier, 'prior')

  assert.equal(COVER_PLATFORM_PROFILES.shorts.right, 0.18)
  assert.equal(COVER_PLATFORM_PROFILES.shorts.sourceTier, 'prior')

  assert.ok(COVER_CROP_PROFILES['3:4'] && COVER_CROP_PROFILES['4:5'])

  const strict = computeDualSafezoneRects('universal_strict', '3:4')
  assert.equal(strict.uiRect.widthPx, 810)
  assert.equal(strict.uiRect.heightPx, 960)
  assert.equal(strict.intersectionRect.widthPx, 810)
  assert.equal(strict.intersectionRect.heightPx, 960)
  assert.equal(strict.rightRailAsymmetry.warning, true)

  const out = evaluateCoverSafezone({
    platform: 'tiktok',
    crop: '4:5',
    faceBox: { x: 0.72, y: 0.2, width: 0.2, height: 0.3 }, // overflows right
    titleBox: { x: 0.2, y: 0.72, width: 0.4, height: 0.1 }, // overflows bottom
  })
  assert.equal(out.status, 'warning')
  assert.ok(out.overflowEdges.includes('right'))
  assert.ok(out.overflowEdges.includes('bottom'))
  assert.equal(out.rightRailWarning, true)
  assert.equal(out.advisoryOnly, true)
  assert.equal(out.hardBlock, false)

  const unknown = evaluateCoverSafezone({ platform: 'unknown_platform' })
  assert.equal(unknown.status, 'not_evaluated')
  assert.equal(unknown.sourceTier, 'prior')
  assert.equal(unknown.verified, false)

  const exempted = evaluateCoverSafezone({
    platform: 'shorts',
    crop: '3:4',
    faceBox: { x: 0.75, y: 0.3, width: 0.2, height: 0.2 },
    declaredIntent: '故意右侧探头构图',
  })
  assert.equal(exempted.exempted, true)
  assert.equal(exempted.status, 'exempted')
})

test('v424 subject geometry ratios, cover text geometry (no CTR figures), and thumbnail 160/168px', () => {
  const faceOk = evaluateCoverSubjectGeometry({
    subjectType: 'face',
    subjectAreaRatio: 0.3,
    eyeLineRatio: 0.35,
    headroomRatio: 0.1,
  })
  assert.equal(faceOk.status, 'ok')

  const prodBad = evaluateCoverSubjectGeometry({
    subjectType: 'product',
    subjectAreaRatio: 0.5,
    eyeLineRatio: 0.5,
    headroomRatio: 0.2,
    declaredIntent: '留白海报风格',
  })
  assert.equal(prodBad.areaStatus, 'out_of_band')
  assert.equal(prodBad.exempted, true)

  const txtZh = evaluateCoverTextGeometry({
    lang: 'zh-CN',
    coverText: '如何快速剪辑出好视频节奏',
    videoTitle: '如何快速剪辑出好视频节奏完整教程',
    charWidthRatio: 0.06,
    elementCount: 4,
  })
  assert.ok(txtZh.warnings.includes('zh_main_title_exceeds_8_chars'))
  assert.ok(txtZh.warnings.includes('zh_char_width_below_8pct'))
  assert.ok(txtZh.warnings.includes('high_title_word_overlap'))
  assert.ok(txtZh.warnings.includes('element_count_exceeds_3'))
  assert.equal('ctrScore' in txtZh, false)

  const txtEnOk = evaluateCoverTextGeometry({
    lang: 'en',
    coverText: 'Stop Losing Viewers Fast',
    videoTitle: 'Three Editing Habits for Beginners',
    elementCount: 2,
  })
  assert.equal(txtEnOk.wordCount, 4)
  assert.equal(txtEnOk.status, 'ok')

  const libSrc = fs.readFileSync(libPath, 'utf8')
  assert.ok(!/\+38%|ctrScore|predictedCtr/i.test(libSrc), 'Must not embed vendor CTR multipliers or predictions')

  const thumbMissing = evaluateCoverThumbnailAcceptance({ orientation: 'portrait' })
  assert.equal(thumbMissing.status, 'not_evaluated')
  assert.equal(thumbMissing.targetDisplayWidthPx, 160)
  assert.equal(thumbMissing.humanReviewFallback, true)

  const thumbLand = evaluateCoverThumbnailAcceptance({
    orientation: 'landscape',
    textHeightPx: 60,
    subjectBgContrast: 2.1,
  })
  assert.equal(thumbLand.targetDisplayWidthPx, 168)
  assert.equal(thumbLand.humanReviewFallback, true)
  assert.equal(thumbLand.textLegible, false)
  assert.equal(thumbLand.contrastOk, false)

  const cleaned = sanitizeCoverSafezoneParam('javascript:alert(1); url(x){}<>`ok\r\n')
  assert.ok(!/javascript:|url\(|[;{}<>`\r\n]/i.test(cleaned))
})

test('v424 dashboard mirrors, solid CSS ordering, script placement, zero CDN, and mock DOM smoke', () => {
  const pkgBuf = fs.readFileSync(pkgDashPath)
  const rootBuf = fs.readFileSync(rootDashPath)
  assert.ok(pkgBuf.equals(rootBuf), 'Dual dashboard mirrors must be byte-identical')

  const html = pkgBuf.toString('utf8')
  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.117 cover-safezone */',
    '/* v3.0.116 subtitle-layout */',
    { root: path.resolve(__dirname, '..'), label: 'v424-cover-safezone.test.mjs CSS' },
  )
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'New CSS must not use gradients')

  const v117PanelIdx = panelTemplateOrder('coverSafezonePanel', { uiDir: path.resolve(__dirname, '../ui') })
  const v116PanelIdx = panelTemplateOrder('subtitleLayoutPanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(v117PanelIdx < v116PanelIdx)

  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'coverSafezonePanel'))
  assert.ok(scriptCode.includes("document.getElementById('coverSafezonePanel')"), 'missing coverSafezonePanel script anchor')
  assert.ok(!scriptCode.includes('</body>'))
  assert.ok(!scriptCode.includes('innerHTML'))
  assert.ok(!/https?:\/\//i.test(scriptCode))

  const ids = ['coverSafezonePanel', 'cszOverviewGrid', 'cszStatusList', 'cszAdvisoryBadge', 'cszFallbackBadge']
  const map = new Map(ids.map((id) => [id, createMockElement('div', id)]))
  const sandbox = {
    window: {},
    document: {
      getElementById: (id) => map.get(id) ?? null,
      createElement: (tag) => createMockElement(tag),
    },
  }
  loadCorePanelRuntime({ coreSource, panelId: 'coverSafezonePanel', createSandbox: () => (sandbox) })
  assert.equal(map.get('cszOverviewGrid').children.length, 5)

  const snap = buildCoverSafezoneSnapshot({
    platform: 'reels',
    crop: '3:4',
    faceBox: { x: 0.2, y: 0.25, width: 0.3, height: 0.3 },
    subjectType: 'face',
    subjectAreaRatio: 0.28,
    eyeLineRatio: 0.35,
    headroomRatio: 0.1,
    coverText: '节奏拆解',
    videoTitle: '完全不同的标题',
    charWidthRatio: 0.1,
    elementCount: 2,
    orientation: 'portrait',
    textHeightPx: 90,
    subjectBgContrast: 4.5,
  })
  sandbox.window.renderCoverSafezonePanel(snap)
  assert.equal(map.get('cszStatusList').children.length, 2)
})
