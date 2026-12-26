/**
 * Distilled Graphic Design & After Effects Motion Grammar (`graphic-ae-distillation.js`).
 *
 * Distilled from:
 * - Swiss International Typographic Style & Brutalist Spatial Identity (Forma / Swiss Grid)
 * - Japanese Modernist Poster Design (Ikko Tanaka / Yusaku Kamekura: Swiss grid x ukiyo-e flat color blocks)
 * - Brutalist Stencil & Technical Poster Systems (Vucifer / MadeGoodDesigns)
 * - Vocaloid JIZURA & Variation-Matrix Narrative Pipeline (`EGSECDA/vocaloid-style-mv-pipeline`)
 * - DEmotion Kinetic Typography AE Graph Editor Principles (asymmetric easing, semantic verbs, secondary counter-motion)
 * - IBM Carbon Motion Duality (`productive` vs `expressive` curves)
 * - Dan Ebberts / MotionIsland Classic AE Expressions (inertialBounce, delayByIndex, cameraDistanceFade, loopPingPong)
 * - Ash Thorp / Territory Studio FUI Micro-Telemetry Design & `inlife/awesome-ae` (`Nexrender`, `adb-mcp`, `drAEw`)
 */

export const SEMANTIC_MOTION_VERBS = Object.freeze({
  explosion: {
    label: '爆发 / Impact',
    scaleFrom: 0.72,
    scaleTo: 1.04,
    settleScale: 1.0,
    easing: 'asymmetric-steep-out',
    outInfluence: 88,
    inInfluence: 18,
    counterMotionRatio: -0.22,
    blurPx: 8,
  },
  drift: {
    label: '漂浮 / Atmospheric Drift',
    scaleFrom: 0.98,
    scaleTo: 1.02,
    settleScale: 1.0,
    easing: 'sine-in-out',
    outInfluence: 42,
    inInfluence: 58,
    counterMotionRatio: -0.35,
    blurPx: 0,
  },
  precise: {
    label: '精密 / Calculated Precision',
    scaleFrom: 0.94,
    scaleTo: 1.0,
    settleScale: 1.0,
    easing: 'cubic-snappy-settle',
    outInfluence: 78,
    inInfluence: 24,
    counterMotionRatio: -0.12,
    blurPx: 1.5,
  },
  heavy: {
    label: '厚重 / Weighty Inevitability',
    scaleFrom: 0.58,
    scaleTo: 1.0,
    settleScale: 1.0,
    easing: 'slow-ease-in-long-settle',
    outInfluence: 25,
    inInfluence: 85,
    counterMotionRatio: -0.15,
    blurPx: 3,
  },
  snap: {
    label: '锐利 / Crisp Instant Snap',
    scaleFrom: 0.85,
    scaleTo: 1.0,
    settleScale: 1.0,
    easing: 'hard-expo-out',
    outInfluence: 92,
    inInfluence: 10,
    counterMotionRatio: -0.28,
    blurPx: 4,
  },
})

export const IBM_MOTION_DUALITY = Object.freeze({
  productive: {
    standard: [0.2, 0.0, 0.38, 0.9],
    entrance: [0.0, 0.0, 0.38, 0.9],
    exit: [0.2, 0.0, 1.0, 0.9],
    rule: '高效响应、无弹跳、不抢注意力，用于数据面板与微交互。',
  },
  expressive: {
    standard: [0.4, 0.14, 0.3, 1.0],
    entrance: [0.0, 0.0, 0.3, 1.0],
    exit: [0.4, 0.14, 1.0, 1.0],
    rule: '高张力节奏停顿，仅保留给核心转场、主标题出场与情绪转折点。',
  },
})

export const DISTILLED_GRAPHIC_SYSTEMS = Object.freeze([
  {
    id: 'swiss-brutalist-grid',
    name: '瑞士国际网格 × 粗野主义建筑排版',
    source: 'Swiss Kinetic Typography / Forma Studio',
    rules: [
      '负空间（Negative Space）作为主动建筑材料，而非空白背景',
      '文字块视作混凝土体块（Concrete Slabs），严格对齐 12 列/4 分区发丝线网格',
      '同一时刻最多 1–2 个主体运动，段落间保留 120–240ms 静止呼吸帧',
    ],
    defaultPalette: ['#F4F2ED', '#E5E1D8', '#D92B2B', '#111317'],
  },
  {
    id: 'japanese-modernist-tanaka',
    name: '田中一光 / 龟仓雄策日式现代海报构成',
    source: 'Ikko Tanaka (Nihon Buyo) / Yusaku Kamekura',
    rules: [
      '用欧洲瑞士网格承载浮世绘平涂色块与几何抽象人物/器物，拒绝堆砌廉价樱花/富士山符号',
      '极度克制的 3–4 色平涂撞色 + 局部毛笔/书法笔触作为唯一情感破局点',
    ],
    defaultPalette: ['#F5EFE6', '#1A1A1A', '#D9381E', '#2B5B84'],
  },
  {
    id: 'brutalist-stencil-poster',
    name: '粗野主义高反差模板海报 × 显性脚手架',
    source: 'Vucifer / MadeGoodDesigns Brutalist Poster Rules',
    rules: [
      '暴露结构网格：保留发丝分割线、N°01 编号区块与等宽微字技术参数（日期/坐标/代码）',
      '字号极端对比（超粗窄体标题撑满画幅 + 极小等宽技术注脚），禁用柔和投影与渐变',
      '图像采用双色调（Duotone）/ 半调网点（Halftone）/ 复印机噪点处理',
    ],
    defaultPalette: ['#FFFFFF', '#0D0D0D', '#B8FF00', '#1A1A1A'],
  },
  {
    id: 'vocaloid-jizura-narrative',
    name: '术力口 JIZURA 字面动力学 × 变化矩阵防撞车',
    source: 'EGSECDA/vocaloid-style-mv-pipeline',
    rules: [
      '从歌词与音乐停顿提炼 1 个视觉母题（Thesis）与 6–10 个副歌/骤停高光时刻',
      'Variation Matrix 校验：新作与过往模板在世界观/色板/图形/字体/转场/结局等维度重合不得超过 3 项',
      '区分夜色霓虹与日光高明度调色，禁止把暗色默认模板硬套给明快曲风',
    ],
    defaultPalette: ['#090C14', '#161E2E', '#00E5FF', '#F8FAFC'],
  },
  {
    id: 'ae-kinetic-asymmetric',
    name: 'AE 语义动能文字与非对称速度曲线',
    source: 'DEmotion Kinetic Typography + AE Graph Editor',
    rules: [
      '禁止对称机械线性缓动：采用陡峭入场（Out 78–92%）+ 绵长落位（In 15–25%）',
      '主文字运动时，次级背景图形按 counterMotionRatio 反向缩放或位移（Secondary Counter-Motion）',
      '按词义匹配动词：爆发用 scale 0.72->1.04，厚重用 0.58->1.0 慢入',
    ],
    defaultPalette: ['#0B0D12', '#171B24', '#38BDF8', '#F8FAFC'],
  },
  {
    id: 'fui-tactile-telemetry',
    name: 'FUI 电影级微距遥测与质感胶片颗粒',
    source: 'Ash Thorp / Territory Studio FUI Workflow',
    rules: [
      '用真实功能性游标刻度、准星坐标与微弱胶片颗粒替代空洞发光圆圈',
      '主视觉焦点与角标遥测形成 70/30 视觉重量对比，禁止等权重平铺',
    ],
    defaultPalette: ['#0A0E14', '#131A24', '#F59E0B', '#E2E8F0'],
  },
])

/**
 * Deterministic JS ports of Dan Ebberts / MotionIsland After Effects Expressions.
 */
export const AE_EXPRESSION_MATH = Object.freeze({
  inertialBounce(tAfterKeySec, velocity = 1, amp = 0.08, freq = 2.6, decay = 5.0) {
    const t = Number(tAfterKeySec) || 0
    if (t <= 0) return 0
    return (velocity * amp * Math.sin(freq * t * 2 * Math.PI)) / Math.exp(decay * t)
  },
  delayByIndex(tSec, index, delaySec = 0.06) {
    return Math.max(0, (Number(tSec) || 0) - Math.max(0, Number(index) || 0) * (Number(delaySec) || 0.06))
  },
  cameraDistanceFade(distance, nearDist = 180, farDist = 1200) {
    const d = Number(distance) || 0
    if (d <= nearDist) return 1
    if (d >= farDist) return 0
    return Number((1 - (d - nearDist) / Math.max(1, farDist - nearDist)).toFixed(4))
  },
  loopPingPong(tSec, cycleDurSec = 1.0) {
    const dur = Math.max(0.01, Number(cycleDurSec) || 1.0)
    const phase = ((Number(tSec) || 0) % (dur * 2) + dur * 2) % (dur * 2)
    return phase <= dur ? phase / dur : 2 - phase / dur
  },
  wiggleDeterministic(tSec, freq = 2.0, amp = 12, seed = 7) {
    const x = (Number(tSec) || 0) * freq + seed * 1.37
    return (Math.sin(x * Math.PI * 2) * 0.6 + Math.sin(x * 3.71 + seed) * 0.4) * amp
  },
})

/**
 * Checks Vocaloid-pipeline-inspired Variation Matrix overlap across 6 creative axes
 * so new productions never silently collapse into recycled templates.
 */
export function checkVariationMatrixOverlap(planA = {}, planB = {}, maxAllowedOverlap = 3) {
  const axes = ['world', 'palette', 'shape', 'typography', 'transition', 'ending']
  const matchedAxes = []
  for (const axis of axes) {
    const a = String(planA?.[axis] || '').trim().toLowerCase()
    const b = String(planB?.[axis] || '').trim().toLowerCase()
    if (a && b && a === b) matchedAxes.push(axis)
  }
  return {
    ok: matchedAxes.length <= maxAllowedOverlap,
    overlapCount: matchedAxes.length,
    maxAllowedOverlap,
    matchedAxes,
    verdict: matchedAxes.length <= maxAllowedOverlap ? 'pass' : 'fail-template-collapse',
  }
}

/**
 * Selects the best-fit semantic motion verb and secondary counter-motion transform
 * for a headline/shot description at normalized time `p` in [0, 1].
 */
export function resolveDistilledTypeMotion(text = '', p = 0) {
  const s = String(text || '').toLowerCase()
  let verbKey = 'precise'
  if (/炸|爆|冲|燃|破|impact|burst|boom|crash/.test(s)) verbKey = 'explosion'
  else if (/漂|浮|风|云|梦|海|drift|float|calm|ambient/.test(s)) verbKey = 'drift'
  else if (/重|降|史诗|深|巨|heavy|weight|monolith|epic/.test(s)) verbKey = 'heavy'
  else if (/快|切|闪|瞬|锋|snap|flash|cut|sharp|cyber/.test(s)) verbKey = 'snap'

  const verb = SEMANTIC_MOTION_VERBS[verbKey]
  const t = Math.max(0, Math.min(1, Number(p) || 0))
  const easeOut = 1 - Math.pow(1 - t, 3)
  const scale = verb.scaleFrom + (verb.scaleTo - verb.scaleFrom) * easeOut
  const counterOffsetPx = Number(((1 - easeOut) * 48 * verb.counterMotionRatio).toFixed(2))
  return {
    verbKey,
    ...verb,
    progress: t,
    primaryScale: Number(scale.toFixed(4)),
    secondaryCounterOffsetPx: counterOffsetPx,
  }
}
