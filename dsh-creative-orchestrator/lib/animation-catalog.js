/**
 * Third-party Reference Notice
 * - Referenced mechanisms: Taxonomy-based motion catalog indexing, duration/easing filtering
 *   and sorting, reduced-motion fallback metadata, and directed-graph validation for tool
 *   ecosystem flow visualization.
 * - Implementation: Strictly self-authored clean-room ESM for DSH-Ultimate (no external code,
 *   assets, trademarks, network calls, or external process execution).
 * - Date: 2026-12-29
 */

export const ANIMATION_CATEGORIES = Object.freeze([
  '入场',
  '退场',
  '强调',
  '转场',
  '文字',
  '镜头',
  'UI',
])

export const FLOW_NODE_GROUPS = Object.freeze(['系统', '功能', '细节'])
export const FLOW_NODE_STATES = Object.freeze(['enabled', 'on-demand', 'disabled', 'ready'])

const CATEGORY_SET = new Set(ANIMATION_CATEGORIES)
const GROUP_SET = new Set(FLOW_NODE_GROUPS)
const STATE_SET = new Set(FLOW_NODE_STATES)
const KEBAB_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

export function sanitizeCatalogParam(raw, maxLen = 120) {
  return String(raw ?? '')
    .replace(/[\0\r\n<>`]/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/url\s*\(/gi, '')
    .replace(/[;{}]/g, '')
    .trim()
    .slice(0, maxLen)
}

function mkEntry(id, nameZh, category, minSec, maxSec, easing, paramsSchema, useWhen, avoidWhen, reducedMotion) {
  return Object.freeze({
    id,
    nameZh,
    category,
    durationRangeSec: Object.freeze([minSec, maxSec]),
    easing,
    paramsSchema: Object.freeze({ ...paramsSchema }),
    useWhen: Object.freeze([...useWhen]),
    avoidWhen: Object.freeze([...avoidWhen]),
    reducedMotion,
  })
}

export const ANIMATION_CATALOG = Object.freeze([
  // 11 core patterns aligned with v3.0.83
  mkEntry('rapid-flash-cut', '连闪快切', '转场', 0.12, 0.35, 'steps(2,end)', { frames: 'number', brightnessPeak: 'number' }, ['高能开场', '节拍卡点'], ['舒缓叙事', '光敏提示缺失'], '改为 180ms 交叉淡入淡出'),
  mkEntry('keyword-morph', '关键词形变', '文字', 0.35, 0.85, 'cubic-bezier(0.22,1,0.36,1)', { fromText: 'string', toText: 'string' }, ['概念演进', '标题聚焦'], ['长段落正文'], '直接切换文本并淡入'),
  mkEntry('whitespace-collage', '留白拼贴', '入场', 0.5, 1.2, 'ease-out', { marginPct: 'number', staggerMs: 'number' }, ['品牌故事', '多图陈列'], ['密集仪表盘'], '静态等距排布直接显现'),
  mkEntry('settle-stack', '落位堆叠', '入场', 0.35, 0.9, 'cubic-bezier(0.16,1,0.3,1)', { offsetPx: 'number', staggerMs: 'number' }, ['卡片列表', '要点递进'], ['高频闪烁段落'], '保持原位仅淡入'),
  mkEntry('poster-grid', '海报网格', 'UI', 0.4, 1.0, 'ease-out', { columns: 'number', gapPx: 'number' }, ['作品集', '模板总览'], ['单主体特写'], '无缩放仅 150ms 渐显'),
  mkEntry('viewport-slide-in', '视窗滑入', '入场', 0.28, 0.75, 'cubic-bezier(0.2,0.8,0.2,1)', { axis: 'string', distancePx: 'number' }, ['分栏内容', '面板出现'], ['全屏闪烁转场'], '取消位移改用透明度过渡'),
  mkEntry('giant-text-mask', '巨字遮罩', '文字', 0.55, 1.4, 'cubic-bezier(0.65,0,0.35,1)', { scale: 'number', maskDir: 'string' }, ['章节封面', '视觉钩子'], ['小字号字幕'], '静态巨字淡入'),
  mkEntry('single-accent-pop', '单高饱和', '强调', 0.2, 0.55, 'cubic-bezier(0.34,1.56,0.64,1)', { accentHex: 'string', holdSec: 'number' }, ['关键指标', '行动按钮'], ['多色同屏乱跳'], '取消弹性缩放保留色标高亮'),
  mkEntry('word-by-word-stream', '逐字流式', '文字', 0.6, 2.4, 'linear', { wordGapMs: 'number', emphasize: 'boolean' }, ['旁白字幕', '演练预览'], ['极短徽标'], '整句一次性淡入'),
  mkEntry('blur-reveal', '模糊揭示', '入场', 0.35, 0.95, 'ease-out', { radiusPx: 'number', opacityFrom: 'number' }, ['转场聚焦', '主视觉亮相'], ['低端设备重负载'], '跳过 blur 仅做 opacity'),
  mkEntry('spring-character', '弹簧性格', 'UI', 0.25, 0.85, 'spring(crisp)', { preset: 'string', damping: 'number' }, ['开关反馈', '微交互状态'], ['严肃报告静帧'], '改为 120ms 线性微调'),

  // 13 additional signature animations
  mkEntry('stroke-growth', '描边生长', '强调', 0.5, 1.6, 'ease-in-out', { strokeWidth: 'number', lengthPct: 'number' }, ['流程图', '图标勾勒'], ['位图照片'], '完整描边直接淡入'),
  mkEntry('mask-wipe', '遮罩擦除', '转场', 0.35, 0.9, 'cubic-bezier(0.4,0,0.2,1)', { angleDeg: 'number', featherPx: 'number' }, ['前后对比', '画面切换'], ['同屏多遮罩'], '改为 200ms 交叉淡化'),
  mkEntry('glitch-flicker', '故障闪烁', '强调', 0.15, 0.45, 'steps(4,end)', { rgbShiftPx: 'number', intensity: 'number' }, ['赛博科技', '异常警报'], ['医疗/教育严谨片'], '静态微红提示替代闪烁'),
  mkEntry('particle-converge', '粒子汇聚', '入场', 0.8, 2.2, 'cubic-bezier(0.16,1,0.3,1)', { count: 'number', spreadPx: 'number' }, ['Logo 凝聚', '片头开场'], ['正文表格'], '跳过粒子直接显现主体'),
  mkEntry('glow-breathe', '辉光呼吸', '强调', 1.2, 3.0, 'ease-in-out', { minAlpha: 'number', maxAlpha: 'number' }, ['待机状态', '焦点提醒'], ['满屏高对比文案'], '固定低对比静态光晕'),
  mkEntry('path-trace', '路径描绘', '镜头', 0.9, 2.8, 'cubic-bezier(0.45,0,0.55,1)', { pathId: 'string', followTangent: 'boolean' }, ['地图路线', '数据流向'], ['静态名词卡片'], '静态路线高亮起终点'),
  mkEntry('page-flip', '翻页', '转场', 0.45, 0.95, 'cubic-bezier(0.4,0,0.2,1)', { perspectivePx: 'number', direction: 'string' }, ['手册展示', '章节切换'], ['高频快剪'], '水平淡入替代 3D 翻页'),
  mkEntry('dolly-zoom', '推轨变焦', '镜头', 1.2, 3.5, 'cubic-bezier(0.37,0,0.63,1)', { fovDeltaDeg: 'number', distanceM: 'number' }, ['戏剧张力', '情绪转折'], ['UI 表单说明'], '保持焦距静态微推'),
  mkEntry('hitchcock-zoom', '希区柯克变焦', '镜头', 1.5, 4.0, 'cubic-bezier(0.42,0,0.58,1)', { targetScale: 'number', vertigoRatio: 'number' }, ['悬疑定格', '震惊瞬间'], ['日常教程'], '替换为静态中景切换'),
  mkEntry('match-cut', '匹配剪辑', '转场', 0.25, 0.65, 'cubic-bezier(0.22,1,0.36,1)', { anchorShape: 'string', alignmentTol: 'number' }, ['时空跳跃', '同形转场'], ['无关素材硬接'], '硬切配合 120ms 淡化'),
  mkEntry('jl-cut-marker', 'J/L cut 标记', '转场', 0.2, 1.0, 'linear', { leadSec: 'number', tailSec: 'number' }, ['对白衔接', '叙事流畅'], ['纯静音海报'], '保留音画同步硬切'),
  mkEntry('freeze-stutter', '定格顿挫', '强调', 0.18, 0.6, 'steps(3,end)', { holdFrames: 'number', shakePx: 'number' }, ['动作高光', '喜剧停顿'], ['长镜抒情'], '单帧定格无抖动'),
  mkEntry('speed-ramp', '速度坡道', '镜头', 0.6, 2.5, 'cubic-bezier(0.6,0.04,0.98,0.335)', { minRate: 'number', maxRate: 'number' }, ['产品运镜', '快慢对比'], ['逐字阅读字幕'], '保持 1.0x 匀速播放'),
])

export function validateAnimationEntry(entry) {
  const violations = []
  if (!entry || typeof entry !== 'object' || Array.isArray(entry)) {
    return { ok: false, violations: ['entry must be a plain object'] }
  }
  if (typeof entry.id !== 'string' || !KEBAB_RE.test(entry.id)) {
    violations.push(`invalid kebab-case id: "${String(entry.id ?? '')}"`)
  }
  if (typeof entry.nameZh !== 'string' || entry.nameZh.trim().length === 0) {
    violations.push('nameZh must be a non-empty string')
  }
  if (!CATEGORY_SET.has(entry.category)) {
    violations.push(`invalid category: "${String(entry.category ?? '')}"`)
  }
  const dr = entry.durationRangeSec
  if (!Array.isArray(dr) || dr.length !== 2 || !Number.isFinite(dr[0]) || !Number.isFinite(dr[1]) || dr[0] <= 0 || dr[0] > dr[1]) {
    violations.push(`invalid durationRangeSec: ${JSON.stringify(dr)}`)
  }
  const useLen = Array.isArray(entry.useWhen) ? entry.useWhen.filter(Boolean).length : 0
  const avoidLen = Array.isArray(entry.avoidWhen) ? entry.avoidWhen.filter(Boolean).length : 0
  if (useLen === 0 && avoidLen === 0) {
    violations.push('useWhen and avoidWhen cannot both be empty')
  }
  if (typeof entry.reducedMotion !== 'string' || entry.reducedMotion.trim().length === 0) {
    violations.push('reducedMotion fallback is required')
  }
  return { ok: violations.length === 0, violations }
}

export function validateAnimationCatalog(catalog = ANIMATION_CATALOG) {
  const violations = []
  const seen = new Set()
  const arr = Array.isArray(catalog) ? catalog : []
  if (arr.length === 0) {
    return { ok: false, violations: ['catalog must not be empty'], count: 0 }
  }
  arr.forEach((entry, idx) => {
    const res = validateAnimationEntry(entry)
    if (!res.ok) {
      res.violations.forEach((v) => violations.push(`[${idx}] ${entry?.id || 'unknown'}: ${v}`))
    }
    if (entry?.id) {
      if (seen.has(entry.id)) violations.push(`duplicate id: "${entry.id}"`)
      seen.add(entry.id)
    }
  })
  return { ok: violations.length === 0, violations, count: arr.length }
}

export function filterAndSortAnimations(catalog = ANIMATION_CATALOG, opts = {}) {
  const arr = Array.isArray(catalog) ? catalog : []
  const category = sanitizeCatalogParam(opts.category || '', 24)
  const easing = sanitizeCatalogParam(opts.easing || '', 60).toLowerCase()
  const query = sanitizeCatalogParam(opts.query || '', 80).toLowerCase()
  const minDur = opts.minDurationSec !== undefined && opts.minDurationSec !== '' ? Number(opts.minDurationSec) : null
  const maxDur = opts.maxDurationSec !== undefined && opts.maxDurationSec !== '' ? Number(opts.maxDurationSec) : null
  const sortBy = opts.sortBy === 'duration' || opts.sortBy === 'id' ? opts.sortBy : 'nameZh'
  const dir = opts.sortDir === 'desc' ? -1 : 1

  const filtered = arr.filter((item) => {
    if (!item || typeof item !== 'object') return false
    if (category && category !== 'all' && item.category !== category) return false
    if (easing && !String(item.easing || '').toLowerCase().includes(easing)) return false
    if (Number.isFinite(minDur) && item.durationRangeSec?.[1] < minDur) return false
    if (Number.isFinite(maxDur) && item.durationRangeSec?.[0] > maxDur) return false
    if (query) {
      const hay = [
        item.id,
        item.nameZh,
        item.category,
        item.easing,
        ...(Array.isArray(item.useWhen) ? item.useWhen : []),
        ...(Array.isArray(item.avoidWhen) ? item.avoidWhen : []),
      ].join(' ').toLowerCase()
      if (!hay.includes(query)) return false
    }
    return true
  })

  filtered.sort((a, b) => {
    if (sortBy === 'duration') {
      return ((a.durationRangeSec?.[0] ?? 0) - (b.durationRangeSec?.[0] ?? 0)) * dir
    }
    const av = String(a[sortBy] || '')
    const bv = String(b[sortBy] || '')
    return av.localeCompare(bv, 'zh-Hans-CN') * dir
  })

  return filtered
}

export function groupAnimationsByCategory(catalog = ANIMATION_CATALOG) {
  const groups = {}
  for (const cat of ANIMATION_CATEGORIES) {
    groups[cat] = { category: cat, count: 0, items: [] }
  }
  for (const item of Array.isArray(catalog) ? catalog : []) {
    if (!item || !CATEGORY_SET.has(item.category)) continue
    groups[item.category].items.push(item)
    groups[item.category].count += 1
  }
  return groups
}

// ---------------------------------------------------------------------------
// Tool ecosystem flow visualization model & validator
// ---------------------------------------------------------------------------
export const TOOL_ECOSYSTEM_FLOW = Object.freeze({
  nodes: Object.freeze([
    Object.freeze({ id: 'sys-core', label: 'DSH 核心编排', group: '系统', state: 'enabled' }),
    Object.freeze({ id: 'sys-gates', label: '质量与证据门禁', group: '系统', state: 'enabled' }),
    Object.freeze({ id: 'sys-memory', label: '外部记忆同步门禁', group: '系统', state: 'on-demand' }),
    Object.freeze({ id: 'fn-motion', label: '动画与排版引擎', group: '功能', state: 'ready' }),
    Object.freeze({ id: 'fn-sound', label: '音效与响度计划', group: '功能', state: 'ready' }),
    Object.freeze({ id: 'fn-model', label: '3D 资产与搜索索引', group: '功能', state: 'on-demand' }),
    Object.freeze({ id: 'dt-catalog', label: '24+ 动画命名目录', group: '细节', state: 'enabled' }),
    Object.freeze({ id: 'dt-otio', label: 'OTIO 时间线互换', group: '细节', state: 'on-demand' }),
    Object.freeze({ id: 'dt-cas', label: 'CAS 回收计划', group: '细节', state: 'disabled' }),
  ]),
  edges: Object.freeze([
    Object.freeze({ from: 'sys-core', to: 'fn-motion', kind: 'dispatch' }),
    Object.freeze({ from: 'sys-core', to: 'fn-sound', kind: 'dispatch' }),
    Object.freeze({ from: 'sys-core', to: 'fn-model', kind: 'optional' }),
    Object.freeze({ from: 'fn-motion', to: 'dt-catalog', kind: 'uses' }),
    Object.freeze({ from: 'fn-motion', to: 'sys-gates', kind: 'verifies' }),
    Object.freeze({ from: 'fn-sound', to: 'sys-gates', kind: 'verifies' }),
    Object.freeze({ from: 'sys-memory', to: 'dt-otio', kind: 'interchange' }),
    Object.freeze({ from: 'sys-memory', to: 'dt-cas', kind: 'plan-only' }),
  ]),
})

export function validateToolEcosystemFlow(flow) {
  const violations = []
  if (!flow || typeof flow !== 'object') {
    return { ok: false, violations: ['flow must be an object'] }
  }
  const nodes = Array.isArray(flow.nodes) ? flow.nodes : []
  const edges = Array.isArray(flow.edges) ? flow.edges : []
  const ids = new Set()

  nodes.forEach((n, idx) => {
    if (!n || typeof n.id !== 'string' || !n.id.trim()) {
      violations.push(`node[${idx}] missing id`)
      return
    }
    if (ids.has(n.id)) violations.push(`duplicate node id "${n.id}"`)
    ids.add(n.id)
    if (!GROUP_SET.has(n.group)) violations.push(`node "${n.id}" invalid group "${String(n.group ?? '')}"`)
    if (!STATE_SET.has(n.state)) violations.push(`node "${n.id}" invalid state "${String(n.state ?? '')}"`)
  })

  edges.forEach((e, idx) => {
    if (!e || typeof e !== 'object') {
      violations.push(`edge[${idx}] must be an object`)
      return
    }
    if (!ids.has(e.from)) violations.push(`dangling edge[${idx}].from "${String(e.from ?? '')}"`)
    if (!ids.has(e.to)) violations.push(`dangling edge[${idx}].to "${String(e.to ?? '')}"`)
    if (e.from && e.to && e.from === e.to) violations.push(`self-loop edge[${idx}] on "${e.from}"`)
  })

  return { ok: violations.length === 0, violations, nodeCount: nodes.length, edgeCount: edges.length }
}
