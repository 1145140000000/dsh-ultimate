/**
 * atomstudy · 风格卡 schema / 校验 / 转技能 markdown（params.js）
 *
 * 职责：把分析内核算出的原始度量装成「风格卡」，校验风格卡结构，再把风格卡
 * 渲染成一份可以直接当技能正文用的 markdown。
 *
 * 红线（来自模块契约）：
 *   - 算不出来的维度一律填 null，并在 card.todo 里登记「需要人看 / 需要视觉模型」；
 *     禁止为了「看起来完整」而编造数值；
 *   - confidence = 实测维度数 / 总维度数，由本模块自己算，不猜。
 *
 * 风格卡结构见 docs/10-模块契约.md 的 S1 小节。
 *
 * @module dsh-atomstudy/params
 */

/** 风格卡 schema 版本。结构一旦改字段就加一，校验按此值分支。 */
export const STYLE_CARD_SCHEMA = 1

/**
 * 风格卡的全部维度。
 * path 是取值路径，dim 用于归组与 todo 文案，need 决定「补数据要找谁」。
 */
const DIMENSIONS = [
  { path: ['pace', 'cutsPerMin'], dim: 'pace', label: '每分钟切点', need: 'metrics' },
  { path: ['pace', 'avgShotSec'], dim: 'pace', label: '平均镜头时长', need: 'metrics' },
  { path: ['pace', 'minShotSec'], dim: 'pace', label: '最短镜头时长', need: 'metrics' },
  { path: ['pace', 'cutCount'], dim: 'pace', label: '切点总数', need: 'metrics' },
  { path: ['motion', 'motionMean'], dim: 'motion', label: '平均运动量', need: 'metrics' },
  { path: ['motion', 'motionP95'], dim: 'motion', label: '运动量 P95', need: 'metrics' },
  { path: ['motion', 'peakSecs'], dim: 'motion', label: '运动峰值时刻', need: 'metrics' },
  { path: ['motion', 'ramp'], dim: 'motion', label: '运动趋势', need: 'metrics' },
  { path: ['color', 'lumaMean'], dim: 'color', label: '平均亮度', need: 'metrics' },
  { path: ['color', 'lumaStd'], dim: 'color', label: '亮度标准差', need: 'metrics' },
  { path: ['color', 'palette'], dim: 'color', label: '主色板', need: 'metrics' },
  { path: ['color', 'saturation'], dim: 'color', label: '平均饱和度', need: 'metrics' },
  { path: ['color', 'contrast'], dim: 'color', label: '对比度', need: 'metrics' },
  { path: ['camera', 'zoomRate'], dim: 'camera', label: '推拉速率', need: 'vision' },
  { path: ['camera', 'panSpeed'], dim: 'camera', label: '摇移速度', need: 'vision' },
  { path: ['camera', 'shake'], dim: 'camera', label: '手持抖动', need: 'vision' },
  { path: ['typography', 'textDensity'], dim: 'typography', label: '文字密度', need: 'vision' },
  { path: ['typography', 'styles'], dim: 'typography', label: '字体风格', need: 'vision' },
  { path: ['postfx', 'bloom'], dim: 'postfx', label: '辉光', need: 'vision' },
  { path: ['postfx', 'grain'], dim: 'postfx', label: '颗粒', need: 'vision' },
  { path: ['postfx', 'dof'], dim: 'postfx', label: '景深', need: 'vision' },
  { path: ['postfx', 'chroma'], dim: 'postfx', label: '色差', need: 'vision' },
  { path: ['transitions'], dim: 'transitions', label: '转场清单', need: 'metrics' },
]

/** 转场类型枚举（detectCuts 只产出 cut；dissolve/whip 需视觉模型补）。 */
const TRANSITION_TYPES = ['cut', 'dissolve', 'whip', 'unknown']

/** ramp 枚举。 */
const RAMP_TYPES = ['accelerating', 'decelerating', 'flat']

/** 四舍五入到 n 位；非有限值返回 null。 */
function round(v, n = 2) {
  const x = Number(v)
  if (!Number.isFinite(x)) return null
  return Number(x.toFixed(n))
}

/** 有限数判定。 */
function isNum(v) {
  return typeof v === 'number' && Number.isFinite(v)
}

/** 按路径取值。 */
function getPath(obj, keys) {
  let cur = obj
  for (const k of keys) {
    if (cur === null || typeof cur !== 'object') return undefined
    cur = cur[k]
  }
  return cur
}

/** 维度是否算「实测到了」：null/undefined 算未测；数组看是否非空。 */
function isMeasured(value) {
  if (value === null || value === undefined) return false
  if (Array.isArray(value)) return value.length > 0
  if (typeof value === 'number') return Number.isFinite(value)
  if (typeof value === 'string') return value.length > 0
  return true
}

/** 一组数的均值（空数组返回 null）。 */
function mean(list) {
  const arr = list.filter(isNum)
  if (!arr.length) return null
  return arr.reduce((a, b) => a + b, 0) / arr.length
}

/** 分位数（线性插值），空数组返回 null。 */
function percentile(list, p) {
  const arr = list.filter(isNum).slice().sort((a, b) => a - b)
  if (!arr.length) return null
  const idx = (arr.length - 1) * p
  const lo = Math.floor(idx)
  const hi = Math.ceil(idx)
  if (lo === hi) return arr[lo]
  return arr[lo] + (arr[hi] - arr[lo]) * (idx - lo)
}

/**
 * 由运动序列判断整体趋势：后半段均值相对前半段的涨落。
 * 阈值取 ±15%，落在中间算 flat。
 */
function judgeRamp(series) {
  const vals = (Array.isArray(series) ? series : []).map((s) => s && s.motion).filter(isNum)
  if (vals.length < 6) return null
  const half = Math.floor(vals.length / 2)
  const a = mean(vals.slice(0, half))
  const b = mean(vals.slice(half))
  if (!isNum(a) || !isNum(b) || a <= 0) return null
  if (b > a * 1.15) return 'accelerating'
  if (b < a * 0.85) return 'decelerating'
  return 'flat'
}

/** 运动量最大的前 n 个时刻（秒）。 */
function peakSeconds(series, n = 3) {
  const rows = (Array.isArray(series) ? series : [])
    .filter((s) => s && isNum(s.motion) && isNum(s.sec))
    .slice()
    .sort((a, b) => b.motion - a.motion)
  return rows.slice(0, n).map((s) => round(s.sec, 2))
}

/**
 * 组装风格卡。
 *
 * raw 形状（由 analyze.js 提供，缺字段即视为未测）：
 *   { video, cuts, shots, motion: { series, stats }, color, sampling }
 *
 * @param {object} raw
 * @returns {object} 风格卡（含 todo）
 */
export function buildStyleCard(raw = {}) {
  const video = raw.video && typeof raw.video === 'object' ? raw.video : {}
  const cuts = Array.isArray(raw.cuts) ? raw.cuts : []
  const shots = Array.isArray(raw.shots) ? raw.shots : []
  const motion = raw.motion && typeof raw.motion === 'object' ? raw.motion : {}
  const series = Array.isArray(motion.series) ? motion.series : []
  const stats = motion.stats && typeof motion.stats === 'object' ? motion.stats : {}
  const color = raw.color && typeof raw.color === 'object' ? raw.color : {}

  const durationSec = isNum(video.durationSec) ? video.durationSec : null
  const shotDurs = shots.map((s) => (s && isNum(s.durSec) ? s.durSec : null)).filter(isNum)

  // —— 节奏 ——
  const cutCount = cuts.length
  const pace = {
    cutsPerMin: durationSec && durationSec > 0 ? round(cutCount / (durationSec / 60), 2) : null,
    avgShotSec: shotDurs.length ? round(mean(shotDurs), 2) : null,
    minShotSec: shotDurs.length ? round(Math.min(...shotDurs), 2) : null,
    cutCount: cutCount > 0 ? cutCount : null,
  }

  // —— 运动 ——
  const motionMean = isNum(stats.motionMean) ? round(stats.motionMean, 3) : null
  const motionP95 = isNum(stats.motionP95) ? round(stats.motionP95, 3) : round(percentile(series.map((s) => s && s.motion), 0.95), 3)
  const peakSecs = peakSeconds(series, 3)
  const motionOut = {
    motionMean,
    motionP95,
    peakSecs,
    ramp: judgeRamp(series),
  }

  // —— 色彩 ——
  const palette = Array.isArray(color.palette) ? color.palette.filter((c) => typeof c === 'string' && c) : []
  const colorOut = {
    lumaMean: isNum(stats.lumaMean) ? round(stats.lumaMean, 2) : isNum(color.lumaMean) ? round(color.lumaMean, 2) : null,
    lumaStd: isNum(stats.lumaStd) ? round(stats.lumaStd, 2) : isNum(color.lumaStd) ? round(color.lumaStd, 2) : null,
    palette,
    saturation: isNum(color.saturation) ? round(color.saturation, 2) : null,
    contrast: isNum(color.contrast) ? round(color.contrast, 2) : null,
  }

  // —— 镜头运动 / 字体 / 后处理：本机（纯 ffmpeg 数值面）测不出来，如实留空 ——
  const camera = { zoomRate: null, panSpeed: null, shake: null }
  const typography = { textDensity: null, styles: [] }
  const postfx = { bloom: null, grain: null, dof: null, chroma: null }

  // —— 转场：只认切点检测出的硬切，别的类型等视觉模型补 ——
  const transitions = cuts
    .filter((c) => c && isNum(c.sec))
    .map((c) => ({ atSec: round(c.sec, 2), type: 'cut', estSec: 0 }))

  const card = {
    schemaVersion: STYLE_CARD_SCHEMA,
    source: {
      path: typeof video.path === 'string' ? video.path : '',
      durationSec: durationSec === null ? 0 : round(durationSec, 3),
      fps: isNum(video.fps) ? round(video.fps, 3) : 0,
      resolution: isNum(video.width) && isNum(video.height) ? `${video.width}x${video.height}` : '',
    },
    pace,
    motion: motionOut,
    color: colorOut,
    camera,
    transitions,
    typography,
    postfx,
    confidence: 0,
    evidence: [],
    todo: [],
  }

  // —— 一致性收口：登记实测维度、未测维度、confidence ——
  const evidence = []
  const todo = []
  let measured = 0
  for (const d of DIMENSIONS) {
    const value = getPath(card, d.path)
    if (isMeasured(value)) {
      measured += 1
      evidence.push({
        claim: `${d.dim}.${d.path[d.path.length - 1]} = ${Array.isArray(value) ? value.length + ' 项' : value}`,
        from: d.dim === 'transitions' ? 'scene' : d.dim === 'motion' ? 'diff' : d.dim === 'color' ? 'signalstats' : 'ffprobe',
        value: Array.isArray(value) ? value.length : value,
      })
    } else {
      const hint = d.need === 'vision' ? '需视觉模型看片补参数' : '需补充采集'
      todo.push(`${d.dim}.${d.path[d.path.length - 1]} 未测（${d.label}，${hint}）`)
      evidence.push({ claim: `${d.dim}.${d.path[d.path.length - 1]} 本机未测`, from: 'none', value: null })
    }
  }

  card.evidence = evidence
  card.todo = todo
  card.confidence = round(measured / DIMENSIONS.length, 4) ?? 0
  return card
}

/**
 * 校验风格卡结构。
 * @param {object} card
 * @returns {{ok:boolean, errors:string[]}}
 */
export function validateCard(card) {
  const errors = []
  const push = (msg) => errors.push(msg)

  if (!card || typeof card !== 'object' || Array.isArray(card)) {
    return { ok: false, errors: ['card 不是对象'] }
  }
  if (card.schemaVersion !== STYLE_CARD_SCHEMA) push(`schemaVersion 必须是 ${STYLE_CARD_SCHEMA}`)

  const src = card.source
  if (!src || typeof src !== 'object') push('source 必须是对象')
  else {
    if (typeof src.path !== 'string') push('source.path 必须是字符串')
    if (!isNum(src.durationSec)) push('source.durationSec 必须是数字')
    if (!isNum(src.fps)) push('source.fps 必须是数字')
    if (typeof src.resolution !== 'string') push('source.resolution 必须是字符串')
  }

  const numOrNull = (obj, key, label) => {
    if (!obj || typeof obj !== 'object') return
    const v = obj[key]
    if (v === null) return
    if (!isNum(v)) push(`${label}.${key} 必须是数字或 null`)
  }

  for (const key of ['cutsPerMin', 'avgShotSec', 'minShotSec', 'cutCount']) numOrNull(card.pace, key, 'pace')
  for (const key of ['motionMean', 'motionP95']) numOrNull(card.motion, key, 'motion')
  for (const key of ['lumaMean', 'lumaStd', 'saturation', 'contrast']) numOrNull(card.color, key, 'color')
  for (const key of ['zoomRate', 'panSpeed', 'shake']) numOrNull(card.camera, key, 'camera')
  for (const key of ['textDensity']) numOrNull(card.typography, key, 'typography')
  for (const key of ['bloom', 'grain', 'dof', 'chroma']) numOrNull(card.postfx, key, 'postfx')

  if (!card.pace || typeof card.pace !== 'object') push('pace 必须是对象')
  if (!card.motion || typeof card.motion !== 'object') push('motion 必须是对象')
  if (!card.color || typeof card.color !== 'object') push('color 必须是对象')
  if (!card.camera || typeof card.camera !== 'object') push('camera 必须是对象')
  if (!card.typography || typeof card.typography !== 'object') push('typography 必须是对象')
  if (!card.postfx || typeof card.postfx !== 'object') push('postfx 必须是对象')

  if (card.motion && card.motion.ramp !== null && !RAMP_TYPES.includes(card.motion.ramp)) {
    push(`motion.ramp 必须是 ${RAMP_TYPES.join('|')} 或 null`)
  }
  if (card.motion && !Array.isArray(card.motion.peakSecs)) push('motion.peakSecs 必须是数组')
  if (card.color && !Array.isArray(card.color.palette)) push('color.palette 必须是数组')
  if (card.typography && !Array.isArray(card.typography.styles)) push('typography.styles 必须是数组')

  if (!Array.isArray(card.transitions)) push('transitions 必须是数组')
  else {
    card.transitions.forEach((t, i) => {
      if (!t || typeof t !== 'object') return push(`transitions[${i}] 必须是对象`)
      if (!isNum(t.atSec)) push(`transitions[${i}].atSec 必须是数字`)
      if (!TRANSITION_TYPES.includes(t.type)) push(`transitions[${i}].type 必须是 ${TRANSITION_TYPES.join('|')}`)
      if (!isNum(t.estSec)) push(`transitions[${i}].estSec 必须是数字`)
    })
  }

  if (!isNum(card.confidence) || card.confidence < 0 || card.confidence > 1) push('confidence 必须是 0..1 的数字')

  if (!Array.isArray(card.evidence)) push('evidence 必须是数组')
  else {
    card.evidence.forEach((e, i) => {
      if (!e || typeof e !== 'object') return push(`evidence[${i}] 必须是对象`)
      if (typeof e.claim !== 'string' || !e.claim) push(`evidence[${i}].claim 必须是非空字符串`)
      if (typeof e.from !== 'string' || !e.from) push(`evidence[${i}].from 必须是非空字符串`)
    })
  }

  if (!Array.isArray(card.todo)) push('todo 必须是数组')

  return { ok: errors.length === 0, errors }
}

/** 数值展示：null 一律显示「本机未测」，不带单位歧义。 */
function show(v, unit = '', digits = 2) {
  if (!isNum(v)) return '本机未测'
  return `${round(v, digits)}${unit}`
}

/**
 * 把风格卡渲染成技能 markdown（七节：适用场景 / 节奏 / 运动 / 色彩 / 转场 / 后处理 / 禁忌）。
 *
 * @param {object} card 风格卡
 * @param {{title?:string, styleId?:string}} [opts]
 * @returns {string}
 */
export function cardToSkillMarkdown(card, opts = {}) {
  const c = card && typeof card === 'object' ? card : {}
  const src = c.source || {}
  const pace = c.pace || {}
  const motion = c.motion || {}
  const color = c.color || {}
  const camera = c.camera || {}
  const typography = c.typography || {}
  const postfx = c.postfx || {}
  const transitions = Array.isArray(c.transitions) ? c.transitions : []
  const todo = Array.isArray(c.todo) ? c.todo : []

  const title = opts.title || '视频风格卡'
  const styleId = opts.styleId || 'style-card'
  const res = typeof src.resolution === 'string' && src.resolution ? src.resolution : '未知分辨率'

  // 由实测值推导出的判断句，避免整篇都是「本机未测」。
  const avgShot = pace.avgShotSec
  const paceHint = !isNum(avgShot)
    ? '节奏未测，建议先用 detectCuts 重跑一遍再做判断。'
    : avgShot < 1
      ? '平均镜头不足 1 秒，属于「快切」节奏：靠高频切换制造信息压强，单个动作不需要做完。'
      : avgShot < 2.5
        ? '平均镜头 1–2.5 秒，属于「中速剪辑」：每个镜头讲一个完整小动作，切点在动作收尾处。'
        : '平均镜头超过 2.5 秒，属于「长镜头叙事」：靠镜头内部运动（推拉摇移）维持注意力，切点极少。'

  const mv = motion.motionMean
  const motionHint = !isNum(mv)
    ? '运动量未测。'
    : mv < 2
      ? '整体运动量很低，画面接近静帧：动效主要靠元素显隐与淡入淡出。'
      : mv < 8
        ? '整体运动量中等：以缓动位移、缩放为主，没有大范围位移。'
        : '整体运动量偏高：存在大位移或高频变化，注意给出足够长的持留帧避免观感糊。'

  const luma = color.lumaMean
  const lumaHint = !isNum(luma)
    ? '亮度未测。'
    : luma < 60
      ? '整体偏暗（低调），适合深色底 + 高光点缀，文字必须走亮色。'
      : luma < 150
        ? '整体为中间调，明暗都有空间，可承载对比型构图。'
        : '整体偏亮（高调），深色文字更安全，注意高光不要过曝。'

  const sat = color.saturation
  const satHint = !isNum(sat)
    ? '饱和度未测。'
    : sat < 40
      ? '低饱和：接近黑白/纸质质感，强调线条与排版而不是颜色。'
      : sat < 110
        ? '中等饱和：颜色参与叙事但不喧宾夺主。'
        : '高饱和：颜色本身就是信息，注意同屏色相不超过 3 个。'

  const rampHint =
    motion.ramp === 'accelerating'
      ? '运动趋势为「加速」：后半段比前半段更激烈，适合做情绪爬升。'
      : motion.ramp === 'decelerating'
        ? '运动趋势为「减速」：后半段收敛，适合做收尾落定。'
        : motion.ramp === 'flat'
          ? '运动趋势为「平稳」：全程强度一致，靠节奏变化而不是强度变化制造起伏。'
          : '运动趋势未测。'

  const cutList = transitions.length
    ? transitions.map((t) => `  - ${show(t.atSec, 's')} · ${t.type}（过渡 ${show(t.estSec, 's')}）`).join('\n')
    : '  - 未检出切点（单镜头或阈值过高）'

  const peakLine = Array.isArray(motion.peakSecs) && motion.peakSecs.length
    ? motion.peakSecs.map((s) => show(s, 's')).join(' / ')
    : '本机未测'

  const paletteLine = Array.isArray(color.palette) && color.palette.length
    ? color.palette.map((h) => `\`${h}\``).join(' ')
    : '本机未测（需视觉模型或人工取色）'

  const forbid = []
  if (isNum(avgShot) && avgShot < 1) forbid.push('忌在快切段落里放长句字幕——单镜头停留不足 1 秒，读不完。')
  if (isNum(mv) && mv > 8) forbid.push('忌高运动量段落叠加高频闪烁/频闪，容易触发观感疲劳与可访问性问题。')
  if (isNum(luma) && luma < 60) forbid.push('忌深色底上用中等灰度文字，对比不足。')
  if (isNum(sat) && sat > 110) forbid.push('忌同屏堆超过 3 个高饱和色相。')
  if (!transitions.length) forbid.push('忌把「未检出切点」当成「单镜头」——先用更低的 cutThreshold 复核。')
  forbid.push('忌把本卡里 null 的维度当成 0：null 表示本机没测出来，不是「没有」。')
  forbid.push('忌直接照搬参考片的配色与排版：学结构与参数，不抄画面内容。')
  if (todo.length) forbid.push('忌在 todo 未清空的情况下宣称「风格已完整掌握」。')

  const md = [
    `# ${title}`,
    '',
    `- 技能 id：\`${styleId}\``,
    `- 素材：\`${src.path || '未记录'}\``,
    `- 规格：${res} · ${show(src.fps, 'fps', 2)} · ${show(src.durationSec, 's', 2)}`,
    `- schema：v${c.schemaVersion || STYLE_CARD_SCHEMA} · 置信度：${show(c.confidence, '', 3)}（实测维度数 / 总维度数）`,
    '',
    '## 适用场景',
    '',
    `本卡从一段 ${show(src.durationSec, ' 秒时长', 1)}、${res}、${show(src.fps, 'fps', 0)} 的参考片中提炼，用于复现「同类节奏 + 同类运动强度 + 同类色彩基调」的视频。`,
    `当你要做的是${isNum(avgShot) && avgShot < 1.5 ? '高密度信息流、快剪宣传片、卡点短片' : isNum(avgShot) && avgShot > 3 ? '叙事型概念片、长镜头氛围片、讲解视频' : '中小节奏的概念片、产品说明、动效演示'}时，直接对齐本卡的节奏与色板即可，不必从零试参数。`,
    `本卡只描述「手法与参数」，不包含参考片的具体画面内容；搬运构图与文案属于越界使用。`,
    '',
    '## 节奏',
    '',
    `- 切点总数：${show(pace.cutCount, ' 个', 0)}`,
    `- 每分钟切点（cutsPerMin）：${show(pace.cutsPerMin, ' 次/分钟')}`,
    `- 平均镜头时长：${show(pace.avgShotSec, ' s')}`,
    `- 最短镜头时长：${show(pace.minShotSec, ' s')}`,
    '',
    paceHint,
    '落地做法：先按平均镜头时长排出分镜时间轴，再让每个镜头内部的动效在镜头结束前 2–3 帧收住，切点才不会「切在动作中间」。',
    '',
    '## 运动',
    '',
    `- 平均运动量（motionMean，抽样帧亮度差的 0–255 标度）：${show(motion.motionMean, '', 3)}`,
    `- 运动量 P95：${show(motion.motionP95, '', 3)}`,
    `- 峰值时刻：${peakLine}`,
    `- 整体趋势：${motion.ramp || '本机未测'}`,
    '',
    motionHint,
    rampHint,
    `镜头级参数（推拉速率 / 摇移速度 / 手持抖动）：推拉 ${show(camera.zoomRate)}，摇移 ${show(camera.panSpeed)}，抖动 ${show(camera.shake)}——这几项纯数值面测不出来，需视觉模型逐帧比对主体包围盒。`,
    '',
    '## 色彩',
    '',
    `- 平均亮度（lumaMean）：${show(color.lumaMean)}`,
    `- 亮度标准差（lumaStd）：${show(color.lumaStd)}`,
    `- 平均饱和度：${show(color.saturation)}`,
    `- 对比度（亮度标准差口径）：${show(color.contrast)}`,
    `- 主色板：${paletteLine}`,
    '',
    lumaHint,
    satHint,
    '落地做法：背景走低频低饱和、信息元素走高频高对比；文字与背景的亮度差至少留 40（0–255 标度）才稳。',
    '',
    '## 转场',
    '',
    cutList,
    '',
    `转场策略：切点间隔稳定在 ${show(pace.avgShotSec, ' 秒')} 左右；同一段落内用硬切，跨段落才考虑叠化或划像。`,
    '不得在切点处同时改节奏与改色温——观众会读成「换了个片子」。',
    '',
    '## 后处理',
    '',
    `- 辉光（bloom）：${show(postfx.bloom)}`,
    `- 颗粒（grain）：${show(postfx.grain)}`,
    `- 景深（dof）：${show(postfx.dof)}`,
    `- 色差（chroma）：${show(postfx.chroma)}`,
    `- 文字密度：${show(typography.textDensity)}；字体风格：${Array.isArray(typography.styles) && typography.styles.length ? typography.styles.join(' / ') : '本机未测'}`,
    '',
    '以上四项均为 null，表示纯 ffmpeg 数值面无法判断「有没有做后处理」；补数据的路径是视觉模型看片或人工逐帧比对，补完再把实测值写回本卡。',
    '判据建议（来自本项目既有验收口径）：辉光开关帧差 ≥ 1.5/255 才算「看得出来」，低于这个值视同未做。',
    '',
    '## 禁忌',
    '',
    ...forbid.map((f) => `- ${f}`),
    '',
    '## 待办（补齐后本卡才算完整）',
    '',
    todo.length ? todo.map((t) => `- ${t}`).join('\n') : '- 无（全部维度已实测）',
    '',
    '---',
    '',
    `本卡由 \`atomstudy\` 的 \`buildStyleCard\` 生成；数值口径与证据见风格卡 \`evidence\` 字段。`,
    '',
  ].join('\n')

  return md
}
