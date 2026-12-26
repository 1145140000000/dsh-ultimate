/**
 * Phase 51 — Unified Dual-Mode Runtime (`pipeline-mode.js`).
 *
 * One single plugin version supporting two clean runtime modes:
 * - 'guided' (default): Narrow golden-path tool surface + enforced hard gates
 *   for UI web-search verification & modern 3D title quality. Prevents weaker
 *   or rushing models (e.g. DeepSeek in long prompts) from cutting corners.
 * - 'studio' (explicit opt-in): Full 150+ tool surface, gates act as advisory
 *   warnings instead of blocking experimental / bespoke work.
 */

export const PIPELINE_MODES = Object.freeze({
  GUIDED: 'guided',
  STUDIO: 'studio',
})

export const GUIDED_CORE_TOOLS = Object.freeze([
  'creative_studio_director_hub',
  'creative_studio_scene_compose',
  'creative_studio_audio_mix',
  'creative_studio_media_hub',
  'creative_studio_render_hub',
  'creative_deepseek_web_search',
  'creative_asset_fetch_to_media',
  'atomstudy_moodreel_distill',
  'creative_studio_doctor',
])

export function resolvePipelineMode(input = {}) {
  const candidate = String(
    (typeof input === 'string' ? input : (input?.pipelineMode ?? input?.mode)) ??
    process.env.DSH_PIPELINE_MODE ??
    PIPELINE_MODES.GUIDED
  ).trim().toLowerCase()
  if (candidate === PIPELINE_MODES.STUDIO || candidate === 'free' || candidate === 'pro') {
    return PIPELINE_MODES.STUDIO
  }
  return PIPELINE_MODES.GUIDED
}

export function isGuidedMode(input = {}) {
  return resolvePipelineMode(input) === PIPELINE_MODES.GUIDED
}

export function describePipelineMode(mode = PIPELINE_MODES.GUIDED) {
  const resolved = resolvePipelineMode(mode)
  if (resolved === PIPELINE_MODES.STUDIO) {
    return {
      mode: PIPELINE_MODES.STUDIO,
      label: '自由工作站模式（Studio）',
      enforceHardGates: false,
      toolSurface: 'full',
      pros: ['开放全部 150+ 工具', '支持非常规实验特效与自定义代码', '门控仅提示不拦截'],
      cons: ['强依赖模型自觉', '长提示词下易出现套模板、土味默认字与静默降级'],
    }
  }
  return {
    mode: PIPELINE_MODES.GUIDED,
    label: '严格流水线模式（Guided · 默认）',
    enforceHardGates: true,
    toolSurface: 'compact-core-9',
    coreTools: GUIDED_CORE_TOOLS,
    pros: ['工具面收敛到 9 个核心入口，消除选择瘫痪', '渲染入口物理拦截漏搜/克隆 UI 与土味 3D 字', '强制黄金路径：搜素材 → 选预设 → 预览帧 → 成片'],
    cons: ['前期多 1–2 步素材核验与拦截往返', '非常规实验动画需显式切换 studio 模式放行'],
  }
}
