/**
 * dsh-atomstudy — 宿主半边（装配层，S4）
 *
 * 三件事，只做装配、不重写模块：
 *   1. 技能注入 —— `ctx.systemPrompt.section()` 把 skill/atomstudy.md 的正文挂进系统提示词；
 *      槽位默认 9800，落在 dsh-svg-motion（9500/9600）之后、AI-PJ 末端区（10250+）之前。
 *   2. 工具组 —— 10 个确定性工具，逐个转发给 src/ 下已实现的模块
 *      （analyze / params / todo / webui / tunnel / credential）。模块关闭时返回
 *      `{module, enabled:false, note}`，**不抛错**，避免把「关掉了」当成故障。
 *   3. 路由装配 —— `ctx.inject(['connection','settings'])` 把 src/webui.js 的
 *      `createAtomstudyRoutes()` 与 bridge.js 的设置路由注册到宿主 `connection.fetch`。
 *
 * 能力边界：只读本机、只转发；不代连第三方、不新增 npm 依赖、不落密钥。
 *
 * @module dsh-atomstudy
 */

import { mkdtempSync, readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync } from 'node:fs'
import { dirname, join, resolve as resolvePath } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import Schema from '@deepseek-ai/schemastery'

import { createAtomstudyBridge } from './bridge.js'
import { createDynamicConfig, createPluginLifecycle } from './src/dynamic-config.js'
import { selectAtomstudyToolsForMode } from './src/pipeline-mode.js'
import { analyzeVideo, extractFrames, probeEnv } from './src/analyze.js'
import { buildStyleCard, cardToSkillMarkdown, validateCard } from './src/params.js'
import { addManyTodos, addTodo, clearTodos, doneTodo, listTodos, removeTodo } from './src/todo.js'
import { WEBUI_PREFIX, WEBUI_TABS, createAtomstudyRoutes } from './src/webui.js'
import { CONFIRM_TOKEN, EXPORT_TARGETS, credentialExport, credentialInventory } from './src/credential.js'
import { productMapping, tunnelAction, tunnelStatus } from './src/tunnel.js'
import { describeFrames, fillVisualDims } from './src/vision.js'
import { measurePaletteFromVideo, buildMoodreelLedgerAndStyle, compareRemakeAgainstReference } from './src/moodreel-distill.js'

/* ------------------------------------------------------------------ 常量 */

const HERE = dirname(fileURLToPath(import.meta.url))
/** 技能正文：顶层读入（改 md 必须重启 web）。 */
const SKILL_TEXT = readFileSync(new URL('./skill/atomstudy.md', import.meta.url), 'utf8')

/** 本机 web 入口（隧道公网地址解析不到时的兜底）。 */
const LOCAL_BASE = 'http://127.0.0.1:3081' // 兼容旧宿主的保底端口

/** 数据根目录：默认 ~/.dsh/atomstudy。 */
const DEFAULT_DATA_ROOT = join(homedir(), '.dsh', 'atomstudy')

/**
 * 全部可调项（26 项，与 cordis.patch.yml 的 config 键严格一一对应）。
 * 既是 `Config` 的默认值，也是 config 缺省时的兜底。
 */
const DEFAULTS = Object.freeze({
  masterEnabled: true,
  enableSkill: true,
  skillOrder: 9800,
  enableAnalyze: true,
  enableTodo: true,
  enableReview: true,
  enableTunnel: true,
  enableCredential: false,
  enableWebUI: true,
  allowWrite: false,
  outRoot: '',
  sampleMode: 'first-mid-last',
  maxSamples: 24,
  cutThreshold: 0.3,
  minShotSec: 0.4,
  frameWidth: 960,
  reviewThreshold: 80,
  reviewProvider: '',
  reviewModel: '',
  visionProvider: '',
  visionModel: '',
  qwenEnabled: false,
  qwenCdpPort: 9222,
  gptBatchMode: true,
  tunnelProvider: 'mefrp',
  credentialAllowExport: false,
})

/**
 * 插件配置（schemastery 原生图）。全部 `.volatile()`：改设置即时生效、不落盘。
 * cordis 会先跑 `Config['~standard'].validate(config)`，不通过即激活失败。
 */
export const Config = Schema.object({
  masterEnabled: Schema.boolean().default(DEFAULTS.masterEnabled).description('总开关：关掉后技能段与 8 个工具全部不装载，设置桥保留以便再打开').volatile(),
  enableSkill: Schema.boolean().default(DEFAULTS.enableSkill).description('把 atomstudy 技能正文注入系统提示词').volatile(),
  skillOrder: Schema.number().default(DEFAULTS.skillOrder).description('技能段槽位 order（默认 9800，介于 svg-motion 与 AI-PJ 末端区之间）').volatile(),
  enableAnalyze: Schema.boolean().default(DEFAULTS.enableAnalyze).description('视频分析模块（抽帧 / 切点 / 运动亮度序列 / 风格卡）').volatile(),
  enableTodo: Schema.boolean().default(DEFAULTS.enableTodo).description('待办队列（~/.dsh/atomstudy/todo.json）').volatile(),
  enableReview: Schema.boolean().default(DEFAULTS.enableReview).description('自动评审：14 维评分 + 阈值判定').volatile(),
  enableTunnel: Schema.boolean().default(DEFAULTS.enableTunnel).description('内网穿透状态/启停与产物分类映射（只读日志、不改隧道配置）').volatile(),
  enableCredential: Schema.boolean().default(DEFAULTS.enableCredential).description('凭据清单与本地导出（默认关；开后仍需 confirm 串）').volatile(),
  enableWebUI: Schema.boolean().default(DEFAULTS.enableWebUI).description('挂载独立 web UI（/api/dsh-atomstudy/ui）与面板路由').volatile(),
  allowWrite: Schema.boolean().default(DEFAULTS.allowWrite).description('分析是否允许落盘产物（关掉时抽帧落临时目录、用后即删；风格卡仍能算出）').volatile(),
  outRoot: Schema.string().default(DEFAULTS.outRoot).description('产物根目录（留空 = ~/.dsh/atomstudy/out）').volatile(),
  sampleMode: Schema.string().default(DEFAULTS.sampleMode).description('抽帧口径：first-mid-last（初-中-末）').volatile(),
  maxSamples: Schema.number().default(DEFAULTS.maxSamples).description('单次分析抽帧上限').volatile(),
  cutThreshold: Schema.number().default(DEFAULTS.cutThreshold).description('切点检测阈值（scene 分数，越大越迟钝）').volatile(),
  minShotSec: Schema.number().default(DEFAULTS.minShotSec).description('最短镜头时长（秒），短于此的镜头并入相邻镜头').volatile(),
  frameWidth: Schema.number().default(DEFAULTS.frameWidth).description('抽帧宽度（像素）').volatile(),
  reviewThreshold: Schema.number().default(DEFAULTS.reviewThreshold).description('自动评审通过阈值（百分比）').volatile(),
  reviewProvider: Schema.string().default(DEFAULTS.reviewProvider).description('评审模型 provider（仅登记，插件不代发请求）').volatile(),
  reviewModel: Schema.string().default(DEFAULTS.reviewModel).description('评审模型 model（仅登记）').volatile(),
  visionProvider: Schema.string().default(DEFAULTS.visionProvider).description('读图模型 provider（仅登记；风格卡颜色/排版维度靠它补）').volatile(),
  visionModel: Schema.string().default(DEFAULTS.visionModel).description('读图模型 model（仅登记）').volatile(),
  qwenEnabled: Schema.boolean().default(DEFAULTS.qwenEnabled).description('是否经 CDP 复用本机 Qwen 网页登录态（仅登记开关，插件不代登录）').volatile(),
  qwenCdpPort: Schema.number().default(DEFAULTS.qwenCdpPort).description('Qwen 网页登录态所用 CDP 端口（默认 9222）').volatile(),
  gptBatchMode: Schema.boolean().default(DEFAULTS.gptBatchMode).description('GPT 生图额度打包：同类素材合成一张多要素图再裁切，省额度').volatile(),
  tunnelProvider: Schema.string().default(DEFAULTS.tunnelProvider).description('隧道 provider（当前只实现 mefrp）').volatile(),
  credentialAllowExport: Schema.boolean().default(DEFAULTS.credentialAllowExport).description('允许 credentialExport 写明文到 exports（默认关）').volatile(),
})

export const name = 'dsh-atomstudy'
export const inject = ['tools', 'systemPrompt']

/* ------------------------------------------------------------------ 运行时 */

const NUM_RANGES = Object.freeze({
  skillOrder: [100, 10999], maxSamples: [3, 120], cutThreshold: [0.05, 0.95],
  minShotSec: [0.1, 10], frameWidth: [320, 1920], reviewThreshold: [0, 100],
  qwenCdpPort: [1024, 65535],
})

const ATOMSTUDY_BOOL_KEYS = [
  'masterEnabled', 'enableSkill', 'enableAnalyze', 'enableTodo', 'enableReview',
  'enableTunnel', 'enableCredential', 'enableWebUI', 'allowWrite', 'qwenEnabled',
  'gptBatchMode', 'credentialAllowExport',
]
const ATOMSTUDY_STR_KEYS = [
  'outRoot', 'sampleMode', 'reviewProvider', 'reviewModel', 'visionProvider',
  'visionModel', 'tunnelProvider',
]

function normalizeAtomstudyConfig(rawValues, defaults = DEFAULTS) {
  const cfg = { ...defaults, ...(rawValues && typeof rawValues === 'object' ? rawValues : {}) }
  const num = (value, fallback, key) => {
    const range = NUM_RANGES[key]
    const n = Number.isFinite(value) ? value : fallback
    return range ? Math.min(range[1], Math.max(range[0], n)) : n
  }
  const str = (value, fallback) => (typeof value === 'string' && value.trim() ? value.trim() : fallback)
  const outRoot = str(cfg.outRoot, join(DEFAULT_DATA_ROOT, 'out'))
  return {
    masterEnabled: cfg.masterEnabled !== false,
    enableSkill: cfg.enableSkill !== false,
    skillOrder: num(cfg.skillOrder, defaults.skillOrder, 'skillOrder'),
    enableAnalyze: cfg.enableAnalyze !== false,
    enableTodo: cfg.enableTodo !== false,
    enableReview: cfg.enableReview !== false,
    enableTunnel: cfg.enableTunnel !== false,
    enableCredential: cfg.enableCredential === true,
    enableWebUI: cfg.enableWebUI !== false,
    allowWrite: cfg.allowWrite === true,
    outRoot: resolvePath(outRoot),
    dataRoot: DEFAULT_DATA_ROOT,
    sampleMode: str(cfg.sampleMode, defaults.sampleMode),
    maxSamples: num(cfg.maxSamples, defaults.maxSamples, 'maxSamples'),
    cutThreshold: num(cfg.cutThreshold, defaults.cutThreshold, 'cutThreshold'),
    minShotSec: num(cfg.minShotSec, defaults.minShotSec, 'minShotSec'),
    frameWidth: num(cfg.frameWidth, defaults.frameWidth, 'frameWidth'),
    reviewThreshold: num(cfg.reviewThreshold, defaults.reviewThreshold, 'reviewThreshold'),
    reviewProvider: str(cfg.reviewProvider, ''),
    reviewModel: str(cfg.reviewModel, ''),
    visionProvider: str(cfg.visionProvider, ''),
    visionModel: str(cfg.visionModel, ''),
    qwenEnabled: cfg.qwenEnabled === true,
    qwenCdpPort: num(cfg.qwenCdpPort, defaults.qwenCdpPort, 'qwenCdpPort'),
    gptBatchMode: cfg.gptBatchMode !== false,
    tunnelProvider: str(cfg.tunnelProvider, defaults.tunnelProvider),
    credentialAllowExport: cfg.credentialAllowExport === true,
  }
}

function validateAtomstudyConfig(merged, rawValues) {
  for (const key of ATOMSTUDY_BOOL_KEYS) {
    if (key in rawValues && rawValues[key] !== undefined && typeof rawValues[key] !== 'boolean') {
      return { ok: false, error: new TypeError(`invalid boolean for ${key}`) }
    }
  }
  for (const key of Object.keys(NUM_RANGES)) {
    if (key in rawValues && rawValues[key] !== undefined && !Number.isFinite(rawValues[key])) {
      return { ok: false, error: new TypeError(`invalid number for ${key}`) }
    }
  }
  for (const key of ATOMSTUDY_STR_KEYS) {
    if (key in rawValues && rawValues[key] !== undefined && typeof rawValues[key] !== 'string') {
      return { ok: false, error: new TypeError(`invalid string for ${key}`) }
    }
  }
  return { ok: true, value: merged }
}

/** 模块关闭时的统一回执（不抛错）。 */
function moduleOff(module, note) {
  return { module, enabled: false, note }
}

function messageOf(error) {
  return String(error && error.message ? error.message : error)
}

/**
 * 工具执行外壳：**永不抛异常**，失败返回 `{ok:false, error}`。
 * @param module 模块名（回执里带上，便于定位）
 * @param fn 真正的执行体
 */
function guarded(module, fn) {
  return async (args) => {
    try {
      return await fn(args && typeof args === 'object' ? args : {})
    } catch (error) {
      return { ok: false, module, error: messageOf(error) }
    }
  }
}

const objectOutput = {
  schema: { type: 'object', additionalProperties: true },
  render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
}

/* ------------------------------------------------------------------ 评审口径 */

/** 自动评审的 14 个维度（与 svg-motion §12 同名，便于跨插件复用判断）。 */
const REVIEW_DIMS = [
  'concept', 'focus', 'composition', 'whitespace', 'color', 'typography', 'material',
  'motion', 'rhythm', 'accuracy', 'readability', 'performance', 'consistency', 'delivery',
]

const REVIEW_ZH = {
  concept: '概念', focus: '焦点', composition: '构图', whitespace: '留白', color: '色彩',
  typography: '字体', material: '材质', motion: '动效', rhythm: '节奏', accuracy: '准确性',
  readability: '可读性', performance: '性能', consistency: '一致性', delivery: '交付完整度',
}

/**
 * 14 维评分 → 总分 + 是否通过。
 * @param scores 形如 {concept:4,...}，1–5 分
 * @param threshold 通过阈值（百分比）
 */
function scoreReview(scores, threshold) {
  const src = scores && typeof scores === 'object' ? scores : {}
  const rows = []
  const missing = []
  let sum = 0
  for (const dim of REVIEW_DIMS) {
    const raw = src[dim]
    if (!Number.isFinite(raw)) {
      missing.push(dim)
      rows.push({ dim, name: REVIEW_ZH[dim], score: null })
      continue
    }
    const score = Math.min(5, Math.max(1, raw))
    sum += score
    rows.push({ dim, name: REVIEW_ZH[dim], score })
  }
  const scored = REVIEW_DIMS.length - missing.length
  const total = Math.round((sum / (REVIEW_DIMS.length * 5)) * 100)
  const weak = rows.filter((r) => r.score !== null && r.score < 4).sort((a, b) => a.score - b.score)
  const passed = scored === REVIEW_DIMS.length && total >= threshold
  return {
    ok: true,
    module: 'review',
    enabled: true,
    dims: REVIEW_DIMS.length,
    scored,
    missing,
    total,
    threshold,
    passed,
    verdict: scored < REVIEW_DIMS.length ? 'incomplete（有维度未打分，不能判通过）' : passed ? '通过' : '需迭代',
    weak,
    rows,
    fixOrder: weak.map((r) => `${r.name}（${r.score}）`),
    note: '分数由调用者给；本工具只做口径与判定，不代看片。缺维度按 incomplete 处理，不补默认分。',
  }
}

/* ------------------------------------------------------------------ 工具工厂 */

function createProbeTool(rt) {
  return {
    name: 'atomstudy_probe',
    description: '探测本机 atomstudy 能力：ffmpeg/ffprobe 版本、视频分析模块开关、隧道服务状态、读图/Qwen 通道配置。开工前先跑一次，确认「能跑」再谈分析。',
    parameters: {
      type: 'object',
      properties: {
        include: {
          type: 'array',
          items: { type: 'string', enum: ['env', 'tunnel', 'channels'] },
          description: '要探测的分项；缺省全给',
        },
      },
      additionalProperties: false,
    },
    output: objectOutput,
    execute: guarded('probe', async (args) => {
      const want = Array.isArray(args.include) && args.include.length ? new Set(args.include) : null
      const pick = (key) => want === null || want.has(key)
      const env = pick('env') ? await probeEnv() : undefined
      let tunnel
      if (pick('tunnel')) {
        tunnel = rt.enableTunnel
          ? await tunnelStatus({ provider: rt.tunnelProvider })
          : moduleOff('tunnel', '隧道模块已关闭（设置 → atomstudy → 隧道）')
      }
      const channels = pick('channels')
        ? {
            analyze: rt.enableAnalyze,
            todo: rt.enableTodo,
            review: rt.enableReview,
            tunnel: rt.enableTunnel,
            credential: rt.enableCredential,
            webUI: rt.enableWebUI,
            vision: { provider: rt.visionProvider || null, model: rt.visionModel || null },
            review: { provider: rt.reviewProvider || null, model: rt.reviewModel || null },
            qwen: { enabled: rt.qwenEnabled, cdpPort: rt.qwenCdpPort },
            gptBatchMode: rt.gptBatchMode,
            allowWrite: rt.allowWrite,
            outRoot: rt.outRoot,
          }
        : undefined
      return { ok: true, module: 'probe', enabled: true, env, tunnel, channels }
    }),
  }
}

function createLearnVideoTool(rt) {
  return {
    name: 'atomstudy_learn_video',
    description: '主工具：对本地视频做风格/内容学习。探测 → 切点 → 按「初-中-末」抽帧 → 运动/亮度序列 → 风格卡 → 待办。算不出的维度写 null 并在 todo 里登记，不编造。',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: '本地视频绝对路径' },
        goal: { type: 'string', enum: ['style', 'content', 'both'], description: '学习目标：风格 / 内容 / 两者（默认 both）' },
        allowWrite: { type: 'boolean', description: '本次是否落盘抽帧（覆盖全局 allowWrite）' },
        outDir: { type: 'string', description: '本次产物目录（覆盖 outRoot）' },
        vision: {
          type: 'boolean',
          description: '是否用读图模型补齐「算不出来」的维度（推拉/摇移/抖动/文字/辉光/颗粒/景深/色差）；需先配 visionProvider',
        },
      },
      required: ['path'],
      additionalProperties: false,
    },
    output: objectOutput,
    execute: guarded('analyze', async (args) => {
      if (!rt.enableAnalyze) return moduleOff('analyze', '视频分析模块已关闭（设置 → atomstudy → 视频分析）。')
      const videoPath = typeof args.path === 'string' ? args.path.trim() : ''
      if (!videoPath) return { ok: false, module: 'analyze', error: '缺少 path' }
      const goal = args.goal === 'style' || args.goal === 'content' ? args.goal : 'both'
      const allowWrite = typeof args.allowWrite === 'boolean' ? args.allowWrite : rt.allowWrite
      const outDir = typeof args.outDir === 'string' && args.outDir.trim() ? args.outDir.trim() : rt.outRoot
      const result = await analyzeVideo(videoPath, {
        allowWrite,
        outDir,
        width: rt.frameWidth,
        maxSamples: rt.maxSamples,
        perShot: 3,
        threshold: rt.cutThreshold,
        minShotSec: rt.minShotSec,
        mode: rt.sampleMode,
      })
      // 视觉补齐（可选）：把推拉/摇移/抖动/文字/后处理这几维交给读图模型。
      // 只填它真能判的维度；「每秒多少」这类数值速率一律保持 null（静态帧测不出）。
      let vision
      if (args.vision === true) {
        const provider = rt.visionProvider || 'agnes'
        // analyzeVideo 默认不落盘（抽帧后即删），所以这里自己抽一版给读图模型看：
        // 首 8% / 中 50% / 末 92% 三点，避开首尾黑场。
        let frameFiles = (result.frames || []).filter((f) => f && typeof f.file === 'string').map((f) => f.file)
        if (frameFiles.length === 0) {
          const tmpDir = mkdtempSync(join(homedir(), '.dsh/atomstudy/.vision-'))
          const duration = (result.video && result.video.durationSec) || 0
          const stops = [0.08, 0.5, 0.92].map((r) => ({ sec: Math.round(duration * r * 1000) / 1000, role: 'vision' }))
          const got = await extractFrames(videoPath, { outDir: tmpDir, timestamps: stops, width: rt.frameWidth })
          frameFiles = (got.frames || []).map((f) => f.file)
        }
        const probed = await describeFrames({
          frames: frameFiles,
          settings: {
            provider,
            ...(rt.visionModel ? { model: rt.visionModel } : {}),
          },
        })
        if (probed.ok && probed.parsed) {
          const merged = fillVisualDims(result.styleCard, probed.parsed)
          result.styleCard = merged.card
          result.todo = (result.todo || []).filter((t) => {
            const text = typeof t === 'string' ? t : String(t && (t.text || t.dim || ''))
            return !merged.filled.some((k) => text.includes(k.split('.')[1]) || text.includes(k))
          })
          vision = {
            ok: true,
            model: probed.via.model,
            filled: merged.filled,
            stillNull: merged.stillNull,
            qualitative: {
              zoom: merged.card.visual && merged.card.visual.zoom,
              pan: merged.card.visual && merged.card.visual.pan,
              shake: merged.card.visual && merged.card.visual.shake,
            },
            textSamples: merged.card.visual && merged.card.visual.textSamples,
          }
        } else {
          vision = { ok: false, code: probed.code, error: probed.error, hint: probed.hint }
        }
      }

      // 待办：分析器自己产出的 todo 一并入队，人只需看「哪些维度没测到」。
      let registered
      if (rt.enableTodo && result && Array.isArray(result.todo)) {
        registered = addManyTodos(result.todo.map((t) => (typeof t === 'string' ? t : t)))
      }
      return {
        ok: result.ok === true,
        module: 'analyze',
        enabled: true,
        goal,
        allowWrite,
        outDir,
        rule: rt.sampleMode,
        video: result.video,
        shots: result.shots,
        sampling: result.sampling,
        motion: result.motion,
        styleCard: result.styleCard,
        todo: result.todo,
        registeredTodo: registered,
        evidence: result.evidence,
        ...(vision === undefined ? {} : { vision }),
        // 注意：值为 undefined 的键会让工具返回值不再是 lossless JSON（宿主直接拒收），
        // 所以 contentNote 只在确实要说明时才出现，不能用条件表达式赋 undefined。
        ...(goal === 'content'
          ? {
              contentNote:
                '内容提取（口播/字幕/画面语义）需要读图或 ASR 通道，本机分析器只给帧与时间戳；未配 visionProvider 时请人工看帧或另配通道。',
            }
          : {}),
      }
    }),
  }
}

function createTodoTool(rt) {
  return {
    name: 'atomstudy_todo',
    description: 'atomstudy 待办队列（落 ~/.dsh/atomstudy/todo.json）：列 / 加 / 完成 / 删 / 清空。分析器算不出的维度会登记在这里。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['list', 'add', 'done', 'remove', 'clear'], description: '动作' },
        text: { type: 'string', description: 'add 时的待办正文' },
        key: { type: 'string', description: 'done/remove 时的 id 或文本' },
        dim: { type: 'string', description: 'add 时标注属于哪个维度（如 camera/postfx）' },
        source: { type: 'string', description: 'add 时标注来源（如 analyze:xxx.mp4）' },
        onlyDone: { type: 'boolean', description: 'clear 时只清已完成' },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: objectOutput,
    execute: guarded('todo', async (args) => {
      if (!rt.enableTodo) return moduleOff('todo', '待办模块已关闭（设置 → atomstudy → 待办队列）。')
      switch (args.action) {
        case 'list':
          return { ok: true, module: 'todo', enabled: true, value: listTodos() }
        case 'add':
          return { ok: true, module: 'todo', enabled: true, value: addTodo({ text: args.text, dim: args.dim, source: args.source }) }
        case 'done':
          return { ok: true, module: 'todo', enabled: true, value: doneTodo(String(args.key ?? '')) }
        case 'remove':
          return { ok: true, module: 'todo', enabled: true, value: removeTodo(String(args.key ?? '')) }
        case 'clear':
          return { ok: true, module: 'todo', enabled: true, value: clearTodos({ onlyDone: args.onlyDone === true }) }
        default:
          return { ok: false, module: 'todo', error: `unsupported action: ${JSON.stringify(args.action)}` }
      }
    }),
  }
}

function createSkillPackTool(rt) {
  return {
    name: 'atomstudy_skill_pack',
    description: '把一段视频的风格卡封装成可复用的技能 markdown（七节齐全）。默认只回文本；allowWrite 开启时落盘到 <outRoot>/skills/。',
    parameters: {
      type: 'object',
      properties: {
        card: { type: 'object', description: '风格卡对象（schemaVersion 1）；缺省则用最小骨架', additionalProperties: true },
        title: { type: 'string', description: '技能标题' },
        styleId: { type: 'string', description: '风格 id（用于文件名 slug）' },
        allowWrite: { type: 'boolean', description: '本次是否落盘（覆盖全局 allowWrite）' },
      },
      additionalProperties: false,
    },
    output: objectOutput,
    execute: guarded('skill-pack', async (args) => {
      if (!rt.enableAnalyze) return moduleOff('skill-pack', '视频分析模块已关闭，风格卡无从生成。')
      const card = args.card && typeof args.card === 'object' ? args.card : buildStyleCard({})
      const check = validateCard(card)
      const styleId = typeof args.styleId === 'string' && args.styleId.trim() ? args.styleId.trim() : 'style-card'
      const markdown = cardToSkillMarkdown(card, { title: args.title, styleId })
      const allowWrite = typeof args.allowWrite === 'boolean' ? args.allowWrite : rt.allowWrite
      let writtenPath
      if (allowWrite) {
        const dir = join(rt.outRoot, 'skills')
        mkdirSync(dir, { recursive: true })
        const file = join(dir, `${styleId.replace(/[^\w.-]+/g, '-')}.md`)
        writeFileSync(file, markdown, 'utf8')
        writtenPath = file
      }
      return {
        ok: check.ok,
        module: 'skill-pack',
        enabled: true,
        valid: check.ok,
        errors: check.errors,
        allowWrite,
        path: writtenPath ?? null,
        chars: markdown.length,
        markdown,
      }
    }),
  }
}

function createReviewTool(rt) {
  return {
    name: 'atomstudy_review',
    description: '自动评审：按 14 个维度（1–5 分）算总分，阈值判定 通过/需迭代，列出低于 4 分的项与修复顺序。缺维度判 incomplete，不补默认分。',
    parameters: {
      type: 'object',
      properties: {
        scores: {
          type: 'object',
          description: `14 维分数：${REVIEW_DIMS.join('/')}`,
          additionalProperties: true,
        },
      },
      required: ['scores'],
      additionalProperties: false,
    },
    output: objectOutput,
    execute: guarded('review', async (args) => {
      if (!rt.enableReview) return moduleOff('review', '自动评审已关闭（设置 → atomstudy → 自动评审）。')
      if (!args.scores || typeof args.scores !== 'object' || Array.isArray(args.scores) || Object.values(args.scores).some(value => typeof value !== 'number' || !Number.isFinite(value))) throw new TypeError('scores 必须是由有限数字组成的对象')
      return scoreReview(args.scores, rt.reviewThreshold)
    }),
  }
}

function createTunnelTool(rt) {
  return {
    name: 'atomstudy_tunnel',
    description: '内网穿透（mefrp / cloudflare / frpc）：查状态 / 一键启停 / 登录引导 / 产物分类映射。支持 cloudflared 临时公网隧道与标准 frpc，stop/restart 需传 confirm。',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['status', 'start', 'stop', 'restart', 'login', 'mapping'], description: '动作' },
        provider: { type: 'string', enum: ['mefrp', 'cloudflare', 'frpc'], description: '隧道后端（默认取设置中的 tunnelProvider）' },
        localPort: { type: 'number', description: '本地服务端口（cloudflare Quick Tunnel 默认 8000）' },
        token: { type: 'string', description: '可选 Cloudflare Tunnel Token（仅透传给子进程，不落盘）' },
        configPath: { type: 'string', description: '可选 frpc 配置文件路径（默认 ~/.dsh/atomstudy/frpc.toml）' },
        confirm: { type: 'string', description: 'stop/restart 确认串：I-UNDERSTAND-TUNNEL-ACTION' },
        root: { type: 'string', description: 'mapping 时的产物根目录（默认 ~/下载）' },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: objectOutput,
    execute: guarded('tunnel', async (args) => {
      if (!rt.enableTunnel) return moduleOff('tunnel', '隧道模块已关闭（设置 → atomstudy → 隧道）。')
      const provider = args.provider || rt.tunnelProvider || 'mefrp'
      switch (args.action) {
        case 'status':
          return { ok: true, module: 'tunnel', enabled: true, value: await tunnelStatus({ provider, localPort: args.localPort }) }
        case 'start':
        case 'stop':
        case 'restart':
        case 'login':
          return { ok: true, module: 'tunnel', enabled: true, value: await tunnelAction(args.action, { provider, localPort: args.localPort, token: args.token, configPath: args.configPath, confirm: args.confirm }) }
        case 'mapping':
          return { ok: true, module: 'tunnel', enabled: true, value: await productMapping({ root: args.root, provider, port: args.localPort }) }
        default:
          return { ok: false, module: 'tunnel', error: `unsupported action: ${JSON.stringify(args.action)}` }
      }
    }),
  }
}

function createCredentialTool(rt) {
  return {
    name: 'atomstudy_credentials',
    description: `凭据授权可视化：inventory 列本机浏览器/Agent/MCP 的登录态位置；export 需 confirm === "${CONFIRM_TOKEN}"，明文只落 ~/.dsh/atomstudy/exports（0600），返回值永不含明文。`,
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['inventory', 'export'], description: '动作' },
        target: { type: 'string', enum: EXPORT_TARGETS, description: 'export 的目标' },
        confirm: { type: 'string', description: `export 必须给 "${CONFIRM_TOKEN}"` },
      },
      required: ['action'],
      additionalProperties: false,
    },
    output: objectOutput,
    execute: guarded('credential', async (args) => {
      if (args.action === 'inventory') {
        // 模块关闭时也要能回答「哪里有登录态」——inventory 是空实现而不是报错。
        if (!rt.enableCredential) {
          return {
            module: 'credential',
            enabled: false,
            note: '凭据模块已关闭（设置 → atomstudy → 凭据）。关闭时仍可只读列清单：把开关打开即可。',
            action: 'inventory',
          }
        }
        return { ok: true, module: 'credential', enabled: true, value: await credentialInventory() }
      }
      if (args.action === 'export') {
        if (!rt.enableCredential) return moduleOff('credential', '凭据模块已关闭，导出不可用。')
        if (!rt.credentialAllowExport) {
          return {
            ok: false,
            module: 'credential',
            enabled: true,
            code: 'export-disabled',
            note: '导出能力默认关：设置 → atomstudy → 允许凭据导出 打开后再试。未执行任何读取。',
          }
        }
        return {
          ok: true,
          module: 'credential',
          enabled: true,
          value: await credentialExport({ target: args.target, confirm: args.confirm }),
        }
      }
      return { ok: false, module: 'credential', error: `unsupported action: ${JSON.stringify(args.action)}` }
    }),
  }
}

function discoverWebServiceNames() {
  const root = '/opt/dsh/node_modules/@deepseek-ai'
  const names = ['webServer', 'web-server', 'web', 'server', 'httpServer', 'http-server']
  if (!existsSync(root)) return names
  let packages = []
  try { packages = readdirSync(root, { withFileTypes: true }).filter(entry => entry.isDirectory() || entry.isSymbolicLink()).map(entry => join(root, entry.name)) } catch { return names }
  for (const packageDir of packages) {
    let manifest = {}
    try { manifest = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8')) } catch { continue }
    const packageName = String(manifest.name || '').toLowerCase()
    if (!/(web|http|server)/.test(packageName)) continue
    const sourceFiles = []
    for (const candidate of [manifest.main, manifest.module, typeof manifest.exports?.['.'] === 'string' ? manifest.exports['.'] : null, 'index.js', 'index.mjs']) {
      if (typeof candidate === 'string') sourceFiles.push(join(packageDir, candidate.replace(/^\.\//, '')))
    }
    for (const file of [...new Set(sourceFiles)]) {
      try {
        const source = readFileSync(file, 'utf8')
        for (const match of source.matchAll(/(?:ctx\s*\.\s*)?provide\s*\(\s*['"]([^'"]+)['"]/g)) names.unshift(match[1])
      } catch { /* optional entrypoint */ }
    }
    const shortName = packageName.split('/').at(-1).replace(/^dsh-/, '')
    if (shortName) names.unshift(shortName)
  }
  return [...new Set(names)]
}

function portFromWebService(service) {
  if (!service || typeof service !== 'object') return null
  const addressPort = value => { try { return typeof value?.address === 'function' ? value.address()?.port : null } catch { return null } }
  const candidates = [
    service.port, service.config?.port, service.options?.port, service.listenOptions?.port,
    addressPort(service.server), addressPort(service.httpServer), addressPort(service.listener),
  ]
  for (const candidate of candidates) {
    const port = Number(candidate)
    if (Number.isInteger(port) && port > 0 && port <= 65535) return port
  }
  for (const candidate of [service.url, service.baseUrl, service.origin, service.address]) {
    if (typeof candidate !== 'string') continue
    try { const parsed = new URL(candidate.includes('://') ? candidate : `http://${candidate}`); const port = Number(parsed.port); if (port > 0 && port <= 65535) return port } catch { /* continue */ }
  }
  return null
}

function resolveLocalBase(ctx) {
  if (typeof ctx?.get === 'function') {
    for (const serviceName of discoverWebServiceNames()) {
      try {
        const service = ctx.get(serviceName)
        const port = portFromWebService(service)
        if (port) return `http://127.0.0.1:${port}`
      } catch { /* service not provided by this host */ }
    }
  }
  return LOCAL_BASE
}

function createOpenTool(rt, ctx) {
  return {
    name: 'atomstudy_open',
    description: '返回 atomstudy 独立 web UI 的地址与可用 tab（优先读取宿主 web 服务端口，失败回退 3081；隧道在线时给公网地址）。',
    parameters: { type: 'object', properties: {}, additionalProperties: false },
    output: objectOutput,
    execute: guarded('open', async () => {
      if (!rt.enableWebUI) return moduleOff('open', '独立 web UI 已关闭（设置 → atomstudy → 独立面板）。')
      let base = resolveLocalBase(ctx)
      let note = '本机地址；隧道在线时会改给公网地址。'
      if (rt.enableTunnel) {
        try {
          const st = await tunnelStatus({ provider: rt.tunnelProvider })
          // stillLive === false 表示日志里最后一次连接之后已出现失败（隧道实际不通）。
          // 这种时候给公网地址等于给一个打不开的链接，宁可退回本机地址并说明原因。
          if (st && st.publicUrl && st.stillLive !== false) {
            // 隧道日志记的是 mefrp 的转发协议（tcp://host:port），而面板是 HTTP 服务：
            // 原样拼 tcp:// 会得到打不开的链接，这里换成 http:// 再用。
            base = String(st.publicUrl).replace(/^tcp:\/\//, 'http://').replace(/\/+$/, '')
            note = '公网地址来自隧道日志（mefrp 转发协议为 tcp，面板按 http 访问）。'
          } else if (st && st.stillLive === false) {
            note = `隧道当前不通（${st.note || '日志显示最后一次成功连接之后出现失败'}），已退回本机地址；修好代理/隧道后重试即给公网地址。`
          }
        } catch {
          /* 隧道查不到就用本机地址，不影响开面板 */
        }
      }
      return {
        ok: true,
        module: 'open',
        enabled: true,
        url: `${base}${WEBUI_PREFIX}/ui`,
        stateUrl: `${base}${WEBUI_PREFIX}/panel/state`,
        eventsUrl: `${base}${WEBUI_PREFIX}/events`,
        tabs: WEBUI_TABS,
        note,
      }
    }),
  }
}

function createMoodreelDistillTool(rt) {
  return {
    name: 'atomstudy_moodreel_distill',
    description: '基于 Moodreel 方法论从参考视频/风格卡中真实量化主色板、节奏分级（hypercut-3to4fps / fast-cut / standard / slow-ppt），输出带 observed/derived 依据的 LEDGER.md 与拆分了语法/内容资产的 STYLE.md。',
    parameters: {
      type: 'object',
      properties: {
        videoPath: { type: 'string' },
        styleCard: { type: 'object' },
        styleName: { type: 'string' },
        styleSlug: { type: 'string' },
        setPieceInventory: { type: 'array', items: { type: 'string' } },
      },
      additionalProperties: false,
    },
    output: objectOutput,
    execute: guarded('analyze', async (args) => {
      if (!rt.enableAnalyze) return moduleOff('analyze', '视频分析模块已关闭（设置 → atomstudy → enableAnalyze）。')
      let paletteData = null
      if (args?.videoPath) {
        paletteData = await measurePaletteFromVideo({ videoPath: args.videoPath })
      }
      return buildMoodreelLedgerAndStyle({
        styleCard: args?.styleCard || {},
        paletteData,
        styleName: args?.styleName || 'Distilled AE Style',
        styleSlug: args?.styleSlug || 'distilled-ae-style',
        setPieceInventory: args?.setPieceInventory || [],
      })
    }),
  }
}

function createMoodreelCompareTool(rt) {
  return {
    name: 'atomstudy_moodreel_compare',
    description: 'Moodreel compare/diff 复刻对照门禁：比较复刻片与参考片的运动速度比（motionSpeedRatio）、切点密度比（paceRatio）及逐镜切点帧差，按最差片段排序给出返工指令。',
    parameters: {
      type: 'object',
      properties: {
        reference: { type: 'object' },
        remake: { type: 'object' },
        fps: { type: 'number' },
      },
      required: ['reference', 'remake'],
      additionalProperties: false,
    },
    output: objectOutput,
    execute: guarded('review', async (args) => {
      if (!rt.enableReview) return moduleOff('review', '自动评审模块已关闭（设置 → atomstudy → enableReview）。')
      return compareRemakeAgainstReference(args)
    }),
  }
}

/* ------------------------------------------------------------------ 装配 */

/**
 * 插件入口。
 *
 * @param ctx      cordis 上下文（tools / systemPrompt / inject）
 * @param config   cordis.patch.yml 里 config 解出的对象
 */

export function apply(ctx, config) {
  const dynamicConfig = createDynamicConfig({
    ctx,
    rawConfig: config,
    defaults: DEFAULTS,
    pluginId: name,
    normalize: normalizeAtomstudyConfig,
    validate: validateAtomstudyConfig,
  })
  const lifecycle = createPluginLifecycle(ctx, dynamicConfig, { pluginId: name })
  if (lifecycle.hasTool('atomstudy_probe')) return lifecycle

  const rt = dynamicConfig.getLiveProxy()

  // 1. 技能注入（经 ctx.systemPrompt.section 动态注册，改设置即时生效）。
  lifecycle.registerPromptSection((cur) => ({
    name: 'atomstudy:skill',
    order: cur.skillOrder,
    enabled: cur.masterEnabled !== false && cur.enableSkill !== false,
    text: SKILL_TEXT,
  }))

  // 2. 工具组：10 个定义；Guided 只物理注册 Moodreel distill，其余仅在 Studio 暴露。
  const tools = [
    createProbeTool(rt),
    createLearnVideoTool(rt),
    createTodoTool(rt),
    createSkillPackTool(rt),
    createReviewTool(rt),
    createTunnelTool(rt),
    createCredentialTool(rt),
    createOpenTool(rt, ctx),
    createMoodreelDistillTool(rt),
    createMoodreelCompareTool(rt),
  ]
  const pipelineMode = String(dynamicConfig.get().pipelineMode || config?.pipelineMode || process.env.DSH_PIPELINE_MODE || 'guided')
  const activeTools = selectAtomstudyToolsForMode(tools, pipelineMode)
  for (const tool of activeTools) {
    lifecycle.registerTool(tool, {
      isEnabled: (cur) => cur.masterEnabled !== false,
      disabledResult: () => moduleOff(tool.name.replace(/^atomstudy_/, ''), 'atomstudy 总开关已关闭（设置 → atomstudy → masterEnabled）。'),
    })
  }

  // 3. 路由装配：web UI 面板 + 设置桥，都挂宿主 connection.fetch。
  if (typeof ctx.inject === 'function') {
    ctx.inject(['connection', 'settings'], (sctx) => {
      if (lifecycle.isDisposed()) return
      const run = () => {
        const todoApi = { list: listTodos, add: addTodo, done: doneTodo, remove: removeTodo, clear: clearTodos }
        const credentialApi = { inventory: credentialInventory, export: credentialExport }
        const analyzeApi = { run: analyzeVideo, probe: probeEnv, card: buildStyleCard }
        const deps = {
          settings: sctx.settings,
          emit: undefined,
          get config() { return dynamicConfig.get() },
          get todo() {
            const cur = dynamicConfig.get()
            return cur.masterEnabled !== false && cur.enableTodo ? todoApi : undefined
          },
          get tunnel() {
            const cur = dynamicConfig.get()
            return cur.masterEnabled !== false && cur.enableTunnel
              ? { status: tunnelStatus, action: tunnelAction, mapping: productMapping, provider: cur.tunnelProvider }
              : undefined
          },
          get credential() {
            const cur = dynamicConfig.get()
            return cur.masterEnabled !== false && cur.enableCredential ? credentialApi : undefined
          },
          get analyze() {
            const cur = dynamicConfig.get()
            return cur.masterEnabled !== false && cur.enableAnalyze ? analyzeApi : undefined
          },
        }
        const webuiRoutes = createAtomstudyRoutes(deps).map((route) => ({
          ...route,
          fetch: async (request) => {
            const cur = dynamicConfig.get()
            if (lifecycle.isDisposed() || cur.masterEnabled === false || !cur.enableWebUI) {
              return new Response(
                JSON.stringify({ ok: false, code: 'module-off', module: 'webui', message: '独立 web UI 已关闭（设置 → atomstudy → enableWebUI）。' }),
                { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'referrer-policy': 'no-referrer' } },
              )
            }
            return route.fetch(request)
          },
        }))
        const routes = [
          ...createAtomstudyBridge(sctx.settings, { onMutated: (patch) => dynamicConfig.applyUpdate(patch, { reason: 'settings-bridge:mutate' }) }),
          ...webuiRoutes,
        ]
        const disposers = routes.map((route) => sctx.connection.fetch.register(route))
        const cleanup = () => {
          for (const dispose of disposers) dispose()
        }
        lifecycle.addDisposer(cleanup)
        return cleanup
      }
      if (typeof sctx.effect === 'function') sctx.effect(run, 'atomstudy: webui + settings bridge')
      else run()
    })
  }

  return lifecycle
}
