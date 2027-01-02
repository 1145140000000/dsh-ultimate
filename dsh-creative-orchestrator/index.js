import { ORCHESTRATOR_DEFAULTS, normalizeOrchestratorConfig, validateOrchestratorConfig } from './lib/orchestrator-config.js'
import { homedir } from 'node:os'
import { randomUUID } from 'node:crypto'
import { unlink } from 'node:fs/promises'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createStore } from './lib/store.js'
import { createModuleConfigStore } from './lib/module-config-store.js'
import { resolveRoute, chooseFallback } from './lib/router.js'
import { buildDirectorPlan, matchDirectorShotsToAssets, buildDirectorProductionPacket } from './lib/director.js'
import { listRegisteredPlugins, checkPluginCapability } from './lib/plugin-registry.js'
import { createToolRegistrationTracker } from './lib/tool-registration.js'
import { createCompactMetaTools, createDispatchGate, renderPrecheck } from './lib/compact-gateway.js'
import { runWithExecutionContext } from './lib/execution-context.js'
import { hostProxyFetch } from './lib/host-proxy.js'
import { verifyPluginLoadIntegrity } from './lib/plugin-integrity.js'
import { GUIDED_CORE_TOOLS, resolvePipelineMode } from './lib/pipeline-mode.js'
import { buildDynamicDirectorPrompt } from './lib/rules-and-prompts.js'
import { getStudioConfig, loadStudioConfig, recordToolLog, flushToolLogsNow, resolveConfiguredRenderRoot } from './lib/studio-config-store.js'
import { DEFAULT_HUMANOID_RIG, STANDARD_RIG_JOINTS, validateCharacterRig, evaluateRigPose } from './lib/character-rig.js'
import { MOTION_RECIPE_CATALOG, AE_EFFECT_CATALOG, evaluateMotionRecipe, composeRigRecipes, evaluateAeEffectFrame, buildRigStreetWalkHtml } from './lib/ae-motion-fx.js'
import { collectMediaAssets, buildPipLayoutPreset } from './lib/asset-collector.js'
import { AUDIO_TRACK_TYPES, checkVocalCapabilities, importVocalAsset, buildMvVocalPlan, measureMvThreeWayLoudness, buildSidechainDuckingPlan, compileFfmpegDuckingFilter } from './lib/vocal-workflow.js'
import { SPRING_PRESETS, DESIGN_PALETTES, buildGraphicDesignSpec, composeAppleMotionHtml } from './lib/design-engineer.js'
import { auditHtmlSceneLayout } from './lib/pre-render-audit.js'
import { FONT_PAIRINGS, wrapWithAePostPipeline } from './lib/ae-post-fx.js'
import { listMotionLibraries, bootstrapMotionLibraries } from './lib/motion-libs.js'
import { planHybridChunks, preflightChromiumCapabilities } from './lib/phase44-anti-slop.js'
import { GLSL_SHADER_PRESETS, buildGlslShaderHtml, buildOsWindowTunnelHtml, buildSplitGridHtml, buildMangaParallaxCardHtml } from './lib/kinetic-primitives.js'
import { registerAudioAndTimelineTools } from './lib/registrars/audio-and-timeline-tools.js'
import { registerKineticTools } from './lib/registrars/kinetic-tools.js'
import { registerPostAndPipelineTools } from './lib/registrars/post-and-pipeline-tools.js'
import { registerSetupTools } from './lib/registrars/setup-tools.js'
import { registerVideoPipelineTools } from './lib/registrars/video-pipeline-tool.js'
import { registerDirectorTools } from './lib/registrars/director-tools.js'
import { registerRenderAndAuditTools } from './lib/registrars/render-and-audit-tools.js'
import { registerTaskAndWorkerTools } from './lib/registrars/task-and-worker-tools.js'
import { registerVideoTimelineTools } from './lib/registrars/video-timeline-tools.js'
import { registerAudioProjectTools } from './lib/registrars/audio-project-tools.js'
import { registerMediaAndProjectTools } from './lib/registrars/media-and-project-tools.js'
import { assertValidToolDefinitions } from './lib/core/spec-engine.js'
import { buildMicroShotPlan, COLOR_LOCKS } from './lib/micro-shot-director.js'
import { composeHybrid3dPopoutHtml } from './lib/hybrid-3d-compositor.js'
import { compileSequenceTimeline, buildSequenceTimelineHtml, renderOverlapContactSheet } from './lib/sequence-composer.js'
import { buildMatterDropHtml, buildRoughSketchHtml, buildAnimeMorphHtml } from './lib/library-templates.js'
import { buildSequentialPhysicsTrailsHtml } from './lib/sequential-renderer.js'
import { XFADE_TRANSITIONS, POST_FX_PRESETS, buildBeatCutEditPlan, executePostEdit } from './lib/post-editor.js'
import { startCreativeWebUiServer, STUDIO_RULE_TOGGLES } from './lib/webui-server.js'
import { synthesizeEdgeTts, synthesizeDialogueAudio, EDGE_TTS_VOICES } from './lib/edge-tts-synth.js'
import { composeVisualNarrativeHtml } from './lib/visual-narrative-composer.js'
import { STYLE_SHOWCASE_CATALOG, getDefaultShowcaseSegments, buildShowcaseAudioCues, composeStyleShowcaseHtml } from './lib/style-showcase-composer.js'
import { MOOD_BGM_PRESETS, listSynthesizerInstruments, writeSynthesizedBeatWav } from './lib/procedural-beat-synth.js'
import { createTimeline } from './lib/motion-coroutine.js'
import { buildThreeJsCinemaSceneScript } from './lib/threejs-renderer.js'
import { validateReviewRecord } from './lib/review.js'
import { runPlanner } from './lib/llm-planner.js'
import { evaluateVisualEvidence, buildMediaQualityReport, buildQualityRepairPlan } from './lib/quality.js'
import { validateTimeline } from './lib/timeline.js'
import { renderVideoTimeline, renderVideoTimelinePreview } from './lib/video-timeline-renderer.js'
import { createVideoTimeline, addVideoTrack, addVideoClip, splitVideoClip, trimVideoClip, rippleInsertVideoGap, moveVideoClip, rippleDeleteVideoClip, setVideoTrackState, setVideoClipDisabled, addVideoMarker, removeVideoMarker, setVideoClipKeyframes, setVideoClipColorGrade, setVideoClipSpeedCurve, undoVideoTimeline, redoVideoTimeline, validateVideoTimeline, getVideoTimelineHistory, compileVideoTimeline, buildVideoTimelineFromDirectorPlan } from './lib/video-edit-project.js'
import { buildVideoRenderGraph } from './lib/render-graph.js'
import { normalizeColorGrade, compileColorGradeFilter, suggestColorMatch } from './lib/color-grade.js'
import { parseSubtitles, validateSubtitles, exportSubtitles, buildSubtitleBurnInPlan } from './lib/subtitle-workbench.js'
import { createPromptVersion, comparePromptRuns, buildKeyframePrompt, buildImageToVideoPrompt, auditVideoPromptContinuity } from './lib/prompt-lab.js'
import { listVisualStyleCards, resolveVisualStyleCard } from './lib/visual-style-cards.js'
import { listCraftGuides, buildVideoProductionSpec, planIncrementalVideoRevision, buildVerifyReport } from './lib/code-video-craft.js'
import { validateWorkflowManifest } from './lib/workflow-market.js'
import { inspectMedia } from './lib/media-inspector.js'
import { analyzeAudio } from './lib/audio-analyzer.js'
import { measureAudioQuality, inspectAudioSafety } from './lib/audio-quality.js'
import { normalizeSetup, setupStatus, SETUP_PROFILES } from './lib/setup.js'
import { diagnoseEnvironment } from './lib/diagnostics.js'
import { MOTION_STYLE_PROFILES, resolveMotionStyle } from './lib/motion-style-profile.js'
import { buildBeatGrid, annotateAudioSections, buildThreeBandMotionCurves } from './lib/audio-analysis.js'
import { synchronizeTwoTracks as sync2 } from './lib/two-track-sync.js'
import { bundleHtmlProjectSync } from './lib/scene-bundler.js'
import { PYTHON_ANIM_PRESETS, buildPythonAnimScript, createPythonAnimRendererAdapter } from './lib/python-anim-renderer.js'
import { probeAllWebChannels, buildWebChannelPipelinePlan, askWebChannel } from './lib/multi-ai-webchannel.js'
import { createLoopRoundPlan } from './lib/multi-ai-loop.js'
import { validateBlenderSceneSpec, buildBlenderCameraArcAuditPlan } from './lib/blender-scene-qa.js'
import { MOTION_CANVAS_PRESETS, buildMotionCanvasProject, createMotionCanvasRendererAdapter } from './lib/motion-canvas-adapter.js'
import { BLENDER_HERO_PRESETS, buildBlenderPythonScript, createBlenderRendererAdapter } from './lib/blender-renderer.js'
import { AE_EDIT_TRANSITIONS, buildAeEditTimelineScript, buildAeExtendScript, buildAeRenderCommand } from './lib/ae-extendscript.js'
import { createAeBackendManager } from './lib/ae-backend-manager.js'
import { createRemoteJobPacket, signRemotePacket } from './lib/remote-worker-protocol.js'
import { createEffectCraftRendererAdapter as ecAdapter } from './lib/effectcraft-job-manager.js'
import { createPanelExecutionAdapter as panelAdapter } from './lib/panel-execution-adapter.js'
import { LINUX_OPEN_SOURCE_AE_ALTERNATIVES, buildNatronPyScript, buildOtioTimelineJson, runNatronHeadless, runOtioConvert, runRealEsrganUpscale, runRifeFrameInterpolation } from './lib/linux-enhance-bridge.js'
import { buildWebglPostShaderBundle } from './lib/webgl-post-shader.js'
import { buildJianyingDraftExport, applyJianyingDraftEditCommands } from './lib/jianying-bridge.js'
import { buildScultaPipeScript, runScultaPipe } from './lib/sculta-bridge.js'
import { PRORES_PROFILES, encodeProResMaster, runColmapCameraTrack, runRvmVideoMatting } from './lib/pro-video-pipeline.js'
import { runStudioDoctor } from './lib/studio-doctor.js'
import { buildMultiEngineMixPlan } from './lib/multi-engine-director.js'
import { separateStemsWithDemucs, extractLyricsWithWhisperX } from './lib/vocal-auto-align.js'
import { fetchPublicAssetToMediaRoot } from './lib/asset-fetcher.js'
import { registerCreationToolchainTools } from './lib/creation-toolchain-tool.js'
import { planAssetAcquisition, acquireAsset, deriveAssetLayers, searchFreeStock, buildGeminiImageRequest, parseGeminiImageResponse } from './lib/asset-generation-pipeline.js'
import { guardedFetchAdapter } from './lib/egress-guard.js'
import { apply as applyAtomstudyModule } from './modules/atomstudy/index.js'
import { apply as applySvgMotionModule } from './modules/svg-motion/index.js'
const DEFAULT_ASSET_FETCH = guardedFetchAdapter({ purpose: 'creative-asset-acquire', timeoutMs: 30000, maxBodyBytes: 25 * 1024 * 1024 })
import { createMediaSourceRegistry, validateAudioSourcePlugin, extractAudioWithYtDlp } from './lib/media-sources.js'
import { buildColabEntryManifest } from './lib/colab-entry.js'
import { resolveImageGenerationCapability, auditHookVariants, unpackReferenceBeats, buildPublishSpecPack } from './lib/content-growth-tools.js'
import { RECONSTRUCT_MODES, buildCodeReconstructedSceneHtml } from './lib/image-code-reconstructor.js'
import { CUTOUT_MODES, extractTransparentCutout } from './lib/image-cutout.js'
import { listMasterComponentTemplates, listSceneComponentTemplates, buildComponentSceneHtml } from './lib/remotion-style-components.js'
import { resolveMotionRecipe } from './lib/motion-recipes.js'
import { listVideoPresets, resolveVideoStylePreset, resolveAnimationPreset, compileVideoWorkflow, compileCustomVideoWorkflow, VIDEO_WORKFLOW_PRESETS, VIDEO_TOOLBOX_CATALOG } from './lib/video-presets.js'
import { listCompanionIntegrations, checkCompanionCapabilities } from './lib/external-integrations.js'
import { listExternalRuntimes, listExternalServices, probeExternalRuntimes, validateExternalServiceEndpoint } from './lib/external-runtime.js'
import { createExternalProviderClient } from './lib/external-providers.js'
import { createDeepSeekWebClient } from './lib/deepseek-web.js'
import { createMediaToolkit } from './lib/media-toolkit.js'
import { listIntegrationContracts, validateIntegrationHandoff } from './lib/integration-contracts.js'
import { createGithubUpdater, DEFAULT_REPO as DEFAULT_UPDATE_REPO, performHotReload } from './lib/github-updater.js'
import { createUpdateRoute } from './lib/update-route.js'
import { createUpstreamRegistry } from './lib/upstream-registry.js'
import { createDefaultUpstreamAdapters } from './lib/upstream-adapters.js'
import { createUpstreamUpdateExecutor, createFileSystemUpstreamStorage } from './lib/upstream-update-executor.js'
import { createArchiveInstaller } from './lib/upstream-installer.js'
import { createUpstreamScheduler } from './lib/upstream-scheduler.js' // r187 GPT scheduler, ae130 mount (mechanical)
import { buildAudioMotionPlan, sampleAudioMotionPlan } from './lib/audio-motion-director.js'
import { createAudioTransport, commandAudioTransport, getAudioTransportPosition } from './lib/audio-transport.js'
import { createAudioWaveformService } from './lib/audio-waveform.js'
import { createAudioProject, createAudioTrack, addAudioTrack, removeAudioTrack, addAudioClip, updateAudioClip, splitAudioClip, removeAudioClip, appendAudioSequence, setAudioTrackState, setAudioTrackEffects, setAudioTrackAutomation, setAudioMasterEffects, addAudioBus, updateAudioBus, removeAudioBus, setAudioTrackRouting, moveAudioClip, trimAudioClip, validateAudioProject, getAudioProjectDuration } from './lib/audio-edit-project.js'
import { renderAudioProject, renderAudioTrack, renderAudioPreviewRange } from './lib/audio-project-renderer.js'
import { exportAudioProjectDocument, importAudioProjectDocument } from './lib/audio-project-document.js'
import { recordAudioProjectEdit, undoAudioProjectEdit, redoAudioProjectEdit, getAudioEditHistoryState } from './lib/audio-edit-history.js'
import { createRenderManifest, summarizeRenderProgress } from './lib/render-manifest.js'
import { createRenderExecutor } from './lib/render-executor.js'
import { validateRendererAdapter } from './lib/renderer-contract.js'
import { createRenderScheduler } from './lib/render-scheduler.js'
import { createToolDispatcher } from './lib/tool-dispatcher.js'
import { createWorker as createDurableWorker } from './lib/worker.js'
import { createSvgRendererAdapter } from './lib/svg-renderer.js'
import { createChromiumWebGLRendererAdapter } from './lib/chromium-webgl-renderer.js'
import { createThreeJsRendererAdapter } from './lib/threejs-renderer.js'
import { finalizeVideo } from './lib/ffmpeg-finalizer.js'
import { renderVideoPipeline } from './lib/video-pipeline.js'
import { summarizeProductionBoard, summarizeProductionTask } from './lib/production-board.js'
import { createCreativeProject, updateCreativeProject, registerProjectAsset, listProjectAssets, createRenderJob, transitionRenderJob, listRenderJobs, replayTaskEvents, restoreCreativeProjectVersion, linkTaskToProject, auditProjectAssets, setProjectDependencies, getProjectActivity, branchProjectAssetVersion, evaluateRenderJobQuality, approveRenderJobRelease, analyzeProjectDependencies } from './lib/project-registry.js'
import { resolve as resolvePath, relative as relativePath, isAbsolute as isAbsolutePath } from 'node:path'
import { createDynamicConfig, createPluginLifecycle, unwrapConfigValue } from './lib/dynamic-config.js'
import { validateOutputAgainstSchema } from './lib/output-schema.js'
const execFileAsync = promisify(execFile)
const CLI_ALLOWED_COMMANDS = new Set(['doctor', 'capabilities', 'plan', 'compose', 'audit', 'render', 'quick-mv', 'edit'])
const output = { schema:{type:'object',additionalProperties:true}, render:(_a,v)=>[{type:'text',text:JSON.stringify(v)}] }
const SUPPORTED_SCHEMA_KEYS = new Set(['type','oneOf','properties','required','additionalProperties','items','enum','const','description','title','default','examples'])
const RANGE_SCHEMA_KEYS = new Set(['minimum','maximum','exclusiveMinimum','exclusiveMaximum','minItems','maxItems','minLength','maxLength','pattern','format','multipleOf'])
function normalizeToolSchema(schema) {
  if (!schema || typeof schema !== 'object' || Array.isArray(schema)) return schema
  const result = {}
  const constraints = {}
  for (const [key, value] of Object.entries(schema)) {
    if (RANGE_SCHEMA_KEYS.has(key)) constraints[key] = value
    else if (key === 'properties' && value && typeof value === 'object') {
      result.properties = Object.fromEntries(Object.entries(value).map(([name, child]) => {
        const normalized = normalizeToolSchema(child)
        if (normalized.constraints && Object.keys(normalized.constraints).length) constraints[name] = normalized.constraints
        return [name, normalized.schema]
      }))
    } else if (key === 'items' && value && typeof value === 'object') {
      const normalized = normalizeToolSchema(value)
      result.items = normalized.schema
      if (normalized.constraints && Object.keys(normalized.constraints).length) constraints.items = normalized.constraints
    } else if (key === 'oneOf' && Array.isArray(value)) {
      result.oneOf = value.map((child, index) => {
        const normalized = normalizeToolSchema(child)
        if (normalized.constraints && Object.keys(normalized.constraints).length) constraints[`oneOf[${index}]`] = normalized.constraints
        return normalized.schema
      })
    } else if (key === 'additionalProperties' && value && typeof value === 'object') {
      result.additionalProperties = true
    } else if (SUPPORTED_SCHEMA_KEYS.has(key)) result[key] = value
  }
  if (Object.keys(constraints).length) {
    const notes = Object.entries(constraints).map(([key, value]) => value && typeof value === 'object' ? `${key}: ${Object.entries(value).map(([k,v]) => `${k}=${JSON.stringify(v)}`).join(', ')}` : `${key}=${JSON.stringify(value)}`).join('; ')
    result.description = [result.description, `参数边界（执行时同样校验/夹取）：${notes}`].filter(Boolean).join('；')
  }
  return { schema: result, constraints }
}
function applyToolConstraints(args, schema, constraints = null) {
  const value = args && typeof args === 'object' ? structuredClone(args) : args
  const applyNode = (target, node, nodeConstraints) => {
    if (target === null || target === undefined || !node || typeof node !== 'object') return
    if (node.type === 'object' && target && typeof target === 'object' && node.properties) {
      for (const [key, child] of Object.entries(node.properties)) {
        if (!(key in target)) continue
        target[key] = applyNode(target[key], child, nodeConstraints?.[key])
      }
    } else if (node.type === 'array' && Array.isArray(target)) {
      if (Number.isFinite(nodeConstraints?.maxItems)) target.splice(nodeConstraints.maxItems)
      if (Number.isFinite(nodeConstraints?.minItems) && target.length < nodeConstraints.minItems) throw new TypeError(`array requires at least ${nodeConstraints.minItems} items`)
      if (node.items) for (let index = 0; index < target.length; index++) target[index] = applyNode(target[index], node.items, nodeConstraints?.items)
    }
    if (typeof target === 'number' && Number.isFinite(target)) {
      const c = nodeConstraints || {}
      let next = target
      if (Number.isFinite(c.minimum)) next = Math.max(next, c.minimum)
      if (Number.isFinite(c.maximum)) next = Math.min(next, c.maximum)
      if (Number.isFinite(c.exclusiveMinimum) && next <= c.exclusiveMinimum) next = node.type === 'integer' ? Math.floor(c.exclusiveMinimum) + 1 : c.exclusiveMinimum + Math.max(Number.EPSILON, Math.abs(c.exclusiveMinimum) * Number.EPSILON)
      if (Number.isFinite(c.exclusiveMaximum) && next >= c.exclusiveMaximum) next = node.type === 'integer' ? Math.ceil(c.exclusiveMaximum) - 1 : c.exclusiveMaximum - Math.max(Number.EPSILON, Math.abs(c.exclusiveMaximum) * Number.EPSILON)
      if (Number.isFinite(c.multipleOf) && c.multipleOf > 0) next = Math.round(next / c.multipleOf) * c.multipleOf
      target = next
    }
    return target
  }
  if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(schema.properties || {})) {
      if (!(key in value)) continue
      const next = applyNode(value[key], child, constraints?.[key])
      if (next !== undefined) value[key] = next
    }
  }
  return value
}
const tool = (name,description,properties,required,execute) => {
  const normalized = normalizeToolSchema({type:'object',properties,required,additionalProperties:false})
  return {name,description,parameters:normalized.schema,output,execute:async args=>execute(applyToolConstraints(args, normalized.schema, normalized.constraints))}
}
const str={type:'string'}, obj={type:'object',additionalProperties:true}, arr={type:'array',items:{type:'object',additionalProperties:true}}, strArr={type:'array',items:{type:'string'}}
async function editStoredVideoTimeline(store, args, reason, edit) {
  const project = await store.readRecord('projects', args.projectId)
  if (!project) return { ok: false, error: 'project not found' }
  if (project.revision !== args.expectedProjectRevision) throw new Error(`project revision conflict: expected ${args.expectedProjectRevision}, current ${project.revision}`)
  if (project.timeline?.schemaVersion !== 1) throw new Error('video timeline is not initialized; call creative_video_timeline_init first')
  const timeline = edit(project.timeline)
  const validation = validateVideoTimeline(timeline)
  if (!validation.ok) throw new Error(`video timeline validation failed: ${validation.errors.join('; ')}`)
  const updated = await updateCreativeProject(store, { id: args.projectId, expectedRevision: args.expectedProjectRevision, patch: { timeline }, reason: `video-timeline:${reason}` })
  return { ok: true, projectId: updated.id, projectRevision: updated.revision, timelineRevision: updated.timeline.revision, contentHash: updated.contentHash, validation }
}
export function createTools(store, config={}, ctx={}, ready=Promise.resolve(), rendererRegistry=new Map(), dataRoot=join(homedir(),'.dsh','creative-orchestrator'), dispatcher=null, workers=new Map(), renderScheduler=null, schedulerReady=async()=>{}, externalProviders=null, getWebUiStatus=(()=>({ok:false,enabled:false,url:null,port:null})), getToolRegistrationReport=(()=>null), applyConfigUpdate=null, updater=null, integrityGate=null) {
  if (!integrityGate?.ok) {
    const gate = verifyPluginLoadIntegrity({ pluginRoot: dirname(fileURLToPath(import.meta.url)) })
    if (!gate.ok) return []
  }
  const activeConfig = config
  const mediaToolkit = createMediaToolkit()
  const mediaOptions = () => ({ allowedRoots: activeConfig.mediaRoots || [], ffmpegPath: activeConfig.ffmpegPath || 'ffmpeg', ffprobePath: activeConfig.ffprobePath || 'ffprobe' })
  const makeTool = (name, description, properties, required, execute, outputSchema = null) => tool(name, description, properties, required, async args => {
    await ready
    const res = await execute(args)
    if (outputSchema) { const v = validateOutputAgainstSchema(outputSchema, res); if (!v.ok) throw new TypeError(`Tool ${name} outputSchema violation: ${v.errors.join('; ')}`) }
    if (Array.isArray(res) || res === null || typeof res !== 'object') {
      throw new TypeError(`Tool ${name} returned ${Array.isArray(res) ? 'Array' : res === null ? 'null' : typeof res}; host tool contract requires an Object`)
    }
    return res
  })
  const __domainDeps = { MOTION_STYLE_PROFILES, VIDEO_TOOLBOX_CATALOG, activeConfig, addAudioBus, addAudioClip, addAudioTrack, addVideoClip, addVideoMarker, addVideoTrack, analyzeAudio, analyzeProjectDependencies, appendAudioSequence, arr, auditProjectAssets, auditVideoPromptContinuity, branchProjectAssetVersion, buildAudioMotionPlan, buildBeatGrid, buildDirectorProductionPacket, buildImageToVideoPrompt, buildKeyframePrompt, buildMediaQualityReport, buildSidechainDuckingPlan, buildSubtitleBurnInPlan, buildThreeBandMotionCurves, buildVerifyReport, buildVideoProductionSpec, buildVideoRenderGraph, commandAudioTransport, compileColorGradeFilter, compileFfmpegDuckingFilter, compileVideoTimeline, createAudioProject, createAudioTransport, createAudioWaveformService, createCreativeProject, createVideoTimeline, dataRoot, editStoredVideoTimeline, exportAudioProjectDocument, exportSubtitles, extractLyricsWithWhisperX, finalizeVideo, getAudioEditHistoryState, getAudioProjectDuration, getAudioTransportPosition, getProjectActivity, getVideoTimelineHistory, importAudioProjectDocument, inspectAudioSafety, inspectMedia, linkTaskToProject, listCraftGuides, listProjectAssets, listVideoPresets, makeTool, measureAudioQuality, mediaOptions, mediaToolkit, moveAudioClip, moveVideoClip, normalizeColorGrade, obj, parseSubtitles, planIncrementalVideoRevision, recordAudioProjectEdit, redoAudioProjectEdit, redoVideoTimeline, registerProjectAsset, removeAudioBus, removeAudioClip, removeAudioTrack, renderAudioPreviewRange, renderAudioProject, renderAudioTrack, renderVideoTimeline, renderVideoTimelinePreview, replayTaskEvents, resolveVideoStylePreset, restoreCreativeProjectVersion, rippleDeleteVideoClip, rippleInsertVideoGap, sampleAudioMotionPlan, separateStemsWithDemucs, setAudioMasterEffects, setAudioTrackAutomation, setAudioTrackEffects, setAudioTrackRouting, setAudioTrackState, setProjectDependencies, setVideoClipColorGrade, setVideoClipDisabled, setVideoClipKeyframes, setVideoClipSpeedCurve, setVideoTrackState, splitAudioClip, splitVideoClip, store, str, strArr, suggestColorMatch, summarizeProductionBoard, summarizeProductionTask, trimAudioClip, trimVideoClip, undoAudioProjectEdit, undoVideoTimeline, updateAudioBus, updateAudioClip, updateCreativeProject, validateAudioProject, validateSubtitles, validateVideoTimeline, workers }
  return assertValidToolDefinitions('index:createTools', [
    ...registerSetupTools({ makeTool, str, obj, ctx, store, activeConfig, dispatcher, applyConfigUpdate, setupStatus, diagnoseEnvironment, SETUP_PROFILES, normalizeSetup, getToolRegistrationReport, getWebUiStatus }),
    makeTool('creative_update_status','查看当前插件版本、GitHub 更新源、上次检查/更新/热重载记录与本地备份列表。',{},[],()=>updater?updater.status():{ok:false,error:'updater unavailable'}),
    makeTool('creative_update_check','检查 GitHub Releases/Tags 是否有新版本，并返回最新版本的更新说明（release notes）与下载来源。',{allowPrerelease:{type:'boolean'},timeoutMs:{type:'integer',minimum:1000,maximum:120000}},[] ,a=>updater?updater.check({allowPrerelease:a.allowPrerelease===true,includeNotes:true,timeoutMs:a.timeoutMs}):{ok:false,error:'updater unavailable'}),
    makeTool('creative_update_apply','从 GitHub 下载并热更新插件：校验 SHA-256、备份当前版本、替换文件后请求 DSH HMR 热重载；失败自动回滚。',{dryRun:{type:'boolean'},force:{type:'boolean'},allowPrerelease:{type:'boolean'},expectedSha256:str,timeoutMs:{type:'integer',minimum:1000,maximum:300000}},[] ,a=>updater?updater.apply({dryRun:a.dryRun===true,force:a.force===true,allowPrerelease:a.allowPrerelease===true,expectedSha256:a.expectedSha256||undefined,timeoutMs:a.timeoutMs}):{ok:false,error:'updater unavailable'}),
    makeTool('creative_update_rollback','回滚到本地备份的上一版本并请求 DSH HMR 热重载；不传 backupDir 时使用最近一次备份。',{backupDir:str},[] ,a=>updater?updater.rollback({backupDir:a.backupDir||undefined}):{ok:false,error:'updater unavailable'}),
    ...registerTaskAndWorkerTools(__domainDeps),
    makeTool('creative_tool_adapter_status','查看当前显式注册的跨插件工具/技能适配器；未注册的外部插件不会被假定可用。',{},[],async()=>({providers:dispatcher?.listProviders?.()||[],health:await dispatcher?.checkProviders?.()||[],dispatchEnabled:Boolean(dispatcher)})),
    makeTool('creative_tool_dispatch_inspect','检查一个持久化任务的每个步骤是否有已注册适配器、能力是否匹配，以及重试交付语义。',{id:str},['id'],async a=>{const task=await store.getTask(a.id);if(!task)return {ok:false,error:'task not found'};return {ok:true,taskId:task.id,steps:task.steps.map(step=>({id:step.id,status:step.status,...(dispatcher?.inspectStep?.(step)||{available:false,reason:'dispatcher unavailable'})}))}}),
    makeTool('creative_route_resolve','按角色解析已配置模型路由；不会读取凭据，也不会声称模型可用。',{role:str,config:obj,capabilities:obj},['role','config'],a=>resolveRoute(a.role,a.config,a.capabilities||{})),
    makeTool('creative_route_choose','按顺序选择第一个已配置且通过宿主能力声明核验的路由。',{primary:obj,fallbacks:{type:'array',items:obj},capabilities:obj},['primary'],a=>chooseFallback(a.primary,a.fallbacks||[],a.capabilities||{})),
    makeTool('creative_webui_status','查看 Creative Studio Web UI 的监听端口、本地访问地址与设置页入口状态。',{},[],()=>getWebUiStatus()),
    makeTool('creative_plugin_registry_list','列出 DSH Ultimate 2.0 生态全部已注册插件、版本、能力、工具列表与权限边界。',{},[],()=>listRegisteredPlugins()),
    makeTool('creative_plugin_capability_check','校验指定插件或能力在当前生态兼容版本中是否可用。',{pluginId:str,capability:str,toolId:str},[],a=>checkPluginCapability(a)),
    makeTool('creative_visual_narrative_compose','将导演分镜计划直接编译为包含 12 种视觉语法、AE 级缓动、2.5D 视差与字幕安全区的确定性 HTML/SVG 场景工程。',{directorPlan:obj,stylePreset:str,palette:arr,shotContent:obj,subtitleCues:arr,width:{type:'number'},height:{type:'number'}},['directorPlan'],a=>composeVisualNarrativeHtml(a.directorPlan,a)),
    makeTool('creative_style_showcase_compose','编译纯代码多风格卡点视频工程（14 种风格），输出确定性 HTML 与同步音轨 cue 表。',{segments:arr,width:{type:'integer',minimum:320,maximum:3840},height:{type:'integer',minimum:240,maximum:2160},fps:{type:'number',minimum:1,maximum:120},bpm:{type:'number',minimum:40,maximum:240},accentColor:str,title:str},[],a=>{const segs=Array.isArray(a.segments)&&a.segments.length?a.segments:getDefaultShowcaseSegments();const audio=buildShowcaseAudioCues(segs,a.bpm||120);const html=composeStyleShowcaseHtml({segments:segs,width:a.width||1280,height:a.height||720,fps:a.fps||30,accentColor:a.accentColor||'#d97757',title:a.title||'DSH Pure-Code Beat-Synced Showcase'});return {ok:true,catalog:STYLE_SHOWCASE_CATALOG,segmentCount:segs.length,totalDurationSec:audio.totalDurationSec,audioCues:audio.cues,html}}),
    makeTool('creative_beat_audio_synth','纯程序化多乐器 WAV 编曲合成器（支持 piano/bass808/supersaw/guzheng/guitar/strings/brass/marimba/bell/pluck/chiptune 共 11 种乐器，以及 hype-edm/comedy-bounce/chill-lofi/dramatic-cyber/vocaloid-hyperpop/guzheng-cyber/suspense-piano 7 种情绪预设，含侧链压缩与立体声扩展）。',{outputPath:str,durationSec:{type:'number',minimum:0.5,maximum:300},bpm:{type:'number',minimum:40,maximum:240},mood:str,instrument:str,stereo:{type:'boolean'},cues:arr,seed:{type:'integer'}},['outputPath'],a=>a.outputPath==='__list_instruments__'?{ok:true,instruments:listSynthesizerInstruments(),moods:Object.keys(MOOD_BGM_PRESETS)}:writeSynthesizedBeatWav(a.outputPath,{durationSec:a.durationSec||12,bpm:a.bpm||null,mood:a.mood||'hype-edm',instrument:a.instrument||null,stereo:Boolean(a.stereo),cues:a.cues||[],seed:a.seed||2026})),
    ...registerDirectorTools({ makeTool, str, obj, arr, ctx, activeConfig, buildDirectorPlan, resolveVideoStylePreset, resolveAnimationPreset, matchDirectorShotsToAssets, buildDirectorProductionPacket, runPlanner, buildVideoTimelineFromDirectorPlan, buildGraphicDesignSpec, buildMicroShotPlan, COLOR_LOCKS, compileSequenceTimeline, buildSequenceTimelineHtml, renderOverlapContactSheet, thinkingDir: join(dataRoot, 'thinking') }),
    ...registerMediaAndProjectTools(__domainDeps),
    ...registerAudioAndTimelineTools({ makeTool, arr, str, obj, validateTimeline, buildBeatGrid, annotateAudioSections, synchronizeTwoTracks: sync2 }),
    ...registerVideoTimelineTools(__domainDeps),
    makeTool('creative_quality_repair_plan','将技术 QA 问题转换为可审批的修复任务草案；不执行工具、不修改媒体，也不会把覆盖缺口标成已修复。',{report:obj},['report'],a=>buildQualityRepairPlan(a.report)),
    makeTool('creative_quality_repair_tasks_create','把 QA 修复建议转为持久化、逐步审批的 DSH 任务；每一步只创建工具意图，不会自动执行或绕过审批。',{report:obj,taskId:str,title:str},['report'],async a=>{const plan=buildQualityRepairPlan(a.report);const steps=plan.tasks.map(item=>({id:item.id,title:item.action,action:JSON.stringify({kind:'dsh-tool-intent',tool:item.tool,issueCode:item.issueCode,evidenceValue:item.evidenceValue}),sideEffect:'none',riskLevel:'low',approvalPolicy:'always',requiredCapabilities:[`tool:${item.tool}`]}));if(!steps.length)return {ok:false,error:'no-actionable-repair-issues',plan};const task=await store.createTask({id:a.taskId,title:a.title||`QA repair: ${a.report.verdict||'review'}`,goal:'按 QA 证据逐项审查并修复；每一步执行前必须单独审批，完成后重新渲染和复测。',steps});return {ok:true,task,plan,execution:{queued:true,started:false,approvalRequired:true,automaticExecution:false}}}),
    makeTool('creative_visual_qa','基于真实渲染器/检测器提供的量化证据进行规则 QA；不替代人工审美判断。',{evidence:obj},['evidence'],a=>evaluateVisualEvidence(a.evidence)),
    makeTool('creative_review_validate','校验三轮审查记录的时间覆盖、镜头覆盖、输出版本、问题闭环、证据摘要与用户验收绑定；只验证记录一致性，不声称实际看过影片。',{record:obj},['record'],a=>validateReviewRecord(a.record)),
    ...registerAudioProjectTools(__domainDeps),
    makeTool('creative_image_convert','将 PNG/JPEG/WebP/GIF 图片转换为 PNG/JPG/WebP；质量参数仅对有损格式生效。',{inputPath:str,outputPath:str,format:{type:'string',enum:['png','jpg','webp']},quality:{type:'integer',minimum:1,maximum:100},overwrite:{type:'boolean'},timeoutMs:{type:'integer',minimum:1000,maximum:120000}},['inputPath','outputPath','format'],a=>mediaToolkit.convertImage(a.inputPath,a.outputPath,{...mediaOptions(),format:a.format,quality:a.quality,overwrite:a.overwrite===true,timeoutMs:a.timeoutMs||120000})),
    makeTool('creative_prompt_version','创建并持久化内容哈希固定的提示词版本。',{name:str,body:str,modelTarget:str,variables:{type:'array',items:str},rubric:{type:'array',items:str}},['body'],async a=>{const p=createPromptVersion(a); await store.writeRecord('prompts',p.id,p); return p}),
    makeTool('creative_prompt_list','列出已保存的提示词版本。',{},[],async()=>{const prompts=await store.listRecords('prompts');return {ok:true,count:prompts.length,prompts}}),
    makeTool('creative_knowledge_search','按关键词检索本地知识条目；返回原始条目与来源元数据。',{query:str},['query'],async a=>{const q=String(a.query||'').toLowerCase().trim(); const rows=await store.listRecords('knowledge'); const items=rows.filter(x=>JSON.stringify(x).toLowerCase().includes(q)).slice(0,30); return {ok:true,count:items.length,items}}),
    makeTool('creative_asset_list','列出已登记素材元数据。',{},[],async()=>{const assets=await store.listRecords('assets');return {ok:true,count:assets.length,assets}}),
    ...registerRenderAndAuditTools({ makeTool, str, obj, arr, strArr, store, activeConfig, dataRoot, rendererRegistry, renderScheduler, schedulerReady, createRenderJob, evaluateRenderJobQuality, approveRenderJobRelease, transitionRenderJob, listRenderJobs, createRenderManifest, summarizeRenderProgress, createRenderExecutor, resolveConfiguredRenderRoot, resolvePath, relativePath, isAbsolutePath, auditHtmlSceneLayout, buildMediaQualityReport, planHybridChunks, preflightChromiumCapabilities }),
    makeTool('creative_prompt_compare','比较同测试集下两次提示词实验的评分。',{a:obj,b:obj},['a','b'],a=>comparePromptRuns(a.a,a.b)),
    makeTool('creative_knowledge_save','保存结构化知识条目（证据、来源、适用范围和置信度由调用者提供）。',{id:str,record:obj},['id','record'],a=>store.writeRecord('knowledge',a.id,a.record)),
    makeTool('creative_asset_register','保存素材元数据；只登记，不复制或上传文件。',{id:str,record:obj},['id','record'],a=>store.writeRecord('assets',a.id,a.record)),
    makeTool('creative_motion_style_profiles','查看可选动效风格档案；包含克制高级、KIRO 高能、拼贴、Chrome 3D 与 VJ。',{},[],()=>({profiles:Object.values(MOTION_STYLE_PROFILES)})),
    makeTool('creative_motion_style_resolve','解析并校验动效风格档案，可覆盖强度、配色、运动与音频响应参数。',{id:str,intensity:{type:'number'},palette:{type:'array',items:str},motion:obj,typography:obj,audio:obj,render:obj,transitions:{type:'array',items:str}},['id'],a=>resolveMotionStyle(a)),
    makeTool('creative_motion_recipe_resolve','解析可复用的转场、粒子或镜头运动配方；参数有界且程序化种子可复现。',{name:str,overrides:obj,seed:str},['name'],a=>resolveMotionRecipe(a.name,a.overrides||{},a.seed||'dsh')),
    ...registerVideoPipelineTools({ makeTool, str, obj, rendererRegistry, transitionRenderJob, store, activeConfig, resolvePath, randomUUID, renderAudioProject, renderVideoPipeline, dataRoot, resolveConfiguredRenderRoot, schedulerReady, renderScheduler, unlink }),
    makeTool('creative_ecosystem_contracts','列出跨插件素材、分镜、渲染任务和 QA 报告的数据契约版本；契约声明不代表外部插件已安装。',{},[],()=>({contracts:listIntegrationContracts(),compatibilityPolicy:'explicit-versioned-handoff; unknown fields are reported; no implicit path or credential sharing'})),
    makeTool('creative_ecosystem_handoff_validate','按指定版本的数据契约校验跨插件交接 payload；只校验结构与关键字段，不执行外部工具。',{contractId:str,payload:obj},['contractId','payload'],a=>validateIntegrationHandoff(a.contractId,a.payload)),
    makeTool('creative_companion_integrations_catalog','列出可选的 DrawAI 与 llc-pv-skill 联动能力、外部工具、安装方式和边界；不会安装或调用外部项目。',{},[],()=>({integrations:listCompanionIntegrations(),note:'能力目录不代表已安装；使用 creative_companion_integrations_check 核验当前会话实际可见能力。'})),
    makeTool('creative_companion_integrations_check','根据调用方实际观察到的工具名、技能名和本地能力清单检查联动就绪情况；不会自行猜测安装状态。',{availableTools:strArr,installedSkills:strArr,localCapabilities:strArr},[],a=>checkCompanionCapabilities(a)),
    makeTool('creative_external_runtime_catalog','列出可选本机运行时及其用途、依赖阶段和命令；核心插件不捆绑这些程序。',{},[],()=>({runtimes:listExternalRuntimes(),policy:'optional-local-dependencies; no automatic installation'})),
    makeTool('creative_external_runtime_probe','探测本机可选运行时是否真实可执行；仅运行版本/帮助命令，不安装软件、不联网、不读取凭据。',{timeoutMs:{type:'integer',minimum:250,maximum:10000}},[],a=>probeExternalRuntimes({overrides:activeConfig.externalRuntimePaths||{},timeoutMs:a.timeoutMs||2500})),
    makeTool('creative_external_service_catalog','列出可选外部服务与连接能力，包括 ComfyUI、Ollama、兼容模型 API、语音、AE、Resolve、Audacity、GitHub 等。',{},[],()=>({services:listExternalServices(),note:'catalog only; entries are not connected until an adapter verifies them'})),
    makeTool('creative_external_service_endpoint_validate','验证外部服务 endpoint 的 URL 格式；不发起网络请求、不接受 URL 内嵌凭据。',{serviceId:str,endpoint:str},['serviceId'],a=>validateExternalServiceEndpoint(a.serviceId,a.endpoint)),
makeTool('creative_deepseek_web_status','检查 DeepSeek 联网状态；若插件未单独启用独立 Search API，自动支持通过当前 DeepSeek Harness 原生联网工具协同搜索。',{},[],async()=>({enabled:activeConfig.deepseekWebEnabled===true,hostHarnessFallback:true,mode:activeConfig.deepseekWebEnabled===true?'plugin-api':'host-harness-delegated',envKeyDetected:Boolean(process.env.DEEPSEEK_API_KEY&&process.env.DEEPSEEK_API_KEY.trim()),secretRefConfigured:typeof activeConfig.deepseekSecretRef==='string'&&Boolean(activeConfig.deepseekSecretRef.trim()),credentialAvailable:Boolean(externalProviders?.deepseekCredentialReady?.()),hostSecretProviderRegistered:Boolean(externalProviders?.deepseekSecretProviderReady?.()),model:'deepseek-flash (or host Harness native web_search)',endpoints:['https://api.deepseek.com/v1/tools/search','https://api.deepseek.com/v1/tools/fetch','https://api.deepseek.com/v1/chat/completions']})),
    makeTool('creative_deepseek_web_search','搜索实时网页或素材；若插件未单独启用独立 Search API，自动返回 host-delegated 检索指令交由 DeepSeek Harness 自带联网工具执行。',{query:str,count:{type:'integer',minimum:1,maximum:10},needContent:{type:'boolean'},originalQuestion:str},['query'],async a=>{if(activeConfig.deepseekWebEnabled!==true||!externalProviders?.deepseekCredentialReady?.()){return {ok:false,blocked:true,executed:false,delegated:true,requiresHostTool:true,mode:'host-delegated',useHostTool:'web_search',queries:[a.query],needContent:Boolean(a.needContent),reason:'No standalone search key configured; requires host web_search to actually succeed',warning:'本次未实际执行联网搜索（插件未配置独立 Search Key），请勿将本返回值当作已验证搜索结果。',note:'请先由宿主 Harness 执行 web_search 获取真实结果，再把验证过的 URL 传给 creative_asset_fetch_to_media。'}}return externalProviders.deepseekSearch({...a,secretRef:activeConfig.deepseekSecretRef})}),
    makeTool('creative_deepseek_read_url','读取公开网页正文；若插件未单独启用独立 Fetch API，自动委托给 DeepSeek Harness 自带网页读取工具。',{url:str},['url'],async a=>{if(activeConfig.deepseekWebEnabled!==true||!externalProviders?.deepseekCredentialReady?.()){return {ok:false,blocked:true,executed:false,delegated:true,requiresHostTool:true,mode:'host-delegated',useHostTool:'web_fetch',url:a.url,reason:'No standalone fetch key configured; requires host web_fetch to actually succeed',warning:'本次未实际读取网页（插件未配置独立 Fetch Key），请勿将本返回值当作已验证正文。',note:'请先由宿主 Harness 执行 web_fetch 获取真实正文。'}}return externalProviders.deepseekFetch({...a,secretRef:activeConfig.deepseekSecretRef})}),
    makeTool('creative_asset_scout_search','按主题生成多组素材搜索词；若插件未单独启用独立 Search API，自动返回多组优化好的 queries 供 DeepSeek Harness 原生联网搜索执行。',{subject:str,assetType:{type:'string',enum:['anime','github','software','product','general']},sourceUrl:str,count:{type:'integer',minimum:1,maximum:5}},['subject'],async a=>{if(activeConfig.deepseekWebEnabled!==true||!externalProviders?.deepseekCredentialReady?.()){const s=String(a.subject||'').trim();const q=a.assetType==='anime'?[s+' official key visual transparent png',s+' character artwork wallpaper']:[s+' high resolution transparent png cutout',s+' official photo wallpaper'];return {ok:false,blocked:true,executed:false,delegated:true,requiresHostTool:true,mode:'host-delegated',useHostTool:'web_search',subject:s,assetType:a.assetType||'general',queries:q,reason:'No standalone search key configured; requires host web_search to actually succeed',warning:'本次未实际执行素材搜索（插件未配置独立 Search Key），请勿将本返回值当作已验证素材结果。',note:'请先由宿主 Harness 执行 web_search 获取真实直链，再调用 creative_asset_fetch_to_media。'}}return externalProviders.deepseekScout({...a,secretRef:activeConfig.deepseekSecretRef})}),
    makeTool('creative_deepseek_asset_research','素材侦察优先调用：若插件已配独立 Key 则直连 DeepSeek Web Tools；否则自动转为 host-delegated 模式给出精准检索词，由 DeepSeek Harness 原生联网工具直接搜图并配合 creative_asset_fetch_to_media 落盘。',{query:str,assetType:{type:'string',enum:['anime','github','software','product','general']},thinking:{type:'boolean'},maxTokens:{type:'integer',minimum:512,maximum:6000}},['query'],async a=>{if(activeConfig.deepseekWebEnabled!==true||!externalProviders?.deepseekCredentialReady?.()){return {ok:false,blocked:true,executed:false,delegated:true,requiresHostTool:true,mode:'host-delegated',useHostTool:'web_search',assetType:a.assetType||'general',queries:[a.query,`${a.query} transparent png cutout`,`${a.query} official visual`],reason:'No standalone search key configured; requires host web_search to actually succeed',warning:'本次未实际执行素材研究检索（插件未配置独立 Search Key），请勿将本返回值当作已验证结果。',note:'请先由宿主 Harness 执行 web_search 获取真实结果，再调用 creative_asset_fetch_to_media。'}}return externalProviders.deepseekResearch({...a,secretRef:activeConfig.deepseekSecretRef})}),
    makeTool('creative_ollama_models','真实连接本机或显式授权的 Ollama 服务，读取已安装模型列表；默认只允许 localhost。',{endpoint:str,allowRemote:{type:'boolean'}},[],a=>externalProviders.ollamaModels({endpoint:a.endpoint||'http://127.0.0.1:11434',allowRemote:a.allowRemote===true})),
    makeTool('creative_ollama_chat','调用 Ollama 非流式聊天 API；默认只允许 localhost，不保存对话或凭据。',{endpoint:str,allowRemote:{type:'boolean'},model:str,messages:{type:'array',items:{type:'object',properties:{role:{type:'string',enum:['system','user','assistant']},content:str},required:['role','content'],additionalProperties:false},maxItems:100}},['model','messages'],a=>externalProviders.ollamaChat({endpoint:a.endpoint||'http://127.0.0.1:11434',allowRemote:a.allowRemote===true,model:a.model,messages:a.messages})),
    makeTool('creative_comfyui_submit','向 ComfyUI 提交用户提供的 API workflow 并返回 promptId；会触发外部生成任务，默认只允许 localhost。',{endpoint:str,allowRemote:{type:'boolean'},workflow:obj,clientId:str},['workflow'],a=>externalProviders.comfySubmit({endpoint:a.endpoint||'http://127.0.0.1:8188',allowRemote:a.allowRemote===true,workflow:a.workflow,clientId:a.clientId})),
    makeTool('creative_comfyui_history','查询 ComfyUI 已提交任务的状态和输出元数据；默认只允许 localhost。',{endpoint:str,allowRemote:{type:'boolean'},promptId:str},['promptId'],a=>externalProviders.comfyHistory({endpoint:a.endpoint||'http://127.0.0.1:8188',allowRemote:a.allowRemote===true,promptId:a.promptId})),
    makeTool('creative_comfyui_queue','读取 ComfyUI 当前运行和等待队列；返回任务 ID 与序号，不读取生成文件。',{endpoint:str,allowRemote:{type:'boolean'}},[],a=>externalProviders.comfyQueue({endpoint:a.endpoint||'http://127.0.0.1:8188',allowRemote:a.allowRemote===true})),
    makeTool('creative_comfyui_node_catalog','读取 ComfyUI 实际安装的节点类型、显示名称和分类；以服务实时返回为准，不假设自定义节点已安装。',{endpoint:str,allowRemote:{type:'boolean'}},[],a=>externalProviders.comfyNodeCatalog({endpoint:a.endpoint||'http://127.0.0.1:8188',allowRemote:a.allowRemote===true})),
    makeTool('creative_comfyui_interrupt','向 ComfyUI 请求中断当前执行任务；这是有副作用的远程操作，仅在用户明确要求停止生成时调用。',{endpoint:str,allowRemote:{type:'boolean'}},[],a=>externalProviders.comfyInterrupt({endpoint:a.endpoint||'http://127.0.0.1:8188',allowRemote:a.allowRemote===true})),
    makeTool('creative_visual_style_cards_list','列出 13 张可复用视频视觉风格卡（01–13）与情绪-动效参数预设。',{},[],()=>({ok:true,count:13,cards:listVisualStyleCards()})),
    makeTool('creative_visual_style_card_resolve','解析指定视觉风格卡（支持编号 01–13 或风格 ID）及情绪动效参数，用于先定造型/色彩/材质/构图/光影。',{idOrCode:str,emotion:str,emotionOverrides:obj},['idOrCode'],a=>resolveVisualStyleCard(a.idOrCode,{emotion:a.emotion,emotionOverrides:a.emotionOverrides})),
    makeTool('creative_animation_preset_resolve','解析动画预设为确定性运动配方；参数有界，可通过 seed 复现。',{id:str,overrides:obj,seed:str},['id'],a=>resolveAnimationPreset(a.id,a.overrides||{},a.seed||'dsh')),
    makeTool('creative_workflow_catalog','列出内置视频工作流和已保存的自定义工作流。',{},[],async()=>({builtin:VIDEO_WORKFLOW_PRESETS,saved:await store.listRecords('workflows')})),
    makeTool('creative_workflow_compile','将工作流模板与风格/动画预设编译为待执行任务草案；只生成计划，不自动调用工具或越过人工审批门禁。',{id:str,style:str,animation:str,seed:str,styleOverrides:obj,animationOverrides:obj,stepInputs:obj},['id'],async a=>{const builtin=compileVideoWorkflow(a.id,a);if(builtin.ok)return builtin;const custom=await store.readRecord('workflows',a.id);return custom?compileCustomVideoWorkflow(custom,a):builtin}),
    makeTool('creative_workflow_task_create','将内置或已保存工作流编译为可恢复的持久化任务；外部 DrawAI 工具和 llc-pv-skill 通过显式 Worker 适配器执行，创建任务不会自动执行或假定能力已安装。',{id:str,taskId:str,title:str,goal:str,style:str,animation:str,seed:str,styleOverrides:obj,animationOverrides:obj,stepInputs:obj},['id'],async a=>{let compiled=compileVideoWorkflow(a.id,a);if(!compiled.ok){const custom=await store.readRecord('workflows',a.id);if(custom)compiled=compileCustomVideoWorkflow(custom,a)}if(!compiled.ok)return compiled;const steps=compiled.steps.map(item=>{const isManual=item.type==='manual'||item.type==='quality-gate';const isSkill=item.type==='skill';const writes=['diagram_apply','diagram_export','motion_project','motion_preview','motion_render','motion_assets','motion_audio','motion_sync','motion_export','creative_render_execute','creative_video_render_pipeline','creative_video_finalize','creative_asset_register','creative_prompt_version','creative_knowledge_save','creative_audio_project_export','creative_video_contact_sheet','creative_video_frame_extract','creative_audio_loudness_normalize','creative_video_transcode','creative_video_proxy_set','creative_video_trim','creative_video_rotate','creative_video_crop','creative_video_gif_create','creative_image_convert','creative_audio_fade','creative_quality_repair_tasks_create','creative_media_audio_extract','creative_video_subtitle_extract','creative_subtitle_burnin_render','creative_video_timeline_render','creative_video_timeline_preview'].includes(item.tool);const network=['motion_assets','motion_sfx'].includes(item.tool);const caps=[];if(item.tool)caps.push(`tool:${item.tool}`);if(item.integration&&item.integration!=='native')caps.push(`integration:${item.integration}`);if((isSkill||item.type==='prompt')&&(item.skill||item.integration==='llc-pv-skill'))caps.push(`skill:${item.skill||'llc-pv-skill'}`);const actionKind=isSkill?'skill-invocation':item.type==='prompt'?'prompt-instruction':'dsh-tool-intent';const skillName=item.skill||(item.type==='prompt'&&item.integration==='llc-pv-skill'?'llc-pv-skill':null);return {id:item.id,title:item.description||item.id,dependsOn:item.dependsOn||[],action:JSON.stringify({kind:actionKind,tool:item.tool||null,skill:skillName,prompt:item.type==='prompt'?item.id:null,integration:item.integration||'native',description:item.description||'',inputBindings:item.inputBindings||{},manual:isManual}),sideEffect:isManual?'none':network?'network':writes?'filesystem':'none',riskLevel:isManual?'low':network?'medium':writes?'medium':'low',approvalPolicy:isManual||item.requiresApproval||writes?'always':'on-risk',requiredCapabilities:caps}});const task=await store.createTask({id:a.taskId,title:a.title||compiled.title,goal:a.goal||`按工作流 ${compiled.workflowId} 完成视频制作；风格 ${compiled.resolved.style.presetId}；动画 ${compiled.resolved.animation.name}。`,steps});const externalSteps=steps.filter(x=>JSON.parse(x.action).integration!=='native'||JSON.parse(x.action).kind==='skill-invocation');return {ok:true,task,workflow:{id:compiled.workflowId,version:compiled.version,style:compiled.resolved.style.presetId,animation:compiled.resolved.animation.name,requirements:compiled.requirements||[]},execution:{queued:true,started:false,requiresWorkerAdapter:true,requiresExternalToolAdapter:externalSteps.length>0,externalStepIds:externalSteps.map(x=>x.id),approvalGates:steps.filter(x=>x.approvalPolicy==='always').map(x=>x.id),capabilityAvailability:'not-probed; call creative_companion_integrations_check with observed tool/skill names'}}}),
    makeTool('creative_workflow_save','校验并保存自定义工作流 manifest；保存不代表可信执行，工具调用仍需显式授权。',{manifest:obj},['manifest'],async a=>{const checked=validateWorkflowManifest(a.manifest);if(!checked.ok)return checked;const saved={...checked.manifest,source:'user-authored',savedAt:new Date().toISOString()};await store.writeRecord('workflows',saved.id,saved);return {ok:true,saved}}),
    makeTool('creative_workflow_market','兼容旧工作流目录入口；列出工作流或校验一个本地 manifest，不执行不可信工作流。',{manifest:obj},[],a=>a.manifest?validateWorkflowManifest(a.manifest):{workflows:VIDEO_WORKFLOW_PRESETS,note:'请使用 creative_workflow_catalog / creative_workflow_compile 获取完整视频工作流。'}),
    makeTool('creative_rig_validate','校验 SVG 角色骨骼 Rig 的关节父子层级、循环依赖、pivot 合法性与角度约束。',{rig:obj},[],a=>validateCharacterRig(a.rig||DEFAULT_HUMANOID_RIG)),
    makeTool('creative_rig_pose_evaluate','按局部坐标系与父子矩阵传播计算角色姿态（含关节限位夹取与可选 Recipe 组合）。',{rig:obj,overrides:obj,recipes:arr,timeSec:{type:'number'},seed:{type:'number'}},[],a=>{const rig=a.rig||DEFAULT_HUMANOID_RIG;const recipeOverrides=Array.isArray(a.recipes)&&a.recipes.length?composeRigRecipes(a.recipes,a.timeSec||0,a.seed||1):{};return evaluateRigPose(rig,{...recipeOverrides,...(a.overrides||{})})}),
    makeTool('creative_ae_fx_catalog','列出全部 9 个角色/动效 Recipe、7 个 AE 特效级切片/转场预设、Linux 开源平替矩阵（RIFE/Real-ESRGAN/Natron/OTIO）及 WebGL2 GLSL 后期着色器包。',{},[],()=>({standardJoints:STANDARD_RIG_JOINTS,motionRecipes:MOTION_RECIPE_CATALOG,aeEffects:AE_EFFECT_CATALOG,linuxOpenSourceAlternatives:LINUX_OPEN_SOURCE_AE_ALTERNATIVES,webglPostShaders:buildWebglPostShaderBundle()})),
    makeTool('creative_ae_slice_compose','生成带骨骼行走、AE 辉光/描边描绘与动画切片的确定性 HTML/SVG 连续帧渲染工程（暴露 window.renderFrame(t)）。',{width:{type:'number'},height:{type:'number'},fps:{type:'number'},durationSec:{type:'number'},title:str,subtitle:str,seed:{type:'number'}},[],a=>({ok:true,rendererId:'chromium-webgl',html:buildRigStreetWalkHtml(a)})),
    makeTool('creative_design_engineer_spec','平面设计工程师（Graphic Design Engineer）模块：与导演（剧情/节奏）分工，输出 Apple/Microsoft 级配色张力、弹簧物理参数（SPRING_PRESETS）、Anti-AI-Camera 2.5D 运镜规则与独立前景突显图层（Pop-Out + 背景景深虚化）规格。',{topic:str,style:str,springPreset:str,durationSec:{type:'number'},bpm:{type:'number'},calloutCount:{type:'number'}},[],a=>({ok:true,availableStyles:Object.keys(DESIGN_PALETTES),availableSprings:Object.keys(SPRING_PRESETS),spec:buildGraphicDesignSpec(a)})),
    makeTool('creative_ae_apple_compose','生成 Apple Keynote / Microsoft Fluent 级多平面景深（2.5D 运镜 + 背景虚化退缩 + 独立前景弹簧突显圆环/进度卡片）确定性 HTML/SVG 渲染工程（暴露 window.renderFrame(t)）。',{width:{type:'number'},height:{type:'number'},fps:{type:'number'},durationSec:{type:'number'},title:str,subtitle:str,style:str,springPreset:str},[],a=>({ok:true,rendererId:'chromium-webgl',html:composeAppleMotionHtml(a)})),
    makeTool('creative_studio_scene_compose','【超级入口 1/5】统一纯代码场景与 AE 动画合成器：通过 mode 切换 narrative（视觉叙事）、showcase（14种风格展演）、rig-slice（骨骼行走切片）或 apple-multiplane（Apple/Microsoft 多平面景深+三频段+AE后期）。',{mode:str,topic:str,title:str,subtitle:str,style:str,springPreset:str,fontPairing:str,width:{type:'number'},height:{type:'number'},fps:{type:'number'},durationSec:{type:'number'},bpm:{type:'number'},enablePostFx:{type:'boolean'}},[],a=>{if(a.action==='component_list')return {ok:true,masterTemplates:listMasterComponentTemplates(),templates:listSceneComponentTemplates()};if(a.action==='threejs_cinema')return {ok:true,rendererId:'threejs-webgl',script:buildThreeJsCinemaSceneScript(a)};if(a.action==='scene_inspect'){const tl=createTimeline().stagger(0.14,[{id:'bg',durationSec:0.6},{id:'mid',durationSec:0.7},{id:'hero',durationSec:0.8},{id:'fg',durationSec:0.5}]);return {ok:true,...tl.evaluate(Number(a.t)||0)}};if(a.action==='component_build'||a.componentTemplate){const tplId=a.componentTemplate||a.templateId||'Hypercut2DStage';const html=buildComponentSceneHtml({templateId:tplId,variant:a.variant||a.componentVariant||null,props:a.componentProps||{title:a.title,subtitle:a.subtitle},width:a.width||1280,height:a.height||720,durationSec:a.durationSec||4});return {ok:true,templateId:tplId,variant:a.variant||a.componentVariant||null,bytes:Buffer.byteLength(html,'utf8'),html}};const m=String(a.mode||'apple-multiplane');if(m==='narrative')return {ok:true,mode:m,rendererId:'chromium-webgl',html:composeVisualNarrativeHtml(a)};if(m==='showcase')return {ok:true,mode:m,rendererId:'chromium-webgl',html:composeStyleShowcaseHtml(a)};if(m==='rig-slice')return {ok:true,mode:m,rendererId:'chromium-webgl',html:buildRigStreetWalkHtml(a)};const raw=composeAppleMotionHtml(a);return {ok:true,mode:'apple-multiplane',rendererId:'chromium-webgl',fontPairings:Object.keys(FONT_PAIRINGS),html:a.enablePostFx===false?raw:wrapWithAePostPipeline(raw,{fontPairing:a.fontPairing||'apple-editorial'})}}),
    makeTool('creative_studio_audio_mix','【超级入口 2/5】统一音频分析与人声混音台：通过 action 执行 analyze-3band / auto-duck / vocal-capabilities / vocal-plan / tts（Edge-TTS 单句配音）/ tts-dialogue（多角色对话配音）。',{action:str,durationSec:{type:'number'},fps:{type:'number'},bpm:{type:'number'},beats:arr,onsets:arr,lyricCues:arr,vocalIntervals:arr,duckDb:{type:'number'},mode:str,vocalAsset:obj,configuredProviders:obj,text:str,outputPath:str,speaker:str,voice:str,rate:str,lines:arr},['action'],async a=>{const act=String(a.action||'analyze-3band');if(act==='analyze-3band')return buildThreeBandMotionCurves(a);if(act==='auto-duck'){const p=buildSidechainDuckingPlan(a);return {...p,ffmpegFilter:compileFfmpegDuckingFilter(p)}}if(act==='vocal-capabilities')return {...checkVocalCapabilities({externalProviders,configuredProviders:a.configuredProviders||{}}),edgeTtsVoices:EDGE_TTS_VOICES};if(act==='vocal-plan')return buildMvVocalPlan({mode:a.mode||'none',vocalAsset:a.vocalAsset||null,lyricCues:a.lyricCues||[],capabilities:checkVocalCapabilities({externalProviders,configuredProviders:a.configuredProviders||{}})});if(act==='tts')return synthesizeEdgeTts({text:a.text,outputPath:a.outputPath,speaker:a.speaker||'narrator',voice:a.voice||null,rate:a.rate||'+0%'});if(act==='tts-dialogue')return synthesizeDialogueAudio({lines:a.lines||[],outputPath:a.outputPath,ffmpegBin:activeConfig.ffmpegPath||'ffmpeg'});return {ok:false,error:`unsupported action: ${act}`}}),
    makeTool('creative_studio_media_hub','【超级入口 3/5】统一素材收集与画中画工作台：通过 action 执行 collect（安全扫描 mediaRoots 并匹配分镜）或 pip-layout（生成 PiP 叠轨布局）。',{action:str,mediaRoots:arr,plan:obj,preset:str,canvasWidth:{type:'number'},canvasHeight:{type:'number'},scale:{type:'number'},enterAtSec:{type:'number'},durationSec:{type:'number'}},['action'],a=>a.action==='pip-layout'?buildPipLayoutPreset(a):collectMediaAssets({mediaRoots:a.mediaRoots||activeConfig.mediaRoots||[],plan:a.plan||null,ffprobePath:activeConfig.ffprobePath||'ffprobe',probeMedia:true})),
    makeTool('creative_motion_libs_status','列出全部 7 个动画/3D/物理/手绘库（Three.js r147 本体与后期链、Anime.js、Lottie-web、Matter.js、Rough.js、GSAP）的本地安装状态、SHA-256 与官方来源 URL。',{},[],()=>listMotionLibraries()),
    makeTool('creative_motion_libs_bootstrap','在具备外网的宿主机上自动拉取并校验钉死版本的官方动画库（Three.js r147、Anime.js、Lottie、Matter、Rough、GSAP）写入 assets/libs/；需显式传 confirmDownload=true。',{ids:arr,confirmDownload:{type:'boolean'}},[],a=>a.confirmDownload===true?bootstrapMotionLibraries({ids:Array.isArray(a.ids)&&a.ids.length?a.ids:undefined}):{ok:false,requiresConfirmation:true,hint:'请传 confirmDownload: true 以从官方 jsdelivr CDN 下载并计算 SHA-256，或在服务器终端运行 node scripts/bootstrap-motion-libs.mjs'}),
    ...registerKineticTools({ makeTool, str, arr, activeConfig, GLSL_SHADER_PRESETS, buildGlslShaderHtml, buildOsWindowTunnelHtml, buildSplitGridHtml, buildMangaParallaxCardHtml }),
    makeTool('creative_hybrid_3d_popout_compose','【Three.js 3D 背景 + HTML/SVG 前景 Pop-Out 混合合成器】底层渲染 3D 空间（自动使用已安装的 Three.js r147，未安装时降级为内置 3D 线框粒子），前景弹出弹簧物理玻璃卡片与圆环时背景自动景深虚化退缩。',{title:str,subtitle:str,popoutLabel:str,style:str,springPreset:str,fontPairing:str,width:{type:'number'},height:{type:'number'},fps:{type:'number'},durationSec:{type:'number'}},[],a=>({ok:true,rendererId:'chromium-webgl',html:composeHybrid3dPopoutHtml(a)})),
    makeTool('creative_library_template_compose','【Manim/Cavalry 高阶库模板】一键生成 Matter.js 重力弹跳文字（matter-drop）、Rough.js 手绘工程圈注（rough-sketch）或 Anime.js 几何万花筒（anime-morph）动画工程。',{template:str,title:str,subtitle:str,words:arr,callouts:arr,palette:str,width:{type:'number'},height:{type:'number'},durationSec:{type:'number'}},[],a=>{const tpl=String(a.template||'matter-drop');if(tpl==='rough-sketch')return {ok:true,template:tpl,rendererId:'chromium-webgl',html:buildRoughSketchHtml(a)};if(tpl==='anime-morph')return {ok:true,template:tpl,rendererId:'chromium-webgl',html:buildAnimeMorphHtml(a)};return {ok:true,template:'matter-drop',rendererId:'chromium-webgl',html:buildMatterDropHtml(a)}}),
    makeTool('creative_sequential_physics_compose','【DSH 3.0 顺序步进物理与拖尾】生成支持 window.stepFrame(dt, frameIndex, audioControls) 跨帧状态累积的粒子拖尾/物理动量动画工程（同时兼容 renderFrame 兜底）。',{title:str,subtitle:str,palette:str,seed:{type:'number'},width:{type:'number'},height:{type:'number'},fps:{type:'number'},durationSec:{type:'number'}},[],a=>({ok:true,mode:'sequential-step',rendererId:'chromium-webgl',html:buildSequentialPhysicsTrailsHtml(a)})),
    makeTool('creative_local_asset_server_info','返回 DSH 3.0 本地静态资源服务（127.0.0.1）与 npm 依赖挂载说明，支持 Chromium 直接加载现代 Three.js ESM、@fontsource 字体与高清视频/贴图，无需 8MB Base64 内联。',{},[],()=>({ok:true,version:'3.0.0',npmInstallHint:'Run `npm install` inside dsh-creative-orchestrator/ on your networked server to install three@^0.170.0, gsap, animejs, matter-js, roughjs, lottie-web, and @fontsource fonts.',localAssetServerModule:'./lib/local-asset-server.js',supportsEsmImportMap:true})),
    makeTool('creative_post_edit_plan','【节拍卡点剪辑与 AE 后期编排】根据多段素材生成按 BPM 卡点裁剪、变速曲线（ae-whip / slow-mo-drop）、FFmpeg xfade 转场（circleopen/slideleft/radial/pixelize 等）与 RGB 色散/胶片颗粒后期滤镜图。',{clips:arr,bpm:{type:'number'},beatsPerCut:{type:'number'},transition:str,transitionSec:{type:'number'},speedRamp:str,postFx:str,width:{type:'number'},height:{type:'number'},fps:{type:'number'}},['clips'],a=>({availableTransitions:XFADE_TRANSITIONS,availablePostFx:Object.keys(POST_FX_PRESETS),...buildBeatCutEditPlan(a)})),
    makeTool('creative_post_edit_execute','【节拍卡点剪辑执行器】在授权目录（allowedRoots）内真实执行 creative_post_edit_plan 生成的 FFmpeg filter_complex 剪辑、转场、变速与后期调色链路，并输出 ffprobe 实测成片。',{plan:obj,outputPath:str,audioPath:str,allowedRoots:arr,overwrite:{type:'boolean'}},['plan','outputPath'],a=>executePostEdit({plan:a.plan,outputPath:a.outputPath,audioPath:a.audioPath||null,allowedRoots:a.allowedRoots||activeConfig.mediaRoots||[],ffmpegPath:activeConfig.ffmpegPath||'ffmpeg',ffprobePath:activeConfig.ffprobePath||'ffprobe',overwrite:a.overwrite!==false})),
    makeTool('creative_studio_cli','【CLI 直通执行器】直接调用独立高速 dsh-studio CLI（capabilities / plan / compose / audit / render / quick-mv / edit），自动注入当前 dataRoot 使任务状态实时同步到 Web UI，即使宿主无 Bash 工具也能使用 CLI。',{command:str,args:arr,timeoutMs:{type:'number'}},['command'],async a=>{const cmd=String(a.command||'').trim();if(!CLI_ALLOWED_COMMANDS.has(cmd))return {ok:false,error:`unsupported cli command: ${cmd}`,allowed:[...CLI_ALLOWED_COMMANDS]};const cliBin=new URL('./bin/dsh-studio.mjs',import.meta.url).pathname;const rawArgs=Array.isArray(a.args)?a.args:[];if(rawArgs.some(x=>x!==null&&typeof x==='object'))return {ok:false,error:'args must be an array of flat string tokens (e.g. ["--topic","MV","--duration","6"]), not objects'};const extra=rawArgs.map(x=>String(x));const argv=[cliBin,cmd,'--dataRoot',String(resolveConfiguredRenderRoot(dataRoot)),...extra];const {stdout}=await execFileAsync(process.execPath,argv,{timeout:Math.max(3000,Math.min(1800000,Number(a.timeoutMs)||300000)),maxBuffer:4*1024*1024});try{return JSON.parse(stdout)}catch{return {ok:true,stdout}}}),
    makeTool('creative_pip_layout_build','生成画中画（PiP）布局与入场/退场关键帧（可直接传入视频时间线叠轨）。',{preset:str,canvasWidth:{type:'number'},canvasHeight:{type:'number'},scale:{type:'number'},margin:{type:'number'},enterAtSec:{type:'number'},durationSec:{type:'number'}},[],a=>buildPipLayoutPreset(a)),
    makeTool('creative_asset_collect','从已授权的 mediaRoots 安全扫描媒体素材（ffprobe 元数据 + SHA-256），按分镜计划自动匹配候选素材并列出缺口。',{mediaRoots:arr,plan:obj,extensions:arr,maxFiles:{type:'number'},probeMedia:{type:'boolean'}},[],a=>collectMediaAssets({mediaRoots:a.mediaRoots||activeConfig.mediaRoots||[],plan:a.plan||null,extensions:a.extensions||null,maxFiles:a.maxFiles||200,ffprobePath:activeConfig.ffprobePath||'ffprobe',probeMedia:a.probeMedia!==false})),
    makeTool('creative_mv_vocal_capabilities','分别检测 TTS、语音克隆、歌声合成与人声分离四项能力的真实可用状态；绝不用普通 TTS 冒充歌声合成。',{configuredProviders:obj},[],a=>checkVocalCapabilities({externalProviders,configuredProviders:a.configuredProviders||{}})),
    makeTool('creative_mv_vocal_import','导入真实人声文件（WAV/FLAC 等）与 SRT/ASS/VTT 歌词 cue（分离存储并支持轨道/片段偏移对齐）。',{vocalPath:str,lyricsPath:str,lyricsText:str,lyricsFormat:str,allowedRoots:arr,projectDurationSec:{type:'number'},trackOffsetSec:{type:'number'},clipOffsetSec:{type:'number'}},['vocalPath'],a=>importVocalAsset({vocalPath:a.vocalPath,lyricsPath:a.lyricsPath,lyricsText:a.lyricsText,lyricsFormat:a.lyricsFormat||'vtt',allowedRoots:a.allowedRoots||activeConfig.mediaRoots||[],projectDurationSec:a.projectDurationSec,trackOffsetSec:a.trackOffsetSec||0,clipOffsetSec:a.clipOffsetSec||0,ffprobePath:activeConfig.ffprobePath||'ffprobe'})),
    makeTool('creative_mv_vocal_plan','声明 MV 人声方案（imported / synthesized / none），无真实人声时显式标注「无人声器乐版」。',{mode:str,vocalAsset:obj,lyricCues:arr,configuredProviders:obj},['mode'],a=>buildMvVocalPlan({mode:a.mode,vocalAsset:a.vocalAsset||null,lyricCues:a.lyricCues||[],capabilities:checkVocalCapabilities({externalProviders,configuredProviders:a.configuredProviders||{}})})),
    makeTool('creative_web_channel_status','【多 AI 网页通道探测】通过 /json/list 校验 GPT(9225) / Gemini(9224) / 豆包(9223) 的 CDP 在线状态与目标域名匹配，避免 9222 等端口误判。',{},[],()=>probeAllWebChannels()),
    makeTool('creative_web_channel_plan','【多 AI 网页通道混用计划】生成 GPT↔Gemini 互评轮次计划、退出码约定与登录/生图额度守卫规则。',{engines:arr,maxRounds:{type:'number'},roundDir:str,timeoutSec:{type:'number'},fallbackEngine:str},[],a=>buildWebChannelPipelinePlan(a)),
    makeTool('creative_web_channel_ask','【多 AI 网页通道提问】通过 CDP 向已登录的 GPT/Gemini/豆包网页会话提问（自动清空残留、检测 Gemini 登录门禁、统一退出码 0/2/3/4/5）。',{engine:str,prompt:str,timeoutSec:{type:'number'}},['engine','prompt'],a=>askWebChannel(a)),
    makeTool('creative_multi_ai_loop','【多 AI 交叉评审循环计划器】生成实现(write)→只读评审(read-only)循环状态机、路径白名单校验、quota 停机与断点续跑计划（默认 dryRun=true）。',{implementer:obj,reviewer:obj,cwd:str,roundDir:str,allowedRoots:arr,startRound:{type:'number'},maxRounds:{type:'number'},dryRun:{type:'boolean'},stopOnQuota:{type:'boolean'},testCommand:str,brief:str,evidenceFiles:arr},[],a=>createLoopRoundPlan({...a,dryRun:a.dryRun!==false})),
    makeTool('creative_blender_scene_qa','【Blender 3D 场景 QA 与机位弧度审片】校验 Z-up 米制接地/漂浮/穿模与 UNVERIFIED 告警，并生成不覆盖源 .blend 的 5 视角极值审片计划。',{objects:arr,groundZ:{type:'number'},ungrounded:{type:'boolean'},arcStartDeg:{type:'number'},arcEndDeg:{type:'number'},views:{type:'number'},hasHeroFace:{type:'boolean'}},[],a=>({ok:true,validation:validateBlenderSceneSpec(a.objects||[],{groundZ:a.groundZ??0,ungrounded:Boolean(a.ungrounded)}),arcPlan:buildBlenderCameraArcAuditPlan({arcStartDeg:a.arcStartDeg??-20,arcEndDeg:a.arcEndDeg??70,views:a.views??5,hasHeroFace:a.hasHeroFace!==false})})),
    makeTool('creative_studio_doctor','【开源环境一键体检】检测本机 FFmpeg、Chromium、Python、Blender、Demucs、WhisperX、yt-dlp、插件版本/兄弟模块导入性、当前 pipelineMode 工具面与 mediaRoots 可写状态。',{},[],()=>runStudioDoctor({mediaRoots:activeConfig.mediaRoots||[],overrides:activeConfig.externalRuntimePaths||{},chromiumPath:activeConfig.chromiumPath||null,pipelineMode:activeConfig.pipelineMode||'guided',searchKeyConfigured:Boolean(activeConfig.deepseekWebEnabled===true&&externalProviders?.deepseekCredentialReady?.()),colabConfigured:Boolean(activeConfig.colabEndpoint||process.env.DSH_COLAB_ENDPOINT)})),
    makeTool('creative_multi_engine_mix','【跨技术栈混剪编排器】按节拍把 Python / Three.js / Sequence-Composer / Blender 异构镜头混编成统一分段计划，本机缺项自动降级，并直接编译好 xfade + ae-whip + cyber-rgb 后期剪辑图。',{topic:str,durationSec:{type:'number'},bpm:{type:'number'},fps:{type:'number'},width:{type:'number'},height:{type:'number'},engines:arr,transition:str,speedRamp:str,postFx:str,accentColor:str},[],async a=>{const doc=await runStudioDoctor({mediaRoots:activeConfig.mediaRoots||[],overrides:activeConfig.externalRuntimePaths||{},chromiumPath:activeConfig.chromiumPath||null});return buildMultiEngineMixPlan({...a,readyEngines:doc.readyEngines})}),
    makeTool('creative_python_anim_compose','【Python 动画引擎生成器】生成可在 python-anim 渲染器直接出片的 Python 3D 线框/粒子脚本（零第三方依赖 PPM 兜底）或 Manim 数学/科普 Scene 脚本。',{preset:str,title:str,subtitle:str,width:{type:'number'},height:{type:'number'},fps:{type:'number'},durationSec:{type:'number'},bpm:{type:'number'},accentColor:str},[],a=>({rendererId:'python-anim',availablePresets:PYTHON_ANIM_PRESETS,...buildPythonAnimScript(a)})),
    makeTool('creative_motion_canvas_compose','【Motion Canvas 工程生成器】生成标准 Motion Canvas TypeScript 协程场景工程（package.json + src/project.ts + src/scenes/main.tsx），适配本地装有 @motion-canvas/core 的环境。',{preset:str,title:str,subtitle:str,width:{type:'number'},height:{type:'number'},fps:{type:'number'},durationSec:{type:'number'},accentColor:str},[],a=>({rendererId:'motion-canvas',availablePresets:MOTION_CANVAS_PRESETS,...buildMotionCanvasProject(a)})),
    makeTool('creative_blender_scene_compose','【Blender 3D 光追场景生成器】生成可直接交给 blender-cycles 渲染器后台运行（blender -b -P）的 bpy 3D 脚本，支持 5 大 3D 预设（含 cutout-stage-3d 抠图主体 3D 置入与 kinetic-3d-title）、OPTIX/CUDA GPU 自动加速、Blender 合成器 Fog Glow 光晕与透明 RGBA 通道导出。',{preset:str,title:str,subtitle:str,cutoutImagePath:str,engine:str,gpuDevice:str,enableCompositor:{type:'boolean'},transparentBg:{type:'boolean'},samples:{type:'integer'},fastCpu:{type:'boolean'},width:{type:'number'},height:{type:'number'},fps:{type:'number'},durationSec:{type:'number'},accentColor:str,vdbVolumes:arr,bakePhysicsCache:{type:'boolean'},explosionFx:{type:'boolean'},volumetricFog:{type:'boolean'},pbrMaterials:arr,renderTier:str,fStop:{type:'number'},strictPhysics:{type:'boolean'}},[],a=>({rendererId:'blender-cycles',availablePresets:BLENDER_HERO_PRESETS,...buildBlenderPythonScript(a)})),
    makeTool('creative_image_cutout_extract','【像素级透明抠图与主体分离】对 mediaRoots 内的实拍照片执行天空去除（sky-silhouette）或主体裁剪抠图（subject-crop），输出带真实 Alpha 透明通道的 PNG 与 imageDataUri，可直接喂给 creative_image_code_reconstruct({mode:"klein-collage"}) 做前景 3D 旋转变形与背景透视网格穿插。',{imagePath:str,outputPath:str,mode:str,lumaThreshold:{type:'number'},preserveWarmLights:{type:'boolean'},crop:obj,maxWidth:{type:'integer'},edgeFadePx:{type:'integer'},returnDataUri:{type:'boolean'}},['imagePath'],a=>extractTransparentCutout({imagePath:a.imagePath,outputPath:a.outputPath||null,mode:a.mode||'sky-silhouette',lumaThreshold:a.lumaThreshold??95,preserveWarmLights:a.preserveWarmLights!==false,crop:a.crop||null,maxWidth:a.maxWidth||1280,edgeFadePx:a.edgeFadePx??8,allowedRoots:activeConfig.mediaRoots||[],pythonPath:activeConfig.externalRuntimePaths?.python||'python3',returnDataUri:a.returnDataUri===true})),
    makeTool('creative_image_code_reconstruct','【参考图代码重构引擎】将搜集到的地图/实拍图按用途分流：支持 semantic-vector（拆解建筑/地标为独立可动矢量元素）、map-route-trace（城市地图矢量网格+发光路线追踪）、halftone-matrix（图像转动态点阵）与 crop-isolate（局部裁切放大高亮）；可单独改变或隐藏部分元素（focusIds）。',{mode:str,title:str,subtitle:str,width:{type:'number'},height:{type:'number'},fps:{type:'number'},durationSec:{type:'number'},palette:obj,crop:obj,elements:arr,routes:arr,focusIds:arr,sourceImageDataUri:str,underlayOpacity:{type:'number'}},[],a=>({availableModes:RECONSTRUCT_MODES,...buildCodeReconstructedSceneHtml(a)})),
    makeTool('creative_asset_acquire','【真实素材管线，DeepSeek 不要再函数作图】按生图(Gemini/OpenAI兼容,env key)→免费素材库(Openverse/Wikimedia,记license)→本地素材库顺序获取真实素材并派生 color/lineart/watercolor/cutout 四层；函数绘制仅最后兜底且必须大声报告降级，禁止静默替代。operation=plan 只规划，search 只检索，acquire 获取+分层，layers 对已有图片分层。',{operation:{type:'string',enum:['plan','search','acquire','layers']},subject:str,style:{type:'string',enum:['ink-watercolor','lineart','photo','flat-illustration']},outDir:str,inputPath:str},['operation'],async a=>{const outDir=a.outDir||join(root,'acquired-assets');if(a.operation==='plan')return planAssetAcquisition({subject:a.subject,style:a.style,mediaRoots:activeConfig.mediaRoots||[]});if(a.operation==='search')return searchFreeStock({query:a.subject});if(a.operation==='layers')return deriveAssetLayers({inputPath:a.inputPath,outDir,ffmpegPath:activeConfig.ffmpegPath||'ffmpeg'});const key=process.env.GEMINI_API_KEY||process.env.GOOGLE_API_KEY;const fetchImpl=DEFAULT_ASSET_FETCH;const generateImage=key?async({prompt})=>{const req=buildGeminiImageRequest({prompt});const res=await fetchImpl(req.url,{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},body:JSON.stringify(req.body)});if(!res.ok)return{error:'gemini-image-http-'+res.status};const parsed=parseGeminiImageResponse(await res.json());return parsed.ok?{bytes:parsed.bytes,provider:'gemini'}:parsed}:null;const download=async url=>{const res=await fetchImpl(url,{headers:{'User-Agent':'DSH-asset-pipeline/1.0'}});if(!res.ok)throw new Error('download-http-'+res.status);const buf=Buffer.from(await res.arrayBuffer());if(buf.length>25*1024*1024)throw new Error('asset-too-large');return{bytes:buf}};return acquireAsset({subject:a.subject,style:a.style,outDir,mediaRoots:activeConfig.mediaRoots||[],deps:{generateImage,download,ffmpegPath:activeConfig.ffmpegPath||'ffmpeg'}})}),
    makeTool('creative_asset_fetch_to_media','【联网素材安全落盘工具】配合 creative_deepseek_asset_research / creative_deepseek_web_search 使用：将搜到的公开地图、实拍照片、纹理或音视频 URL 安全下载到 mediaRoots/fetched-assets（带 SSRF 防护与 SHA-256 校验），并自动返回可直接喂给 creative_sequence_compose / creative_kinetic_primitive_compose 的 imageDataUri。',{url:str,filename:str,outputDir:str,returnDataUri:{type:'boolean'},maxBytes:{type:'integer'},allowProxyFakeIp:{type:'boolean'}},['url'],a=>fetchPublicAssetToMediaRoot({url:a.url,filename:a.filename||null,outputDir:a.outputDir||null,allowedRoots:activeConfig.mediaRoots||[],returnDataUri:a.returnDataUri===true,maxBytes:a.maxBytes||10*1024*1024,allowProxyFakeIp:a.allowProxyFakeIp===true})),
    ...registerCreationToolchainTools({ makeTool, str, obj, arr, activeConfig, root: join(homedir(), '.dsh', 'creative-orchestrator') }),
    ...registerPostAndPipelineTools({ makeTool, str, obj, arr, activeConfig, createMediaSourceRegistry, validateAudioSourcePlugin, extractAudioWithYtDlp, buildColabEntryManifest, resolveImageGenerationCapability, auditHookVariants, unpackReferenceBeats, buildPublishSpecPack, bundleHtmlProjectSync, buildBeatCutEditPlan, executePostEdit, wrapWithAePostPipeline, AE_EDIT_TRANSITIONS, buildAeEditTimelineScript, buildAeExtendScript, buildAeRenderCommand, createRemoteJobPacket, signRemotePacket, runRifeFrameInterpolation, runRealEsrganUpscale, runNatronHeadless, buildNatronPyScript, buildOtioTimelineJson, runOtioConvert, applyJianyingDraftEditCommands, buildJianyingDraftExport, runScultaPipe, buildScultaPipeScript, PRORES_PROFILES, encodeProResMaster, runRvmVideoMatting, runColmapCameraTrack, measureMvThreeWayLoudness }),
  ])
}
function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', ...extraHeaders },
  })
}

export const name = 'dsh-creative-orchestrator'
export const inject = ['tools', 'systemPrompt']
const ACTIVE_ORCHESTRATORS = new WeakMap()
export function apply(ctx, config={}) {
  const integrityCfg = (config && typeof config === 'object' && config.pluginIntegrity) || {}
  const integrity = verifyPluginLoadIntegrity({
    pluginRoot: dirname(fileURLToPath(import.meta.url)),
    inventoryPath: integrityCfg.inventoryPath || null,
    expectedDigest: integrityCfg.expectedDigest || null,
  })
  if (!integrity.ok) {
    ctx?.logger?.error?.(`[creative-orchestrator] plugin integrity failed (${integrity.code}); registering nothing`)
    return { registered: false, integrity, tools: [], dispose: () => {} }
  }
  if (ctx && typeof ctx === "object") {
    const existing = ACTIVE_ORCHESTRATORS.get(ctx)
    if (existing && !existing.lifecycle.isDisposed()) return existing
  }
  const initialRoot = unwrapConfigValue(config?.dataRoot)
  const root = typeof initialRoot === 'string' && initialRoot.trim() ? initialRoot : join(homedir(),'.dsh','creative-orchestrator')
  const store = createStore(root)
  const dynamicConfig = createDynamicConfig({
    ctx,
    rawConfig: config,
    defaults: ORCHESTRATOR_DEFAULTS,
    pluginId: name,
    normalize: normalizeOrchestratorConfig,
    validate: validateOrchestratorConfig,
  })
  loadStudioConfig(root, STUDIO_RULE_TOGGLES)
  const lifecycle = createPluginLifecycle(ctx, dynamicConfig, { pluginId: name })
  lifecycle.addDisposer(() => flushToolLogsNow(root))
  const activeConfig = dynamicConfig.getLiveProxy()
  const ready = store.readSettings().then(saved => {
    if (saved && typeof saved === 'object' && !dynamicConfig.isDisposed()) {
      return dynamicConfig.applyUpdate(saved, { reason: 'store.readSettings' })
    }
  })
  const rendererRegistry = new Map([
    ['svg-native', createSvgRendererAdapter()],
    ['chromium-webgl', createChromiumWebGLRendererAdapter({ chromiumPath: activeConfig.chromiumPath || 'chromium', ffmpegPath: activeConfig.ffmpegPath || 'ffmpeg' })],
    ['threejs-webgl', createThreeJsRendererAdapter({ chromiumPath: activeConfig.chromiumPath || 'chromium', ffmpegPath: activeConfig.ffmpegPath || 'ffmpeg' })],
    ['python-anim', createPythonAnimRendererAdapter({ pythonPath: activeConfig.externalRuntimePaths?.python || 'python3', ffmpegPath: activeConfig.ffmpegPath || 'ffmpeg' })],
    ['motion-canvas', createMotionCanvasRendererAdapter()],
    ['blender-cycles', createBlenderRendererAdapter({ blenderPath: activeConfig.externalRuntimePaths?.blender || 'blender', ffmpegPath: activeConfig.ffmpegPath || 'ffmpeg' })],
    ['effectcraft', ecAdapter({ binaryPath: activeConfig.externalRuntimePaths?.effectcraft || process.env.EFFECTCRAFT_CLI || '', workDir: join(root, 'ec-jobs'), dataRoot: root })],
  ])
// One shared AE backend selector for the plugin runtime and WebUI.
// The EC adapter is resolved lazily from the completed renderer registry.
const aeBackendManager = createAeBackendManager({
  baePath: activeConfig.aeBackend?.baePath || '',
  renderTimeoutMs: activeConfig.aeBackend?.renderTimeoutMs || 120000,
  preferred: activeConfig.aeBackend?.preferred || 'auto',

  ecBackend: {
    async capabilities() {
      const adapter = rendererRegistry.get('effectcraft')
      if (!adapter || typeof adapter.capabilities !== 'function') {
        return {
          backend: 'ec',
          available: false,
          render: false,
          exportAep: false
        }
      }

      const capabilities = await adapter.capabilities()
      return {
        ...capabilities,
        backend: 'ec',
        available: capabilities?.available !== false,
        render: typeof adapter.renderFrame === 'function',
        // EffectCraft adapter has no exportProject API.
        exportAep: false
      }
    },

    async renderFrame(input = {}) {
      const adapter = rendererRegistry.get('effectcraft')
      if (!adapter || typeof adapter.renderFrame !== 'function') {
        const error = new Error('EffectCraft adapter does not implement renderFrame()')
        error.code = 'ec_render_unsupported'
        throw error
      }

      const fps = Number(input.fps) > 0 ? Number(input.fps) : 30
      const frame = Number(input.frame ?? 0)
      const timeSec = Number.isFinite(Number(input.timeSec))
        ? Number(input.timeSec)
        : (Number.isFinite(frame) ? frame / fps : 0)

      // EffectCraft's adapter contract is renderFrame(timeSec, request).
      // Pass the original request through so its existing job mapping remains intact.
      return adapter.renderFrame(timeSec, {
        ...input,
        timeSec
      })
    },

    async exportProject() {
      const error = new Error(
        'EffectCraft adapter does not support exportProject/AEP export'
      )
      error.code = 'ec_export_unsupported'
      error.failureReason = 'ec_export_unsupported'
      throw error
    }
  }
})
  const renderScheduler = createRenderScheduler({ store, staleLeaseMs: activeConfig.renderLeaseMs || 90000 })
  const schedulerReady = async () => { await ready; for (const rendererId of rendererRegistry.keys()) if (!renderScheduler.hasResource(rendererId)) await renderScheduler.registerResource({ rendererId, capabilities: [], maxConcurrency: 1 }) }
  const dispatcher = createToolDispatcher({ defaultTimeoutMs: activeConfig.toolDispatchTimeoutMs || 1800000, maxInputBytes: activeConfig.toolDispatchMaxInputBytes || 1024 * 1024 })
  let currentSecretProvider
  const providerClientRef = { current: createExternalProviderClient({ timeoutMs: activeConfig.externalProviderTimeoutMs || 30000 }) }
  const secretProviderRef = { current: null }
  const deepseekSecret = async secretRef => {
    if (typeof secretProviderRef.current === 'function') return secretProviderRef.current(secretRef)
    if (secretRef === 'env:DEEPSEEK_API_KEY') return process.env.DEEPSEEK_API_KEY || null
    throw new Error('host secret provider is not registered; register one through registerExternalSecretProvider or set DEEPSEEK_API_KEY and use env:DEEPSEEK_API_KEY')
  }
  const deepseekWebClient = createDeepSeekWebClient({ timeoutMs: activeConfig.deepseekWebTimeoutMs || 30000, secretProvider: deepseekSecret })
  const externalProviders = Object.freeze({
    ...Object.fromEntries(['ollamaModels','ollamaChat','comfySubmit','comfyHistory','comfyQueue','comfyNodeCatalog','comfyInterrupt','openAiCompatibleChat'].map(name => [name, (...args) => providerClientRef.current[name](...args)])),
    deepseekSearch: (...args) => deepseekWebClient.search(...args),
    deepseekFetch: (...args) => deepseekWebClient.fetchPage(...args),
    deepseekScout: (...args) => deepseekWebClient.scout(...args),
    deepseekResearch: (...args) => deepseekWebClient.research(...args),
    deepseekSecretProviderReady: () => typeof secretProviderRef.current === 'function',
    deepseekCredentialReady: () => typeof secretProviderRef.current === 'function' || (activeConfig.deepseekSecretRef === 'env:DEEPSEEK_API_KEY' && Boolean(process.env.DEEPSEEK_API_KEY)),
  })
  const registerExternalSecretProvider = provider => {
    if (lifecycle.isDisposed()) throw new Error('plugin disposed')
    if (typeof provider !== 'function') throw new TypeError('secret provider must be a function')
    currentSecretProvider = provider
    secretProviderRef.current = provider
    providerClientRef.current = createExternalProviderClient({ timeoutMs: dynamicConfig.get().externalProviderTimeoutMs || 30000, secretProvider: provider })
    return { registered: true, credentialStorage: 'host-owned', secretValuesPersisted: false }
  }
  lifecycle.addDisposer(dynamicConfig.subscribe((nextCfg, prevCfg) => {
    if (nextCfg.externalProviderTimeoutMs !== prevCfg.externalProviderTimeoutMs) {
      providerClientRef.current = createExternalProviderClient({
        timeoutMs: nextCfg.externalProviderTimeoutMs || 30000,
        ...(currentSecretProvider ? { secretProvider: currentSecretProvider } : {}),
      })
    }
    if (nextCfg.chromiumPath !== prevCfg.chromiumPath || nextCfg.ffmpegPath !== prevCfg.ffmpegPath) {
      rendererRegistry.set("chromium-webgl", createChromiumWebGLRendererAdapter({ chromiumPath: nextCfg.chromiumPath || "chromium", ffmpegPath: nextCfg.ffmpegPath || "ffmpeg" }))
      rendererRegistry.set("threejs-webgl", createThreeJsRendererAdapter({ chromiumPath: nextCfg.chromiumPath || "chromium", ffmpegPath: nextCfg.ffmpegPath || "ffmpeg" }))
    }
    // GPT r138: ae-backend persisted module-config is source of truth;
    // dynamic-config sync is best-effort only when the field survives normalize.
    if (
      nextCfg?.aeBackend &&
      typeof nextCfg.aeBackend.preferred === 'string' &&
      ['auto', 'bae', 'ec'].includes(nextCfg.aeBackend.preferred)
    ) {
      aeBackendManager.setPreferred(nextCfg.aeBackend.preferred)
    }
  }))
  const workers = new Map()
  lifecycle.addDisposer(() => {
    for (const worker of workers.values()) {
      try { worker.stop?.() } catch { /* ignore */ }
    }
    workers.clear()
  })
  const webUiState = { ok: false, enabled: activeConfig.enableWebUI !== false, host: activeConfig.webUiHost || '127.0.0.1', port: null, url: null, baseUrl: null, dashboard: null, diagnostics: null, plugins: null, workflows: null, health: null, code: 'pending', missingResources: [], searchedPaths: [], remediation: null, settingsSectionId: 'creative-studio', error: null }
  const getWebUiStatus = () => ({ ...webUiState })
  const pipelineMode = resolvePipelineMode(process.env.DSH_PIPELINE_MODE || dynamicConfig.get().pipelineMode || 'guided') // R19 env wins
  const toolSurface = pipelineMode === 'guided' ? 'guided' : (dynamicConfig.get().toolSurface === 'compact' ? 'compact' : 'full')
  const hostRegisterAvailable = typeof ctx?.tools?.register === 'function'
  const registrationTracker = createToolRegistrationTracker({ surface: toolSurface, hostRegisterAvailable })
  const getToolRegistrationReport = (opts = {}) => registrationTracker.getReport(opts)
  const updater = createGithubUpdater({ dataRoot: root, packageRoot: dirname(fileURLToPath(import.meta.url)), ctx, repo: activeConfig.updaterRepo || DEFAULT_UPDATE_REPO })
  const upstreamConfigStore = createModuleConfigStore('upstream-registry', {}, join(root, 'modules'))
  let mountedUpstreamExecutor = null
  const upstreamRegistry = createUpstreamRegistry({
    readConfig: async () => upstreamConfigStore.describe(),
    writeConfig: async (_partition, value, options = {}) => (
      upstreamConfigStore.mutate(value, options.expectedRevision)
    ),
    updateExecutor: {
      update: (options = {}) => mountedUpstreamExecutor
        ? mountedUpstreamExecutor.update(options)
        : Promise.resolve({
            status: 501,
            body: {
              ok: false,
              error: 'not-implemented',
              ...(options.id ? { id: options.id } : {}),
            },
          }),
      rollback: (options = {}) => mountedUpstreamExecutor
        ? mountedUpstreamExecutor.rollback(options)
        : Promise.resolve({
            status: 501,
            body: {
              ok: false,
              error: 'not-implemented',
              ...(options.id ? { id: options.id } : {}),
            },
          }),
    },
  })
  if (activeConfig.upstreamAdaptersEnabled === true) {
    const adapters = createDefaultUpstreamAdapters({
      fetchFn: globalThis.fetch,
      signatureVerifier: null,
      requiredFiles: Array.isArray(activeConfig.upstreamRequiredFiles)
        ? activeConfig.upstreamRequiredFiles
        : [],
      maxBytes: activeConfig.upstreamMaxDownloadBytes,
      timeoutMs: activeConfig.upstreamDownloadTimeoutMs,
    })
    const configuredStorageRoot =
      typeof activeConfig.upstreamStorageRoot === 'string' &&
      activeConfig.upstreamStorageRoot.trim()
        ? activeConfig.upstreamStorageRoot.trim()
        : join(root, 'upstreams')
    mountedUpstreamExecutor = createUpstreamUpdateExecutor({
      registry: upstreamRegistry,
      storage: createFileSystemUpstreamStorage({ root: configuredStorageRoot }),
      downloader: adapters.downloader,
      verifier: adapters.verifier,
      installer: createArchiveInstaller(),
      healthCheck: adapters.healthCheck,
    })
  }
  const upstreamScheduler = createUpstreamScheduler({ registry: upstreamRegistry })
  upstreamScheduler.start()
  lifecycle.addDisposer(() => { try { upstreamScheduler.stop() } catch {} })
  const tools = createTools(store,activeConfig,ctx,ready,rendererRegistry,root,dispatcher,workers,renderScheduler,schedulerReady,externalProviders,getWebUiStatus,getToolRegistrationReport,(next,meta)=>dynamicConfig.applyUpdate(next,meta),updater,integrity)
  const nativeWorkflowToolNames = new Set(VIDEO_WORKFLOW_PRESETS.flatMap(workflow => workflow.steps.filter(item => item.type === 'tool' && (!item.integration || item.integration === 'native')).map(item => item.tool)).filter(Boolean))
  const nativeWriteTools = new Set(['creative_render_execute','creative_video_render_pipeline','creative_video_finalize','creative_asset_register','creative_prompt_version','creative_knowledge_save','creative_audio_project_export','creative_video_contact_sheet','creative_video_frame_extract','creative_audio_loudness_normalize','creative_video_transcode','creative_video_proxy_set','creative_video_trim','creative_video_rotate','creative_video_crop','creative_video_gif_create','creative_image_convert','creative_audio_fade','creative_quality_repair_tasks_create','creative_media_audio_extract','creative_video_subtitle_extract','creative_video_timeline_render','creative_video_timeline_preview'])
  const nativeTools = Object.fromEntries(tools.filter(item => nativeWorkflowToolNames.has(item.name)).map(item => [item.name, { execute: input => lifecycle.isDisposed() ? { ok: false, error: 'plugin disposed', code: 'plugin-disposed', tool: item.name } : item.execute(input), supportsIdempotency: false, allowAtLeastOnce: nativeWriteTools.has(item.name) }]))
  if (Object.keys(nativeTools).length) dispatcher.registerProvider('native', { label: 'DSH Creative Orchestrator', tools: nativeTools })
  const registerToolAdapter = (providerId, adapter) => { if (lifecycle.isDisposed()) throw new Error('plugin disposed'); return dispatcher.registerProvider(providerId, adapter) }
  const createWorker = options => {
    if (lifecycle.isDisposed()) throw new Error('plugin disposed')
    if (!options || typeof options.workerId !== 'string') throw new TypeError('createWorker requires an explicit workerId')
    if (workers.has(options.workerId)) throw new Error(`worker already exists: ${options.workerId}`)
    const worker = createDurableWorker({ store, ...options, executeStep: dispatcher.executeStep, resumeStep: dispatcher.resumeStep })
    workers.set(options.workerId, worker)
    const originalStop = worker.stop.bind(worker)
    worker.stop = async () => { await originalStop(); if (workers.get(options.workerId) === worker) workers.delete(options.workerId) }
    return worker
  }
  const registerRenderer = adapter => { if (lifecycle.isDisposed()) throw new Error('plugin disposed'); const shape=validateRendererAdapter(adapter); if(!shape.ok) throw new TypeError(shape.errors.join('; ')); if(typeof adapter.id!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/.test(adapter.id)) throw new TypeError('renderer adapter requires a safe id'); if(rendererRegistry.has(adapter.id)) throw new Error(`renderer id already registered (shadowing refused): ${adapter.id}`); rendererRegistry.set(adapter.id,adapter); return { registered:true, id:adapter.id } }
  const registerRenderResource = options => { if (lifecycle.isDisposed()) throw new Error('plugin disposed'); if(!rendererRegistry.has(options?.rendererId)) throw new Error('renderer adapter is not registered'); return renderScheduler.registerResource(options) }
  const panelExec = panelAdapter({ effectcraftJobs: rendererRegistry.get('effectcraft')?.manager, dataRoot: root })
  const createDashboardBridge = () => ({
    getProductionBoard: async ({ limit = 100, status } = {}) => { await ready; const page = await store.listTasksPage({ limit, status: status || null, cursor: 0 }); const records = await Promise.all((page.items || []).map(item => store.getTask(item.id))); return { ...summarizeProductionBoard(records.filter(Boolean)), page: { total: page.total, limit: page.limit, cursor: page.cursor, nextCursor: page.nextCursor, hasMore: page.hasMore } } },
    listProjects: async ({ limit = 100, status } = {}) => { await ready; const rows = await store.listRecords('projects'); return rows.filter(item => !status || item.status === status).sort((a,b) => String(b.updatedAt).localeCompare(String(a.updatedAt))).slice(0, Math.max(1, Math.min(100, Number(limit) || 100))).map(item => ({ id:item.id, title:item.title, status:item.status, revision:item.revision, assetCount:(item.assetIds || []).length, updatedAt:item.updatedAt })) },
    listRenderJobs: async ({ limit = 100, projectId, status } = {}) => { await ready; return listRenderJobs(store, { limit, projectId, status }) },
    getTaskEvents: async ({ id, after = 0, limit = 80 } = {}) => { await ready; return replayTaskEvents(store, id, { after, limit }) },
    panelExecution: panelExec,
  })
  const commonNames = ['creative_setup_status','creative_setup_diagnose','creative_director_plan','creative_studio_director_hub','creative_studio_scene_compose','creative_studio_audio_mix','creative_studio_media_hub','creative_studio_render_hub','creative_micro_shot_plan','creative_sequence_compose','creative_hybrid_3d_popout_compose','creative_project_list','creative_video_timeline_render','creative_render_quality_evaluate']
  const commonNameSet = new Set(commonNames)
  for (const item of tools) {
    registrationTracker.recordDefinition(item, { compactDirect: commonNameSet.has(item.name) })
  }
  const byName = new Map(tools.map(item => [item.name, item]))
  const dispatchGate = createDispatchGate(tools, { delegatedNames: [...GUIDED_CORE_TOOLS.filter(name => !byName.has(name)), 'creative_catalog_search', 'creative_tool_describe', 'creative_tool_invoke'] })
  const gatedCache = new Map()
  const gatedTool = (item) => {
    if (gatedCache.has(item.name)) return gatedCache.get(item.name)
    const rawExecute = item.execute
    const gated = {
      ...item,
      execute: async (...args) => {
        if (lifecycle.isDisposed()) return { ok: false, error: 'plugin disposed', code: 'plugin-disposed', tool: item.name }
        const startedAt = Date.now()
        const gateCheck = dispatchGate.check(item.name)
        if (!gateCheck.ok) return { ok: false, error: 'denied', code: gateCheck.code, tool: item.name }
        const renderCheck = await renderPrecheck(item.name, args[0] || {}, { dir: join(root, 'thinking'), audit: dispatchGate.gate.audit })
        if (!renderCheck.ok) return { ok: false, error: 'render denied', code: renderCheck.code, tool: item.name }
        if (lifecycle.isDisposed()) return { ok: false, error: 'plugin disposed', code: 'plugin-disposed', tool: item.name }
        try {
          const out = await runWithExecutionContext(
            { projectId: args[0]?.projectId || (typeof args[0]?.project === 'string' ? args[0].project : args[0]?.project?.id) || null, taskId: args[0]?.taskId || null, toolName: item.name, authorization: renderCheck.authorization || null },
            () => rawExecute(...args))
          const ok = !(out && typeof out === 'object' && out.ok === false)
          const summary = out && typeof out === 'object'
            ? String(out.error || out.outputPath || out.status || out.verdict || '').slice(0, 180)
            : ''
          recordToolLog({ tool: item.name, status: ok ? 'ok' : 'warn', durationMs: Date.now() - startedAt, summary }, root)
          return out
        } catch (execErr) {
          recordToolLog({ tool: item.name, status: 'error', durationMs: Date.now() - startedAt, summary: execErr?.message || String(execErr) }, root)
          throw execErr
        }
      },
    }
    gatedCache.set(item.name, gated)
    return gated
  }
  const publicTools = tools.map(item => gatedTool(item))
  const registerSingleTool = (item, stageLabel = 'B:pluginLifecycle') => {
    const toolName = item?.name || '<unknown>'
    registrationTracker.recordAttempt(toolName, { stage: stageLabel })
    if (!item || typeof item.name !== 'string' || typeof item.execute !== 'function') {
      const fail = registrationTracker.recordFailure({
        toolName,
        stage: 'A:definition',
        errorCode: 'definition-error',
        errorSummary: 'Tool definition missing valid name or execute handler.',
        recoverySuggestion: 'Fix tool definition in createTools().',
      })
      ctx.logger?.error?.(`[orchestrator] tool registration failed (${fail.errorCode}) for ${toolName}: ${fail.errorSummary}`)
      return null
    }
    if (!hostRegisterAvailable) {
      registrationTracker.recordFailure({
        toolName,
        stage: 'C:hostRegister',
        errorCode: 'host-api-missing',
        errorSummary: 'ctx.tools.register is not a function; tool registered only in plugin local lifecycle.',
        recoverySuggestion: "Ensure DeepSeek Harness injects tools service (inject = ['tools', 'systemPrompt']).",
      })
      ctx.logger?.warn?.(`[orchestrator] host ctx.tools.register unavailable while registering ${toolName}`)
    }
    try {
      const wrappedItem = gatedTool(item)
      const proxy = lifecycle.registerTool(wrappedItem)
      const hostInfo = proxy?._hostRegistration || { hostRegistered: false, disposerReturned: false }
      registrationTracker.recordSuccess(item.name, hostInfo)
      return proxy
    } catch (err) {
      const fail = registrationTracker.recordFailure({
        toolName,
        stage: 'C:hostRegister',
        errorCode: 'host-register-rejected',
        errorSummary: err?.message || String(err),
        recoverySuggestion: `Inspect host ctx.tools.register rejection for ${toolName} and verify parameter schema.`,
      })
      ctx.logger?.error?.(`[orchestrator] tool registration failed (${fail.errorCode}) for ${toolName}: ${fail.errorSummary}`)
      return null
    }
  }
  let toolsToRegister = tools
  if (toolSurface === 'guided') {
    const localCoreNames = GUIDED_CORE_TOOLS.filter(name => byName.has(name))
    const delegatedCoreNames = GUIDED_CORE_TOOLS.filter(name => !byName.has(name))
    if (delegatedCoreNames.length) ctx.logger?.info?.(`[orchestrator] guided core tools delegated to sibling plugins: ${delegatedCoreNames.join(', ')}`)
    toolsToRegister = localCoreNames.map(name => byName.get(name))
    for (const item of tools) if (!GUIDED_CORE_TOOLS.includes(item.name)) registrationTracker.recordSkipped(item.name, 'guided-physical-registration-denied')
  } else if (toolSurface === 'compact') {
    const compactNames = commonNames.filter(name => byName.has(name))
    const metaTools = createCompactMetaTools({ tool, str, obj, tools, byName, lifecycle, ctx, registerSingleTool, dynamicConfig, thinkingDir: join(root, 'thinking') })
    for (const m of metaTools) registrationTracker.recordDefinition(m, { meta: true })
    toolsToRegister = [...compactNames.map(name=>byName.get(name)), ...metaTools]
    for (const item of tools) {
      if (!commonNameSet.has(item.name)) registrationTracker.recordSkipped(item.name, 'compact-surface-on-demand')
    }
  }
  // does not prove loaded-code identity
  const integrityRecheck = verifyPluginLoadIntegrity({
    pluginRoot: dirname(fileURLToPath(import.meta.url)),
    inventoryPath: integrityCfg.inventoryPath || null,
    expectedDigest: integrityCfg.expectedDigest || null,
  })
  if (!integrityRecheck.ok || integrityRecheck.inventoryDigest !== integrity.inventoryDigest) {
    ctx.logger?.error?.(`[creative-orchestrator] integrity recheck failed (${integrityRecheck.code})`)
    lifecycle.dispose()
    return { registered: false, integrity: integrityRecheck, tools: [], code: 'integrity-recheck-failed', getToolRegistrationReport, dispose: () => {} }
  }
  const seenToolNames = new Set()
  let registrationFailure = null
  for (const item of toolsToRegister) {
    const normalizedName = item.name.trim().toLowerCase().replace(/-/g, '_')
    if (seenToolNames.has(normalizedName)) { registrationFailure = `duplicate-tool-name:${item.name}`; break }
    seenToolNames.add(normalizedName)
    if (!registerSingleTool(item, 'B:pluginLifecycle')) { registrationFailure = `host-register-failed:${item.name}`; break }
  }
  if (registrationFailure) {
    ctx.logger?.error?.(`[creative-orchestrator] registration rolled back (${registrationFailure})`)
    lifecycle.dispose()
    return { registered: false, integrity, tools: [], code: 'registration-rolled-back', reason: registrationFailure, getToolRegistrationReport, dispose: () => {} }
  }
  if (toolSurface === 'compact') {
    for (const metaName of ['creative_catalog_search', 'creative_tool_describe', 'creative_tool_invoke']) {
      if (!lifecycle.hasTool(metaName)) {
        const fail = registrationTracker.recordFailure({
          toolName: metaName,
          stage: 'compact-meta-tools',
          errorCode: 'host-register-rejected',
          errorSummary: `Compact meta-tool ${metaName} failed to register; compact discovery/invocation is degraded.`,
          recoverySuggestion: 'Check [orchestrator] registration errors or switch toolSurface to full.',
        })
        ctx.logger?.error?.(`[orchestrator] ${fail.errorSummary}`)
      }
    }
    lifecycle.addDisposer(dynamicConfig.subscribe((nextCfg) => {
      if (nextCfg.toolSurface === "full") {
        registrationTracker.setSurface('full')
        for (const item of tools) registerSingleTool(item, 'B:surface-upgrade-full')
      }
    }))
  }
  if (ctx.systemPrompt && typeof ctx.systemPrompt.section === 'function') {
    const regPlugins = listRegisteredPlugins()
    const pluginSummary = regPlugins.plugins.map(p => `- ${p.id} (${p.role}): ${p.capabilities.slice(0, 5).join(', ')}`).join('\n')
    const disposeSection = ctx.systemPrompt.section({
      name: 'dsh-creative-orchestrator-director',
      order: 42,
      text: () => buildDynamicDirectorPrompt({
        toggles: STUDIO_RULE_TOGGLES,
        pluginSummary,
        colabConfigured: Boolean(getStudioConfig().colab?.enabled && getStudioConfig().colab?.endpoint),
        pipelineMode,
      }),
    })
    if (typeof disposeSection === 'function') lifecycle.addDisposer(disposeSection)
  }
  if (ctx.systemPrompt && typeof ctx.systemPrompt.context === 'function') {
    const disposeContext = ctx.systemPrompt.context({
      name: 'dsh-creative-orchestrator-live',
      order: 42,
      text: () => {
        const ui = getWebUiStatus()
        const renderers = [...rendererRegistry.keys()].join(', ') || 'none'
        const disabledRules = Object.values(STUDIO_RULE_TOGGLES).filter(r => !r.enabled).map(r => r.id)
        return [
          `[DSH Live Status] toolSurface=${toolSurface} (${toolsToRegister.length}/${tools.length} tools visible${toolSurface === 'compact' ? '; use creative_catalog_search & creative_tool_describe to discover/load more' : ''})`,
          `renderers=[${renderers}]`,
          `webUI=${ui.ok ? ui.url : 'disabled-or-pending'}`,
          disabledRules.length ? `disabledRules=[${disabledRules.join(',')}]（已关闭的规则请勿强行套用，改为简短向用户提问确认）` : 'allRulesEnabled=true',
        ].join(' | ')
      },
    })
    if (typeof disposeContext === 'function') lifecycle.addDisposer(disposeContext)
  }
  let webUiServer = null
  const webUiReady = (async () => {
    if (activeConfig.enableWebUI === false) return getWebUiStatus()
    try {
      webUiServer = await startCreativeWebUiServer({
        host: activeConfig.webUiHost || '127.0.0.1',
        port: Number.isInteger(Number(activeConfig.webUiPort)) ? Number(activeConfig.webUiPort) : 0,
        createDashboardBridge,
        updater,
        upstreamRegistry,
        store,
        config: activeConfig,
        dataRoot: root,
        aeBackendManager,
        panelExecution: panelExec,
      })
      if (lifecycle.isDisposed()) { await webUiServer.close(); return getWebUiStatus() }
      const resSt = webUiServer.resourceStatus || { ok: true, code: 'ready', missingResources: [], searchedPaths: [], error: null, remediation: null }
      webUiState.ok = Boolean(resSt.ok)
      webUiState.host = webUiServer.host
      webUiState.port = webUiServer.port
      webUiState.url = webUiServer.url
      webUiState.baseUrl = webUiServer.url
      webUiState.dashboard = webUiServer.url
      webUiState.diagnostics = `${webUiServer.url}api/studio/diagnostics`
      webUiState.plugins = `${webUiServer.url}api/studio/plugins`
      webUiState.workflows = `${webUiServer.url}api/studio/workflows`
      webUiState.health = `${webUiServer.url}api/studio/health`
      webUiState.code = resSt.code
      webUiState.missingResources = resSt.missingResources || []
      webUiState.searchedPaths = resSt.searchedPaths || []
      webUiState.remediation = resSt.remediation || null
      webUiState.error = resSt.error || null
      const msg = `[creative-orchestrator] Web UI listening on ${webUiServer.url} (port=${webUiServer.port}; Settings -> Creative Studio)`
      ctx.logger?.info?.(msg)
      console.info(msg)
    } catch (err) {
      webUiState.error = err?.message || String(err)
      ctx.logger?.warn?.(`[creative-orchestrator] Web UI startup failed: ${webUiState.error}`)
    }
    return getWebUiStatus()
  })()
  lifecycle.addDisposer(() => { try { webUiServer?.close?.() } catch {} })
  if (typeof ctx.inject === 'function') {
    ctx.inject(['connection'], (sctx) => {
      if (lifecycle.isDisposed() || typeof sctx?.connection?.fetch?.register !== 'function') return
            const routes = [
        {
          path: '/api/dsh-creative-orchestrator/webui',
          methods: ['GET'],
          requestBody: 'buffered',
          fetch: async () => {
            await webUiReady
            return jsonResponse(getWebUiStatus(), 200, { 'cache-control': 'no-store' })
          },
        },
        {
          path: '/api/dsh-creative-orchestrator/plugins',
          methods: ['GET'],
          requestBody: 'buffered',
          fetch: async () => {
            await webUiReady.catch(() => {})
            return jsonResponse({ ...listRegisteredPlugins(), webUi: getWebUiStatus() }, 200, { 'cache-control': 'no-store' })
          },
        },
        {
          path: '/api/dsh-creative-orchestrator/portrait',
          methods: ['GET'],
          requestBody: 'buffered',
          fetch: async () => {
            const st = await webUiReady
            if (!st.ok || !st.url) return new Response('', { status: 404 })
            const upstream = await hostProxyFetch(st, 'assets/themes/nachoneko/characters/assistant-portrait.webp')
            return new Response(upstream.body, { status: upstream.status, headers: { 'content-type': 'image/webp', 'cache-control': 'public, max-age=3600' } })
          },
        },
        {
          path: '/api/dsh-creative-orchestrator/studio',
          methods: ['GET'],
          requestBody: 'buffered',
          fetch: async () => {
            const st = await webUiReady
            if (!st.ok || !st.url) {
              return jsonResponse({ ok: false, error: st.error || 'Web UI disabled' }, 503)
            }
            const upstream = await hostProxyFetch(st, '')
            const rawBody = await upstream.text()
            const body = rawBody.replaceAll('/assets/themes/nachoneko/', '/api/dsh-creative-orchestrator/asset?file=')
            return new Response(body, { status: upstream.status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } })
          },
        },
        {
          path: '/api/dsh-creative-orchestrator/asset',
          methods: ['GET'],
          requestBody: 'buffered',
          fetch: async (request) => {
            const st = await webUiReady
            if (!st.ok || !st.url) return new Response('', { status: 404 })
            const file = new URL(request.url).searchParams.get('file') || ''
            if (!file || file.includes('..') || file.includes('\0') || file.includes('\\') || file.startsWith('/')) return new Response('', { status: 400 })
            const headers = {}
            const range = request.headers?.get?.('range')
            if (range) headers.range = range
            const upstream = await hostProxyFetch(st, `assets/themes/nachoneko/${file.split('/').map(encodeURIComponent).join('/')}`, { headers })
            const resHeaders = new Headers()
            for (const k of ['content-type', 'content-length', 'content-range', 'accept-ranges', 'cache-control']) {
              const v = upstream.headers.get(k)
              if (v) resHeaders.set(k, v)
            }
            return new Response(upstream.body, { status: upstream.status, headers: resHeaders })
          },
        },
        {
          path: '/api/dsh-creative-orchestrator/diagnostics',
          methods: ['GET'],
          requestBody: 'buffered',
          fetch: async () => {
            const st = await webUiReady
            if (!st.url) return jsonResponse({ ok: false, error: 'Web UI disabled' }, 503)
            const upstream = await hostProxyFetch(st, 'api/studio/diagnostics')
            const text = await upstream.text()
            return new Response(text, { status: upstream.status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
          },
        },
        createUpdateRoute(updater),
        {
          path: '/api/dsh-creative-orchestrator/studio-api',
          methods: ['GET'],
          requestBody: 'buffered',
          fetch: async (request) => {
            const st = await webUiReady
            if (!st.ok || !st.url) return jsonResponse({ ok: false, error: 'Web UI disabled' }, 503)
            const ep = new URL(request.url).searchParams.get('endpoint') || ''
            if (!ep.startsWith('/api/studio/') || ep.includes('\0') || ep.includes('\\') || /[\r\n]/.test(ep)) {
              return jsonResponse({ ok: false, error: 'forbidden endpoint' }, 403)
            }
            let targetUrl
            try {
              const baseUrl = new URL(st.url)
              targetUrl = new URL(ep, baseUrl)
              if (targetUrl.origin !== baseUrl.origin || !targetUrl.pathname.startsWith('/api/studio/')) {
                return jsonResponse({ ok: false, error: 'forbidden endpoint' }, 403)
              }
            } catch {
              return jsonResponse({ ok: false, error: 'forbidden endpoint' }, 403)
            }
            const upstream = await hostProxyFetch(st, `${targetUrl.pathname}${targetUrl.search}`)
            const text = await upstream.text()
            return new Response(text, { status: upstream.status, headers: { 'content-type': upstream.headers.get('content-type') || 'application/json; charset=utf-8', 'cache-control': 'no-store' } })
          },
        },
      ]
      const disposers = routes.map(r => sctx.connection.fetch.register(r))
      lifecycle.addDisposer(() => { for (const d of disposers) d() })
    })
  }
  // 内置模块：atomstudy / svg-motion 已并入创意工作坊，单包单入口统一装配。
  const moduleLifecycles = []
  for (const [label, applyModule, sub] of [['atomstudy', applyAtomstudyModule, activeConfig.atomstudy], ['svg-motion', applySvgMotionModule, activeConfig.svgMotion]]) {
    try { moduleLifecycles.push(applyModule(ctx, { pipelineMode, ...(sub && typeof sub === 'object' ? sub : {}) })) }
    catch (err) { ctx.logger?.error?.(`[creative-orchestrator] builtin module ${label} failed: ${err?.message || err}`) }
  }
  lifecycle.addDisposer(() => { for (const m of moduleLifecycles) { try { m?.dispose?.() } catch {} } })
  ctx.logger?.info?.(`[creative-orchestrator] ready (${toolsToRegister.length} tools; surface=${toolSurface}); dataRoot=${root}`)
  const api = { registered: true, integrity, store, tools: publicTools, config: activeConfig, dynamicConfig, lifecycle, ready, webUiReady, getWebUiStatus, getToolRegistrationReport, buildToolIdentityTable: () => registrationTracker.buildToolIdentityTable(), setSessionVisibility: (obs) => registrationTracker.setSessionVisibility(obs), registerRenderer, registerRenderResource, renderScheduler, rendererRegistry, registerToolAdapter, dispatcher, externalProviders, registerExternalSecretProvider, createWorker, createDashboardBridge, panelExecution: panelExec, updater, getWorkersStatus: () => [...workers.values()].map(worker => worker.status), dispose: () => lifecycle.dispose() }
  if (ctx && typeof ctx === "object") {
    ACTIVE_ORCHESTRATORS.set(ctx, api)
    lifecycle.addDisposer(() => {
      if (ACTIVE_ORCHESTRATORS.get(ctx) === api) ACTIVE_ORCHESTRATORS.delete(ctx)
    })
  }
  return api
}
export default { apply, name, inject }