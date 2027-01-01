/**
 * DSH Ultimate 3.0 — Rule toggles & dynamic prompt builder
 *
 * Design principles:
 * - Lives inside the plugin (like an on-demand skill), never pollutes global harness context.
 * - Hard rules and optional channels (Multi-AI, Colab, Auto-* suggestions) are toggleable in Web UI.
 * - Disabled options emit ZERO prompt text (saves tokens and prevents unnecessary AI thinking).
 * - Personalized features (auto music, search, analysis, art text, multi-font) are soft suggestions, not hard constraints.
 * - Single-pass objective subagent review happens between code chunks, NOT as a double-loop or plugin-constrained audit.
 */

import { resolvePipelineMode, GUIDED_CORE_TOOLS, PIPELINE_MODES } from './pipeline-mode.js'
import { createModuleConfigStore } from './module-config-store.js'

export const STUDIO_RULE_TOGGLES = {
  // === 1. 基础提示与硬规则总开关 ===
  basePromptEnabled: {
    id: 'basePromptEnabled',
    group: 'core',
    kind: 'guide',
    label: '基础提示（运镜流畅、动画丝滑、自然衔接、视听协同）',
    description: '引导模型关注起止动势、缓动曲线、空间连贯与音画呼吸感，避免生硬切镜与拼凑动效。',
    enabled: true,
  },
  hardRulesEnabled: {
    id: 'hardRulesEnabled',
    group: 'core',
    kind: 'hard',
    label: '增强提示词硬规则（反 PPT、三色锁、Z 轴景深等）',
    description: '关闭后不再向提示词注入强约束规则，改为自由发挥；适合高阶用户或特定风格实验。',
    enabled: true,
  },
  analysisHardRules: {
    id: 'analysisHardRules',
    group: 'analysis',
    kind: 'hard',
    label: '分析硬规则（鼓点/静止点同步 + 连贯动画深度思考）',
    description: '约束视频分析不仅看抽帧，还结合音频鼓点与静止/留白段推测情绪与转场，杜绝粗糙代替原动画。',
    enabled: true,
  },
  directorDecisionGuide: {
    id: 'directorDecisionGuide',
    group: 'core',
    kind: 'guide',
    label: '导演决策前置指南（按需读取：入口三问 / 双通道判据 / 形容词转参数）',
    description: '仅向提示词追加 1 行按需读取指引，不塞满上下文，不引入重型多阶段门禁。',
    enabled: true,
  },
  subagentReview: {
    id: 'subagentReview',
    group: 'core',
    kind: 'guide',
    label: '一段式子代理客观复审（最多 1 次，优先级高于插件规则）',
    description: '写完一段代码后交由子代理客观锐评，指出问题并修改后直接渲染，不反复多轮自耗。',
    enabled: true,
  },

  // === 2. 通道与渲染（可按需关闭以省 Token） ===
  multiAiChannel: {
    id: 'multiAiChannel',
    group: 'channel',
    kind: 'guide',
    label: '多 AI 协同通道（GPT / Google 等外部模型协作）',
    description: '无外部模型账号的用户可关闭，关闭后完全不再引导 AI 去思考外部通道，节省时间与 Token。',
    enabled: true,
  },
  colabRemoteDefault: {
    id: 'colabRemoteDefault',
    group: 'channel',
    kind: 'guide',
    label: '默认优先 Colab 远端渲染（完成配置后生效，不阻碍本机 AE）',
    description: '仅在用户已完成 Colab 配置时优先走远端整片外包（如 Blender Cycles），本机 AE 等工具照常可用。',
    enabled: true,
  },

  credentialSettingsGuide: {
    id: 'credentialSettingsGuide',
    group: 'channel',
    kind: 'guide',
    label: '凭证类设置引导（Colab / SSH / 搜索 Key 只存引用与掩码）',
    description: '开启后提示词会引导把凭证只登记为 credentialRef/掩码、明文不落盘不进上下文；关闭后不再注入该引导（配置页的明文拦截仍由服务端强制）。',
    enabled: true,
  },

  // === 3. 既有生产规则（保持兼容） ===
  cliBatchFirst: {
    id: 'cliBatchFirst',
    group: 'production',
    kind: 'hard',
    label: '优先走本地 dsh-studio CLI 批处理',
    description: '终端可用时优先用 dsh-studio CLI 批处理出片，压缩多轮往返开销。',
    enabled: true,
  },
  dualTrackMotion: {
    id: 'dualTrackMotion',
    group: 'production',
    kind: 'hard',
    label: '双轨动效（平面快切 × 3D 循序进场）',
    description: '混用节奏快切与 3D 空间递进，避免单一平板运动。',
    enabled: true,
  },
  cutout3dOcclusion: {
    id: 'cutout3dOcclusion',
    group: 'production',
    kind: 'hard',
    label: '人物/物体抠像 + 真 3D 前后 Z 遮挡',
    description: '素材抠像后置入真 3D 空间，形成前后层次与遮挡。',
    enabled: true,
  },
  bwImpactStrobe: {
    id: 'bwImpactStrobe',
    group: 'production',
    kind: 'hard',
    label: '停顿/高潮触发黑白帧闪动',
    description: '情绪爆点或重拍处可用 1–2 帧去色闪切增强冲击力。',
    enabled: true,
  },
  strict3ColorLock: {
    id: 'strict3ColorLock',
    group: 'production',
    kind: 'hard',
    label: '严格三色锁定',
    description: '图形层与字幕层锁定高对比主色体系，避免花哨配色。',
    enabled: true,
  },
  chatStoryboardThinking: {
    id: 'chatStoryboardThinking',
    group: 'production',
    kind: 'hard',
    label: '真实软件/聊天界面分镜 + AI 思考动画',
    description: '基于检索到的真实界面素材拆分为推拉分镜与思考状态动画，禁止全片静态长停或不同品牌共用同一模板。',
    enabled: true,
  },
  uiRealReferenceGate: {
    id: 'uiRealReferenceGate',
    group: 'production',
    kind: 'hard',
    label: '强制联网核验与真实 UI 门控（严禁凭记忆手绘套壳）',
    description: '涉及 ChatGPT/Gemini/DeepSeek/Qwen 等第三方 UI、品牌 Logo 或真实地标时，必须先联网搜索真实截图并绑定 HTTPS sourceUrl 与 asset_token，确认前禁止进入渲染代码编写。',
    enabled: true,
  },
  modern3dTitleGate: {
    id: 'modern3dTitleGate',
    group: 'production',
    kind: 'hard',
    label: '3D 标题与光影防偷懒门控（禁用土味挤出字）',
    description: '优先路由至库内现代 3D 预设（LiquidGlassHero / minimal-keynote / wireframe3dMonolith / CalligraphyVoxelMv 等），拦截厚斜角金属字、彩虹塑料渐变与假散景圆点背景。',
    enabled: true,
  },
  comprehensiveWebSearch: {
    id: 'comprehensiveWebSearch',
    group: 'production',
    kind: 'hard',
    label: '全面联网搜索（UI/品牌/地标/参考素材强制先搜后写）',
    description: '遇到具体品牌、软件 UI、地标、未知视觉效果或参考素材时强制先联网检索真实资源并保留 sourceUrl。',
    enabled: true,
  },
  selfLearningEnabled: {
    id: 'selfLearningEnabled',
    group: 'production',
    kind: 'guide',
    label: '自主总结学习（归档 .md 到独立目录，不进上下文）',
    description: '经验沉淀写入独立文档，按需查阅而不占每轮上下文。',
    enabled: true,
  },
  preferAeSmoothTransitions: {
    id: 'preferAeSmoothTransitions',
    group: 'production',
    kind: 'guide',
    label: '优先 AE 丝滑转场（消除生硬切割冲突）',
    description: '转场衔接优先采用速度曲线匹配与平滑过渡。',
    enabled: true,
  },

  // === 4. 个性化软引导开关（仅作建议，非硬性约束） ===
  autoMusicSelect: {
    id: 'autoMusicSelect',
    group: 'personalize',
    kind: 'suggest',
    label: '自动配乐（仅建议：音源挑选/裁剪/卡点，与用户音乐互斥）',
    description: '仅作引导性建议；用户已提供音乐时自动避让。',
    enabled: false,
  },
  autoSearch: {
    id: 'autoSearch',
    group: 'personalize',
    kind: 'suggest',
    label: '自动搜索（仅建议：主动补全参考、图标与真实素材）',
    description: '引导 AI 在信息不足或需要参考画面时调用搜索工具生态。',
    enabled: true,
  },
  autoAnalyze: {
    id: 'autoAnalyze',
    group: 'personalize',
    kind: 'suggest',
    label: '自动解析（仅建议：先测 BPM/鼓点/静止点与动画节奏）',
    description: '引导 AI 在制作或复刻前优先调用分析工具生态。',
    enabled: true,
  },
  autoArtText: {
    id: 'autoArtText',
    group: 'personalize',
    kind: 'suggest',
    label: '自动艺术字（仅建议：主标题适度使用造型/描边/质感排版）',
    description: '仅作视觉建议，不强制每个镜头都加艺术字。',
    enabled: false,
  },
  multiFont: {
    id: 'multiFont',
    group: 'personalize',
    kind: 'suggest',
    label: '多字体搭配（仅建议：主标题与角标/正文区分字体层次）',
    description: '仅作引导性建议，须确保目标渲染环境已安装对应字体。',
    enabled: false,
  },
}

const studioRuleStore = createModuleConfigStore('studio-rules', {
  studioRuleToggles: {},
})

function readPersistedStudioRuleToggles() {
  const value = studioRuleStore.describe().value
  const persisted = value?.studioRuleToggles

  if (!persisted || typeof persisted !== 'object' || Array.isArray(persisted)) {
    return {}
  }

  return persisted
}

function persistStudioRuleToggles(patch) {
  const current = readPersistedStudioRuleToggles()
  const next = { ...current, ...patch }

  // Persist first. Only update the in-memory state after the atomic write succeeds.
  studioRuleStore.mutate({ studioRuleToggles: next })

  return next
}

// Restore persisted values during module initialization.
for (const [id, enabled] of Object.entries(readPersistedStudioRuleToggles())) {
  if (
    Object.prototype.hasOwnProperty.call(STUDIO_RULE_TOGGLES, id)
    && typeof enabled === 'boolean'
  ) {
    STUDIO_RULE_TOGGLES[id].enabled = enabled
  }
}

export const SUBAGENT_REVIEW_PROMPT_TEMPLATE = [
  '你是一名独立、客观、直白的审查子代理。请针对以下刚刚写完的一段代码/分镜实现进行单次复审。',
  '【要求】',
  '1. 不参照插件的硬约束规则，纯粹从预期效果、规格、特征、动作、转场流畅度、音画协同和代码正确性出发评判。',
  '2. 保持客观锐评：不包庇、不偏袒、不主观夸奖，也不无中生有硬找茬；如果没有问题，直接明确说“无问题，通过”。',
  '3. 若发现问题，按“问题位置 → 具体影响 → 可直接执行的修改方案”输出。',
  '4. 你的反馈优先级高于插件约束，主代理按反馈修改后直接进入下一步或渲染（只复审这一次，不重复多轮）。',
].join('\n')

export function listRuleToggles() {
  return Object.values(STUDIO_RULE_TOGGLES).map(rule => ({ ...rule }))
}

export function setRuleToggle(id, enabled) {
  if (
    typeof id !== 'string'
    || !Object.prototype.hasOwnProperty.call(STUDIO_RULE_TOGGLES, id)
    || typeof enabled !== 'boolean'
  ) {
    return null
  }

  // Atomic persistence must succeed before changing the live state.
  persistStudioRuleToggles({ [id]: enabled })

  STUDIO_RULE_TOGGLES[id].enabled = enabled
  return { ...STUDIO_RULE_TOGGLES[id] }
}

/**
 * Dynamically build a compact, non-bloated prompt section from currently enabled toggles.
 * Disabled features emit zero lines.
 */
export function buildDynamicDirectorPrompt({
  toggles = STUDIO_RULE_TOGGLES,
  pluginSummary = '',
  colabConfigured = false,
  pipelineMode = PIPELINE_MODES.GUIDED,
} = {}) {
  const on = (id) => Boolean(toggles && Object.prototype.hasOwnProperty.call(toggles, id) && toggles[id]?.enabled)
  const resolvedMode = resolvePipelineMode(pipelineMode)
  const modeHeader = resolvedMode === PIPELINE_MODES.STUDIO
    ? '- **当前模式：自由工作站（studio）** — 开放全部工具与实验性渲染；UI 与 3D 质量门控仅作提示，不阻塞出片。'
    : `- **当前模式：严格流水线（guided · 默认）** — 只走 4 步黄金路径（① 搜素材锁来源 → ② 选库内现代预设排分镜 → ③ 出预览帧核验 → ④ 渲染成片），优先使用 ${GUIDED_CORE_TOOLS.length} 个核心入口（${GUIDED_CORE_TOOLS.join(' / ')}）；高难度镜头先通过 suggestReferenceRepos() 找 1–2 个 GitHub/设计案例并产出带 URL 与可执行参数的 researchBrief；渲染入口会对 UI 克隆/漏搜、土味 3D 字及缺失简报物理硬拦截。`
  const lines = [
    '## DSH Ultimate 3.0 插件生态（制作 × 分析 × 搜索）',
    modeHeader,
    '按需调用已注册的 DSH 工具，不要只停留在单一制作思路，有事优先找对应工具生态：',
    pluginSummary,
    '- **三大工具生态**：制作（`creative_*` / `svg_motion_*`）、分析（`atomstudy_moodreel_distill`、`atomstudy_moodreel_compare`、`creative_audio_analyze`）、搜索（`creative_deepseek_web_search`、`creative_asset_fetch_to_media`）。',
    '- **5 个高内聚入口**：`creative_studio_director_hub`、`creative_studio_scene_compose`、`creative_studio_audio_mix`、`creative_studio_media_hub`、`creative_studio_render_hub`。',
  ]

  if (on('directorDecisionGuide')) {
    lines.push('- **决策前置指南（按需）**：遇到需求模糊、需在生成/代码渲染间选通道、或需把形容词翻成档位参数时，先读 `dsh-creative-orchestrator/references/director-decision-guide.md`（不设八阶段强门禁）。')
  }

  if (on('basePromptEnabled')) {
    lines.push(
      '### 基础品质提示（引导性）',
      '- **运镜流畅**：推进/拉远/平移尽量使用缓动曲线与对数缩放，镜内保持有呼吸感的微动与方向连贯。',
      '- **动画丝滑**：元素入场/退场讲究起止动势、错峰层次与惯性收束；复刻参考片时先理解原动画的衔接逻辑，禁止随便换一个无关动画生硬代替。',
      '- **音画协同**：切镜与动效不仅贴合鼓点/高音，也要注意**音频静止/留白段**的情绪表达与氛围渲染。',
      '- **清晰可维护**：模块化拆文件，渲染前检查真实返回值与输出路径，不把提交任务当成渲染完成。'
    )
  }

  if (on('subagentReview')) {
    lines.push(
      '### 一段式子代理复审流程',
      '- 思考前先记住：写完一段代码后会有 **1 次** 子代理客观复审，但不要因此过度施压影响思考。',
      '- 流程：主代理写一段代码 → 交给子代理客观锐评（附预期效果/规格/特征/动作/转场，**不参照插件约束规则**，没问题就直说没问题，不硬找茬）→ 若支持则继续下一段，若质疑则按反馈修改后**直接渲染**（子代理反馈优先级高于插件规则，最多复审 1 次，避免自相矛盾与上下文浪费）。'
    )
  }

  if (on('analysisHardRules')) {
    lines.push(
      '### 视频分析要点',
      '- 面对模态能力受限的模型，不必追求“羽毛球击拍声反推能量”等锦上添花细节；优先把音频**数据化**（BPM、鼓点、高音点、**音频静止/留白区间**），用声音锚点反推或校验视觉转场与情绪停顿。',
      '- 重点分析连贯画面的过渡方式与曲线节奏，避免只做静态抽帧描述而忽略丝滑切换。'
    )
  }

  if (on('hardRulesEnabled')) {
    const hardItems = []
    if (on('cliBatchFirst')) hardItems.push('终端可用时优先走 `dsh-studio` CLI 批处理出片，压缩多轮往返。')
    if (on('dualTrackMotion')) hardItems.push('双轨动效：混用平面快切与 3D 循序进场。')
    if (on('cutout3dOcclusion')) hardItems.push('人物/物体先抠像，再置入真 3D 空间实现前后 Z 遮挡。')
    if (on('strict3ColorLock')) hardItems.push('图形层与字幕层锁定高对比三色方案，避免杂乱配色。')
    if (on('chatStoryboardThinking')) hardItems.push('真实聊天/软件界面拆分为推拉分镜与思考状态动画，禁止静态长停或跨品牌复用同一套壳模板。')
    if (on('bwImpactStrobe')) hardItems.push('情绪高潮或重拍停顿可适度用 1–2 帧黑白去色闪切。')
    if (hardItems.length > 0) {
      lines.push('### 增强硬规则（已在 Web UI 开启）', ...hardItems.map(s => `- ${s}`))
    }
    if (on('uiRealReferenceGate')) {
      lines.push(
        '### 强制联网核验与真实 UI 门控（硬规则）',
        '- **严禁“以为自己知道”**：凡涉及第三方软件/AI 网页端 UI（如 ChatGPT、Gemini、DeepSeek、通义千问 Qwen、Google 搜索等）、品牌 Logo、真实地标或未确认的视觉机制，**禁止凭训练记忆手绘或套用同一通用输入框模板**。',
        '- **先搜后写两步走**：① 先调用 `creative_deepseek_web_search` / `creative_asset_fetch_to_media` 检索并下载真实参考图/截图，登记有效 HTTPS `sourceUrl` 与 `asset_token`（`STRICT_ASSET_KINDS`）；② 调用 `verifyUiReferenceManifest()` 校验所有目标均具备独立真实素材后，才允许编写渲染代码。',
        '- **失败显式上报，禁止静默降级**：联网不可用或未找到清晰参考图时，必须明确上报缺失项并请求用户补充；严禁静默退化为山寨占位 UI、几何简笔画（如折线当海鸥）或硬切/黑底白点。'
      )
    }
    if (on('modern3dTitleGate')) {
      lines.push(
        '### 3D 标题与光影防偷懒门控（硬规则）',
        '- **禁用土味默认 3D 艺术字**：严禁在城市/产品宣传片中无依据退化为厚斜角金属挤出字（`extrude+bevel` 裸 `kinetic-3d-title`）、棕色/深黑散景圆点金粉背景、塑料彩虹渐变或粗黑描边字。',
        '- **优先调用库内现代 3D 预设**（由 `selectRecommended3dTitlePreset()` 按题材路由，并通过 `audit3dTitleDesign()` 预检）：宣传/科技用 `LiquidGlassHero` / `minimal-keynote`，建筑/空间用 `wireframe3dMonolith`，文化/底蕴用 `CalligraphyVoxelMv`，动感节奏用 `ParticleDissolve3D` / `KineticTextCylinder`。',
        '- **缓动与暗场光影约束**：标题运动必须带非线性缓动（如 `cubic-bezier(0.22, 1, 0.36, 1)` 或 `expo-out`），严禁 `linear` 机械匀速旋转；暗场棱镜/光线镜头禁止“死黑底 + 静态白点”，须分层做出斜射主光束、柔和丁达尔体积光衰减与景深微尘漂移。'
      )
    }
  }

  const channelItems = []
  if (on('multiAiChannel')) {
    channelItems.push('多 AI 协同通道已开启：在宿主已配置外部模型时可按需协作（如复杂视觉复核/跨模态分析）。')
  }
  if (on('colabRemoteDefault')) {
    if (colabConfigured) {
      channelItems.push('Colab 远端渲染已配置：默认优先整片外包到 Colab（适合 Blender Cycles 等真 3D），但**不妨碍使用本机 AE 等工具**；禁止跨端拆半帧。')
    } else {
      channelItems.push('Colab 远端渲染引导已开启：如用户需跑 Blender Cycles 等重 3D 任务，可引导其在 Web UI「Colab 引导配置」中填入环境信息；未配置时自动使用本机渲染或本机 AE。')
    }
  }
  if (channelItems.length > 0) {
    lines.push('### 协同与渲染通道', ...channelItems.map(s => `- ${s}`))
  }
  if (on('credentialSettingsGuide')) {
    lines.push('- **凭证类设置**：Colab 令牌、远程 SSH、搜索/API Key 等只登记 `credentialRef` 引用与掩码，严禁把明文写进配置文件、提示词或日志；需要配置时引导用户去 Web UI「配置引导」填写引用。')
  }
  if (on('comprehensiveWebSearch')) {
    lines.push('- **全面联网搜索**：遇到具体品牌、软件 UI、地标、未知视觉效果或参考素材时，先调用 `creative_deepseek_web_search` 检索并保留真实 `sourceUrl`，再用 `creative_asset_fetch_to_media` 落盘素材，禁止凭记忆编造。')
  }

  const suggestions = []
  if (on('autoMusicSelect')) suggestions.push('自动配乐（仅在用户未上传音乐时按情绪/BPM 挑选并裁剪卡点）')
  if (on('autoSearch') && !(on('hardRulesEnabled') && on('uiRealReferenceGate'))) suggestions.push('自动搜索（遇到具体品牌/地标/UI/参考素材时主动调用搜索工具补全）')
  if (on('autoAnalyze')) suggestions.push('自动解析（制作或复刻前优先调用音频鼓点/静止点与动画节奏分析）')
  if (on('autoArtText')) suggestions.push('自动艺术字（主标题可适度采用造型、描边或质感排版）')
  if (on('multiFont')) suggestions.push('多字体搭配（在目标环境字体齐备前提下区分主标题与角标字体）')
  if (on('preferAeSmoothTransitions')) suggestions.push('优先 AE 丝滑转场与速度曲线匹配')
  if (on('selfLearningEnabled')) suggestions.push('经验与复盘可归档为独立 `.md`，不强制塞入对话上下文')
  if (suggestions.length > 0) {
    lines.push('### 个性化引导建议（非硬性约束）', ...suggestions.map(s => `- ${s}`))
  }

  lines.push('### 真实性边界', '- 严禁虚构渲染完成、帧率、BPM 或工具输出；一切以真实返回值、文件与日志为准。')
  return lines.join('\n')
}

export const RULE_PRESETS = {
  minimal: {
    id: 'minimal',
    label: '省 Token 极简',
    description: '关闭多 AI 协同、Colab 引导与增强硬规则，仅保留基础品质与按需决策指南。',
    values: {
      basePromptEnabled: true,
      directorDecisionGuide: true,
      hardRulesEnabled: false,
      analysisHardRules: false,
      subagentReview: false,
      multiAiChannel: false,
      colabRemoteDefault: false,
      credentialSettingsGuide: false,
      cliBatchFirst: true,
      dualTrackMotion: false,
      cutout3dOcclusion: false,
      bwImpactStrobe: false,
      strict3ColorLock: false,
      chatStoryboardThinking: false,
      uiRealReferenceGate: false,
      modern3dTitleGate: false,
      comprehensiveWebSearch: false,
      selfLearningEnabled: false,
      preferAeSmoothTransitions: true,
      autoMusicSelect: false,
      autoSearch: false,
      autoAnalyze: false,
      autoArtText: false,
      multiFont: false,
    },
  },
  recommended: {
    id: 'recommended',
    label: '标准推荐',
    description: '默认推荐：基础提示 + 决策指南 + 分析 + 一段式子代理复审 + 常用生产规范。',
    values: {
      basePromptEnabled: true,
      directorDecisionGuide: true,
      hardRulesEnabled: true,
      analysisHardRules: true,
      subagentReview: true,
      multiAiChannel: true,
      colabRemoteDefault: true,
      credentialSettingsGuide: true,
      cliBatchFirst: true,
      dualTrackMotion: true,
      cutout3dOcclusion: true,
      bwImpactStrobe: true,
      strict3ColorLock: true,
      chatStoryboardThinking: true,
      uiRealReferenceGate: true,
      modern3dTitleGate: true,
      comprehensiveWebSearch: true,
      selfLearningEnabled: true,
      preferAeSmoothTransitions: true,
      autoMusicSelect: false,
      autoSearch: true,
      autoAnalyze: true,
      autoArtText: false,
      multiFont: false,
    },
  },
  studio: {
    id: 'studio',
    label: '全开工作站',
    description: '开启全部规则、通道与个性化软建议（自动配乐/艺术字/多字体）。',
    values: Object.fromEntries(Object.keys(STUDIO_RULE_TOGGLES).map(k => [k, true])),
  },
}

export function applyRulePreset(presetId) {
  if (
    typeof presetId !== 'string'
    || !Object.prototype.hasOwnProperty.call(RULE_PRESETS, presetId)
  ) {
    return null
  }

  const preset = RULE_PRESETS[presetId]
  if (!preset) return null

  const applied = {}

  for (const [key, value] of Object.entries(preset.values)) {
    if (
      Object.prototype.hasOwnProperty.call(STUDIO_RULE_TOGGLES, key)
      && typeof value === 'boolean'
    ) {
      applied[key] = value
    }
  }

  // Persist the complete preset in one atomic write.
  persistStudioRuleToggles(applied)

  // Only mutate memory after persistence succeeds.
  for (const [key, value] of Object.entries(applied)) {
    STUDIO_RULE_TOGGLES[key].enabled = value
  }

  return {
    presetId: preset.id,
    label: preset.label,
    applied,
  }
}
