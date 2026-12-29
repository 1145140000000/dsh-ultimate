/**
 * Beat-Locked Micro-Shot Director (2D Hypercut + 3D Staggered Z-Depth Entrance).
 *
 * Dual-track expression grammar:
 * - 2D / Graphic expression (`2d-hypercut`): 0.22s–0.45s staccato fast-cuts,
 *   polarity flips, and 6 AE-grade transition bridges (whipPanBlur, rgbSplitFlash,
 *   irisZoom, invertBoxFlash, sliceWipe, matchCutZoom).
 * - 3D / Spatial expression (`3d-staggered`): 4-stage choreographed Z-depth
 *   sequential entrance (background grid -> mid 3D rings/cards -> hero Z=0 ->
 *   foreground Pop-Out HUD) so 3D elements enter in clear layered order.
 */

import { GLSL_SHADER_PRESETS, TRANSITION_BRIDGES } from './kinetic-primitives.js'
import { resolveVisualStyleCard } from './visual-style-cards.js'

export const EXPRESSION_MODES = Object.freeze(['auto', '2d-hypercut', '3d-staggered', 'hybrid-rhythm'])

export const FAST_CUT_TRANSITIONS = Object.freeze([
  'whipPanBlur',
  'rgbSplitFlash',
  'irisZoom',
  'invertBoxFlash',
  'sliceWipe',
  'matchCutZoom',
  'bwStrobe',
])

export const COLOR_LOCKS = Object.freeze({
  'klein-paper': { id: 'klein-paper', bg: '#08090C', paper: '#F4F4EF', accent: '#1A2BFF' },
  'apple-obsidian': { id: 'apple-obsidian', bg: '#06080D', paper: '#F5F7FA', accent: '#38BDF8' },
  'coral-crimson': { id: 'coral-crimson', bg: '#09090D', paper: '#F4F4EF', accent: '#E11D48' },
  'microsoft-fluent-ice': { id: 'microsoft-fluent-ice', bg: '#09111E', paper: '#F8FAFC', accent: '#60A5FA' },
  'klein-tech-collage': { id: 'klein-tech-collage', bg: '#FFFFFF', paper: '#7A7D82', accent: '#1A2BFF', secondary: '#EF4444', cyan: '#22D3EE' },
  'ae-lyric-mv': { id: 'ae-lyric-mv', bg: '#FFFFFF', paper: '#09090B', accent: '#FF6B00', secondary: '#1A2BFF', crimson: '#EF4444' },
  'optical-darkroom': { id: 'optical-darkroom', bg: '#05070A', paper: '#E8F4FF', accent: '#38BDF8', secondary: '#F59E0B', cyan: '#22D3EE' },
  'duotone-ember': { id: 'duotone-ember', bg: '#0F1E2E', paper: '#F97316', accent: '#F97316', secondary: '#EA580C' },
  'white-cutout-mv': { id: 'white-cutout-mv', bg: '#FFFFFF', paper: '#111111', accent: '#6D28D9', secondary: '#059669' },
  'gothic-crimson': { id: 'gothic-crimson', bg: '#080608', paper: '#F8FAFC', accent: '#DC2626', secondary: '#991B1B' },
  'cyber-astrolabe': { id: 'cyber-astrolabe', bg: '#060E26', paper: '#E0F2FE', accent: '#3B82F6', secondary: '#22D3EE' },
  'origami-crimson-gold': { id: 'origami-crimson-gold', bg: '#1A0D0E', paper: '#FDE68A', accent: '#B91C1C', secondary: '#F59E0B' },
  'pastel-sky-amber': { id: 'pastel-sky-amber', bg: '#F8FBFF', paper: '#0F172A', accent: '#38BDF8', secondary: '#F59E0B' },
  'slate-sticker-cream': { id: 'slate-sticker-cream', bg: '#263436', paper: '#F5F1E6', accent: '#E15A3C', secondary: '#4FB3B8' },
  'cyber-vogue-violet': { id: 'cyber-vogue-violet', bg: '#08080A', paper: '#F8FAFC', accent: '#A855F7', secondary: '#D946EF' },
  'studio-pixel-ember': { id: 'studio-pixel-ember', bg: '#ECECEC', paper: '#111827', accent: '#FF6B1A', secondary: '#2563EB' },
  'monolith-ink-crimson': { id: 'monolith-ink-crimson', bg: '#FFFFFF', paper: '#0A0A0A', accent: '#DC2626', secondary: '#111827' },
  'parchment-fable-ink': { id: 'parchment-fable-ink', bg: '#E9E4D8', paper: '#1F2421', accent: '#C84B31', secondary: '#526059' },
  'tierlist-pixel-emerald': { id: 'tierlist-pixel-emerald', bg: '#141619', paper: '#F8FAFC', accent: '#10B981', secondary: '#22C55E' },
})


export function resolveColorLock(paletteId = 'klein-paper', { strictStyle = false } = {}) {
  if (COLOR_LOCKS[paletteId]) return COLOR_LOCKS[paletteId]
  const res = resolveVisualStyleCard(paletteId)
  if (!res.ok) {
    if (strictStyle) throw new Error(`Unknown palette/style: ${paletteId}`)
    return COLOR_LOCKS['klein-paper']
  }
  const [c0, c1, c2, c3] = res.card.motionMapping.palette
  const s = String(c0 || '').replace(/^#/, '')
  const lum = /^[0-9a-f]{6}$/i.test(s)
    ? (0.2126 * parseInt(s.slice(0, 2), 16) + 0.7152 * parseInt(s.slice(2, 4), 16) + 0.0722 * parseInt(s.slice(4, 6), 16)) / 255
    : 0.1
  const paper = lum > 0.45 ? (c3 || '#1E242B') : '#F4F4EF'
  return {
    id: res.card.id,
    bg: c0,
    paper,
    accent: c2 || c1,
    secondary: c1 || c3,
  }
}

const ENGINE_ROTATION = [
  'hybrid-3d-popout',
  'glsl-shader',
  'split-grid-2x2',
  'os-window-tunnel',
  'manga-parallax-card',
  'kinetic-type-full',
]

const ENGINES_2D = ['split-grid-2x2', 'kinetic-type-full', 'glsl-shader']
const ENGINES_3D = ['hybrid-3d-popout', 'os-window-tunnel', 'manga-parallax-card']

const TRANSITION_KEYS = Object.keys(TRANSITION_BRIDGES)

export function buildStaggered3dSequence(staggerStepSec = 0.14) {
  const step = Math.max(0.05, Math.min(0.5, Number(staggerStepSec) || 0.14))
  return [
    { stage: 1, layer: 'background-spatial-grid', zDepthPx: -400, delaySec: 0, durationSec: Number((step * 2.2).toFixed(3)), easing: 'expoOut' },
    { stage: 2, layer: 'mid-3d-orbital-frames', zDepthPx: -180, delaySec: Number(step.toFixed(3)), durationSec: Number((step * 2.4).toFixed(3)), easing: 'expoOut' },
    { stage: 3, layer: 'hero-3d-subject-title', zDepthPx: 0, delaySec: Number((step * 2).toFixed(3)), durationSec: Number((step * 2.6).toFixed(3)), easing: 'overshootSpring' },
    { stage: 4, layer: 'foreground-popout-hud', zDepthPx: 160, delaySec: Number((step * 3).toFixed(3)), durationSec: Number((step * 2.0).toFixed(3)), easing: 'expoOut' },
  ]
}

export function buildMicroShotPlan({
  topic = 'FUTURE IS ALREADY HERE',
  durationSec = 30,
  bpm = 128,
  palette = 'klein-paper',
  genre = 'auto',
  maxShotSec = null,
  cadence = 'hypercut',
  expressionMode = 'auto',
  staggerStepSec = 0.14,
  imageAssets = [],
} = {}) {
  const dur = Math.max(4, Math.min(300, Number(durationSec) || 30))
  const safeBpm = Math.max(60, Math.min(220, Number(bpm) || 128))
  const beatSec = 60 / safeBpm
  const expr = EXPRESSION_MODES.includes(expressionMode) ? expressionMode : 'auto'
  const stepSec = Math.max(0.05, Math.min(0.5, Number(staggerStepSec) || 0.14))

  // 2d-hypercut favors rapid 0.22s–0.42s cuts; 3d-staggered gives 0.9s–1.8s breathing room for Z-depth sequential reveal
  const baseDur2d = cadence === 'hypercut' ? Math.max(0.22, Math.min(0.42, beatSec * 0.6)) : Math.max(0.55, Math.min(1.1, beatSec * 1.5))
  const defaultMaxShotSec = (genre === 'architecture' || genre === 'documentary') ? 3.5 : 2.5
  const effectiveMaxShotSec = Number.isFinite(Number(maxShotSec)) && Number(maxShotSec) > 0 ? Number(maxShotSec) : defaultMaxShotSec
  const baseDur3d = Math.min(effectiveMaxShotSec, Math.max(0.95, Math.min(1.85, beatSec * 2.5)))
  const colorLock = (typeof palette === 'string' && Object.prototype.hasOwnProperty.call(COLOR_LOCKS, palette)) ? COLOR_LOCKS[palette] : COLOR_LOCKS['klein-paper']
  const providedImages = Array.isArray(imageAssets) ? imageAssets : []

  const shots = []
  const missingImageGenSpecs = []
  let t = 0
  let idx = 0
  while (t < dur - 0.15) {
    const isArchDoc = genre === 'architecture' || genre === 'documentary' || /建筑|校园|中学|城市|纪录|宣传片/u.test(String(topic || ''))
    let engine
    if (expr === '2d-hypercut') engine = ENGINES_2D[idx % ENGINES_2D.length]
    else if (expr === '3d-staggered') engine = ENGINES_3D[idx % ENGINES_3D.length]
    else if (isArchDoc) engine = idx % 3 === 0 ? 'hybrid-3d-popout' : 'kinetic-type-full'
    else engine = ENGINE_ROTATION[idx % ENGINE_ROTATION.length]

    const dimension = expr === '2d-hypercut'
      ? '2d'
      : expr === '3d-staggered'
        ? '3d'
        : (ENGINES_3D.includes(engine) ? '3d' : '2d')

    const entranceMode = dimension === '3d' ? 'staggered-3d' : 'fast-cut'
    const isBurstCluster = dimension === '2d' && (idx % 5 === 2 || idx % 5 === 3)
    const targetShotDur = dimension === '3d'
      ? baseDur3d
      : (isBurstCluster ? Math.max(0.2, Number((baseDur2d * 0.72).toFixed(3))) : Number(baseDur2d.toFixed(3)))

    const endSec = Number(Math.min(dur, t + targetShotDur).toFixed(3))
    const transName = FAST_CUT_TRANSITIONS[idx % FAST_CUT_TRANSITIONS.length]
    const fallbackTransKey = TRANSITION_KEYS[idx % TRANSITION_KEYS.length]
    const transitionBridge = TRANSITION_BRIDGES[transName] || TRANSITION_BRIDGES[fallbackTransKey] || { id: transName, frames: 4 }
    const shaderPreset = engine === 'glsl-shader' ? GLSL_SHADER_PRESETS[idx % GLSL_SHADER_PRESETS.length] : null
    const needsImage = engine === 'manga-parallax-card'
    const assignedImage = needsImage ? (providedImages[idx % Math.max(1, providedImages.length)] || null) : null
    if (needsImage && !assignedImage) {
      missingImageGenSpecs.push({
        shotId: `MS_${String(idx + 1).padStart(3, '0')}`,
        recommendedHostTool: 'host_image_generation_or_web_search',
        promptHint: `${topic}, high-contrast editorial key visual, clean silhouette for 2.5D parallax compositing`,
      })
    }
    shots.push({
      shotId: `MS_${String(idx + 1).padStart(3, '0')}`,
      startSec: Number(t.toFixed(3)),
      endSec,
      durationSec: Number((endSec - t).toFixed(3)),
      engine,
      dimension,
      entranceMode,
      isBurstCluster,
      polarityFlip: dimension === '2d' && idx % 2 === 1,
      staggerSequence: dimension === '3d' ? buildStaggered3dSequence(stepSec) : null,
      shaderPreset,
      transitionType: transName,
      transitionOut: transitionBridge,
      needsHostImageAsset: needsImage && !assignedImage,
      imageAsset: assignedImage,
    })
    t = endSec
    idx++
  }

  return {
    ok: true,
    topic,
    durationSec: dur,
    bpm: safeBpm,
    expressionMode: expr,
    shotDurationSec: Number((dur / Math.max(1, shots.length)).toFixed(3)),
    shotCount: shots.length,
    colorLock,
    hostCapabilitiesNote: 'Use the host Harness image-generation tool or web search tool to supply high-res illustrations/photos for any shots flagged with needsHostImageAsset=true, then pass their local paths or data URIs to creative_kinetic_primitive_compose.',
    missingImageGenSpecs,
    shots,
  }
}

/**
 * 针对高相似度聊天/UI模板（ChatDramaStage）自动拆分为 4 镜景别切换 + AI 思考动画分镜，
 * 避免整段停留在同一静态聊天窗造成视觉疲劳。
 */
export function buildChatStoryboardShots({
  themeId = 'gemini',
  userMessage = '帮我做一段高燃分镜',
  thinkingText = '拆解 4 镜推拉机位 → 注入 AI 深度思考波浪 → 对齐节拍卡点',
  aiReply = '已自动切换为 4 镜微距分镜与思考动画！',
  durationSec = 4.8,
  bpm = 128,
} = {}) {
  const total = Math.max(2.0, Number(durationSec) || 4.8)
  const weights = [0.24, 0.32, 0.28, 0.16]
  const cuts = [
    { id: 'chat-shot-1-macro-prompt', role: 'macro-prompt', label: '特写推镜 · 用户提问弹出', camera: 'zoom-in-1.14x', transition: 'whipPanBlur', showThinking: false },
    { id: 'chat-shot-2-ai-thinking', role: 'ai-thinking-pulse', label: 'AI 深度思考动画（旋转星标+波浪三点+流光骨架）', camera: 'dolly-mid-1.06x', transition: 'sliceWipe', showThinking: true },
    { id: 'chat-shot-3-stream-pullback', role: 'stream-reply-pullback', label: '思考折叠 + 回复流式拉远', camera: 'pullback-1.00x', transition: 'matchCutZoom', showThinking: true },
    { id: 'chat-shot-4-verdict-callout', role: 'verdict-callout', label: '结论高光卡片切入', camera: 'punch-in-1.04x', transition: 'irisZoom', showThinking: true },
  ]
  let cursor = 0
  return cuts.map((c, idx) => {
    const dur = Number((total * weights[idx]).toFixed(3))
    const shot = {
      ...c,
      masterTemplate: 'ChatDramaStage',
      variant: themeId,
      startSec: Number(cursor.toFixed(3)),
      durationSec: dur,
      bpm,
      props: { themeId, userMessage, thinkingText, aiReply, showThinking: c.showThinking },
    }
    cursor += dur
    return shot
  })
}

export const DEEP_DISTILLED_AE_RECIPES = Object.freeze({
  'tokyo-fisheye': {
    id: 'tokyo-fisheye',
    masterTemplate: 'Hypercut2DStage',
    title: '2.5D 街景推镜 + 实物接触投影 + 鱼眼反色液态字效',
    bpmRange: [122, 136],
    acts: [
      { phase: '01-street-push', technique: '2.5D 棋盘格地面 + 贴图建筑卡片 + 指数 Z 轴推镜运动模糊' },
      { phase: '02-contact-shadow', technique: '干净透明抠像 + 地面 25% 模糊椭圆接触影 + 巨型汉字背景穿插' },
      { phase: '03-fisheye-invert', technique: 'Optics Compensation 桶形鱼眼畸变 + 加载菊花胶片噪点反色' },
      { phase: '04-inverse-word', technique: '红底黑字局部白块 Track Matte 逐词反白卡点' },
      { phase: '05-liquid-gooey', technique: 'Turbulent Displace + Simple Choker 液态融字收尾' },
    ],
  },
  'calligraphy-voxel': {
    id: 'calligraphy-voxel',
    masterTemplate: 'Staggered3DStage',
    title: '3D 稿纸涟漪 + 活字方阵墙 + 粒子沙漏 + 熔心拉丝',
    bpmRange: [76, 98],
    acts: [
      { phase: '01-manuscript-ripple', technique: '3D 红格作文本透视 + 墨柱砸落径向波纹 + 竖排红框印章' },
      { phase: '02-voxel-wall', technique: '3D 活字方块墙按音节翻转为红白汉字 + 碎片爆散' },
      { phase: '03-ember-hourglass', technique: '半透明玻璃沙漏橙红余烬流淌 + 枝状裂纹扩散爆碎' },
      { phase: '04-molten-filament', technique: '熔金心撕裂为铁黑与炽金两半 + 金色悬链拉丝 + 水滴涟漪回归' },
    ],
  },
  'diecut-sticker-peel': {
    id: 'diecut-sticker-peel',
    masterTemplate: 'EditorialCardStage',
    title: '实体模切白边贴纸揭开 + 工业索引卡（Sticker Peel Archive）',
    bpmRange: [110, 126],
    acts: [
      { phase: '01-peel-reveal', technique: '压痕底座轮廓 + 白边模切贴纸卷曲剥离（curl shadow）+ 落下接触影' },
      { phase: '02-index-cards', technique: 'FIG. 01 编号米白索引卡 + 色条标签随节拍滑入桌面软垫' },
      { phase: '03-grid-pullback', technique: '镜头拉远展现 4×4 全景贴纸矩阵 + 右侧印刷索引表落版' },
    ],
  },
  'vibe-collage': {
    id: 'vibe-collage',
    masterTemplate: 'Hypercut2DStage',
    title: '纸面↔暗房极性切换 + 热成像手势分屏 + 贴纸环绕锁字',
    bpmRange: [118, 132],
    acts: [
      { phase: '01-baseline-ink', technique: '上下虚线基线超特写拉远 + Trim Paths 手绘墨圈圈词 + 青色四角星' },
      { phase: '02-thermal-profile', technique: '暗房热成像侧颜剪影（Colorama 热力映射）+ 1px 纵向胶片划痕' },
      { phase: '03-sticker-orbit', technique: '3D 椭圆像素贴纸近大远小轮播 + 红星 Match-Cut + 1–2 帧去色闪切' },
      { phase: '04-thermal-hand-split', technique: '热成像手掌物理分屏（左右文字咬合）' },
      { phase: '05-orbit-lockup', technique: '红色手绘虚线圆周轨迹 + RGB 红青色散字阵瞬间归位锁字' },
    ],
  },
})
