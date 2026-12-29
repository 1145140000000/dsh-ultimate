/**
 * Code-Driven Video Craft Guides, SPEC.md Enhancer & Incremental Revision / VERIFY.md Loop.
 *
 * 借鉴 Code2Video 核心工程实践并结合 DSH 原生能力：
 * 1. 8 类分片种工艺手册（Craft Guides），把防踩坑规则前置到代码生成阶段
 * 2. 短需求自动扩写为显式时间区间与纯函数 f(t) 契约的 SPEC.md
 * 3. 局部增量重渲计划（只重渲受影响镜头/帧段）+ VERIFY.md 闭环核验报告
 */

import { resolveVisualStyleCard } from './visual-style-cards.js'

const clone = (v) => JSON.parse(JSON.stringify(v))

export const CRAFT_GUIDES = Object.freeze({
  explainers: {
    id: 'explainers',
    name: '科普与概念讲解（Explainers）',
    pureTimeRule: '所有图表数值、高亮步骤与标注出现时机必须绑定显式 t 区间，禁止依赖帧间可变计数器。',
    layoutRules: ['单屏仅保留 1 个核心视觉焦点与 1 组主要公式/图表', '保留 >=5% 安全边距，标题框与图示区禁止重叠'],
    pitfalls: ['文字溢出或换行挤压', '公式/数据未从源规格直接引用', '多组图表同时闪烁抢焦点'],
    recommendedTools: ['creative_pre_render_audit', 'creative_video_contact_sheet'],
  },
  'stylized-looks': {
    id: 'stylized-looks',
    name: '风格化视觉（Stylized Looks）',
    pureTimeRule: '纹理噪点、色偏与景深散景强度必须由全局 t 或确定性伪随机种子计算，保证分段渲染一致。',
    layoutRules: ['先通过 01–13 视觉风格卡锁定色彩与材质，再合成镜头', '校验文字前景色与背景色 WCAG 对比度 >= 4.5:1'],
    pitfalls: ['跨镜头色彩锁漂移', '浅底风格卡误用浅色文字导致对比度不足', '误引入风格卡避坑材质（如塑料 3D）'],
    recommendedTools: ['creative_visual_style_card_resolve', 'creative_video_keyframe_prompt_build'],
  },
  simulations: {
    id: 'simulations',
    name: '物理与数学仿真（Simulations）',
    pureTimeRule: '严格采用无状态纯函数 frame = f(t)（解析解或固定步长确定性积分），禁止用上一帧 DOM/Canvas 残留状态递推。',
    layoutRules: ['坐标轴、标尺与物理量单位在 SPEC.md 中显式标注', '粒子数量与迭代步数设置上限防止超时'],
    pitfalls: ['分段渲染边界状态跳变', '无界循环导致渲染卡死', '物理轨迹与标注数值不一致'],
    recommendedTools: ['creative_render_manifest_create', 'creative_motion_recipe_resolve'],
  },
  characters: {
    id: 'characters',
    name: '角色动画（Characters）',
    pureTimeRule: '角色位移、眨眼、肢体摆动与呼吸节拍以确定性周期函数驱动，保持身份与五官比例不变。',
    layoutRules: ['实景或立绘角色先用 anime-grabcut 抠出 RGBA 透明前景，再置入场景', '保持安全边缘羽化与接触阴影一致'],
    pitfalls: ['未抠图直接整图平铺裁切', '角色变脸或肢体比例突变', '透明边缘白边穿帮'],
    recommendedTools: ['creative_image_cutout_extract', 'creative_hybrid_3d_popout_compose'],
  },
  'scenes-3d': {
    id: 'scenes-3d',
    name: '3D 场景与运镜（3D Scenes）',
    pureTimeRule: '相机位置、目标点与景深焦点由 t 连续插值，支持跨段无缝拼接与 2D 投影坐标导出。',
    layoutRules: ['必须构建前/中/远三层 Z-depth 遮挡，前景弹出时背景自动后退并施加线性光景深模糊', '每条运镜只保留 1 个主运动方向'],
    pitfalls: ['多方向同时大幅晃动导致眩晕', '2D 贴片穿模', '缺少地面/接触阴影'],
    recommendedTools: ['creative_hybrid_3d_popout_compose', 'creative_design_engineer_spec'],
  },
  'motion-graphics': {
    id: 'motion-graphics',
    name: '动态图形与排版（Motion Graphics）',
    pureTimeRule: '基于弹簧物理求解器 solveSpring(t - tEnter) 驱动入场，转场桥接限定在 3–6 帧内完成。',
    layoutRules: ['2D 快切（0.25s–0.45s）与 3D 循序进场分轨编排', '去除无意义装饰微文案与伪编号'],
    pitfalls: ['音频可视化条面积超过画面 6% 喧宾夺主', '连续使用同一种静态卡片像 PPT', '无意义的永久旋转/闪烁'],
    recommendedTools: ['creative_sequence_compose', 'creative_micro_shot_plan'],
  },
  'sound-narration': {
    id: 'sound-narration',
    name: '音效与旁白（Sound & Narration）',
    pureTimeRule: '旁白与字幕时间轴锁定全局时间基准，音画偏移控制在 1 帧以内。',
    layoutRules: ['旁白期间背景音乐自动压低（ducking）', '成片执行 EBU R128 响度（-16 LUFS）与真峰值（<= -1.5 dBTP）门禁'],
    pitfalls: ['削波失真（True Peak > -1.0 dBTP）', '旁白与 BGM 频段打架', '静音尾段过长'],
    recommendedTools: ['creative_audio_quality_measure', 'creative_audio_safety_inspect'],
  },
  'music-sync': {
    id: 'music-sync',
    name: '音乐踩点（Music Sync）',
    pureTimeRule: '所有重音闪烁与切镜点由确定性 BPM 节拍网格或三频段包络在全局 t 上采样，严禁分段重置相位。',
    layoutRules: ['低频鼓点驱动镜头冲击、中频人声驱动字体呼吸、高频瞬态驱动微粒子', '未测出 BPM 时明确标 unknown，不编造拍速'],
    pitfalls: ['分段渲染后相位漂移', '强闪烁过曝引发视觉疲劳', '无音乐证据却硬写 BPM'],
    recommendedTools: ['creative_audio_beat_grid', 'creative_audio_motion_plan'],
  },
})

export function listCraftGuides(craftId = null) {
  if (craftId) {
    const g = (typeof craftId === 'string' && Object.prototype.hasOwnProperty.call(CRAFT_GUIDES, craftId)) ? CRAFT_GUIDES[craftId] : null
    if (!g) return { ok: false, error: `unknown craft guide: ${craftId}`, available: Object.keys(CRAFT_GUIDES) }
    return { ok: true, guide: clone(g) }
  }
  return { ok: true, count: Object.keys(CRAFT_GUIDES).length, guides: Object.values(CRAFT_GUIDES).map(clone) }
}

/**
 * 将一句话短需求扩写为包含显式时间区间、纯函数 f(t) 契约与验收清单的 SPEC.md。
 */
export function buildVideoProductionSpec(input = {}) {
  const idea = String(input.idea || input.topic || '').trim()
  if (!idea) return { ok: false, error: 'idea (or topic) is required to build production spec' }

  const craftId = (typeof input.craftType === 'string' && Object.prototype.hasOwnProperty.call(CRAFT_GUIDES, input.craftType)) ? input.craftType : 'motion-graphics'
  const guide = CRAFT_GUIDES[craftId]
  const durationSec = Math.max(2, Math.min(300, Number(input.durationSec) || 12))
  const fps = Math.max(12, Math.min(60, Number(input.fps) || 30))
  const width = Math.max(320, Math.min(3840, Number(input.width) || 1280))
  const height = Math.max(320, Math.min(3840, Number(input.height) || 720))
  const styleRes = input.styleCard ? resolveVisualStyleCard(input.styleCard) : null
  if (styleRes && !styleRes.ok) return styleRes

  let shots = Array.isArray(input.shots) && input.shots.length ? clone(input.shots) : null
  if (!shots) {
    const count = Math.max(2, Math.min(8, Math.round(durationSec / 3)))
    const segDur = Number((durationSec / count).toFixed(3))
    shots = Array.from({ length: count }, (_, idx) => {
      const tStart = Number((idx * segDur).toFixed(3))
      const tEnd = idx === count - 1 ? durationSec : Number(((idx + 1) * segDur).toFixed(3))
      return {
        id: `shot-${String(idx + 1).padStart(2, '0')}`,
        tStart,
        tEnd,
        startFrame: Math.round(tStart * fps),
        endFrame: Math.round(tEnd * fps),
        purpose: idx === 0 ? '开场定调与主焦点建立' : idx === count - 1 ? '收官总结与品牌/画面落点' : `核心推进第 ${idx} 幕`,
        motionRule: `pure-fn f(t) within [${tStart}s, ${tEnd}s)`,
      }
    })
  } else {
    shots = shots.map((s, idx) => {
      const tStart = Number(s.tStart ?? 0)
      const tEnd = Number(s.tEnd ?? durationSec)
      return {
        id: s.id || `shot-${String(idx + 1).padStart(2, '0')}`,
        tStart,
        tEnd,
        startFrame: Math.round(tStart * fps),
        endFrame: Math.round(tEnd * fps),
        purpose: String(s.purpose || s.title || `Shot ${idx + 1}`),
        motionRule: String(s.motionRule || `pure-fn f(t) within [${tStart}s, ${tEnd}s)`),
      }
    })
  }

  const spec = {
    schemaVersion: 1,
    idea,
    craftGuide: { id: guide.id, name: guide.name },
    styleCard: styleRes ? { id: styleRes.card.id, code: styleRes.card.code, name: styleRes.card.name, palette: styleRes.card.motionMapping.palette } : null,
    technical: { width, height, fps, durationSec, totalFrames: Math.round(durationSec * fps) },
    pureTimeContract: guide.pureTimeRule,
    shots,
    layoutRules: guide.layoutRules,
    pitfalls: guide.pitfalls,
  }

  const lines = [
    `# SPEC.md — ${idea}`,
    '',
    `- **工艺类别**：${guide.name} (\`${guide.id}\`)`,
    `- **画面规格**：${width}x${height} @ ${fps}fps，总时长 ${durationSec}s（共 ${spec.technical.totalFrames} 帧）`,
    styleRes ? `- **视觉风格卡**：${styleRes.card.code}｜${styleRes.card.name}（配色：${styleRes.card.motionMapping.palette.join(' / ')}）` : '- **视觉风格卡**：未锁定（建议从 01–13 选一张或指定 DESIGN_PALETTES）',
    `- **纯时间函数契约**：${guide.pureTimeRule}`,
    '',
    '## 镜头时间表（显式区间）',
    ...shots.map((s) => `- \`${s.id}\` [${s.tStart}s – ${s.tEnd}s | 帧 ${s.startFrame}..${s.endFrame})：${s.purpose}（${s.motionRule}）`),
    '',
    '## 排版与避坑规范',
    ...guide.layoutRules.map((r) => `- [规范] ${r}`),
    ...guide.pitfalls.map((p) => `- [避坑] ${p}`),
  ]

  return { ok: true, spec, specMarkdown: lines.join('\n') }
}

/**
 * 局部增量返修：只定位受修改意见影响的镜头与左闭右开帧区间，避免整片重渲。
 */
export function planIncrementalVideoRevision(input = {}) {
  const spec = input.spec
  if (!spec || !Array.isArray(spec.shots) || !spec.shots.length) {
    return { ok: false, error: 'valid spec with shots array is required' }
  }
  const targetIds = Array.isArray(input.shotIds) ? input.shotIds : []
  const affectedShots = targetIds.length
    ? spec.shots.filter((s) => targetIds.includes(s.id))
    : spec.shots.slice(0, 1)

  if (!affectedShots.length) {
    return { ok: false, error: `no matching shotIds found in spec: ${targetIds.join(', ')}` }
  }

  const totalFrames = Number(spec.technical?.totalFrames || 0)
  const affectedFrames = affectedShots.reduce((acc, s) => acc + Math.max(0, (s.endFrame || 0) - (s.startFrame || 0)), 0)
  const savingsRatio = totalFrames > 0 ? Number((1 - affectedFrames / totalFrames).toFixed(3)) : 0

  const changedDimensions = Array.isArray(input.changedDimensions) ? input.changedDimensions : []
  const warnings = []
  if (changedDimensions.length > 1) {
    warnings.push(`单轮同时修改了 ${changedDimensions.length} 个维度（${changedDimensions.join('、')}），建议每次只改 1 个维度以便归因。`)
  }

  return {
    ok: true,
    changeNote: String(input.changeNote || '局部镜头精修'),
    incrementalOnly: affectedShots.length < spec.shots.length,
    affectedSegments: affectedShots.map((s) => ({
      shotId: s.id,
      tStart: s.tStart,
      tEnd: s.tEnd,
      startFrame: s.startFrame,
      endFrame: s.endFrame,
      rangeNotation: `[${s.startFrame}, ${s.endFrame})`,
    })),
    estimatedRenderSavingsRatio: savingsRatio,
    warnings,
    nextSteps: [
      '仅修改受影响镜头的代码逻辑，保持其余镜头函数与时间范围不变',
      '仅重渲 affectedSegments 列表中的帧区间',
      '生成联系表（creative_video_contact_sheet）做视觉自检并更新 VERIFY.md',
    ],
  }
}

/**
 * 生成结构化 VERIFY.md 核验闭环报告，严禁把未执行的检查伪造成已通过。
 */
export function buildVerifyReport(input = {}) {
  const spec = input.spec || {}
  const checks = Array.isArray(input.checks) ? input.checks : []
  const contactSheetPath = input.contactSheetPath ? String(input.contactSheetPath) : null
  const outputVideoPath = input.outputVideoPath ? String(input.outputVideoPath) : null

  const passedCount = checks.filter((c) => c.status === 'pass').length
  const failedCount = checks.filter((c) => c.status === 'fail').length
  const pendingCount = checks.filter((c) => c.status !== 'pass' && c.status !== 'fail').length

  const lines = [
    `# VERIFY.md — ${spec.idea || 'DSH 视频制作核验记录'}`,
    '',
    `- **目标成片**：${outputVideoPath || '待渲染/未生成'}`,
    `- **联系表自检图**：${contactSheetPath || '未生成（建议调用 creative_video_contact_sheet）'}`,
    `- **核验汇总**：通过 ${passedCount} 项 / 失败 ${failedCount} 项 / 未执行或待核验 ${pendingCount} 项`,
    '',
    '## 检查项明细',
    ...(checks.length
      ? checks.map((c) => `- [${c.status === 'pass' ? 'x' : ' '}] **${c.name}**（${c.status || 'untested'}）：${c.evidence || '无实测证据'}`)
      : ['- [ ] 尚未记录任何实测检查项（请区分静态检查、模拟渲染与真实宿主运行结果）']),
  ]

  return {
    ok: true,
    summary: { passedCount, failedCount, pendingCount },
    verifyMarkdown: lines.join('\n'),
  }
}
