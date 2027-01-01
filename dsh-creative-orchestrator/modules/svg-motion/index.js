/**
 * dsh-svg-motion — SVG Motion & Aesthetic Workflow（宿主半边）
 *
 * 把 ChatGPT 完善过的《SVG 动效与视觉工作流总 Skill》装成一个宿主级 DSH 插件。
 * 三件事：
 *   1. 技能注入 —— `ctx.systemPrompt.section()` 把 skill/*.md 的正文挂进系统提示词；
 *      槽位默认 9500，位于全部工具指引（1000–3100）之后、AI-PJ 末端区（10250+）之前。
 *   2. 工具组 —— 主流程工具 + 3 个蒸馏工具，把技能里的模板（设计简报 / 分镜 / 转场 / 生图提示词 /
 *      音效提示词 / 审美验收 / 任务对象）变成模型可直调的结构化产出。
 *   3. 设置桥 —— `bridge.js` 在 webServer 上挂 `/api/dsh-svg-motion-settings`，
 *      客户端设置页据此读写宿主 settings 命名空间（与 dsh-free-search / AI-PJ 同构）。
 *
 * 能力边界（技能 §0 诚实执行规则）：本插件只做提示词、模板、参数与开关，
 * 不代连第三方账号、不代调图像/视频/音频服务、不落任何密钥。决策层通过宿主
 * ctx.llm.stream 可选调用已配置模型生成计划；执行/读图/聊天模型路由仍只登记。
 * 插件不读取、不保存任何 api_key，模型凭据始终由宿主管理。
 *
 * @module dsh-svg-motion
 */

import { readFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import Schema from '@deepseek-ai/schemastery'
import { createModuleConfigStore } from '../../lib/module-config-store.js'
import { createSvgMotionBridge } from './bridge.js'
import { createDynamicConfig, createPluginLifecycle } from './lib/dynamic-config.js'
import { createDistillTools } from './distill.js'
import { buildArtDirection } from './art-direction.js'
import { runPlanner } from './planner.js'
import { judgeCraftEvidence, judgePostFxEvidence } from './quality-gate.js'
import { summarizeReferenceCard } from './reference-card.js'
import { TRANSITIONS } from './transitions.js'
import {
  buildCompositionBlueprint,
  buildTypographySystem,
  checkShotReadingBudget,
  validatePaletteContrast,
} from './design-system.js'
import {
  CHAT_APP_THEMES,
  listChatAppThemes,
  getChatAppTheme,
  buildChatTimelineScript,
  renderChatUiHtml,
} from './chat-ui-presets.js'
import { SEMANTIC_MOTION_RULES, resolveSemanticMotionIntent } from './semantic-motion-mapper.js'
import {
  AESTHETIC_PRESETS_8,
  GLOBAL_AUDIT_13,
  buildAudioContract,
  evaluateAestheticPresets,
  getAeExecutionSheet,
  listAeWorkflowCategories,
  listAeWorkflows,
  getAeWorkflow,
  getAestheticPreset,
  getReferenceVideo,
  listAestheticPresets,
  listReferenceVideos,
  makeEvidence,
} from './aesthetic-director.js'
import {
  DEFAULT_RHYTHM_ID,
  DEFAULT_STYLE_ID,
  RHYTHMS,
  STYLES,
  STYLE_INDEX_SHA,
  briefStyleSlice,
  getRhythm,
  getStyle,
  listStyles,
  matchStyles,
  styleBlock,
  styleChecklist,
} from './styles.js'

const HERE = dirname(fileURLToPath(import.meta.url))
const SKILL_URL = join(HERE, 'skill', 'SVG_Motion_AI_Workflow_Master_Skill.md')
const DISTILL_URL = join(HERE, 'skill', 'SVG_Distillation_Director.md')

/** 技能正文里的 `{{...}}` 若不是宿主占位符会被误当模板变量，转义成 `{ {`。 */
const ESCAPE_NON_BUILTIN = (text) => text.replace(/\{\{(?!(?:cwd|model|provider)\}\})/g, '{ {')

const SKILL_TEXT = ESCAPE_NON_BUILTIN(readFileSync(SKILL_URL, 'utf8'))
const SKILL_SHA = createHash('sha256').update(SKILL_TEXT).digest('hex').slice(0, 16)
const DISTILL_TEXT = ESCAPE_NON_BUILTIN(readFileSync(DISTILL_URL, 'utf8'))
const DISTILL_SHA = createHash('sha256').update(DISTILL_TEXT).digest('hex').slice(0, 16)
const PLUGIN_VERSION = '1.4.0'

/**
 * 全部可调项。既是 `Config` 的默认值，也是 config 缺省时的兜底。
 *
 * `skillOrder` 取 9500：内置段里工具指引占 1000–3100，AI-PJ 的记忆/权威/强化三层
 * 占 10250–10400。9500 落在「工具指引之后、末端区之前」，既能压住工具清单，
 * 又不会与 AI-PJ 的末位区抢位置。
 */
const DEFAULTS = Object.freeze({
  masterEnabled: true,
  enableSkill: true,
  skillOrder: 9500,
  enableWorkflowTools: true,
  enableDistill: true,
  distillSkillOrder: 9600,
  distillSampleCount: 8,
  distillAllowWrite: false,
  distillOutDir: '',
  enableAestheticGate: true,
  aestheticThreshold: 80,
  enableStoryboard: true,
  enableAudioModule: true,
  enableTransitionLibrary: true,
  enableImageHandoff: true,
  enableStreamProgress: true,
  enableExperimental: false,
  enableAipjFusion: false,
  enableStyleLibrary: true,
  stylePreset: DEFAULT_STYLE_ID,
  rhythmPreset: DEFAULT_RHYTHM_ID,
  canvasWidth: 1920,
  canvasHeight: 1080,
  fpsTarget: 30,
  durationSec: 30,
  paletteBg: '#F4F2ED',
  paletteInk: '#242824',
  paletteAccent: '#C66D4E',
  retryLimit: 2,
  requestTimeoutMs: 45000,
  decisionProvider: '',
  decisionModel: '',
  executionProvider: '',
  executionModel: '',
  visionProvider: '',
  visionModel: '',
  chatProvider: '',
  chatModel: '',
})

/**
 * 插件配置（schemastery 原生图）。必须是 schemastery 而非裸 Standard Schema：
 * 表单由宿主从原生图投影，认领判据是 `v[Symbol.for('schemastery')] === true`。
 * 槽位以函数形式注册，故改设置即时生效，无需重启。
 */
export const Config = Schema.object({
  masterEnabled: Schema.boolean().default(DEFAULTS.masterEnabled).description('总开关：关掉后技能段、蒸馏段与工作流工具全部不装载，设置桥保留以便再打开').volatile(),
  enableSkill: Schema.boolean().default(DEFAULTS.enableSkill).description('把 SVG 动效工作流技能注入系统提示词').volatile(),
  skillOrder: Schema.number().default(DEFAULTS.skillOrder).description('技能段槽位 order（默认 9500，介于工具指引与 AI-PJ 末端区之间）（区间 100–10999，越界自动夹取、不阻塞激活）').volatile(),
  enableWorkflowTools: Schema.boolean().default(DEFAULTS.enableWorkflowTools).description('注册确定性工作流工具（含任务艺术指导、简报、分镜、转场、提示词、验收、任务对象与元数据；蒸馏工具由独立开关控制）').volatile(),
  enableDistill: Schema.boolean().default(DEFAULTS.enableDistill).description('蒸馏导演段：参考片采样计划 + 手写需求提取 + 三件套生成（技能段与 3 个工具）').volatile(),
  distillSkillOrder: Schema.number().default(DEFAULTS.distillSkillOrder).description('蒸馏导演段槽位 order（默认 9600，排在主技能 9500 之后）（区间 100–10999，越界自动夹取、不阻塞激活）').volatile(),
  distillSampleCount: Schema.number().default(DEFAULTS.distillSampleCount).description('参考片默认采样点数（导演段要求 ≥8）（区间 8–40，越界自动夹取、不阻塞激活）').volatile(),
  distillAllowWrite: Schema.boolean().default(DEFAULTS.distillAllowWrite).description('允许 svg_distill_emit 把三件套落盘（默认关，只回文本）').volatile(),
  distillOutDir: Schema.string().default(DEFAULTS.distillOutDir).description('三件套默认落盘目录（绝对路径；allowWrite 开启时生效）').volatile(),
  enableAestheticGate: Schema.boolean().default(DEFAULTS.enableAestheticGate).description('审美验收门：总分低于阈值时判为需迭代').volatile(),
  aestheticThreshold: Schema.number().default(DEFAULTS.aestheticThreshold).description('审美验收通过阈值（百分比，技能 §12 建议 80）（区间 0–100，越界自动夹取、不阻塞激活）').volatile(),
  enableStoryboard: Schema.boolean().default(DEFAULTS.enableStoryboard).description('分镜与时间线模块').volatile(),
  enableAudioModule: Schema.boolean().default(DEFAULTS.enableAudioModule).description('音频与音效提示词模块').volatile(),
  enableTransitionLibrary: Schema.boolean().default(DEFAULTS.enableTransitionLibrary).description('转场预设库 A–J（10 种）模块').volatile(),
  enableImageHandoff: Schema.boolean().default(DEFAULTS.enableImageHandoff).description('生图素材板与二次润色交接模块').volatile(),
  enableStreamProgress: Schema.boolean().default(DEFAULTS.enableStreamProgress).description('分阶段流式输出（只呈现真实完成的内容）').volatile(),
  enableExperimental: Schema.boolean().default(DEFAULTS.enableExperimental).description('实验性进阶模块总开关（默认关，技能 §7.5 要求风险项默认关闭）').volatile(),
  enableAipjFusion: Schema.boolean().default(DEFAULTS.enableAipjFusion).description('与 AI-PJ 破甲层融合（把本技能列入其通道表）；需 AI-PJ 同时启用').volatile(),
  enableStyleLibrary: Schema.boolean().default(DEFAULTS.enableStyleLibrary).description('风格预设库：20 套风格卡 + 4 套节奏卡，注册 svg_motion_style 工具并注入风格段').volatile(),
  stylePreset: Schema.string().default(DEFAULTS.stylePreset).description('默认风格预设 id（如 editorial-natural / flat-science / cyber-glitch；见 svg_motion_style list）').volatile(),
  rhythmPreset: Schema.string().default(DEFAULTS.rhythmPreset).description('默认节奏预设 id（beat-120 / beat-100 / beat-140 / none）').volatile(),
  canvasWidth: Schema.number().default(DEFAULTS.canvasWidth).description('默认画布宽（区间 64–8192，越界自动夹取、不阻塞激活）').volatile(),
  canvasHeight: Schema.number().default(DEFAULTS.canvasHeight).description('默认画布高（区间 64–8192，越界自动夹取、不阻塞激活）').volatile(),
  fpsTarget: Schema.number().default(DEFAULTS.fpsTarget).description('默认帧率目标（区间 1–120，越界自动夹取、不阻塞激活）').volatile(),
  durationSec: Schema.number().default(DEFAULTS.durationSec).description('默认时长（秒）（区间 1–3600，越界自动夹取、不阻塞激活）').volatile(),
  paletteBg: Schema.string().default(DEFAULTS.paletteBg).description('默认背景色').volatile(),
  paletteInk: Schema.string().default(DEFAULTS.paletteInk).description('默认主文字色').volatile(),
  paletteAccent: Schema.string().default(DEFAULTS.paletteAccent).description('默认强调色').volatile(),
  retryLimit: Schema.number().default(DEFAULTS.retryLimit).description('定向修复轮次上限（技能 §7.1 规定最多 2 次）（区间 0–5，越界自动夹取、不阻塞激活）').volatile(),
  requestTimeoutMs: Schema.number().default(DEFAULTS.requestTimeoutMs).description('决策规划器请求超时（毫秒；宿主支持时通过 AbortSignal 中止）（区间 1000–600000，越界自动夹取、不阻塞激活）').volatile(),
  decisionProvider: Schema.string().default(DEFAULTS.decisionProvider).description('决策规划器使用的宿主模型 provider；由 svg_motion_plan 通过 ctx.llm.stream 调用，不读取凭据').volatile(),
  decisionModel: Schema.string().default(DEFAULTS.decisionModel).description('决策规划器使用的模型 ID；须与 provider 配对').volatile(),
  executionProvider: Schema.string().default(DEFAULTS.executionProvider).description('执行层 provider').volatile(),
  executionModel: Schema.string().default(DEFAULTS.executionModel).description('执行层 model').volatile(),
  visionProvider: Schema.string().default(DEFAULTS.visionProvider).description('读图模型 provider（如 agnes）').volatile(),
  visionModel: Schema.string().default(DEFAULTS.visionModel).description('读图模型 model').volatile(),
  chatProvider: Schema.string().default(DEFAULTS.chatProvider).description('聊天模型 provider（无 Agent 能力者）').volatile(),
  chatModel: Schema.string().default(DEFAULTS.chatModel).description('聊天模型 model').volatile(),
})

const objectOutput = {
  schema: { type: 'object', additionalProperties: true },
  render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
}

// ── 技能 §2.2 / §1.4 / §5.1 的固定预设表 ─────────────────────────────────────

const EASING = {
  smooth: 't*t*(3-2t)',
  outCubic: '1-(1-t)^3',
  outQuint: '1-(1-t)^5',
  inOutCubic: 't<.5 ? 4t^3 : 1-((-2t+2)^3)/2',
}

const TIMING_MS = {
  uiFeedback: [120, 220],
  smallEnter: [240, 420],
  heroEnter: [450, 800],
  sceneTransition: [500, 1000],
  focusTransitionPeak: [120, 260],
  cursorBlink: [900, 1200],
  fragmentSettle: [180, 420],
}

const CANVAS_PRESETS = {
  '16:9': { width: 1920, height: 1080, label: '横屏视频' },
  '9:16': { width: 1080, height: 1920, label: '竖屏视频' },
  '1:1': { width: 1080, height: 1080, label: '方形' },
}

/** 技能 §9 的转场预设库。 */


/** 技能 §12 的 14 个验收维度。 */
const SCORE_DIMENSIONS = [
  ['concept', '概念'],
  ['focus', '视觉焦点'],
  ['composition', '构图'],
  ['whitespace', '留白'],
  ['color', '色彩'],
  ['typography', '排版'],
  ['material', '材质'],
  ['motion', '动效'],
  ['rhythm', '节奏'],
  ['accuracy', '信息准确'],
  ['readability', '可读性'],
  ['performance', '性能'],
  ['consistency', '风格一致性'],
  ['delivery', '交付完整性'],
]

/** 技能 §12 的最终七问。 */
const FINAL_QUESTIONS = [
  '删除 30% 装饰是否更强？',
  '关闭发光、阴影和渐变后，构图是否仍成立？',
  '动画暂停在关键帧时是否仍然好看？',
  '手机上是否能在合理时间内读完？',
  '动效是否在解释、引导、反馈或叙事？',
  '每个材质效果是否有视觉理由？',
  '是否将“技术可实现”误当成“视觉上值得做”？',
]

/** 技能 §2.5 的镜头字段，顺序即分镜表的列顺序。 */
const SHOT_FIELDS = ['镜头编号', '时长', '景别', '主体', '画面动作', '文字/旁白', '音效', '转场', '目的']

const SHOT_SIZES = ['远景', '全景', '中景', '近景', '特写', '极特写']

// ── 运行时快照 ──────────────────────────────────────────────────────────────

/**
 * 数值型配置的合法区间。q004：区间不再写成 schemastery 的 min/max/step ——
 * 那类约束会让 `Config['~standard'].validate(config)` 返回 issues，cordis 因此
 * 判定配置不合法、**整插件激活失败**（技能段与全部工具一起消失）。
 * 现在区间只作运行时夹取：越界值退到最近边界，插件照常装载，其余模块不受牵连。
 */
const NUM_RANGES = Object.freeze({
  skillOrder: [100, 10999],
  distillSkillOrder: [100, 10999],
  distillSampleCount: [8, 40],
  aestheticThreshold: [0, 100],
  canvasWidth: [64, 8192],
  canvasHeight: [64, 8192],
  fpsTarget: [1, 120],
  durationSec: [1, 3600],
  retryLimit: [0, 5],
  requestTimeoutMs: [1000, 600000],
})

const SVG_BOOL_KEYS = [
  'masterEnabled', 'enableSkill', 'enableWorkflowTools', 'enableDistill', 'distillAllowWrite',
  'enableAestheticGate', 'enableStoryboard', 'enableAudioModule', 'enableTransitionLibrary',
  'enableImageHandoff', 'enableStreamProgress', 'enableExperimental', 'enableAipjFusion',
  'enableStyleLibrary',
]
const SVG_STR_KEYS = [
  'distillOutDir', 'stylePreset', 'rhythmPreset', 'paletteBg', 'paletteInk', 'paletteAccent',
  'decisionProvider', 'decisionModel', 'executionProvider', 'executionModel',
  'visionProvider', 'visionModel', 'chatProvider', 'chatModel',
]

function isFeatureEnabled(value) {
  return value === undefined || value === true
}

function normalizeSvgMotionConfig(rawValues, defaults = DEFAULTS) {
  const cfg = { ...defaults, ...(rawValues && typeof rawValues === 'object' ? rawValues : {}) }
  const num = (value, fallback, key) => {
    const v = Number.isFinite(value) ? value : fallback
    const range = key ? NUM_RANGES[key] : undefined
    return range ? Math.min(range[1], Math.max(range[0], v)) : v
  }
  const str = (value, fallback) => (typeof value === 'string' && value.length > 0 ? value : fallback)
  return {
    masterEnabled: cfg.masterEnabled !== false,
    enableSkill: isFeatureEnabled(cfg.enableSkill),
    skillOrder: num(cfg.skillOrder, defaults.skillOrder, 'skillOrder'),
    enableWorkflowTools: cfg.enableWorkflowTools !== false,
    enableDistill: isFeatureEnabled(cfg.enableDistill),
    distillSkillOrder: num(cfg.distillSkillOrder, defaults.distillSkillOrder, 'distillSkillOrder'),
    distillSampleCount: num(cfg.distillSampleCount, defaults.distillSampleCount, 'distillSampleCount'),
    distillAllowWrite: cfg.distillAllowWrite === true,
    distillOutDir: str(cfg.distillOutDir, defaults.distillOutDir),
    enableAestheticGate: cfg.enableAestheticGate !== false,
    aestheticThreshold: num(cfg.aestheticThreshold, defaults.aestheticThreshold, 'aestheticThreshold'),
    enableStoryboard: cfg.enableStoryboard !== false,
    enableAudioModule: cfg.enableAudioModule !== false,
    enableTransitionLibrary: cfg.enableTransitionLibrary !== false,
    enableImageHandoff: cfg.enableImageHandoff !== false,
    enableStreamProgress: cfg.enableStreamProgress !== false,
    enableExperimental: cfg.enableExperimental === true,
    enableAipjFusion: cfg.enableAipjFusion === true,
    enableStyleLibrary: cfg.enableStyleLibrary !== false,
    stylePreset: str(cfg.stylePreset, defaults.stylePreset),
    rhythmPreset: str(cfg.rhythmPreset, defaults.rhythmPreset),
    canvasWidth: num(cfg.canvasWidth, defaults.canvasWidth, 'canvasWidth'),
    canvasHeight: num(cfg.canvasHeight, defaults.canvasHeight, 'canvasHeight'),
    fpsTarget: num(cfg.fpsTarget, defaults.fpsTarget, 'fpsTarget'),
    durationSec: num(cfg.durationSec, defaults.durationSec, 'durationSec'),
    paletteBg: str(cfg.paletteBg, defaults.paletteBg),
    paletteInk: str(cfg.paletteInk, defaults.paletteInk),
    paletteAccent: str(cfg.paletteAccent, defaults.paletteAccent),
    retryLimit: num(cfg.retryLimit, defaults.retryLimit, 'retryLimit'),
    requestTimeoutMs: num(cfg.requestTimeoutMs, defaults.requestTimeoutMs, 'requestTimeoutMs'),
    decisionProvider: str(cfg.decisionProvider, ''),
    decisionModel: str(cfg.decisionModel, ''),
    executionProvider: str(cfg.executionProvider, ''),
    executionModel: str(cfg.executionModel, ''),
    visionProvider: str(cfg.visionProvider, ''),
    visionModel: str(cfg.visionModel, ''),
    chatProvider: str(cfg.chatProvider, ''),
    chatModel: str(cfg.chatModel, ''),
  }
}

function validateSvgMotionConfig(merged, rawValues) {
  for (const key of SVG_BOOL_KEYS) {
    if (key in rawValues && rawValues[key] !== undefined && typeof rawValues[key] !== 'boolean') {
      return { ok: false, error: new TypeError(`invalid boolean for ${key}`) }
    }
  }
  for (const key of Object.keys(NUM_RANGES)) {
    if (key in rawValues && rawValues[key] !== undefined && !Number.isFinite(rawValues[key])) {
      return { ok: false, error: new TypeError(`invalid number for ${key}`) }
    }
  }
  for (const key of SVG_STR_KEYS) {
    if (key in rawValues && rawValues[key] !== undefined && typeof rawValues[key] !== 'string') {
      return { ok: false, error: new TypeError(`invalid string for ${key}`) }
    }
  }
  return { ok: true, value: merged }
}

/** 模块开关清单，供工具与设置页共用（单一事实来源）。 */
function moduleList(rt) {
  return [
    { key: 'enableSkill', label: '技能注入', on: rt.enableSkill, note: `系统提示词 §order ${rt.skillOrder}` },
    { key: 'enableWorkflowTools', label: '工作流工具', on: rt.enableWorkflowTools, note: '10 个确定性工具' },
    { key: 'enableDistill', label: '蒸馏导演段', on: rt.enableDistill, note: `§order ${rt.distillSkillOrder} · 3 工具` },
    { key: 'enableAestheticGate', label: '审美验收门', on: rt.enableAestheticGate, note: `阈值 ${rt.aestheticThreshold}%` },
    { key: 'enableStoryboard', label: '分镜/时间线', on: rt.enableStoryboard, note: '§2.5' },
    { key: 'enableAudioModule', label: '音频/音效', on: rt.enableAudioModule, note: '§4' },
    { key: 'enableTransitionLibrary', label: '转场预设库', on: rt.enableTransitionLibrary, note: '§9 A–J'  },
    { key: 'enableImageHandoff', label: '生图交接', on: rt.enableImageHandoff, note: '§6 素材板 + 二次润色' },
    { key: 'enableStreamProgress', label: '流式输出', on: rt.enableStreamProgress, note: '§8.1 五阶段' },
    { key: 'enableExperimental', label: '实验性进阶', on: rt.enableExperimental, note: '默认关（§7.5）' },
    { key: 'enableStyleLibrary', label: '风格预设库', on: rt.enableStyleLibrary, note: `${STYLES.length} 风格 + 4 节奏` },
    { key: 'enableAipjFusion', label: 'AI-PJ 融合', on: rt.enableAipjFusion, note: '需 AI-PJ 同时启用' },
  ]
}

/** 模型路由四层；未登记的层如实标 `待用户配置`，不假装已接通。 */
function routingOf(rt) {
  const layer = (name, role, provider, model, fallbackNote, used = false) => ({
    layer: name,
    role,
    provider: provider || null,
    model: model || null,
    status: provider && model ? (used ? '已配置（调用结果以工具回执为准）' : '已登记') : '待用户配置',
    ...(provider && model ? {} : { note: fallbackNote }),
  })
  return {
    layers: [
      layer('决策层', '拆解任务、判断视觉方向、制定计划；由 svg_motion_plan 通过宿主 ctx.llm.stream 调用', rt.decisionProvider, rt.decisionModel, '未配置完整 provider/model 或宿主不支持 ctx.llm.stream 时，使用确定性保守计划', true),
      layer('执行层', '按明确步骤产码、产 Prompt、产素材清单与修复方案', rt.executionProvider, rt.executionModel, '未登记时按当前会话模型执行'),
      layer('读图模型', '素材板检查、参考帧分析（如 agnes / deepseek-v4.1）', rt.visionProvider, rt.visionModel, '未登记时本插件不做任何视觉调用'),
      layer('聊天模型', '无 Agent 能力的纯对话模型（如 opencode / 英伟达）', rt.chatProvider, rt.chatModel, '未登记时不启用'),
    ],
    apiKeyPolicy: '密钥只保存在宿主模型凭据中；本插件不读取、不落盘、不改写 api_key。决策层仅经宿主 ctx.llm.stream 发起模型调用；执行/读图/聊天路由目前只登记。',
    requestTimeoutMs: rt.requestTimeoutMs,
    retryLimit: rt.retryLimit,
  }
}

/** 未配置时把「需要用户补什么」写清楚，而不是装作跑通。 */
function nextSetupSteps(rt) {
  const steps = []
  if (!rt.visionProvider) steps.push('读图模型未登记：如果要走素材板检查/参考帧分析，需先在会话模型或图像插件里配置一个可用的视觉模型。')
  if (!rt.decisionProvider || !rt.decisionModel) steps.push('决策规划器未配置完整 provider/model：svg_motion_plan 将退化为确定性五阶段计划；如需强模型规划，请在宿主模型配置中确认 provider 与 model 均有效。')
  if (!rt.enableExperimental) steps.push('实验性进阶模块（豆包/GPT 生图桥/视频模型/Agent 服务/Computer Use）默认关闭；开启前请自行确认账号与额度风险。')
  return steps
}

// ── 工具实现 ────────────────────────────────────────────────────────────────

const briefProperties = {
  topic: { type: 'string', description: '主题（一句话）' },
  audience: { type: 'string', description: '受众' },
  platform: { type: 'string', description: '发布平台' },
  mood: { type: 'array', items: { type: 'string' }, description: '核心情绪，2–4 个词（如 克制/好奇/温暖）' },
  metaphor: { type: 'string', description: '视觉隐喻：用何种对象/运动表现抽象概念' },
  canvasPreset: { type: 'string', enum: ['16:9', '9:16', '1:1'], description: '画幅预设' },
  styleId: { type: 'string', description: '风格预设 id（见 svg_motion_style；省略取设置里的默认风格）' },
  rhythmId: { type: 'string', description: '节奏预设 id（beat-120 / beat-100 / beat-140 / none；省略取设置默认）' },
  referenceCard: {
    type: 'object',
    description: '可直接传入 atomstudy_learn_video 返回的 styleCard（schemaVersion 1）。只提取可用的节奏、颜色、运动、镜头、文字与后处理证据；未测字段保持未知，不会伪造。',
    additionalProperties: true,
  },
}

function createArtDirectionTool() {
  return {
    name: 'svg_motion_art_direction',
    description: '从任务目标和已知素材事实生成可审查的艺术指导：判断视觉家族、主体处理、构图、背景、色彩、字体、材质、动效与声音；给出按需工具链和稳定检查点。确定性本地规则，不调用模型、不执行外部服务。',
    parameters: {
      type: 'object',
      properties: {
        task: { type: 'string', description: '用户任务目标/视觉交付要求' },
        mediaType: { type: 'string', enum: ['auto', 'video', 'motion-graphics', 'illustration', 'ui', 'poster', 'explainer', 'audio-visual'], description: '交付媒介；auto 由任务文字推断' },
        assetDescription: { type: 'string', description: '已知源素材、角色设定、产品信息或参考图的可见事实；未知则留空' },
        audience: { type: 'string', description: '受众' },
        platform: { type: 'string', description: '发布平台/显示场景' },
        mood: { type: 'array', items: { type: 'string' }, description: '1–4 个情绪词' },
        styleHint: { type: 'string', description: '用户指定或参考的风格线索；没有则留空' },
        styleId: { type: 'string', description: '指定现有风格卡 id；必须是 svg_motion_style list 中的真实 id' },
        durationSec: { type: 'number', description: '视频/动效时长（秒），用于判断是否需要分镜' },
      },
      required: ['task'],
      additionalProperties: false,
    },
    output: objectOutput,
    execute(args) {
      return buildArtDirection(args || {})
    },
  }
}

function createBriefTool(rt) {
  return {
    name: 'svg_motion_brief',
    description: '生成技能 §1.2 要求的七项设计简报（视觉命题/核心情绪/视觉隐喻/阅读顺序/构图与留白/色彩与材质/动效理由），并附画布、色板、缓动与时间参数预设。写代码之前先跑这个。',
    parameters: {
      type: 'object',
      properties: briefProperties,
      required: ['topic'],
      additionalProperties: false,
    },
    output: objectOutput,
    execute(args) {
      const canvas = CANVAS_PRESETS[args && args.canvasPreset] ?? {
        width: rt.canvasWidth,
        height: rt.canvasHeight,
        label: '自定义画布',
      }
      const mood = Array.isArray(args && args.mood) && args.mood.length > 0 ? args.mood : ['克制', '理性']
      const styleOn = rt.enableStyleLibrary === true
      const styleSlice = styleOn
        ? briefStyleSlice((args && args.styleId) || rt.stylePreset, (args && args.rhythmId) || rt.rhythmPreset)
        : null
      const paletteSource = styleSlice
        ? styleSlice.palette
        : { bg: rt.paletteBg, ink: rt.paletteInk, accent: rt.paletteAccent }
      const reference = summarizeReferenceCard(args && args.referenceCard)
      const directorEval = evaluateAestheticPresets({
        task: args && args.topic,
        mood,
        styleHint: args && args.styleId,
        audience: args && args.audience,
        platform: args && args.platform,
      })
      const aspectRatio = (args && args.canvasPreset) || (canvas.height > canvas.width ? '9:16' : canvas.width === canvas.height ? '1:1' : '16:9')
      const designSystem = {
        paletteContrast: validatePaletteContrast({
          bg: paletteSource.bg || rt.paletteBg,
          ink: paletteSource.ink || rt.paletteInk,
          accent: paletteSource.accent || rt.paletteAccent,
          muted: paletteSource.muted || null,
        }),
        typography: buildTypographySystem({
          width: canvas.width,
          height: canvas.height,
          clarityTarget: directorEval.emotion_vector.clarity,
        }),
        composition: buildCompositionBlueprint({
          aspectRatio,
          clarity: directorEval.emotion_vector.clarity,
          density: directorEval.emotion_vector.density,
        }),
      }
      return {
        designBrief: {
          '视觉命题': `观众第一眼看见「${args.topic}」的主视觉隐喻，最终记住的是它的运动方式而不是装饰。`,
          '核心情绪': mood.slice(0, 4),
          '视觉隐喻': (args && args.metaphor) || '待定 —— 先用一个可被理解的具体物件承接抽象概念，再决定它的运动。',
          '阅读顺序': ['第一眼：一级焦点（唯一，靠位置/尺度/对比/清晰度取胜）', '第二眼：二级信息（解释焦点、承接叙事）', '第三眼：三级细节（注释/纹理/辅助线，按需出现）'],
          '构图与留白': '三级层级；允许偏心/对角线/大留白，但必须服务语义。网格是隐形秩序，不画在画面上。禁止平铺。',
          '色彩与材质': styleSlice
            ? `风格预设「${styleSlice.no} ${styleSlice.name}」：bg ${paletteSource.bg} / surface ${paletteSource.surface} / ink ${paletteSource.ink} / accent ${paletteSource.accent} / accent2 ${paletteSource.accent2} / accent3 ${paletteSource.accent3}。${paletteSource.ratio}`
            : `3–5 个核心色起手：bg ${rt.paletteBg} / ink ${rt.paletteInk} / accent ${rt.paletteAccent}。强调色只给真正重要的动作。`,
          '动效理由': '每个动效必须归入：解释 / 引导 / 转场 / 反馈 / 拟物情绪 / 节奏。归不进去的默认删除。',
          '参考片证据': reference && reference.accepted
            ? `已接入 atomstudy 风格卡 v1：置信度 ${reference.confidence == null ? '未知' : reference.confidence}；平均镜头 ${reference.pace.avgShotSec ?? '未测'} 秒；调色板 ${reference.color.palette.join(' / ') || '未测'}。只采用有证据的维度，未测项不做推断。`
            : reference ? reference.reason : '未接入 atomstudy 风格卡；请先运行 atomstudy_learn_video，再将其 styleCard 传入 referenceCard。',
        },
        referenceCard: reference,
        canvas: {
          preset: args && args.canvasPreset ? args.canvasPreset : 'custom',
          label: canvas.label,
          width: canvas.width,
          height: canvas.height,
          viewBox: `0 0 ${canvas.width} ${canvas.height}`,
          fpsTarget: rt.fpsTarget,
          durationSec: rt.durationSec,
        },
        palette: {
          ...paletteSource,
          mixing: '70/20/10 分配主色/辅助色/强调色；一色一职能，强调色面积 ≤3%。',
          material: '毛玻璃 rgba(255,255,255,.52–.76) + blur(10–18px)；云母纹理透明度 .025–.07；阴影 0 8px 28px rgba(20,24,20,.06–.12)，不必每个组件都加。',
        },
        stylePreset: styleSlice
          ? { ...styleSlice, checklist: styleChecklist(getStyle(styleSlice.id)) }
          : { enabled: false, note: '风格预设库已关闭（设置 → SVG 动效工坊 → 风格预设库）；按技能默认色板起手。' },
        timing: TIMING_MS,
        easing: EASING,
        avoidance: ['塑料质感', 'AI 科技风模板感', '无意义蓝紫渐变', '全屏霓虹', '满屏粒子', '装饰性网格', '过多简单几何', '过度玻璃拟态', '无目的弹跳', '每个元素都发光'],
        emotion_vector: directorEval.emotion_vector,
        designSystem,
        visual_rules: {
          palette_status: 'suggestion',
          flash_policy: 'no full-screen high-intensity white flash by default',
          reduced_motion_available: true,
        },
        audio: buildAudioContract({}),
        evidence: [
          makeEvidence({
            claim: `设计简报画布 (${canvas.width}x${canvas.height})、色板、缓动与时长参数均为新作品建议值`,
            evidence_type: 'suggestion',
            source: 'svg_motion_brief',
            method: 'DSH 通用工作流建议参数（非参考片实测值）',
            confidence: 'medium',
            verified: false,
          }),
        ],
        audience: (args && args.audience) || null,
        platform: (args && args.platform) || null,
        modules: moduleList(rt).map((m) => `${m.label}:${m.on ? '开' : '关'}`),
      }
    },
  }
}

function createStyleTool(rt) {
  const disabled = () => ({
    module: 'styleLibrary',
    enabled: false,
    note: '风格预设库已关闭（设置 → SVG 动效工坊 → 风格预设库）。开启后可取 20 套风格卡与 4 套节奏卡。',
  })
  return {
    name: 'svg_motion_style',
    description: '风格预设库：列出 / 查取 / 按一句话匹配 20 套风格卡（色板·字体·构图·动效·后处理·转场·配器·SVG 实现要点·禁忌）与 4 套节奏卡，并把「风格 × 节奏」拼成可直接贴进分镜/任务对象的注入块。写代码之前先取卡。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['list', 'get', 'match', 'apply'], description: 'list=列全部 / get=取一套 / match=按关键词匹配 / apply=拼注入块' },
        id: { type: 'string', description: '风格 id（get / apply 用；如 flat-science、cyber-glitch）' },
        rhythmId: { type: 'string', description: '节奏 id（beat-120 / beat-100 / beat-140 / none）' },
        query: { type: 'string', description: '一句话描述或关键词（match 用，如「科普 四季」）' },
        limit: { type: 'number', description: 'match 返回条数，默认 5' },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: objectOutput,
    execute(args) {
      if (rt.enableStyleLibrary !== true) return disabled()
      const action = (args && args.action) || 'list'
      if (action === 'list') {
        return {
          module: 'styleLibrary',
          enabled: true,
          count: STYLES.length,
          defaults: { styleId: rt.stylePreset, rhythmId: rt.rhythmPreset },
          styles: listStyles(),
          aestheticPresetsCount: AESTHETIC_PRESETS_8.length,
          aestheticPresets: listAestheticPresets().map((ap) => `${ap.display_name}（${ap.id}）— ${ap.expression}`),
          rhythms: RHYTHMS.map((r) => `${r.name}（${r.id}）— ${r.useFor}`),
          next: '选定后调 svg_motion_style(action=apply, id=…, rhythmId=…) 拿注入块，再进 svg_motion_brief / svg_motion_storyboard。',
        }
      }
      if (action === 'get') {
        const reqId = (args && args.id) || rt.stylePreset
        const style = getStyle(reqId)
        if (style !== undefined) {
          return { module: 'styleLibrary', style, checklist: styleChecklist(style) }
        }
        const preset8 = getAestheticPreset(reqId)
        if (preset8) {
          return { module: 'styleLibrary', kind: 'aestheticPreset', preset: preset8 }
        }
        return {
          module: 'styleLibrary',
          error: `unknown style id: ${reqId}`,
          available: STYLES.map((s) => s.id),
          availableAestheticPresets: AESTHETIC_PRESETS_8.map((ap) => ap.id),
        }
      }
      if (action === 'match') {
        const query = args && args.query
        const candidates = matchStyles(query, Number.isFinite(args && args.limit) ? args.limit : 5)
        const directorEval = evaluateAestheticPresets({ task: query || '' })
        const semanticMotionMatches = resolveSemanticMotionIntent(query || '')
        if (candidates.length === 0) {
          return {
            module: 'styleLibrary',
            query: query || null,
            matched: [],
            aestheticMatches: directorEval.candidates,
            aestheticRejected: directorEval.rejected,
            fallback: rt.stylePreset,
            note: '没有命中风格卡 —— 按设置里的默认风格起手，并在交付里说明「回退到默认风格」而不是硬套；可参考 aestheticMatches（启发式匹配分，非实测）。',
          }
        }
        return {
          module: 'styleLibrary',
          query: query || null,
          semanticMotionMatches,
          matched: candidates,
          top: candidates[0].id,
          aestheticMatches: directorEval.candidates,
          aestheticRejected: directorEval.rejected,
        }
      }
      // apply
      const block = styleBlock((args && args.id) || rt.stylePreset, (args && args.rhythmId) || rt.rhythmPreset)
      return {
        module: 'styleLibrary',
        enabled: true,
        injection: block.text,
        palette: block.palette,
        style: {
          id: block.style.id,
          no: block.style.no,
          name: block.style.name,
          typography: block.style.type,
          layout: block.style.layout,
          motion: block.style.motion,
          post: block.style.post,
          transitions: block.style.transitions,
          audio: block.style.audio,
          plan: block.style.plan,
          promptTail: block.style.promptTail,
          forbid: block.style.forbid,
        },
        rhythm: block.rhythm
          ? { id: block.rhythm.id, name: block.rhythm.name, bpm: block.rhythm.bpm, beatSec: block.rhythm.beatSec, hit: block.rhythm.hit, pushIn: block.rhythm.pushIn, heavyCard: block.rhythm.heavyCard }
          : null,
        checklist: styleChecklist(block.style),
        usage: '把 injection 段贴进分镜表上方或任务对象 style 字段；色板与禁忌是硬约束，动效参数可按内容微调但要写清改了哪一维。',
      }
    },
  }
}

function createStoryboardTool(rt) {
  const disabled = () => ({
    module: 'storyboard',
    enabled: false,
    note: '分镜/时间线模块已关闭（设置 → SVG 动效工坊 → 分镜/时间线）。开启后本工具返回分镜表。',
  })
  return {
    name: 'svg_motion_storyboard',
    description: '按技能 §2.5 生成分镜表：先相似条件、再事件序列、再分镜；每镜头给出编号/时长/景别/主体/画面动作/文字/音效/转场/目的，并检查分镜之间的视觉连续性。',
    parameters: {
      type: 'object',
      properties: {
        topic: { type: 'string', description: '主题' },
        hook: { type: 'string', description: '开场钩子（反直觉问题或熟悉场景）' },
        durationSec: { type: 'number', description: '总时长（秒）' },
        shotCount: { type: 'number', description: '镜头数，默认 6' },
        transitionPlan: { type: 'array', items: { type: 'string', enum: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'] }, description: '指定各镜头末尾使用的转场 id；省略时按 A–J 循环' },
      },
      required: ['topic'],
      additionalProperties: false,
    },
    output: objectOutput,
    execute(args) {
      if (!rt.enableStoryboard) return disabled()
      const total = Number.isFinite(args && args.durationSec) ? args.durationSec : rt.durationSec
      const count = Math.max(2, Math.min(24, Number.isFinite(args && args.shotCount) ? args.shotCount : 6))
      const plan = Array.isArray(args && args.transitionPlan) && args.transitionPlan.length > 0 ? args.transitionPlan : null
      const per = Math.round((total / count) * 1000) / 1000
      const narrative = ['钩子', '视觉隐喻', '机制拆解 1', '机制拆解 2', '误解修正', '哲学余韵']
      const shots = []
      for (let i = 0; i < count; i += 1) {
        const transitionId = plan ? plan[i % plan.length] : 'ABCDEFGHIJ'[i % 10]
        const scene = narrative[i] ?? `展开 ${i - narrative.length + 2}`
        shots.push({
          '镜头编号': `S${i + 1}`,
          '时长': per,
          '景别': SHOT_SIZES[Math.min(SHOT_SIZES.length - 1, Math.floor((i / count) * SHOT_SIZES.length))],
          '主体': i === 0 ? `${args.topic} —— 钩子：${(args && args.hook) || '一个反直觉问题或观众熟悉的场景'}` : `${args.topic} —— ${scene}`,
          '画面动作': '只承担一个主要信息任务；按语义新增一个重要关系，不堆叠。',
          '文字/旁白': '文案按逻辑顺序出现（A → B → C）；允许插叙或有意省略，不允许把有因果关系的句子一次性平铺。',
          '音效': rt.enableAudioModule ? '留出安静段落；音效需有层级，不要每次动画都配“嗖”。' : '（音频模块关闭）',
          '转场': `${transitionId} · ${TRANSITIONS[transitionId].name}`,
          '目的': i === 0 ? '钩住注意力' : i === count - 1 ? '留余韵，不用空泛金句强行升华' : '解释 / 引导',
          readingBudget: checkShotReadingBudget(
            '文案按逻辑顺序出现（A → B → C）',
            per,
          ),
        })
      }
      return {
        module: 'storyboard',
        enabled: true,
        topic: args.topic,
        totalDurationSec: total,
        shotCount: count,
        columns: SHOT_FIELDS,
        shots,
        continuityCheck: [
          '位置连续性：相邻镜头主体锚点是否可追溯',
          '色彩连续性：相邻镜头主色是否突变（突变需有语义理由）',
          '运动方向连续性：镜头间运动方向是否冲突',
          '形状匹配：是否存在可复用的轮廓衔接点',
          '声音桥接：是否用 F 类转场把下一场景的声音提前',
        ],
        motifRule: '同一主题可反复使用视觉母题，但每次语义变化时必须让母题产生变化，而不是重复播放同一动画。',
        transitionsUsed: Object.fromEntries([...new Set(shots.map((s) => s['转场'][0]))].map((id) => [id, TRANSITIONS[id]])),
      }
    },
  }
}

function createTransitionTool(rt) {
  return {
    name: 'svg_motion_transition',
    description: '查询技能 §9 的十种转场预设 A–J（含长曝光残影、星座连线、光环绕标、压成细线），返回适用场景、实现要点与禁忌。',
    parameters: {
      type: 'object',
      properties: {
        id: { type: 'string', enum: ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'all'], description: '预设 id，或 all' },
      },
      additionalProperties: false,
    },
    output: objectOutput,
    execute(args) {
      if (!rt.enableTransitionLibrary) {
        return { module: 'transitions', enabled: false, note: '转场预设库已关闭（设置 → SVG 动效工坊 → 转场预设库）。' }
      }
      const id = args && args.id ? args.id : 'all'
      if (id === 'all') return { module: 'transitions', enabled: true, presets: TRANSITIONS }
      const preset = TRANSITIONS[id]
      return preset ? { module: 'transitions', enabled: true, preset } : { module: 'transitions', error: `unknown transition id: ${id}` }
    },
  }
}

/**
 * q005：后处理量化区间。所有阈值都照抄 knowledge/postfx-ranges.md，
 * 不另立一套数字 —— 改阈值必须先改那份文档，再改这里。
 */
const POSTFX_RANGES = Object.freeze({
  source: 'knowledge/postfx-ranges.md',
  bloomDeltaMin: 1.5, // §一 Bloom 判据：开/关帧平均差 ≥1.5/255
  chromaSplitMin: 0.5, // §一 色差判据：通道位移 mean|Δ(R−B)| ≥0.5
  grainDeltaMin: 0.8, // §一 颗粒判据：空白区 patch 标准差 ≥0.8
  dofRatioMin: 2, // §一 景深判据：远景强边缘像素数 关/开 ≥2
  lumaMeanMin: 28, // §二 暗部纪律：全画面均值下限
  lumaMeanMax: 45, // §二 暗部纪律：全画面均值上限
  textCollisions: 0, // §四 text_box_collisions 必须为 0
})

/** evidence 的六项指标与判据文案（顺序即报告顺序）。 */
const POSTFX_METRICS = [
  ['bloomDelta', 'Bloom（开/关帧平均差）', `≥${POSTFX_RANGES.bloomDeltaMin}`, (v) => v >= POSTFX_RANGES.bloomDeltaMin, 'hard'],
  ['chromaSplit', '色差（mean|Δ(R−B)|）', `≥${POSTFX_RANGES.chromaSplitMin}`, (v) => v >= POSTFX_RANGES.chromaSplitMin, 'hard'],
  ['grainDelta', '颗粒（空白区 patch σ）', `≥${POSTFX_RANGES.grainDeltaMin}`, (v) => v >= POSTFX_RANGES.grainDeltaMin, 'hard'],
  ['dofRatio', '景深（远景强边缘 关/开）', `≥${POSTFX_RANGES.dofRatioMin}`, (v) => v >= POSTFX_RANGES.dofRatioMin, 'hard'],
  ['lumaMean', '暗部（全画面均值）', `${POSTFX_RANGES.lumaMeanMin}–${POSTFX_RANGES.lumaMeanMax}`,
    (v) => v >= POSTFX_RANGES.lumaMeanMin && v <= POSTFX_RANGES.lumaMeanMax, 'dark'],
  ['textCollisions', '文本包围盒相交数', `= ${POSTFX_RANGES.textCollisions}`, (v) => v === POSTFX_RANGES.textCollisions, 'text'],
]

/** 把 evidence 折成「后处理 / 节奏 / 可读性」三维分数与理由。 */
function judgeEvidence(raw) {
  const ev = raw && typeof raw === 'object' ? raw : {}
  const metrics = POSTFX_METRICS.map(([key, label, rule, pass, group]) => {
    const value = Number(ev[key])
    const known = ev[key] !== undefined && ev[key] !== null && Number.isFinite(value)
    return { key, label, rule, group, value: known ? value : null, pass: known ? pass(value) : null }
  })
  const by = Object.fromEntries(metrics.map((m) => [m.key, m]))
  const missing = metrics.filter((m) => m.value === null).map((m) => m.key)
  const hard = metrics.filter((m) => m.group === 'hard')
  const hardPass = hard.filter((m) => m.pass === true).length
  const darkOk = by.lumaMean.pass === true
  const luma = by.lumaMean.value
  const collisions = by.textCollisions.value
  const fmt = (m) => `${m.label} ${m.value === null ? '未提供' : m.value}${m.value === null ? '' : `（要求 ${m.rule}）`}`

  // 后处理：四项硬指标达标数 + 暗部纪律（§一「至少两项达标」+ §二）
  let postfx
  let postfxReason
  if (hardPass === 4 && darkOk) {
    postfx = 5
    postfxReason = `四项硬指标全达标（${hard.map(fmt).join('；')}），且${fmt(by.lumaMean)}落在区间内`
  } else if (hardPass >= 2 && darkOk) {
    postfx = 4
    postfxReason = `四项硬指标达标 ${hardPass}/4，满足「至少两项达标」但未全满：${hard.filter((m) => !m.pass).map(fmt).join('；') || '无短板'}；暗部达标`
  } else if (hardPass >= 2) {
    postfx = 3
    postfxReason = `四项硬指标达标 ${hardPass}/4 但暗部不达标：${fmt(by.lumaMean)}，需落在 28–45`
  } else if (hardPass === 1) {
    postfx = 2
    postfxReason = `四项硬指标只达标 1/4，未达「至少两项」，看不出后处理：${hard.filter((m) => m.pass !== true).map(fmt).join('；')}`
  } else {
    postfx = 1
    postfxReason = `四项硬指标全不达标，视同未做后处理：${hard.map(fmt).join('；')}`
  }

  // 节奏：强弱拍是否有可辨的层次（色差脉冲 / 颗粒底噪 / 景深分层）
  const pulse = [by.chromaSplit, by.grainDelta, by.dofRatio].filter((m) => m.pass === true).length
  const rhythm = pulse === 3 ? 5 : pulse === 2 ? 4 : pulse === 1 ? 3 : 1
  const rhythmReason = `强弱拍层次信号达标 ${pulse}/3（${[by.chromaSplit, by.grainDelta, by.dofRatio].map(fmt).join('；')}）`

  // 可读性：文本碰撞是硬红线（必须 0），暗部纪律决定手机上能不能读
  let readability
  let readabilityReason
  if (by.textCollisions.value === null) {
    readability = darkOk ? 4 : luma !== null && luma < POSTFX_RANGES.lumaMeanMin ? 2 : 3
    readabilityReason = `未提供 textCollisions（要求 0），按上限 4 记；${fmt(by.lumaMean)}`
  } else if (collisions > 0) {
    readability = 1
    readabilityReason = `文本包围盒相交 ${collisions} 处，要求必须为 0 —— 不合格（§四）`
  } else if (darkOk) {
    readability = 5
    readabilityReason = `文本碰撞 0，且${fmt(by.lumaMean)}，手机上可读`
  } else if (luma !== null && luma < POSTFX_RANGES.lumaMeanMin) {
    readability = 2
    readabilityReason = `文本碰撞 0，但${fmt(by.lumaMean)}偏暗，手机上一压就糊（§二）`
  } else {
    readability = 3
    readabilityReason = `文本碰撞 0，但${fmt(by.lumaMean)}偏亮，主体与背景对比不足（§二）`
  }

  return {
    metrics,
    missing,
    gate: judgePostFxEvidence(metrics),
    derived: {
      material: { score: postfx, reason: postfxReason },
      rhythm: { score: rhythm, reason: rhythmReason },
      readability: { score: readability, reason: readabilityReason },
    },
  }
}

function createScoreTool(rt) {
  return {
    name: 'svg_motion_score',
    description: '审美与制作验收：按 14 维评分。视频正式验收请同时传 evidence（后处理/亮度/文本碰撞实测）与 craft（镜头目标/歌词碰撞/几何/转场实测）；任一缺失、不完整或硬约束失败均不得判通过。',
    parameters: {
      type: 'object',
      properties: {
        previewArtifact: {
          type: 'string',
          description: '可选。实际预览帧路径、截图或渲染产物标识；无任何预览/实测证据时不得判通过。',
        },
        scores: {
          type: 'object',
          description: '14 个维度 1–5 分；键为 concept/focus/composition/whitespace/color/typography/material/motion/rhythm/accuracy/readability/performance/consistency/delivery',
          additionalProperties: true,
        },
        craft: {
          type: 'object',
          description: '制作硬约束实测。cameraTargetCoverage / geometry*Coverage / storyboardTransitionRatio / hardCutRatio 均为 0–1 比例；lyricsCollisions 必须为 0。craft 一旦传入，缺字段视为未完成验收。',
          properties: {
            shotCount: { type: 'integer', description: '至少 1 个镜头。' },
            cameraTargetCoverage: { type: 'number', description: '范围 0–1。' },
            lyricsCollisions: { type: 'integer', description: '必须为非负整数，正式验收要求为 0。' },
            geometrySceneCount: { type: 'integer', description: '非负整数。' },
            geometryAxisCoverage: { type: 'number', description: '范围 0–1。' },
            geometryTickCoverage: { type: 'number', description: '范围 0–1。' },
            geometryAnimatedMeasureCoverage: { type: 'number', description: '范围 0–1。' },
            storyboardTransitionRatio: { type: 'number', description: '范围 0–1。' },
            hardCutRatio: { type: 'number', description: '范围 0–1。' },
          },
          additionalProperties: false,
        },
        evidence: {
          type: 'object',
          description: '可选。后处理与暗部的实测值（取自渲染脚本的 out/qa.json）。传入时按 knowledge/postfx-ranges.md 的区间自动判 material（后处理）/ rhythm（氛围节奏）/ readability（可读性）三维，覆盖同名的传入分。',
          properties: {
            bloomDelta: { type: 'number', description: 'Bloom 开/关帧平均差，要求 ≥1.5' },
            chromaSplit: { type: 'number', description: '通道位移 mean|Δ(R−B)|，要求 ≥0.5' },
            grainDelta: { type: 'number', description: '空白区 patch 标准差，要求 ≥0.8' },
            dofRatio: { type: 'number', description: '远景强边缘像素数 关/开，要求 ≥2' },
            lumaMean: { type: 'number', description: '全画面均值，要求落在 28–45' },
            textCollisions: { type: 'number', description: '任意两段可见文本包围盒相交数，必须为 0' },
          },
          additionalProperties: false,
        },
      },
      required: [],
      additionalProperties: false,
    },
    output: objectOutput,
    execute(args) {
      if (!rt.enableAestheticGate) {
        return { module: 'aestheticGate', enabled: false, note: '审美验收门已关闭（设置 → SVG 动效工坊 → 审美验收门）。' }
      }
      const input = (args && args.scores) || {}
      if (Object.values(input).some(value => typeof value !== 'number' || !Number.isFinite(value))) throw new TypeError('scores 的每个维度值都必须是有限数字')
      const hasPreview = Boolean(args && typeof args.previewArtifact === 'string' && args.previewArtifact.trim().length > 0)
      const hasAnyScore = Object.keys(input).length > 0
      const hasEv = !!(args && args.evidence && typeof args.evidence === 'object')
      const hasCr = !!(args && args.craft && typeof args.craft === 'object')
      if (!hasPreview && !hasAnyScore && !hasEv && !hasCr) {
        return {
          module: 'aestheticGate',
          enabled: true,
          status: 'not_run',
          verdict: 'pending — 需要真实预览帧或渲染产物后才可评分（没有预览不得判通过）',
          threshold: rt.aestheticThreshold,
          scoredCount: 0,
          unscored: SCORE_DIMENSIONS.map(([, label]) => label),
          totalPercent: 0,
          rule: '只有拿到真实预览帧、实际页面或渲染产物后才调用评分；仅凭文字简报不得声称通过。',
        }
      }
      const rows = []
      for (const [key, label] of SCORE_DIMENSIONS) {
        const raw = Number(input[key])
        const score = Number.isFinite(raw) ? Math.max(1, Math.min(5, raw)) : null
        rows.push({
          key,
          label,
          score,
          status: score === null ? '未评' : score < 4 ? '优先修复' : '达标',
        })
      }

      // q005：evidence 存在时，用文档区间覆盖三维；不存在时输出与旧版逐字段同构。
      const hasEvidence = !!(args && args.evidence && typeof args.evidence === 'object')
      let evidenceBlock = null
      if (hasEvidence) {
        evidenceBlock = judgeEvidence(args.evidence)
        for (const row of rows) {
          const derived = evidenceBlock.derived[row.key]
          if (!derived) continue
          row.providedScore = row.score
          row.score = derived.score
          row.reason = derived.reason
          row.source = 'evidence'
          row.status = derived.score < 4 ? '优先修复' : '达标'
        }
      }

      const hasCraft = !!(args && args.craft && typeof args.craft === 'object')
      const craftGate = hasCraft ? judgeCraftEvidence(args.craft) : null
      const evidenceGate = hasEvidence ? evidenceBlock.gate : null
      const productionMissing = [
        ...(evidenceGate ? evidenceGate.missing : []),
        ...(craftGate ? craftGate.missing : []),
        ...(hasEvidence && !hasCraft ? ['craft'] : []),
        ...(hasCraft && !hasEvidence ? ['evidence'] : []),
      ]
      const productionFailed = [
        ...(evidenceGate ? evidenceGate.failed : []),
        ...(craftGate ? craftGate.failed : []),
      ]
      const productionGate = (hasEvidence || hasCraft) ? {
        missing: [...new Set(productionMissing)],
        failed: [...new Set(productionFailed)],
        verdict: productionMissing.length ? 'incomplete' : productionFailed.length ? 'fail' : 'pass',
        evidence: evidenceGate,
        craft: craftGate,
      } : null
      const scored = rows.filter((r) => r.score !== null)
      const sum = scored.reduce((acc, r) => acc + r.score, 0)
      const unscored = rows.filter((r) => r.score === null).map((r) => r.label)
      const percent = scored.length === 0 ? 0 : Math.round((sum / (scored.length * 5)) * 100)
      const low = rows.filter((r) => r.score !== null && r.score < 4)
      const base = {
        module: 'aestheticGate',
        enabled: true,
        threshold: rt.aestheticThreshold,
        dimensions: rows,
        scoredCount: scored.length,
        unscored,
        totalPercent: percent,
        belowFour: low.map((r) => r.label),
        verdict: unscored.length > 0 ? '未完成 —— 还有维度未评'
          : productionGate && productionGate.verdict === 'incomplete' ? '未完成 —— 视频制作硬约束证据不完整（evidence 与 craft 需成对提供）'
            : productionGate && productionGate.verdict === 'fail' ? '需迭代 —— 视频制作硬约束未通过，不直接交付'
              : percent >= rt.aestheticThreshold ? '通过' : '需迭代，不直接交付',
        craftGate,
        evidenceGate,
        productionGate,
        fixOrder: low.map((r) => `${r.label}（${r.score} 分）`).concat(productionGate && productionGate.missing.length ? productionGate.missing.map((key) => `补充制作证据：${key}`) : [], productionGate && productionGate.failed.length ? productionGate.failed.map((key) => `制作硬约束：${key}`) : []),
        finalQuestions: FINAL_QUESTIONS,
        rule: `低于 4 分的项目优先修复；总分低于 ${rt.aestheticThreshold}% 时先迭代；视频验收时 evidence 与 craft 必须成对完整且全部硬门通过。`,
      }
      if (!hasEvidence) return base
      return {
        ...base,
        evidence: {
          source: POSTFX_RANGES.source,
          metrics: evidenceBlock.metrics,
          missing: evidenceBlock.missing,
          gate: evidenceBlock.gate,
          derived: evidenceBlock.derived,
          note: '三维分数由 knowledge/postfx-ranges.md 的区间自动判定；同名的传入分记在 providedScore。',
        },
      }
    },
  }
}

function createPromptsTool(rt) {
  return {
    name: 'svg_motion_prompts',
    description: '产出技能里的可复制提示词模板：kind=image_board 生图素材板（一张图多要素、便于裁切）、image_polish 二次润色交接、audio_sfx 音效生成。模板只填参数，不代调任何模型。',
    parameters: {
      type: 'object',
      properties: {
        kind: { type: 'string', enum: ['image_board', 'image_polish', 'audio_sfx'], description: '模板类型' },
        topic: { type: 'string', description: '主题' },
        use: { type: 'string', description: '用途：具体镜头/图层/元素' },
        style: { type: 'string', description: '风格：编辑设计/自然写实/手绘/复古印刷/电影氛围' },
        ratio: { type: 'string', description: '比例，如 3:2 / 16:9' },
        elements: { type: 'array', items: { type: 'string' }, description: '素材板上要出现的独立元素（生图素材板用）' },
        duration: { type: 'string', description: '音效时长' },
        event: { type: 'string', description: '音效对应的画面事件' },
      },
      required: ['kind'],
      additionalProperties: false,
    },
    output: objectOutput,
    execute(args) {
      const kind = args && args.kind ? args.kind : 'image_board'
      if (!['image_board', 'image_polish', 'audio_sfx'].includes(kind)) throw new Error(`Unsupported prompt kind: ${String(kind)}`)
      const topic = (args && args.topic) || '[主题]'
      if (kind === 'image_board') {
        if (!rt.enableImageHandoff) {
          return { module: 'imageHandoff', enabled: false, note: '生图交接模块已关闭（设置 → SVG 动效工坊 → 生图交接）。' }
        }
        const elements = Array.isArray(args && args.elements) && args.elements.length > 0 ? args.elements : ['[元素 1]', '[元素 2]', '[元素 3]']
        return {
          module: 'imageHandoff',
          kind,
          elements,
          prompt: [
            `任务：为「${topic}」制作可后期裁切使用的美术素材板。`,
            `用途：${(args && args.use) || '[具体镜头/图层/元素]'}`,
            `风格：${(args && args.style) || '编辑设计'}`,
            `构图：${(args && args.ratio) || '3:2'}；元素按独立单元分区排列（${elements.join(' / ')}）；元素间留足空隙；主体不被裁切；视角统一。`,
            '光照：[主光方向]，阴影柔和且方向一致，材质真实克制。',
            `色彩：主色 ${rt.paletteInk}、辅助色 ${rt.paletteBg}、强调色 ${rt.paletteAccent}；限制颜色数量，避免无意义的高饱和渐变。`,
            '背景：透明或纯色干净低对比背景。',
            '后期用途：每个元素需轮廓清晰、边界明确、便于抠图/裁切/做视差或局部动画。',
            '质量要求：视觉焦点明确、比例可信、纹理不过度锐化、无水印、无随机文字、无重复多余元素。',
            '排除项：塑料感、廉价霓虹、过度光晕、过度锐化、杂乱背景、错误透视、相互粘连的素材。',
          ].join('\n'),
          budgetNote: '额度和素材复用：一张图尽量做成整洁素材板，生成后在本地裁切为多个素材；不要在素材板上生成文字，文字后期用 SVG 排版。',
          handoff: {
            stage1: '当前模型：分析主题、构图、素材拆分与约束 → 产出上面的结构化 Prompt。',
            stage2: `决策层（${rt.decisionProvider ? `${rt.decisionProvider}/${rt.decisionModel || '默认'}` : '未登记，待用户配置'}）：检查信息完整性、风格统一性、可裁切性与参数冲突。`,
            stage3: '执行模型：调用图像生成器。失败最多做两次针对性修正；仍失败则返回错误、尝试记录、当前 Prompt 与待决策项，不要无限重试。',
          },
        }
      }
      if (kind === 'image_polish') {
        return {
          module: 'imageHandoff',
          kind,
          polishInstruction: [
            '请对下面的生图提示词做二次润色，并补齐参数。检查：',
            '1. 信息完整性：主体、用途、比例、光照方向、材质、色彩约束、背景是否齐全；',
            '2. 风格统一性：是否与已定风格/色板冲突；',
            '3. 可裁切性：元素是否分区、留白是否足够、是否互相遮挡；',
            '4. 参数冲突：比例与元素数量、分辨率与细节量是否矛盾。',
            '输出：润色后的完整提示词 + 参数表 + 仍然不确定、需要用户决策的项。不要替你调用图像模型。',
            '',
            `待润色的提示词：${(args && args.use) || '[在这里粘贴]'}`,
          ].join('\n'),
        }
      }
      if (!rt.enableAudioModule) {
        return { module: 'audio', enabled: false, note: '音频/音效模块已关闭（设置 → SVG 动效工坊 → 音频/音效）。' }
      }
      return {
        module: 'audio',
        kind,
        prompt: `生成一段 ${(args && args.duration) || '[时长]'} 的 ${(args && args.style) || '[类型]'} 音效，用于 ${(args && args.event) || '[画面事件]'}。起始 [起始状态]，在 [时间点] 出现 [主要变化]，尾部 [衰减方式]。质感 [真实/柔软/颗粒/金属/空气感]，空间 [近/远/干燥/有混响]，情绪 [关键词]。避免 [不需要的音色/过度夸张/明显循环]。请提供干净版本与较轻版本。`,
        audioWorkflow: [
          '先列出音频需求：旁白、环境底噪、动作音效、转场音效、音乐。',
          '对每个音效写清：事件、时长、质感、起止、频率范围倾向、空间感、情绪。',
          '能联网检索时优先找授权清晰、来源可信的音效；需要用户提供素材时提出请求，同时继续做可替换的占位方案。',
          '当前环境不能生成音频时，只输出可复制的 Prompt 与时间码，不要谎称音频已生成。',
          '音频要反馈到视觉：撞击产生轻微波纹/位移，低频出现时可有细微亮度变化，转场音效与遮罩/运动同步。',
          '不要每次动画都配一个“嗖”；音效需有层级，保留安静段落。',
        ],
      }
    },
  }
}

function createTaskTool(rt) {
  return {
    name: 'svg_motion_task',
    description: '产出技能 §7.2 的标准任务对象 JSON（含 deliverables/canvas/style/constraints/validation/retry_limit）、§7.3 的失败回传模板，以及本插件登记的模型路由与画布预设。',
    parameters: {
      type: 'object',
      properties: {
        goal: { type: 'string', description: '一句话目标' },
        taskId: { type: 'string', description: '任务号，默认 motion-001' },
        constraints: { type: 'array', items: { type: 'string' }, description: '约束，如 自包含 / 无外部图片依赖' },
        validation: { type: 'array', items: { type: 'string' }, description: '验证方式，如 浏览器打开 / 文字可读 / 时长符合' },
        deliverables: { type: 'array', items: { type: 'string' }, description: '交付物，默认 index.html + README.md' },
      },
      required: ['goal'],
      additionalProperties: false,
    },
    output: objectOutput,
    execute(args) {
      const canvasPreset = { width: rt.canvasWidth, height: rt.canvasHeight }
      return {
        task: {
          task_id: (args && args.taskId) || 'motion-001',
          goal: args.goal,
          deliverables: Array.isArray(args && args.deliverables) && args.deliverables.length > 0 ? args.deliverables : ['index.html', 'README.md'],
          canvas: {
            width: canvasPreset.width,
            height: canvasPreset.height,
            fps_target: rt.fpsTarget,
            duration_sec: rt.durationSec,
          },
          style: { mood: ['自然', '克制'], palette: [rt.paletteBg, rt.paletteInk, rt.paletteAccent] },
          constraints: Array.isArray(args && args.constraints) && args.constraints.length > 0 ? args.constraints : ['自包含', '无外部图片依赖'],
          validation: Array.isArray(args && args.validation) && args.validation.length > 0 ? args.validation : ['浏览器打开', '文字可读', '动画时长符合'],
          retry_limit: rt.retryLimit,
        },
        failureReportTemplate: [
          '状态：失败 / 部分成功',
          '失败阶段：',
          '复现步骤：',
          '预期结果：',
          '实际结果：',
          '错误信息/控制台日志：',
          `已尝试修复（最多 ${rt.retryLimit} 次）：`,
          '未解决原因或不确定项：',
          '建议决策层选择：修复 / 降级方案 / 请求用户补充',
        ].join('\n'),
        routing: routingOf(rt),
        streamStages: rt.enableStreamProgress
          ? ['阶段 1：需求与视觉简报', '阶段 2：分镜/时间线', '阶段 3：可运行原型', '阶段 4：审美和技术修复', '阶段 5：交付与验证报告']
          : null,
        streamRule: '流式输出只呈现真实完成的内容，不要把尚未执行的任务显示为“已完成”。',
        nextSetupSteps: nextSetupSteps(rt),
      }
    },
  }
}

function createPlanTool(ctx, rt) {
  return {
    name: 'svg_motion_plan',
    description: '调用已配置的决策模型生成经过 schema 校验的分阶段计划；模型路由不可用或输出无效时自动退化为确定性五阶段计划。此工具只规划，不执行工具、不写文件；执行由当前 Agent 负责。',
    parameters: {
      type: 'object',
      properties: {
        goal: { type: 'string', description: '本次工作目标' },
        context: { type: 'string', description: '项目现状、源代码结构、已有决策或背景（最多 12000 字符）' },
        constraints: { type: 'array', items: { type: 'string' }, description: '硬约束与禁止事项' },
        deliverables: { type: 'array', items: { type: 'string' }, description: '明确需要交付的文件/成果' },
        referenceSummary: { type: 'string', description: 'atomstudy 风格卡或其他参考证据的摘要（最多 3000 字符）' },
      },
      required: ['goal'],
      additionalProperties: false,
    },
    output: objectOutput,
    async execute(args) {
      const input = args && typeof args === 'object' ? args : {}
      const result = await runPlanner(ctx, { provider: rt.decisionProvider, model: rt.decisionModel }, input, { timeoutMs: rt.requestTimeoutMs })
      return {
        module: 'decisionPlanner',
        enabled: true,
        status: result.status,
        reason: result.reason,
        route: result.route || (rt.decisionProvider && rt.decisionModel ? { provider: rt.decisionProvider, model: rt.decisionModel } : null),
        plan: result.plan,
        executionOwner: 'current-agent',
        sideEffects: false,
        note: result.status === 'planned'
          ? '规划已生成并通过结构校验；请由当前执行 Agent 按步骤调用工具并逐项验证。'
          : '当前使用保守计划降级；没有伪装成决策模型已成功调用。',
      }
    },
  }
}

function createReferenceCatalogTool() {
  return {
    name: 'svg_motion_reference_catalog',
    description: '查询 13 段参考视频的实测规格/抽帧观察/低置信音频推断档案，以及 8 套带 8D 情绪起步向量的审美预设。严格区分 measured / observed / inferred / unknown，绝不把周期候选当成 verified_bpm。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['list', 'get', 'presets', 'audit', 'ae_sheet', 'workflow_categories', 'workflows', 'character_svgs'], description: 'list=列13段档案 / get=查单段或预设 / presets=列8套审美预设 / audit=查全局采样与信号分析口径 / workflow_categories=列5大AE工作流分类 / workflows=按大类查AE工作流' },
        category: { type: 'string', description: '可选分类 id（workflows 时过滤：kinetic-typography / 3d-camera-spatial / collage-graphic-layout / shatter-glitch-reveal / vfx-portal-compositing）' },
        id: { type: 'string', description: '参考片 id（如 1000010487 或 Video_1795777539282_974）或预设 id（如 kinetic_lyric_type）' },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: objectOutput,
    execute(args) {
      const action = (args && args.action) || 'list'
      if (action === 'audit') {
        return { module: 'referenceCatalog', globalAudit: GLOBAL_AUDIT_13 }
      }
      if (action === 'character_svgs') {
        if (args && args.id) {
          const item = getPresetCharacterSvg(args.id)
          return item
            ? { module: 'referenceCatalog', kind: 'character_svg', ...item }
            : { module: 'referenceCatalog', error: `character_svg not found: ${args.id}` }
        }
        const items = listPresetCharacterSvgs()
        return { module: 'referenceCatalog', kind: 'character_svgs', count: items.length, characters: items }
      }
      if (action === 'presets') {
        return {
          module: 'referenceCatalog',
          count: AESTHETIC_PRESETS_8.length,
          note: '8D 情绪向量为预设设计控制起点，不属于参考片实测值。',
          presets: listAestheticPresets(),
        }
      }
      if (action === 'ae_sheet') {
        const sheet = getAeExecutionSheet(args && args.id)
        return sheet
          ? { module: 'referenceCatalog', kind: 'ae_sheet', aeExecutionSheet: sheet }
          : { module: 'referenceCatalog', error: `ae_sheet not found: ${(args && args.id) || ''}` }
      }
      if (action === 'workflow_categories') {
        const categories = listAeWorkflowCategories()
        return {
          module: 'referenceCatalog',
          kind: 'workflow_categories',
          count: categories.length,
          categories,
        }
      }
      if (action === 'workflows') {
        if (args && args.id) {
          const wf = getAeWorkflow(args.id)
          return wf
            ? { module: 'referenceCatalog', kind: 'workflow', workflow: wf }
            : { module: 'referenceCatalog', error: `workflow not found: ${args.id}` }
        }
        const items = listAeWorkflows(args && args.category)
        return {
          module: 'referenceCatalog',
          kind: 'workflows',
          category: (args && args.category) || 'all',
          count: items.length,
          workflows: items,
        }
      }
      if (action === 'get') {
        const id = args && args.id
        const ref = getReferenceVideo(id)
        if (ref) return { module: 'referenceCatalog', kind: 'reference', reference: ref, aeExecutionSheet: getAeExecutionSheet(ref.id) || null }
        const preset = getAestheticPreset(id)
        if (preset) return { module: 'referenceCatalog', kind: 'preset', preset }
        return { module: 'referenceCatalog', error: `not found: ${id || ''}` }
      }
      return {
        module: 'referenceCatalog',
        count: 13,
        globalAudit: GLOBAL_AUDIT_13,
        references: listReferenceVideos(),
      }
    },
  }
}


function createChatUiTool() {
  return {
    name: 'svg_motion_chat_ui',
    description: '各大软件聊天页面与消息收发剧场引擎：支持 Gemini / 微信 / QQ / ChatGPT / Discord / iMessage 六大拟真 UI 主题，编译发送→正在输入→流式逐字回复→高亮/报错→系统芯片时间轴，并直接输出含 window.renderFrame(t) 的 HTML。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['list_themes', 'get_theme', 'compile_script', 'render_html'], description: 'list_themes=列6大软件主题 / get_theme=取单套配色与控件规范 / compile_script=编译消息收发时间轴 / render_html=生成拟真聊天剧场HTML' },
        themeId: { type: 'string', description: '主题 id（gemini / wechat / qq / chatgpt / discord / imessage）' },
        title: { type: 'string', description: '顶部大标题' },
        contactName: { type: 'string', description: '顶栏联系人/助手名称' },
        modelBadge: { type: 'string', description: '可选模型/身份标签' },
        events: {
          type: 'array',
          description: '消息事件数组（user_send / typing / bot_stream / system_chip）',
          items: { type: 'object', additionalProperties: true },
        },
        width: { type: 'number', description: '画布宽（默认 1080）' },
        height: { type: 'number', description: '画布高（默认 1920）' },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: objectOutput,
    execute(args) {
      const action = (args && args.action) || 'list_themes'
      if (action === 'list_themes') {
        const themes = listChatAppThemes()
        return { module: 'chatUi', count: themes.length, themes }
      }
      if (action === 'get_theme') {
        const theme = getChatAppTheme(args && args.themeId)
        return theme
          ? { module: 'chatUi', theme }
          : { module: 'chatUi', error: `unknown themeId: ${(args && args.themeId) || ''}`, available: Object.keys(CHAT_APP_THEMES) }
      }
      if (action === 'compile_script') {
        return {
          module: 'chatUi',
          compiled: buildChatTimelineScript((args && args.events) || []),
        }
      }
      if (action === 'render_html') {
        const html = renderChatUiHtml({
          themeId: (args && args.themeId) || 'gemini',
          title: (args && args.title) || 'AI 聊天剧场演示',
          contactName: (args && args.contactName) || 'Gemini',
          modelBadge: (args && args.modelBadge) || null,
          events: (args && args.events) || [],
          width: Number.isFinite(args && args.width) ? args.width : 1080,
          height: Number.isFinite(args && args.height) ? args.height : 1920,
        })
        return {
          module: 'chatUi',
          themeId: (args && args.themeId) || 'gemini',
          htmlLength: html.length,
          html,
        }
      }
      return { module: 'chatUi', error: `unknown action: ${action}` }
    },
  }
}

function createProfileTool(rt) {
  return {
    name: 'svg_motion_profile',
    description: '返回 SVG 动效工坊插件的运行元数据：版本、技能载荷长度与 sha256、生效的模块开关、画布与色板、模型路由（含未配置项）。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    output: objectOutput,
    execute() {
      return {
        plugin: 'dsh-ultimate-svg-motion',
        pluginVersion: PLUGIN_VERSION,
        configVersion: rt.configVersion,
        pluginDisplayName: 'SVG 动效工坊',
        architecture: 'host-level plugin（技能注入 + 任务艺术指导 + 决策规划器 + 确定性工具组 + 设置页 + 设置桥）',
        decisionPlanner: {
          available: true,
          routeConfigured: Boolean(rt.decisionProvider && rt.decisionModel),
          executionOwner: 'current-agent',
          maxTokens: 1600,
          fallback: 'deterministic-five-stage-plan',
        },
        skillSource: 'skill/SVG_Motion_AI_Workflow_Master_Skill.md + skill/SVG_Distillation_Director.md',
        payload: { chars: SKILL_TEXT.length, sha256_16: SKILL_SHA },
        distill: { enabled: rt.enableDistill, chars: DISTILL_TEXT.length, sha256_16: DISTILL_SHA, sampleCount: rt.distillSampleCount, allowWrite: rt.distillAllowWrite, outDir: rt.distillOutDir || null },
        injection: [
          { section: 'svg-motion:skill', order: rt.skillOrder, enabled: rt.enableSkill },
          { section: 'svg-motion:distill', order: rt.distillSkillOrder, enabled: rt.enableDistill },
        ],
        modules: moduleList(rt),
        // q004：装载期被隔离掉的模块（正常情况下是空数组）。
        loadFailures: (rt.moduleFailures || []).slice(),
        styleLibrary: {
          enabled: rt.enableStyleLibrary,
          styles: STYLES.length,
          rhythms: RHYTHMS.length,
          defaults: { styleId: rt.stylePreset, rhythmId: rt.rhythmPreset },
          indexSha256_16: STYLE_INDEX_SHA,
          source: 'presets/styles.json + presets/rhythm.json（蒸馏自 Opus 5.5 视频风格展示提示词）',
        },
        canvas: { width: rt.canvasWidth, height: rt.canvasHeight, fpsTarget: rt.fpsTarget, durationSec: rt.durationSec },
        palette: { bg: rt.paletteBg, ink: rt.paletteInk, accent: rt.paletteAccent },
        routing: routingOf(rt),
        tools: [
          'svg_motion_brief — 七项设计简报 + 参数预设（可带 styleId / rhythmId）',
          'svg_motion_art_direction — 任务驱动艺术指导 + 可追溯检查点 + 按需工具链',
          'svg_motion_style — 风格预设库：20 风格卡 × 4 节奏卡 + 8 审美预设（list / get / match / apply）',
          'svg_motion_reference_catalog — 13 段参考视频实测/观察档案与 8 套审美预设（list / get / presets / audit）',
          'svg_motion_storyboard — 分镜表 + 连续性检查',
          'svg_motion_transition — 转场预设库 A–J',
          'svg_motion_prompts — 生图素材板 / 二次润色 / 音效提示词',
          'svg_motion_score — 14 维审美验收',
          'svg_motion_task — 标准任务对象 + 失败回传模板',
          'svg_motion_profile — 本元数据',
          'svg_motion_plan — 决策模型结构化计划（ctx.llm.stream；失败自动降级，不执行副作用）',
          'svg_distill_ingest — 参考片采样计划（8 点角色 + ffprobe/ffmpeg 命令）',
          'svg_req_extract — 手写页 → 需求表（分类/优先级/验收项/待确认）',
          'svg_distill_emit — 三件套（风格蒸馏 / 需求验收 / 分镜），可选落盘',
        ],
        boundaries: [
          '只提供流程、模板、参数与开关；不代连第三方账号、API、图像/视频/音频服务。',
          '不读取、不落盘、不改写任何 api_key；不把密钥写进前端或仓库。',
          '决策层由 svg_motion_plan 经宿主 ctx.llm.stream 调用；执行/读图/聊天路由仍为登记字段，密钥始终由宿主管理。',
          '实验性进阶模块（豆包/GPT 生图桥/视频模型/Agent 服务/Computer Use）默认关闭。',
        ],
        nextSetupSteps: nextSetupSteps(rt),
      }
    },
  }
}

// ── Cordis 插件导出 ─────────────────────────────────────────────────────────

export const name = 'dsh-svg-motion'
export const inject = ['tools', 'systemPrompt']

export function apply(ctx, config) {
  const dynamicConfig = createDynamicConfig({
    ctx,
    rawConfig: { ...createModuleConfigStore('svg-motion', DEFAULTS).describe().value, ...(config || {}) },
    defaults: DEFAULTS,
    pluginId: name,
    normalize: normalizeSvgMotionConfig,
    validate: validateSvgMotionConfig,
  })
  const lifecycle = createPluginLifecycle(ctx, dynamicConfig, { pluginId: name })
  if (lifecycle.hasTool('svg_motion_profile')) return lifecycle

  const moduleFailures = []
  const baseProxy = dynamicConfig.getLiveProxy()
  const rt = new Proxy(baseProxy, {
    get(target, prop) {
      if (prop === 'moduleFailures') return moduleFailures
      if (prop === 'configVersion') return dynamicConfig.getVersion()
      return Reflect.get(target, prop)
    },
  })

  const isolate = (label, fn) => {
    try {
      fn()
    } catch (error) {
      moduleFailures.push({ module: label, error: (error && error.message) || String(error) })
    }
  }

  // 技能注入：经 ctx.systemPrompt.section 动态注册，改设置立即生效。
  isolate('section:svg-motion:skill', () => {
    lifecycle.registerPromptSection((cur) => ({
      name: 'svg-motion:skill',
      order: cur.skillOrder,
      enabled: cur.masterEnabled !== false && cur.enableSkill !== false,
      text: SKILL_TEXT,
    }))
  })

  // 蒸馏导演段：紧随主技能之后，管「动手前先把参考片与需求蒸馏成规则」。
  isolate('section:svg-motion:distill', () => {
    lifecycle.registerPromptSection((cur) => ({
      name: 'svg-motion:distill',
      order: cur.distillSkillOrder,
      enabled: cur.masterEnabled !== false && cur.enableDistill !== false,
      text: DISTILL_TEXT,
    }))
  })

  // 工具组：逐个工具隔离 + 稳定代理，运行时读取最新配置。
  const workflowEnabled = (cur) => cur.masterEnabled !== false && cur.enableWorkflowTools !== false
  const factories = [
    ['profile', () => createProfileTool(rt), workflowEnabled],
    ['art-direction', () => createArtDirectionTool(), workflowEnabled],
    ['plan', () => createPlanTool(ctx, rt), workflowEnabled],
    ['brief', () => createBriefTool(rt), workflowEnabled],
    ['style', () => createStyleTool(rt), (cur) => workflowEnabled(cur) && cur.enableStyleLibrary !== false],
    ['reference-catalog', () => createReferenceCatalogTool(), workflowEnabled],
    ['chat-ui', () => createChatUiTool(), workflowEnabled],
    ['storyboard', () => createStoryboardTool(rt), workflowEnabled],
    ['transition', () => createTransitionTool(rt), workflowEnabled],
    ['prompts', () => createPromptsTool(rt), workflowEnabled],
    ['score', () => createScoreTool(rt), workflowEnabled],
    ['task', () => createTaskTool(rt), workflowEnabled],
  ]
  // guided 只注册 profile/plan 两个模块入口（GPT 后端裁决 2027-01-01：guided 物理注册 11=8+1+2）。
  const guided = config?.pipelineMode === 'guided'
  const guidedFactoryLabels = new Set(['profile', 'plan'])
  const selectedFactories = guided ? factories.filter(([label]) => guidedFactoryLabels.has(label)) : factories
  for (const [label, factory, isEnabled] of selectedFactories) {
    isolate(`tool:${label}`, () => {
      const tool = factory()
      lifecycle.registerTool(tool, { isEnabled })
    })
  }
  if (!guided) isolate('tool:distill', () => {
    const distillEnabled = (cur) => workflowEnabled(cur) && cur.enableDistill !== false
    for (const tool of createDistillTools(rt)) {
      isolate(`tool:${tool && tool.name ? tool.name : 'distill'}`, () => {
        lifecycle.registerTool(tool, { isEnabled: distillEnabled })
      })
    }
  })

  // 设置桥：客户端设置页读写宿主 settings 命名空间，插件自身不落盘。
  isolate('bridge:settings', () => {
    if (typeof ctx.inject !== 'function') return
    ctx.inject(['connection', 'settings'], (sctx) => {
      if (lifecycle.isDisposed()) return
      const run = () => {
        const disposers = createSvgMotionBridge(sctx.settings, { defaults: DEFAULTS, onMutated: (patch) => dynamicConfig.applyUpdate(patch, { reason: 'settings-bridge:mutate' }) }).map((route) => sctx.connection.fetch.register(route))
        const cleanup = () => {
          for (const dispose of disposers) dispose()
        }
        lifecycle.addDisposer(cleanup)
        return cleanup
      }
      if (typeof sctx.effect === 'function') sctx.effect(run, 'svg-motion: settings bridge')
      else run()
    })
  })

  return lifecycle
}
