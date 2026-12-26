import test from 'node:test'
import assert from 'node:assert/strict'
import {
  buildCompositionBlueprint,
  buildTypographySystem,
  checkShotReadingBudget,
  contrastRatio,
  validatePaletteContrast,
} from '../design-system.js'
import { apply } from '../index.js'

function createMockCtx() {
  const tools = new Map()
  return {
    tools: {
      register(tool) {
        tools.set(tool.name, tool)
        return () => tools.delete(tool.name)
      },
    },
    systemPrompt: { section() { return () => {} } },
    _tools: tools,
  }
}

test('validatePaletteContrast computes WCAG contrast ratios and flags low-contrast palettes', () => {
  const good = validatePaletteContrast({ bg: '#F4F2ED', ink: '#1E2226', accent: '#C64D2E' })
  assert.equal(good.ok, true)
  assert.equal(good.wcagAA_NormalText, true)
  assert.ok(good.ratios.inkOnBg >= 10)

  const bad = validatePaletteContrast({ bg: '#222222', ink: '#333333', accent: '#2C2C2C' })
  assert.equal(bad.ok, false)
  assert.equal(bad.wcagAA_NormalText, false)
  assert.ok(bad.warnings.length >= 2)
  assert.equal(contrastRatio('#FFFFFF', '#000000'), 21)
})

test('buildTypographySystem & buildCompositionBlueprint scale to canvas and enforce single anchor', () => {
  const typo720 = buildTypographySystem({ width: 1280, height: 720, clarityTarget: 0.85 })
  const typo1080 = buildTypographySystem({ width: 1920, height: 1080, clarityTarget: 0.85 })
  assert.ok(typo1080.displayPx > typo720.displayPx)
  assert.equal(typo720.safeAreaPx.horizontal, 64)

  const comp = buildCompositionBlueprint({ aspectRatio: '9:16', clarity: 0.86, density: 0.45 })
  assert.equal(comp.primaryAnchorCount, 1)
  assert.ok(comp.minWhitespaceRatio >= 0.35)
})

test('checkShotReadingBudget flags dense text in short cuts', () => {
  const shortCut = checkShotReadingBudget('这是一段包含很多信息的长句子需要足够的阅读时间才能看清', 0.5)
  assert.equal(shortCut.fits, false)
  assert.match(shortCut.warning, /建议精简字数或延长停留/)

  const okCut = checkShotReadingBudget('核心词', 1.5)
  assert.equal(okCut.fits, true)
  assert.equal(okCut.warning, null)
})

test('svg_motion_brief and svg_motion_storyboard include designSystem & readingBudget', () => {
  const ctx = createMockCtx()
  apply(ctx, {})
  const brief = ctx._tools.get('svg_motion_brief').execute({ topic: '光学折射原理科普' })
  assert.ok(brief.designSystem.paletteContrast.ratios.inkOnBg > 4.5)
  assert.equal(brief.designSystem.composition.primaryAnchorCount, 1)
  assert.ok(brief.designSystem.typography.displayPx >= 36)

  const sb = ctx._tools.get('svg_motion_storyboard').execute({ topic: '光学折射', durationSec: 12, shotCount: 4 })
  assert.ok(sb.shots[0].readingBudget)
  assert.equal(sb.shots[0].readingBudget.allocatedSec, 3)
})
