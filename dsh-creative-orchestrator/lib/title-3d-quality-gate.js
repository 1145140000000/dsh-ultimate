/**
 * Phase 50 — Modern 3D Title Preset Router & Anti-WordArt Quality Gate (`title-3d-quality-gate.js`).
 *
 * Prevents models from lazily falling back to dated extruded metallic WordArt,
 * brown bokeh dot backgrounds, or plastic rainbow gradient outlines when the
 * plugin already ships modern launch-grade 3D presets.
 *
 * Pure ES module, zero external dependencies.
 */

export const TITLE_3D_ERRORS = Object.freeze({
  LAZY_EXTRUDE_WORDART: 'LAZY_EXTRUDE_WORDART',
  PLASTIC_RAINBOW_GRADIENT: 'PLASTIC_RAINBOW_GRADIENT',
  CHEAP_BOKEH_SPARKLE_BG: 'CHEAP_BOKEH_SPARKLE_BG',
  MISSING_EASING_CURVE: 'MISSING_EASING_CURVE',
})

export const RECOMMENDED_3D_TITLE_PRESETS = Object.freeze([
  Object.freeze({
    id: 'LiquidGlassHero',
    source: 'remotion-style-components.js',
    variant: 'liquid-glass',
    label: '液态玻璃模糊渐显（现代产品宣发）',
    moods: Object.freeze(['city', 'tech', 'launch', 'promo', 'modern', '宜宾', '宣传片', '发布会']),
    defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  }),
  Object.freeze({
    id: 'minimal-keynote',
    source: 'style-showcase-composer.js',
    variant: 'minimal-keynote',
    label: '极简发布会 · 金属光环（苹果风克制金属）',
    moods: Object.freeze(['launch', 'keynote', 'minimal', 'brand', '宣发', '产品', '苹果']),
    defaultEasing: 'cubic-bezier(0.16, 1, 0.3, 1)',
  }),
  Object.freeze({
    id: 'wireframe3dMonolith',
    source: 'video-presets.js',
    variant: 'wireframe-monolith',
    label: '纯白 3D 线框立方体文字塔（建筑/空间感）',
    moods: Object.freeze(['architecture', 'city', 'blueprint', '3d', '建筑', '三江', '规划']),
    defaultEasing: 'expo-out',
  }),
  Object.freeze({
    id: 'CalligraphyVoxelMv',
    source: 'remotion-style-components.js',
    variant: 'calligraphy-voxel',
    label: '3D 稿纸涟漪 + 活字方阵墙（东方文化/城市底蕴）',
    moods: Object.freeze(['culture', 'heritage', 'history', 'city', '文化', '历史', '活字', '印刷']),
    defaultEasing: 'cubic-bezier(0.25, 1, 0.5, 1)',
  }),
  Object.freeze({
    id: 'ParticleDissolve3D',
    source: 'remotion-style-components.js',
    variant: 'particle-dissolve',
    label: '3D 粒子聚散字效（科技/转场冲击）',
    moods: Object.freeze(['particle', 'transition', 'future', 'tech', '粒子', '科幻']),
    defaultEasing: 'cubic-bezier(0.22, 1, 0.36, 1)',
  }),
  Object.freeze({
    id: 'KineticTextCylinder',
    source: 'remotion-style-components.js',
    variant: 'text-cylinder',
    label: '3D 环形文字柱（高节奏动感排版）',
    moods: Object.freeze(['music', 'fast', 'kinetic', 'beat', '节奏', '快切']),
    defaultEasing: 'cubic-bezier(0.33, 1, 0.68, 1)',
  }),
])

const CHEAP_WORDART_RE = /(extrude.*bevel|bevel.*extrude|wordart|艺术字|厚金边|土味金属|gold\s*bevel|shiny\s*gold\s*text|metallic\s*gold)/i
const PLASTIC_RAINBOW_RE = /(rainbow\s*gradient|彩虹渐变|霓虹渐变|高饱和渐变|塑料渐变|thick\s*black\s*stroke|粗黑描边)/i
const CHEAP_BOKEH_RE = /(brown\s*bokeh|棕色散景|散景圆点|满屏光斑|sparkle\s*dust\s*bg|金粉背景)/i

/**
 * Pick a modern built-in 3D title preset based on topic/mood text.
 * Never falls back to bare extruded metallic WordArt.
 */
export function selectRecommended3dTitlePreset({ topic = '', mood = '', preferCulture = false } = {}) {
  const haystack = `${topic} ${mood}`.toLowerCase()
  if (preferCulture) {
    return RECOMMENDED_3D_TITLE_PRESETS.find(p => p.id === 'CalligraphyVoxelMv')
  }
  let best = null
  let bestScore = 0
  for (const preset of RECOMMENDED_3D_TITLE_PRESETS) {
    let score = 0
    for (const kw of preset.moods) {
      if (haystack.includes(kw.toLowerCase())) score += 1
    }
    if (score > bestScore) {
      best = preset
      bestScore = score
    }
  }
  return best || RECOMMENDED_3D_TITLE_PRESETS[0]
}

/**
 * Audit a proposed 3D title spec / prompt description / code snippet to block
 * lazy dated WordArt defaults before rendering.
 */
export function audit3dTitleDesign(spec = {}) {
  const description = [
    spec.preset,
    spec.style,
    spec.description,
    spec.background,
    spec.material,
    spec.codeSnippet,
  ].filter(Boolean).join(' ')
  const easing = String(spec.easing || '').trim().toLowerCase()
  const issues = []

  const hasExtrude = Number(spec.extrudeDepth ?? spec.extrude ?? 0) >= 0.1
  const hasBevel = Number(spec.bevelDepth ?? spec.bevel ?? 0) >= 0.02
  const usesBarePreset = String(spec.preset || '') === 'kinetic-3d-title' && !spec.upgradedPreset

  if (CHEAP_WORDART_RE.test(description) || (hasExtrude && hasBevel) || usesBarePreset) {
    issues.push({
      code: TITLE_3D_ERRORS.LAZY_EXTRUDE_WORDART,
      message: '检测到厚斜角挤出金属字/裸 kinetic-3d-title 模板，容易呈现老旧 WordArt 质感；请改用 LiquidGlassHero、minimal-keynote 或 CalligraphyVoxelMv 等现代 3D 预设。',
    })
  }

  if (PLASTIC_RAINBOW_RE.test(description) || (spec.rainbowGradient === true) || (spec.thickBlackStroke === true)) {
    issues.push({
      code: TITLE_3D_ERRORS.PLASTIC_RAINBOW_GRADIENT,
      message: '检测到高饱和彩虹渐变/粗黑描边，不符合宣传片质感；请收敛为三色克制色板与细腻材质高光。',
    })
  }

  if (CHEAP_BOKEH_RE.test(description) || spec.bokehDotsBackground === true) {
    issues.push({
      code: TITLE_3D_ERRORS.CHEAP_BOKEH_SPARKLE_BG,
      message: '检测到散景圆点/金粉光斑背景，容易显廉价；请改用干净影棚暗场、体积光衰减（丁达尔效应）或玻璃折射层次。',
    })
  }

  if (easing === 'linear' || (!easing && spec.requireEasing !== false)) {
    issues.push({
      code: TITLE_3D_ERRORS.MISSING_EASING_CURVE,
      message: '缺少非线性缓动曲线（或使用了 linear 匀速运动）；请指定如 cubic-bezier(0.22, 1, 0.36, 1) 或 expo-out。',
    })
  }

  const recommended = selectRecommended3dTitlePreset({
    topic: spec.topic || description,
    mood: spec.mood || '',
    preferCulture: Boolean(spec.preferCulture),
  })

  return {
    ok: issues.length === 0,
    issues,
    recommendedPreset: recommended,
  }
}
