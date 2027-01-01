/**
 * Unified Plugin Capability Registry for DSH Ultimate.
 * Provides machine-readable plugin metadata, compatibility contracts,
 * permission boundaries, and tool ownership without loading external code.
 *
 * Single-package layout: `dsh-svg-motion` and `dsh-atomstudy` are no longer
 * standalone plugins. Their pluginId values are kept only as builtin-module
 * identifiers; both ship inside dsh-ultimate-creative-orchestrator under
 * modules/{svg-motion,atomstudy} and are assembled by its apply.
 */

export const ECOSYSTEM_COMPATIBILITY_VERSION = '2.0.0'

export const PLUGIN_REGISTRY = Object.freeze([
  {
    pluginId: 'dsh-creative-orchestrator',
    name: 'DSH Creative Orchestrator',
    version: '3.0.0',
    compatibilityVersion: ECOSYSTEM_COMPATIBILITY_VERSION,
    role: 'core-control-plane',
    capabilities: [
      'ai-director-planning',
      'visual-narrative-composition',
      'multi-track-timeline',
      'deterministic-render-scheduling',
      'audio-visual-qa',
      'approval-gated-repair-loop',
    ],
    toolIds: [
      'creative_director_plan',
      'creative_director_plan_with_presets',
      'creative_director_production_packet',
      'creative_visual_narrative_compose',
      'creative_video_timeline_compile',
      'creative_video_render_pipeline',
      'creative_media_quality_report',
      'creative_quality_repair_plan',
      'creative_plugin_registry_list',
      'creative_plugin_capability_check',
      'creative_renderer_list',
      'creative_render_execute',
      'creative_sequence_compose',
      'creative_hybrid_3d_popout_compose',
      'creative_post_edit_plan',
      'creative_post_edit_execute',
      'creative_studio_cli',
      'creative_deepseek_web_status',
      'creative_deepseek_web_search',
      'creative_deepseek_read_url',
      'creative_asset_scout_search',
      'creative_deepseek_asset_research',
    ],
    inputSchema: { type: 'object', required: ['action'], properties: { projectId: { type: 'string' }, directorPlan: { type: 'object' } } },
    outputSchema: { type: 'object', required: ['ok'], properties: { ok: { type: 'boolean' }, status: { type: 'string' }, error: { type: 'object' } } },
    permissions: ['workspace:read', 'workspace:write-approved', 'process:ffmpeg', 'process:chromium'],
    resourceRequirements: { minNodeVersion: '18.0.0', optionalBinaries: ['ffmpeg', 'ffprobe', 'chromium'] },
    errorFormat: { code: 'string', message: 'string', retryable: 'boolean', details: 'object|null' },
  },
  {
    pluginId: 'dsh-svg-motion',
    name: 'DSH SVG Motion & Art Direction (builtin module)',
    kind: 'builtin-module',
    package: 'dsh-ultimate-creative-orchestrator',
    modulePath: 'modules/svg-motion',
    description: 'Builtin module in creative-orchestrator (modules/svg-motion); not a standalone plugin, do not install separately.',
    version: '3.0.0',
    compatibilityVersion: ECOSYSTEM_COMPATIBILITY_VERSION,
    role: 'builtin-module:motion-intelligence-engine',
    capabilities: [
      'art-direction-classification',
      'svg-html-motion-planning',
      'style-preset-catalog',
      'transition-matrix',
      'reference-distillation',
    ],
    toolIds: [
      'svg_motion_art_direction',
      'svg_motion_brief',
      'svg_motion_plan',
      'svg_motion_profile',
      'svg_motion_prompts',
      'svg_motion_score',
      'svg_motion_storyboard',
      'svg_motion_style',
    ],
    inputSchema: { type: 'object', required: ['task'], properties: { task: { type: 'string' }, mediaType: { type: 'string' }, styleId: { type: 'string' } } },
    outputSchema: { type: 'object', required: ['status'], properties: { status: { type: 'string' }, direction: { type: 'object' } } },
    permissions: ['llm:plan-only', 'readonly:presets'],
    resourceRequirements: { minNodeVersion: '18.0.0', optionalBinaries: [] },
    errorFormat: { code: 'string', message: 'string', retryable: 'boolean' },
  },
  {
    pluginId: 'dsh-audio-engine',
    name: 'DSH Audio Engine',
    version: '0.1.0',
    compatibilityVersion: ECOSYSTEM_COMPATIBILITY_VERSION,
    role: 'audio-subsystem',
    capabilities: [
      'multi-track-audio-project',
      'ffmpeg-filter-graph',
      'bus-aux-routing',
      'clip-volume-automation',
      'loudness-and-peak-safety',
    ],
    toolIds: [
      'creative_audio_project_create',
      'creative_audio_project_edit',
      'creative_audio_project_export',
      'creative_audio_analyze',
      'creative_audio_motion_plan',
      'creative_audio_loudness_normalize',
      'creative_audio_quality_measure',
    ],
    inputSchema: { type: 'object', required: ['sampleRate', 'tracks'], properties: { sampleRate: { type: 'integer' }, tracks: { type: 'array' } } },
    outputSchema: { type: 'object', required: ['ok'], properties: { ok: { type: 'boolean' }, outputPath: { type: 'string' } } },
    permissions: ['media-root:read', 'media-root:write-approved', 'process:ffmpeg'],
    resourceRequirements: { minNodeVersion: '18.0.0', optionalBinaries: ['ffmpeg', 'ffprobe'] },
    errorFormat: { code: 'string', message: 'string', retryable: 'boolean' },
  },
  {
    pluginId: 'dsh-atomstudy',
    name: 'DSH Atomstudy Reference & Asset Intelligence (builtin module)',
    kind: 'builtin-module',
    package: 'dsh-ultimate-creative-orchestrator',
    modulePath: 'modules/atomstudy',
    description: 'Builtin module in creative-orchestrator (modules/atomstudy); not a standalone plugin, do not install separately.',
    version: '3.0.0',
    compatibilityVersion: ECOSYSTEM_COMPATIBILITY_VERSION,
    role: 'builtin-module:asset-and-style-evidence',
    capabilities: [
      'reference-video-study',
      'style-card-extraction',
      'vision-probe',
      'credential-isolation',
    ],
    toolIds: [
      'atomstudy_learn_video',
      'atomstudy_probe',
      'atomstudy_review',
      'atomstudy_skill_pack',
    ],
    inputSchema: { type: 'object', properties: { mediaPath: { type: 'string' }, url: { type: 'string' } } },
    outputSchema: { type: 'object', properties: { schemaVersion: { type: 'integer' }, styleCard: { type: 'object' } } },
    permissions: ['media-root:read', 'network:allowlisted-only'],
    resourceRequirements: { minNodeVersion: '18.0.0', optionalBinaries: ['ffmpeg', 'ffprobe'] },
    errorFormat: { code: 'string', message: 'string', retryable: 'boolean' },
  },
  {
    pluginId: 'dsh-aipj-preset',
    name: 'DSH AIPJ Preset & Memory',
    version: '2.9.1',
    compatibilityVersion: ECOSYSTEM_COMPATIBILITY_VERSION,
    role: 'workflow-and-memory-preset',
    capabilities: [
      'kernel-prompt-injection',
      'workflow-memory',
      'profile-presets',
    ],
    toolIds: ['aipj', 'aipj_memory', 'aipj_profile'],
    inputSchema: { type: 'object', properties: { action: { type: 'string' } } },
    outputSchema: { type: 'object', properties: { ok: { type: 'boolean' } } },
    permissions: ['readonly:presets', 'workspace:memory'],
    resourceRequirements: { minNodeVersion: '18.0.0', optionalBinaries: [] },
    errorFormat: { code: 'string', message: 'string', retryable: 'boolean' },
  },
])

export function listRegisteredPlugins() {
  return {
    schemaVersion: 1,
    compatibilityVersion: ECOSYSTEM_COMPATIBILITY_VERSION,
    pluginCount: PLUGIN_REGISTRY.length,
    plugins: PLUGIN_REGISTRY.map(p => ({ ...p })),
  }
}

export function checkPluginCapability({ pluginId, capability, toolId } = {}) {
  const target = pluginId ? PLUGIN_REGISTRY.find(p => p.pluginId === pluginId) : null
  if (pluginId && !target) {
    return { ok: false, found: false, reason: `unknown pluginId: ${pluginId}` }
  }
  const pool = target ? [target] : PLUGIN_REGISTRY
  const matches = pool.filter(p =>
    (!capability || p.capabilities.includes(capability)) &&
    (!toolId || p.toolIds.includes(toolId))
  )
  return {
    ok: matches.length > 0,
    found: matches.length > 0,
    compatibilityVersion: ECOSYSTEM_COMPATIBILITY_VERSION,
    matches: matches.map(p => ({ pluginId: p.pluginId, version: p.version, role: p.role })),
  }
}
