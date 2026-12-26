/**
 * Contracts for optional companion projects. This module describes capabilities;
 * it never installs plugins, invokes external tools, or claims they are available.
 */
export const DRAWAI_INTEGRATION = Object.freeze({
  id: 'dsh-drawai',
  label: 'DrawAI 画布与动效视频',
  repository: 'https://github.com/fourzkw/dsh-drawai',
  install: 'dsh plugin --profile web add dsh-drawai@0.4.6',
  version: '0.4.6',
  role: 'external-tool-provider',
  tools: Object.freeze([
    { name: 'diagram_read', phase: 'storyboard', effect: 'read', purpose: '读取画布、节点、连线、选区与 revision' },
    { name: 'diagram_apply', phase: 'storyboard', effect: 'write', purpose: '结构化创建和修改分镜卡、关系与图层' },
    { name: 'diagram_export', phase: 'storyboard', effect: 'write', purpose: '导出 SVG / PNG 分镜图' },
    { name: 'shotcraft_search', phase: 'design', effect: 'read', purpose: '搜索镜头卡并读取 recipe 与 demo 源码' },
    { name: 'motion_project', phase: 'project', effect: 'write', purpose: '创建 / 打开 DrawAI 动效工程与时间轴' },
    { name: 'motion_preview', phase: 'preview', effect: 'write', purpose: '渲染定调帧与镜头拼图' },
    { name: 'motion_assets', phase: 'assets', effect: 'network-write', purpose: '收集、导入、登记工程素材' },
    { name: 'motion_render', phase: 'render', effect: 'write', purpose: '后台编译、预览渲染、成片渲染、状态查询与回填' },
    { name: 'motion_qa', phase: 'quality', effect: 'read', purpose: '检查黑帧、冻结、闪烁、边界、响度与削波' },
    { name: 'motion_export', phase: 'delivery', effect: 'write', purpose: '导出逐镜素材包、音轨、字幕与剪辑工程' },
    { name: 'motion_audio', phase: 'audio-post', effect: 'write', purpose: '在视频时间轴安排 BGM、旁白与音效' },
    { name: 'motion_sync', phase: 'audio-post', effect: 'write', purpose: '绑定镜头、动作、音效与节拍' },
    { name: 'motion_audio_verify', phase: 'quality', effect: 'read', purpose: '回测成片音画同步误差' },
    { name: 'motion_sfx', phase: 'assets', effect: 'network-write', purpose: '检索与取得音效素材及来源元数据' },
    { name: 'motion_voice', phase: 'audio-post', effect: 'external', purpose: '生成或处理旁白；依赖已配置的语音服务' },
  ]),
  requiredTools: Object.freeze(['diagram_read', 'diagram_apply', 'shotcraft_search', 'motion_project', 'motion_preview', 'motion_render', 'motion_qa']),
  optionalTools: Object.freeze(['diagram_export', 'motion_assets', 'motion_export', 'motion_audio', 'motion_sync', 'motion_audio_verify', 'motion_sfx', 'motion_voice', 'mg_style', 'motion_spec', 'motion_task']),
  constraints: Object.freeze([
    'DrawAI owns its .drawai project and timeline.json / scene-*.tsx format; do not rewrite these as DSH render manifests.',
    'motion_render start is asynchronous: retain jobId, continue useful work, and query status when needed; do not sleep-poll.',
    'A pilot render must be applied to a separate pilot node; keep the main video node for final output.',
    'Read shotcraft recipe and preservation notes before implementing a selected shot card.',
    'Assets are project-local and license metadata must be retained; search results are not license approval.',
  ]),
})

export const LLC_PV_INTEGRATION = Object.freeze({
  id: 'llc-pv-skill',
  label: 'LLC 高精度 PV / 角色手书 / MV 制作技能',
  repository: 'https://github.com/Youtich-A/llc-pv-skill',
  version: '0.4.0-alpha.2',
  role: 'external-skill-provider',
  activation: '$llc-pv-skill 或“使用 llc-pv-skill”',
  install: '部署仓库技能目录；先运行 scripts/check_release.py，再用 scripts/install_skill.py --skills-dir <宿主技能目录> 预览，确认后 --apply',
  coreArtifacts: Object.freeze([
    'SKILL.md', 'templates/project.md', 'templates/shot.md', 'templates/review.md',
    'templates/state.json', 'references/segment_workflow.md', 'references/script_standard.md',
    'references/production.md', 'references/review.md', 'references/review_execution.md',
  ]),
  localCommands: Object.freeze([
    { name: 'video-watch doctor', purpose: '检查本地视频观察依赖' },
    { name: 'video-watch probe / grid', purpose: '全片观察、技术探测与抽帧证据；具体参数以包内 --help 为准' },
    { name: 'python scripts/validate_review.py <review_execution.json>', purpose: '核验三轮审查记录的声明与覆盖一致性' },
  ]),
  optionalTools: Object.freeze([
    { name: 'ae_context', purpose: '读取 AE 当前实例上下文' },
    { name: 'ae_version_info', purpose: '读取 AE 版本' },
    { name: 'ae_catalog', purpose: '发现当前 AE MCP 实际暴露的工具 schema' },
  ]),
  gates: Object.freeze([
    'Full-source observation and section map before detailed shot production.',
    'Prefer roughly 20-second segments and keep each segment at or below 25 seconds when practical.',
    'Write dense per-shot scripts before producing; verify assets and rights before use.',
    'Complete three evidence-backed full comparison rounds; fix and regress every issue.',
    'Bind review evidence to the exact output version; user acceptance is a separate gate.',
    'L2D / PSD2Live is optional and requires an explicit route decision; do not install by default.',
  ]),
  constraints: Object.freeze([
    'This is an alpha skill package, not an autonomous render service or bundled image model.',
    'AE MCP, Python, FFmpeg, ImageMagick, fonts and optional NumPy/Pillow are environment dependencies.',
    'Do not claim AE is connected until tool discovery, read checks and authorized write/render checks succeed.',
    'The skill validates review records but cannot prove that a model actually watched the footage.',
    'Keep user media, AE projects, screenshots, credentials and real logs outside the skill package.',
  ]),
})

export const COMPANION_INTEGRATIONS = Object.freeze([DRAWAI_INTEGRATION, LLC_PV_INTEGRATION])

export function listCompanionIntegrations() {
  return COMPANION_INTEGRATIONS.map(item => ({
    id: item.id, label: item.label, repository: item.repository, version: item.version,
    role: item.role, install: item.install,
    tools: item.tools?.map(tool => ({ ...tool })) || [],
    requiredTools: item.requiredTools ? [...item.requiredTools] : [],
    optionalTools: item.optionalTools?.map(tool => typeof tool === 'string' ? tool : { ...tool }) || [],
    constraints: [...item.constraints],
    ...(item.activation ? { activation: item.activation } : {}),
    ...(item.coreArtifacts ? { coreArtifacts: [...item.coreArtifacts] } : {}),
    ...(item.localCommands ? { localCommands: item.localCommands.map(x => ({ ...x })) } : {}),
    ...(item.gates ? { gates: [...item.gates] } : {}),
  }))
}

/** Caller supplies observed names; we never guess host installation state. */
export function checkCompanionCapabilities({ availableTools = [], installedSkills = [], localCapabilities = [] } = {}) {
  const toolSet = new Set(Array.isArray(availableTools) ? availableTools.filter(x => typeof x === 'string') : [])
  const skillSet = new Set(Array.isArray(installedSkills) ? installedSkills.filter(x => typeof x === 'string') : [])
  const localSet = new Set(Array.isArray(localCapabilities) ? localCapabilities.filter(x => typeof x === 'string') : [])
  const drawaiTools = DRAWAI_INTEGRATION.tools.map(x => x.name)
  const drawaiRequired = [...DRAWAI_INTEGRATION.requiredTools]
  const drawaiMissing = drawaiRequired.filter(x => !toolSet.has(x))
  const drawaiMissingOptional = DRAWAI_INTEGRATION.optionalTools.filter(x => !toolSet.has(x))
  const llcSkillReady = skillSet.has(LLC_PV_INTEGRATION.id)
  const llcMissingLocal = LLC_PV_INTEGRATION.localCommands.map(x => x.name).filter(x => !localSet.has(x))
  return {
    observedOnly: true,
    integrations: [
      { id: DRAWAI_INTEGRATION.id, role: DRAWAI_INTEGRATION.role, status: drawaiMissing.length ? (drawaiMissing.length === drawaiRequired.length ? 'not-detected' : 'partial') : 'ready', availableTools: drawaiTools.filter(x => toolSet.has(x)), missingTools: drawaiMissing, missingOptionalTools: drawaiMissingOptional },
      { id: LLC_PV_INTEGRATION.id, role: LLC_PV_INTEGRATION.role, status: llcSkillReady ? (llcMissingLocal.length ? 'skill-ready-local-tools-unverified' : 'ready') : 'skill-not-detected', skillInstalled: llcSkillReady, missingLocalCapabilities: llcMissingLocal, optionalAeTools: LLC_PV_INTEGRATION.optionalTools.map(x => x.name).filter(x => toolSet.has(x.name)) },
    ],
    note: 'Only caller-supplied observed capability names are checked. This does not install, invoke, or independently probe companion projects.',
  }
}

export function getCompanionWorkflowRequirements(workflow) {
  const requirements = new Map()
  for (const step of workflow?.steps || []) {
    if (step.integration === 'dsh-drawai' && step.tool) requirements.set('tool:' + step.tool, { capability: 'tool:' + step.tool, integration: 'dsh-drawai', required: true })
    if (step.type === 'skill' && step.skill) requirements.set('skill:' + step.skill, { capability: 'skill:' + step.skill, integration: step.integration || step.skill, required: true })
  }
  return [...requirements.values()]
}
