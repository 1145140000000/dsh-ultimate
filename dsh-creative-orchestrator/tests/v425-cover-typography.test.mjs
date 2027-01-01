import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
import { fileURLToPath } from 'node:url'

import {
  COVER_TYPOGRAPHY_PRIORS,
  sanitizeCoverTypographyParam,
  deriveFontSizeFromGlyphRatio,
  evaluateHierarchyRatios,
  evaluateRoleGlyphBands,
  evaluateThumbnailLevelsAndOrder,
  evaluateTypographyStyleAndContrast,
  evaluateCoverTitlePlacement,
  evaluateCoverTypography,
  buildCoverTypographySnapshot,
} from '../lib/cover-typography.js'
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

test('v425 hierarchy ratios, glyphHeightRatio derivation, role bands, and surface-split Chinese limits', () => {
  const derived = deriveFontSizeFromGlyphRatio(0.14, 1080, 0.72)
  assert.equal(derived.status, 'evaluated')
  assert.equal(derived.hardcodedFontSizeAllowed, false)
  assert.ok(derived.fontSizePx > derived.glyphHeightPx)

  const hPass = evaluateHierarchyRatios([
    { glyphHeightRatio: 0.15 },
    { glyphHeightRatio: 0.08 },
    { glyphHeightRatio: 0.05 },
  ])
  assert.equal(hPass.primarySecondaryStatus, 'pass')
  assert.equal(hPass.tertiary.requiredRead, false)
  assert.equal(hPass.tertiary.optional, true)

  const hWarn = evaluateHierarchyRatios([
    { glyphHeightRatio: 0.16 },
    { glyphHeightRatio: 0.1 },
  ])
  assert.equal(hWarn.primarySecondaryStatus, 'warn')

  const hStrong = evaluateHierarchyRatios([
    { glyphHeightRatio: 0.14 },
    { glyphHeightRatio: 0.1 },
  ])
  assert.equal(hStrong.primarySecondaryStatus, 'strong_warn')

  const landTex = evaluateRoleGlyphBands({
    orientation: 'landscape',
    surface: 'short_video_cover',
    primaryGlyphRatio: 0.11, // < 1/8 (0.125)
    secondaryGlyphRatio: 0.05, // < 0.06
    primaryText: '九个字的短视频主标题',
  })
  assert.ok(landTex.warnings.includes('primary_degraded_to_texture'))
  assert.ok(landTex.warnings.includes('secondary_below_legible_floor'))
  assert.ok(landTex.warnings.includes('zh_short_video_cover_exceeds_8_chars'))

  const graphicOk = evaluateRoleGlyphBands({
    orientation: 'portrait',
    surface: 'graphic_note_cover',
    primaryLineWidthRatio: 0.68,
    primaryText: '十二字图文封面拆两行标题',
    lineCount: 2,
    maxCharsPerLine: 7,
  })
  assert.equal(graphicOk.status, 'ok')
})

test('v425 thumbnail levels, design order, level cap, typography, WCAG 4.5:1 floor, and placement', () => {
  const thumb = evaluateThumbnailLevelsAndOrder(
    [
      { role: 'primary', glyphHeightRatio: 0.14, requiredRead: true },
      { role: 'secondary', glyphHeightRatio: 0.04, requiredRead: true },
    ],
    { orientation: 'landscape', shrunkToFitText: true }
  )
  assert.equal(thumb.targetDisplayWidthPx, 168)
  assert.equal(thumb.designOrderWarning, true)
  assert.ok(thumb.levels[0].glyphHeightPx >= 12)
  assert.equal(thumb.levels[1].status, 'strong_warn') // < 8px

  const style = evaluateTypographyStyleAndContrast({
    cardType: 'cover',
    levelCount: 4,
    secondaryDiffDims: ['size'],
    fontCount: 3,
    lang: 'zh-CN',
    fontWeight: 500,
    lineHeight: 1.6,
    letterSpacingEm: 0.08,
    contrastRatio: 3.5, // fails 4.5:1 even though > 3:1
  })
  assert.equal(style.largeTextExemptionAllowed, false)
  assert.equal(style.contrastStatus, 'fail')
  assert.ok(style.warnings.includes('fourth_level_delete_or_graphic'))
  assert.ok(style.warnings.includes('secondary_only_differs_in_size'))
  assert.ok(style.warnings.includes('font_family_count_exceeded'))
  assert.ok(style.warnings.includes('font_weight_below_bold_700'))
  assert.ok(style.warnings.includes('line_height_outside_1_2_to_1_4'))
  assert.ok(style.warnings.includes('letter_spacing_outside_0_02_to_0_05em'))
  assert.ok(style.warnings.includes('contrast_below_wcag_4_5'))

  const placement = evaluateCoverTitlePlacement({
    orientation: 'landscape',
    titleBox: { x: 0.6, y: 0.55, width: 0.36, height: 0.4 },
    faceRect: { x: 0.5, y: 0.5, width: 0.2, height: 0.2 },
    declaredIntent: '故意压角标测试',
  })
  assert.equal(placement.exempted, true)
  assert.ok(placement.warnings.includes('title_block_bottom_exceeds_60pct'))
  assert.ok(placement.warnings.includes('overlaps_duration_badge_reserved_zone'))
  assert.ok(placement.warnings.includes('overlaps_face_rect'))
  assert.equal(COVER_TYPOGRAPHY_PRIORS.durationBadgeRef.widthPx, 220)
  assert.equal(COVER_TYPOGRAPHY_PRIORS.durationBadgeRef.heightPx, 90)

  const empty = evaluateCoverTypography({})
  assert.equal(empty.status, 'not_evaluated')
  assert.equal(empty.advisoryOnly, true)
  assert.equal(empty.hardBlock, false)

  const cleaned = sanitizeCoverTypographyParam('javascript:alert(1); url(x){}<>`ok\r\n')
  assert.ok(!/javascript:|url\(|[;{}<>`\r\n]/i.test(cleaned))
})

test('v425 dashboard mirrors, solid CSS ordering, script placement, zero CDN, and mock DOM smoke', () => {
  const pkgBuf = fs.readFileSync(pkgDashPath)
  const rootBuf = fs.readFileSync(rootDashPath)
  assert.ok(pkgBuf.equals(rootBuf), 'Dual dashboard mirrors must be byte-identical')

  const html = pkgBuf.toString('utf8')
  const cssSlice = extractOrderedCssRangeFromSources(
    '/* v3.0.118 cover-typography */',
    '/* v3.0.117 cover-safezone */',
    { root: path.resolve(__dirname, '..'), label: 'v425-cover-typography.test.mjs CSS' },
  )
  assert.ok(!/(linear|radial|conic)-gradient\s*\(/i.test(cssSlice), 'New CSS must not use gradients')

  const v118PanelIdx = panelTemplateOrder('coverTypographyPanel', { uiDir: path.resolve(__dirname, '../ui') })
  const v117PanelIdx = panelTemplateOrder('coverSafezonePanel', { uiDir: path.resolve(__dirname, '../ui') })
  assert.ok(v118PanelIdx < v117PanelIdx)

  const coreSource = fs.readFileSync(path.resolve(__dirname, '../ui/dsh-core.js'), 'utf8')
  const scriptCode = extractCoreModule(coreSource, findCoreModuleNumber(coreSource, 'coverTypographyPanel'))
  assert.ok(scriptCode.includes("document.getElementById('coverTypographyPanel')"), 'missing coverTypographyPanel script anchor')
  assert.ok(!scriptCode.includes('</body>'))
  assert.ok(!scriptCode.includes('innerHTML'))
  assert.ok(!/https?:\/\//i.test(scriptCode))

  const ids = ['coverTypographyPanel', 'ctyOverviewGrid', 'ctyStatusList', 'ctyWcagBadge', 'ctyAdvisoryBadge']
  const map = new Map(ids.map((id) => [id, createMockElement('div', id)]))
  const sandbox = {
    window: {},
    document: {
      getElementById: (id) => map.get(id) ?? null,
      createElement: (tag) => createMockElement(tag),
    },
  }
  loadCorePanelRuntime({ coreSource, panelId: 'coverTypographyPanel', createSandbox: () => (sandbox) })
  assert.equal(map.get('ctyOverviewGrid').children.length, 5)

  const snap = buildCoverTypographySnapshot({
    orientation: 'landscape',
    levels: [
      { role: 'primary', glyphHeightRatio: 0.15 },
      { role: 'secondary', glyphHeightRatio: 0.08 },
    ],
    fontWeight: 700,
    contrastRatio: 5.2,
  })
  sandbox.window.renderCoverTypographyPanel(snap)
  assert.equal(map.get('ctyStatusList').children.length, 2)
})
