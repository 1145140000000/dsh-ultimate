/**
 * dsh-svg-motion/art-direction.js
 * Deterministic art-direction framework. No model calls, provider registration,
 * filesystem writes, or external dependencies. It turns a task brief into a
 * reviewable visual direction, checkpoint contract, and selective tool chain.
 */
import {
  DEFAULT_STYLE_ID,
  getStyle,
  matchStyles,
  styleChecklist,
} from './styles.js'
import {
  KINETIC_LYRIC_TECHNIQUES,
  build3dSpatialRules,
  buildAudioContract,
  evaluateAestheticPresets,
  makeEvidence,
} from './aesthetic-director.js'

const MAX_TEXT = 4000
const MAX_MOOD = 4
const normalize = (value) => String(value ?? '').toLowerCase().replace(/[\s·、，,。.!！?？:：;；/\\|()（）\[\]【】"'“”‘’_-]+/g, '')
const clean = (value, max = MAX_TEXT) => String(value ?? '').trim().slice(0, max)
const hasAny = (text, words) => words.some((word) => text.includes(normalize(word)))

const DIRECTIONS = Object.freeze({
  'anime-illustration': {
    label: '二次元角色插画',
    principle: '角色是叙事中心，先保证角色识别度，再让背景、文字和装饰为角色服务。',
    subject: '以角色轮廓、脸部、眼睛、发型和服装识别点为一级信息；先锁定比例与关键特征，再添加姿态和表情。优先 2D 动画/插画语言，线稿与赛璐璐/柔和厚涂择一，不要混成塑料 3D。',
    composition: '人物占据明确主视觉区；眼睛和脸部避开裁切边缘与文字覆盖。头像/半身/全身按用途选择，四周留出呼吸空间；背景信息密度至少比角色低一级。',
    background: '先从角色服装、发色或情绪提取 1 个背景主色，再用远景氛围层、中景场景线索、前景少量虚化元素建立空间；背景不得凭空添加抢戏角色或无关 HUD。',
    palette: '从角色已有发色、服装、眼睛和场景光源取色；主色 1–2 个、辅助色 1–2 个、强调色 1 个。肤色保持自然，互补色只用于局部焦点。',
    typography: '标题可用有性格的展示字体，信息文字用高可读无衬线；文字与脸部保持安全距离，不把字幕压在眼睛、嘴部或重要服装细节上。',
    material: '线稿边缘干净；阴影方向统一；高光只落在有材质依据的位置。发丝、布料、金属配件分别处理，不用全局强锐化和过量 bloom。',
    motion: '静态图先完成构图；需要动效时把角色、头发/衣摆、前景和背景拆层，采用轻微视差、眨眼或衣摆微动。大幅镜头抖动只在明确的情绪冲击点使用。',
    sound: '静态插画不强加音效；角色短片优先环境氛围、轻动作声与音乐层次，动作声只对应可见动作。',
    antiPatterns: ['把角色脸部交给文字或 UI 遮挡', '同时混用厚涂、赛璐璐、低多边形 3D', '背景比角色更亮更复杂', '无语义粒子和全屏光效', '擅自改变角色发色/服装/年龄感等既有设定'],
  },
  'product-ui': {
    label: '产品界面与交互设计',
    principle: '先建立任务路径与信息层级，再选择表面材质；界面装饰不得削弱可操作性。',
    subject: '先确定用户在当前页面要完成的唯一主要任务，再识别主操作、状态、次级信息和错误恢复入口。',
    composition: '使用明确网格与稳定间距；主操作在首屏可见；列表、表格和详情区域按阅读路径分区；状态不能只靠颜色表达。',
    background: '背景承担分层而不是装饰；面板层级保持克制，避免每个容器都加边框、阴影或玻璃效果。',
    palette: '先定义语义色（成功/警告/危险/信息）与中性色，再分配品牌强调色；状态色通过文字、图标和形状共同表达。',
    typography: '正文、标签、数值、代码各有层级；优先可读字号和 tabular numbers，避免将长说明压缩成低对比小字。',
    material: '玻璃/云母只用于需要空间层次的局部；模糊、透明和阴影必须有明确层级理由，并提供低动态/高对比兼容。',
    motion: '动效说明状态变化、焦点转移和操作结果；尊重 reduced-motion；不让装饰动画阻碍输入。',
    sound: '默认静音；只有关键操作结果或必须感知的状态才考虑声音反馈。',
    antiPatterns: ['只有美观没有任务路径', '状态只用颜色表示', '过多玻璃卡片和浮层', '低对比正文', '没有空态/错误态/加载态'],
  },
  'data-explainer': {
    label: '科普、教学与数据解释',
    principle: '先保证事实与因果关系正确，再把抽象关系映射成可看懂的对象和运动。',
    subject: '找出观众必须理解的核心变量、因果链或对比项；图表数据必须有来源，示意数据必须明确标注。',
    composition: '一屏一个主要问题；主体图示与解释文字分层；坐标轴、单位、图例和标签完整；保持阅读顺序稳定。',
    background: '使用低干扰背景；用场景层次帮助理解尺度或空间，不加入没有解释作用的装饰。',
    palette: '为变量分配稳定颜色且全片保持映射一致；强调色只标记关键变量、变化或结论，不把所有数据都染成高饱和。',
    typography: '标题说明问题，标注说明数据，旁白字幕补足语义；公式、数字和单位必须清晰且不被动效遮挡。',
    material: '优先平面图解、结构线、少量层次阴影；图形比例和坐标关系要忠实于数据。',
    motion: '用生长、连线、排序、计数、对照和逐层显现解释因果；动画速度服从阅读与理解时间。',
    sound: '旁白优先；转场和数值变化使用轻量提示声，不在每个元素出现时都加 whoosh。',
    antiPatterns: ['把示意值说成实测数据', '省略单位/轴/图例', '靠装饰动画代替因果解释', '一屏塞入多个互不相关结论'],
  },
  'kinetic-typography': {
    label: '动态文字与字幕视觉',
    principle: '文字本身承担叙事和节奏；先确定阅读顺序与语义重音，再设计位移、缩放和材质。',
    subject: '从原文提取主句、关键词、停顿和情绪重音；不能只把整段文字平均拆成卡片。',
    composition: '每个时间窗口只有一个主要文字焦点；字幕安全区和主体避让优先于炫技；长句分层而非缩小到难读。',
    background: '背景与文字对比充足；复杂镜头上加局部衬底或降低背景干扰，不用全屏遮罩掩盖主体。',
    palette: '文字主色保证阅读；强调色只标记语义重音；全片保持颜色角色稳定。',
    typography: '至少区分标题/关键词/说明三个角色；按语言选择字形支持充分的字体；检查中英混排、标点、换行和安全区。',
    material: '描边、阴影、遮罩、描线、分层光效按语义选择；避免所有文字统一加厚描边和外发光。',
    motion: '入场与出场必须对应语义（揭示、强调、回应、转折）；阅读时间不足时减速或减少字数，避免无意义抖动。',
    sound: '击打、滑动和呼吸音只绑定明确字词事件；旁白与字幕时间码优先一致。',
    antiPatterns: ['无阅读顺序的满屏文字', '字幕遮挡主体脸部', '每个字都震动/发光', '为了卡点牺牲可读时长'],
  },
  'product-film': {
    label: '产品发布与品牌短片',
    principle: '先讲清产品解决什么，再让材质、镜头和文字放大产品价值。',
    subject: '产品本体或核心收益是唯一主角；关键功能必须有可见证据或清楚的演示动作。',
    composition: '用轮廓、尺度、视角和留白塑造主体；功能演示与情绪镜头分开；品牌标识留有安全区。',
    background: '背景材质从产品材质与品牌调性推导；空间简单、光源方向一致，避免随机科技网格。',
    palette: '以品牌色和产品材料为锚点；一个主要强调色足够；黑底发布会不是默认答案。',
    typography: '一句话一个卖点；主标题强调收益，副标题补充事实；避免夸张承诺和小字堆砌。',
    material: '金属、玻璃、织物、塑料各自遵循真实反射与粗糙度；高光和景深要服务产品轮廓。',
    motion: '镜头运动围绕产品结构、功能和交互；每次推近都要有观察目标，避免无意义全程 zoom。',
    sound: '用低频、机械细节和空间混响建立重量感；音效与产品动作同步。',
    antiPatterns: ['用科技风装饰替代产品演示', '虚构功能和性能数据', '多个同级主标题争夺注意力', '全程无目标推镜'],
  },
  'music-video': {
    label: '音乐影像与 MV',
    principle: '节奏服务情绪，歌词/音乐语义决定画面母题，而不是反过来用模板填满每一拍。',
    subject: '识别歌词名词、动词、情绪变化和音乐段落；每个镜头写清画面主体与对应语义。',
    composition: '镜头之间要有尺度、方向、形态或场景变化；歌词文字与场景物体可结合，但不能牺牲识读。',
    background: '背景随情绪段落建立连续空间；变化要有动机，避免随机换色和装饰粒子。',
    palette: '按段落情绪建立色板，跨镜头保持角色一致；高潮可增强对比但不无差别提高饱和度。',
    typography: '歌词、标题和注释有不同层级；歌词可成为场景物件，但逐句检查是否真的指涉当前画面。',
    material: '材质跟随母题和情绪；颗粒、漏光、色差需在实际尺寸下可见且不过量。',
    motion: '常驻机位与事件运动分级；卡点只在音乐/语义峰值；转场保持主体或背景的连续关系。',
    sound: '先分析音乐段落、拍点和动态；音效留出安静空间，不与音乐每拍叠加。',
    antiPatterns: ['母题循环重复且只改颜色', '所有拍点都闪白/震屏', '画面与歌词无关', '转场只是硬切或孤帧闪黑'],
  },
  'documentary-video': {
    label: '纪实与真实素材剪辑',
    principle: '先保留素材事实和情境，再通过节奏、色彩和字幕增强信息，不把真实感做成滤镜模板。',
    subject: '区分真实拍摄内容、补充素材、示意画面和重建内容；不把无法验证的画面当作现场证据。',
    composition: '尊重素材原始构图；裁切前检查主体、文字、手势和环境线索；镜头长度服从信息完整度。',
    background: '保留真实环境线索；必要时通过景深和调色减少干扰，而不是换成虚构场景。',
    palette: '以镜头匹配为先，统一曝光/白平衡/肤色；风格化色调不能抹掉关键现场信息。',
    typography: '字幕与信息图分层；人名、时间、地点和引语需有来源；避免遮挡人物和证据。',
    material: '轻颗粒与自然光效可保留素材质感；降噪、锐化和稳定化需要检查副作用。',
    motion: '剪辑点围绕话语/动作完整性；转场克制，避免对纪实内容添加过量镜头运动。',
    sound: '对白优先；环境声作为空间连续性；音乐不得掩盖语音和真实声源。',
    antiPatterns: ['伪造现场镜头或来源', '过度 LUT 导致肤色失真', 'B-roll 与叙述无关', '音乐压过对白'],
  },
  'general-visual': {
    label: '通用视觉设计',
    principle: '从任务目的和唯一主焦点出发，风格是表达手段，不是任务本身。',
    subject: '先写出观众看完必须记住的一个对象、动作或结论；其余元素都要解释它。',
    composition: '建立一级/二级/三级信息；每屏一个一级焦点；留白用于建立秩序和呼吸。',
    background: '背景只补充空间、语境和氛围；不确定时保持简单，避免装饰先于内容。',
    palette: '最多 3–5 个主要颜色角色；保持对比与色彩一致性，强调色面积控制在少量焦点。',
    typography: '标题、正文、注释分层；优先可读性与语言字形支持；避免把正文当装饰纹理。',
    material: '材质由内容语义决定；最多建立 1–2 种主材质语言，避免玻璃、金属、纸张、霓虹同时竞争。',
    motion: '只有解释、引导、转场、反馈、拟物情绪或节奏功能的动效才保留。',
    sound: '按场景选择旁白、环境、动作和音乐；静音也是有效设计。',
    antiPatterns: ['先选风格再找内容', '无主次堆叠元素', '靠特效掩盖构图问题', '未验证素材或数据却作确定陈述'],
  },
})

const RULES = [
  { id: 'anime-illustration', words: ['二次元', '动漫', '日漫', '萌系', '可爱角色', '角色立绘', 'anime', 'manga'] },
  { id: 'product-ui', words: ['web ui', '界面', '后台', '仪表盘', 'dashboard', 'app design', '设置页', '交互设计'] },
  { id: 'data-explainer', words: ['科普', '教程', '教学', '讲解', '数据可视化', '原理', '流程图', '实验'] },
  { id: 'kinetic-typography', words: ['动态文字', '动效字体', '字幕特效', '歌词排版', '文字动画', 'kinetic typography', '标题动画'] },
  { id: 'product-film', words: ['产品发布', '发布会', '产品展示', '品牌广告', '新品', 'keynote', 'product film'] },
  { id: 'music-video', words: ['mv', '音乐视频', '歌词mv', '歌词视频', '音乐影像', '演唱会视觉'] },
  { id: 'documentary-video', words: ['纪录片', '访谈', '纪实', '采访', '真实素材', 'documentary'] },
]

const MEDIA_DEFAULTS = Object.freeze({
  video: 'general-visual',
  'motion-graphics': 'kinetic-typography',
  illustration: 'general-visual',
  ui: 'product-ui',
  poster: 'general-visual',
  explainer: 'data-explainer',
  'audio-visual': 'music-video',
  auto: 'general-visual',
})

function classify(input) {
  const text = normalize([input.task, input.assetDescription, input.mood.join(' '), input.styleHint].join(' '))
  const scores = RULES.map((rule) => ({
    id: rule.id,
    hits: rule.words.filter((word) => text.includes(normalize(word))),
  })).map((row) => ({ ...row, score: row.hits.reduce((sum, hit) => sum + (normalize(hit).length >= 4 ? 2 : 1), 0) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => b.score - a.score || RULES.findIndex((r) => r.id === a.id) - RULES.findIndex((r) => r.id === b.id))

  const top = scores[0]
  if (top) {
    const confidence = Math.min(0.96, 0.48 + top.score * 0.1 + (scores.length === 1 ? 0.08 : 0))
    return { id: top.id, confidence: Number(confidence.toFixed(2)), evidence: top.hits, alternatives: scores.slice(1, 3).map((x) => x.id), source: 'keyword-rules' }
  }
  const fallback = MEDIA_DEFAULTS[input.mediaType] || 'general-visual'
  const explicit = input.mediaType && input.mediaType !== 'auto'
  return {
    id: fallback,
    confidence: explicit ? 0.62 : 0.34,
    evidence: explicit ? [`mediaType:${input.mediaType}`] : [],
    alternatives: [],
    source: explicit ? 'explicit-mediaType' : 'generic-fallback',
  }
}

function choosePreset(input, familyId) {
  if (input.styleId) {
    const chosen = getStyle(input.styleId)
    if (chosen) return { status: 'explicit', style: chosen, candidates: [{ id: chosen.id, score: 6, name: chosen.name }] }
    return { status: 'invalid-style-id', style: null, candidates: [], invalidId: input.styleId }
  }
  // A character/illustration brief is semantically narrower than the existing motion preset library.
  // Do not map it to a nearby generic card unless the user explicitly supplied a style hint.
  if (familyId === 'anime-illustration' && !input.styleHint) {
    return { status: 'no-direct-match', style: null, candidates: [] }
  }
  const query = [input.styleHint, input.task, input.assetDescription].filter(Boolean).join(' ')
  const candidates = matchStyles(query, 4)
  if (candidates[0] && candidates[0].score >= 3) {
    return { status: input.styleHint ? 'matched-hint' : 'matched-task', style: getStyle(candidates[0].id), candidates }
  }
  if (familyId === 'general-visual') {
    return { status: 'baseline', style: getStyle(DEFAULT_STYLE_ID), candidates }
  }
  return { status: 'no-direct-match', style: null, candidates }
}

function hasMotionIntent(input) {
  return /短片|视频|影片|片头|片尾|动效|mv|pv|广告片|多镜头|镜头序列|motiongraphics|musicvideo|video/i.test(`${input.task} ${input.assetDescription}`)
}

function isStaticMedia(input, familyId) {
  if (['illustration', 'ui', 'poster'].includes(input.mediaType)) return true
  // auto 模式下的角色插画默认按静态交付；只有任务明确出现视频/动效意图才加入运动检查点。
  return input.mediaType === 'auto' && familyId === 'anime-illustration' && !hasMotionIntent(input)
}

function buildToolchain(input, familyId) {
  const isMotion = !isStaticMedia(input, familyId) && (
    ['video', 'motion-graphics', 'audio-visual', 'explainer'].includes(input.mediaType)
    || ['music-video', 'product-film', 'documentary-video', 'kinetic-typography'].includes(familyId)
    || (input.mediaType === 'auto' && hasMotionIntent(input))
  )
  const isMultiShot = isMotion && Number(input.durationSec || 0) > 15
  const needsAssets = /素材|角色|背景|插画|图片|参考图|image|asset/i.test(`${input.task} ${input.assetDescription}`)
  const rows = [
    { order: 1, tool: 'svg_motion_art_direction', when: '每个新视觉任务开工时', why: '先判断任务类型、主体、视觉语言与待确认点；建立检查点。', required: true },
    { order: 2, tool: 'svg_motion_style', when: '用户指定风格、任务有明确风格线索，或需要比较现有风格卡时', why: '先 match，再 get/apply；不要只凭风格名称猜参数。', required: false, action: 'match → get/apply' },
    { order: 3, tool: 'svg_motion_brief', when: '编码、绘制或制作提示词之前', why: '把目的、情绪、隐喻、阅读顺序、构图、色彩和动效理由固化为简报。', required: true },
  ]
  if (isMultiShot) rows.push({ order: rows.length + 1, tool: 'svg_motion_storyboard', when: '视频/动效超过 15 秒或包含多个镜头', why: '先明确主体动作、镜头目的、文字、音效和转场，再组装时间线。', required: true })
  if (needsAssets) rows.push({ order: rows.length + 1, tool: 'svg_motion_prompts', when: '缺少必要图像/音频素材，或需要整理素材板与二次润色时', why: '生成结构化素材提示词与交接要求；该工具不代调用外部生成服务。', required: false })
  if (isMultiShot) rows.push({ order: rows.length + 1, tool: 'svg_motion_transition', when: '相邻镜头需要连续运动或形状衔接时', why: '只在有转场关系时调用；不为每个切点强行加特效。', required: false })
  rows.push({ order: rows.length + 1, tool: 'svg_motion_score', when: '出现可检查的预览帧或交付成片后', why: '根据证据做审美验收；缺少证据的维度应保持未知。', required: true })
  return rows
}

function buildCheckpoints(input, classification, preset) {
  const isStatic = isStaticMedia(input, classification.id)
  const subjectReady = Boolean(input.assetDescription || /(?:角色|产品|主题|主体|海报|界面|科普|教程|mv|短片|视频|字幕|歌词)/i.test(input.task))
  const styleReady = ['explicit', 'matched-hint', 'matched-task', 'baseline'].includes(preset.status)
  return [
    { id: 'art-direction:01-intent', title: '任务目的', status: 'pass', evidence: ['task'], gate: '目标必须能用一句话复述。' },
    { id: 'art-direction:02-subject', title: '主体与素材事实', status: subjectReady ? 'review' : 'blocked', evidence: input.assetDescription ? ['assetDescription'] : [], gate: '检查原始素材、角色设定、产品事实和可用权利；未看见的素材属性不得臆造。' },
    { id: 'art-direction:03-visual-family', title: '视觉家族', status: classification.confidence >= 0.58 ? 'pass' : 'review', evidence: classification.evidence, gate: '分类低置信度时先人工确认任务类型。' },
    { id: 'art-direction:04-style', title: '风格与参数', status: styleReady ? 'pass' : 'review', evidence: preset.style ? [`style:${preset.style.id}`] : [], gate: '风格卡只是起手参数；无直接匹配时保留任务专属方向，不强行套卡。' },
    { id: 'art-direction:05-composition', title: '构图与文字层级', status: 'pending', evidence: [], gate: '简报/分镜需写明焦点、阅读顺序、安全区和文字避让。' },
    { id: 'art-direction:06-first-preview', title: '首轮视觉预览', status: 'blocked', evidence: [], gate: '取得可检查的预览帧或画布后才能放行。' },
    { id: 'art-direction:07-quality-review', title: '审美与技术验收', status: 'blocked', evidence: [], gate: '必须附带实际预览/渲染证据；没有证据不能标记通过。' },
    ...(isStatic ? [] : [{ id: 'art-direction:08-motion-continuity', title: '运动与转场连续性', status: 'blocked', evidence: [], gate: '检查运动目标、方向、速度、镜头连续性与字幕碰撞。' }]),
  ]
}

/**
 * @param {object} raw
 * @returns {object} stable schemaVersion 1 art direction payload
 */
export function buildArtDirection(raw = {}) {
  const input = {
    task: clean(raw.task, 1000),
    mediaType: ['video', 'motion-graphics', 'illustration', 'ui', 'poster', 'explainer', 'audio-visual', 'auto'].includes(raw.mediaType) ? raw.mediaType : 'auto',
    assetDescription: clean(raw.assetDescription, 1600),
    audience: clean(raw.audience, 240),
    platform: clean(raw.platform, 160),
    mood: Array.isArray(raw.mood) ? raw.mood.map((x) => clean(x, 40)).filter(Boolean).slice(0, MAX_MOOD) : [],
    styleHint: clean(raw.styleHint, 240),
    styleId: clean(raw.styleId, 100),
    durationSec: Number.isFinite(raw.durationSec) && raw.durationSec > 0 ? Math.min(3600, raw.durationSec) : null,
  }
  if (!input.task) {
    return { schemaVersion: 1, status: 'blocked', code: 'missing-task', message: 'task is required; no art direction was invented.' }
  }

  const classification = classify(input)
  const direction = DIRECTIONS[classification.id] || DIRECTIONS['general-visual']
  const preset = choosePreset(input, classification.id)
  const style = preset.style
  const presetOverlay = style ? {
    id: style.id,
    no: style.no,
    name: style.name,
    usage: preset.status === 'baseline' ? '仅作中性参数基线；不可覆盖任务专属视觉家族。' : '作为起手参数；最终须根据任务内容验证。',
    palette: style.palette,
    typography: style.type,
    layout: style.layout,
    motion: style.motion,
    post: style.post,
    transitions: style.transitions,
    checklist: styleChecklist(style),
  } : null

  const checkpoints = buildCheckpoints(input, classification, preset)
  const reviewItems = []
  if (!input.assetDescription) reviewItems.push('素材/主体细节尚未提供：制作前检查原图或补充角色、产品、场景等事实。')
  if (classification.confidence < 0.58) reviewItems.push('视觉家族置信度偏低：由当前 Agent 确认类型，不要把默认分类当作用户指定。')
  if (preset.status === 'no-direct-match') reviewItems.push('现有风格库没有足够直接的匹配；沿用任务专属视觉方向，不要强套其它风格卡。')
  if (preset.status === 'invalid-style-id') reviewItems.push(`未知 styleId「${preset.invalidId}」；请先从 svg_motion_style list 获取真实 id。`)

  const mediaIsStatic = isStaticMedia(input, classification.id)
  const toolchain = buildToolchain(input, classification.id)
  const ready = checkpoints.slice(0, 4).every((row) => row.status === 'pass' || row.status === 'review')
  const directorEval = evaluateAestheticPresets({
    task: input.task,
    contentFamily: classification.id,
    mediaType: input.mediaType,
    assetDescription: input.assetDescription,
    audience: input.audience,
    platform: input.platform,
    mood: input.mood,
    styleHint: input.styleHint,
    durationSec: input.durationSec,
  })
  const audioContract = buildAudioContract({
    audioPresent: mediaIsStatic ? false : null,
  })
  const evidence = [
    makeEvidence({
      claim: `任务目标：${input.task}`,
      evidence_type: 'observed',
      source: 'user-input',
      method: '任务文本解析',
      confidence: 'high',
      verified: true,
    }),
    ...(input.assetDescription ? [makeEvidence({
      claim: `已知素材事实：${input.assetDescription}`,
      evidence_type: 'observed',
      source: 'user-asset-description',
      method: '用户提供素材描述',
      confidence: 'medium',
      verified: false,
    })] : []),
    makeEvidence({
      claim: `视觉家族分类：${classification.id}（置信度 ${classification.confidence}）`,
      evidence_type: 'inferred',
      source: classification.source,
      method: '关键词与媒介规则推断',
      confidence: classification.confidence >= 0.7 ? 'high' : classification.confidence >= 0.5 ? 'medium' : 'low',
      verified: false,
    }),
    makeEvidence({
      claim: `主推预设「${directorEval.primary ? directorEval.primary.display_name : '无'}」与 8D 情绪起步向量`,
      evidence_type: 'suggestion',
      source: 'aesthetic-director:heuristic',
      method: '启发式匹配与禁忌过滤（非实测值）',
      confidence: 'medium',
      verified: false,
    }),
  ]

  return {
    schemaVersion: 1,
    status: ready ? (reviewItems.length ? 'review-required' : 'ready') : 'blocked',
    task: input.task,
    audience: input.audience || null,
    platform: input.platform || null,
    mood: input.mood,
    classification,
    visualFamily: { id: classification.id, label: direction.label, principle: direction.principle },
    direction: {
      subject: direction.subject,
      composition: direction.composition,
      background: direction.background,
      palette: direction.palette,
      typography: direction.typography,
      material: direction.material,
      motion: mediaIsStatic ? `静态媒介：${direction.motion}` : direction.motion,
      sound: mediaIsStatic ? '静态交付不自动添加音频；只有用户明确要求动态/声音版本时才进入音频流程。' : direction.sound,
      antiPatterns: direction.antiPatterns,
    },
    styleRecommendation: {
      status: preset.status,
      selected: style ? { id: style.id, no: style.no, name: style.name } : null,
      candidates: preset.candidates,
      note: preset.status === 'no-direct-match'
        ? '任务类型比现有预设更具体；保留专属方向，必要时只借用参数，不借用整套视觉语言。'
        : preset.status === 'baseline'
          ? '未发现明确风格线索，editorial-natural 仅作为中性起点。'
          : '取卡后仍需按任务主体、事实和交付媒介调整，并记录调整理由。',
      presetOverlay,
    },
    checkpoints,
    checkpointContract: {
      schemaVersion: 1,
      idPrefix: 'art-direction:',
      statusEnum: ['pass', 'review', 'pending', 'blocked'],
      evidenceRequiredForPass: true,
      executionOwner: 'current-agent',
      externalRunner: 'not-connected',
      note: '这是可持久化/可映射到外部工作流检查点的通用契约；本插件没有声称已连接 Kilo 或其他检查点运行时。',
    },
    toolchain,
    toolUsageRules: [
      '只调用当前任务真正需要的工具；不能为了展示工具数量而把整套工具全部执行。',
      '先完成 art direction 与 brief，再进入绘制/编码；已有有效简报时复用，不重复生成。',
      '多镜头/长视频才做 storyboard；存在真实相邻镜头关系才选择 transition。',
      '需要新素材时才生成 prompts；本工具只整理交接，不代表外部生图/视频服务已连接。',
      '只有拿到实际预览帧/渲染结果后才能调用 score 并给出有证据的验收结论。',
      '每个阶段产出可追溯证据；失败回到对应检查点，不重跑已通过且未受影响的阶段。',
    ],
    aestheticDirector: {
      primaryPreset: directorEval.primary,
      alternativePreset: directorEval.alternative,
      rejectedPresets: directorEval.rejected,
      contrast_axes: directorEval.contrast_axes,
      tradeoffs: directorEval.tradeoffs,
      emotion_vector: directorEval.emotion_vector,
      flash_policy: directorEval.flash_policy,
      reduced_motion_available: directorEval.reduced_motion_available,
      characterRigStatus: directorEval.characterRigStatus,
      characterRigNote: directorEval.characterRigNote,
      spatial3dRules: build3dSpatialRules(input),
      kineticTechniques: (directorEval.primary?.id === 'kinetic_lyric_type' || directorEval.alternative?.id === 'kinetic_lyric_type') ? KINETIC_LYRIC_TECHNIQUES : [],
      audio: audioContract,
      evidence,
    },
    reviewItems,
    nextAction: reviewItems.length ? '先解决 reviewItems，再调用 svg_motion_brief 固化设计简报。' : '调用 svg_motion_brief 固化七项设计简报，再按 toolchain 条件推进。',
  }
}

export const ART_DIRECTION_FAMILIES = Object.freeze(Object.keys(DIRECTIONS))
