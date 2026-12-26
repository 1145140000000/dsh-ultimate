import test from 'node:test'
import assert from 'node:assert/strict'

import {
  STUDIO_RULE_TOGGLES,
  RULE_PRESETS,
  buildDynamicDirectorPrompt,
} from '../lib/rules-and-prompts.js'
import {
  TITLE_3D_ERRORS,
  RECOMMENDED_3D_TITLE_PRESETS,
  selectRecommended3dTitlePreset,
  audit3dTitleDesign,
} from '../lib/title-3d-quality-gate.js'

test('phase50: rules-and-prompts enables modern3dTitleGate hard rule by default', () => {
  assert.equal(STUDIO_RULE_TOGGLES.modern3dTitleGate.kind, 'hard')
  assert.equal(STUDIO_RULE_TOGGLES.modern3dTitleGate.enabled, true)
  assert.equal(RULE_PRESETS.minimal.values.modern3dTitleGate, false)
  assert.equal(RULE_PRESETS.recommended.values.modern3dTitleGate, true)

  const onPrompt = buildDynamicDirectorPrompt({ toggles: structuredClone(STUDIO_RULE_TOGGLES) })
  assert.match(onPrompt, /3D 标题与光影防偷懒门控（硬规则）/)
  assert.match(onPrompt, /LiquidGlassHero/)
  assert.match(onPrompt, /CalligraphyVoxelMv/)
  assert.match(onPrompt, /丁达尔/)

  const offToggles = structuredClone(STUDIO_RULE_TOGGLES)
  offToggles.modern3dTitleGate.enabled = false
  const offPrompt = buildDynamicDirectorPrompt({ toggles: offToggles })
  assert.equal(offPrompt.includes('3D 标题与光影防偷懒门控'), false)
})

test('phase50: selectRecommended3dTitlePreset routes topics to modern presets', () => {
  assert.ok(RECOMMENDED_3D_TITLE_PRESETS.length >= 6)
  const promo = selectRecommended3dTitlePreset({ topic: '四川宜宾城市宣传片', mood: '发布会宣发' })
  assert.equal(promo.id, 'LiquidGlassHero')

  const culture = selectRecommended3dTitlePreset({ topic: '宜宾历史文化活字印刷', mood: '东方美学' })
  assert.equal(culture.id, 'CalligraphyVoxelMv')

  const arch = selectRecommended3dTitlePreset({ topic: '三江新区建筑规划 3D', mood: '蓝图' })
  assert.equal(arch.id, 'wireframe3dMonolith')
})

test('phase50: audit3dTitleDesign blocks lazy WordArt, rainbow gradients, cheap bokeh, and linear motion', () => {
  const bad = audit3dTitleDesign({
    preset: 'kinetic-3d-title',
    extrude: 0.14,
    bevel: 0.025,
    description: 'shiny gold text with brown bokeh and rainbow gradient thick black stroke',
    easing: 'linear',
    topic: '宜宾城市宣传片',
  })
  assert.equal(bad.ok, false)
  const codes = bad.issues.map(i => i.code)
  assert.ok(codes.includes(TITLE_3D_ERRORS.LAZY_EXTRUDE_WORDART))
  assert.ok(codes.includes(TITLE_3D_ERRORS.PLASTIC_RAINBOW_GRADIENT))
  assert.ok(codes.includes(TITLE_3D_ERRORS.CHEAP_BOKEH_SPARKLE_BG))
  assert.ok(codes.includes(TITLE_3D_ERRORS.MISSING_EASING_CURVE))
  assert.equal(bad.recommendedPreset.id, 'LiquidGlassHero')

  const good = audit3dTitleDesign({
    preset: 'LiquidGlassHero',
    description: 'frosted glass layers with subtle rim light and clean studio dark backdrop',
    easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    topic: '宜宾城市宣传片',
  })
  assert.equal(good.ok, true)
  assert.equal(good.issues.length, 0)
})
