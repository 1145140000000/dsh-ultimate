/**
 * Director & Sequence tool registrar extracted from index.js (phase29).
 * Preserves exact tool names, schemas, descriptions, and handlers.
 */
import { compileEffectiveDirectorPlan } from '../director-execution-contract.js'
import { thinkingManifestAction } from '../thinking-lifecycle.js'
import { evaluateAnchorPlateGate } from '../anchor-plate-gate.js'
import { assertValidToolDefinitions } from '../core/spec-engine.js'

function withExecutionContract(plan, overrideLayers = []) {
  if (!plan || plan.ok === false || !Array.isArray(plan.shots)) return plan
  const compiled = compileEffectiveDirectorPlan({ plan, overrideLayers })
  return {
    ...plan,
    executionContract: {
      status: compiled.status,
      contract: compiled.contract,
      diagnostics: compiled.diagnostics,
      degenerationWarnings: compiled.degenerationWarnings || [],
      note: 'declared semantics are not delivered until verifyDirectorRealization passes on the rendered artifact',
    },
  }
}

export function registerDirectorTools({
  makeTool,
  str,
  obj,
  arr,
  ctx,
  activeConfig,
  buildDirectorPlan,
  resolveVideoStylePreset,
  resolveAnimationPreset,
  matchDirectorShotsToAssets,
  buildDirectorProductionPacket,
  runPlanner,
  buildVideoTimelineFromDirectorPlan,
  buildGraphicDesignSpec,
  buildMicroShotPlan,
  COLOR_LOCKS,
  compileSequenceTimeline,
  buildSequenceTimelineHtml,
  renderOverlapContactSheet,
  thinkingDir = null,
}) {
  return assertValidToolDefinitions('director-tools', [
    makeTool('creative_director_plan','生成确定性导演初稿；可接入真实音频分析，生成音频驱动动效曲线和节拍事件。音乐章节仍需独立证据，工作分段不是剪辑切点。',{topic:str,goal:str,durationSec:{type:'number'},fps:{type:'number'},beats:arr,naturalBoundariesSec:{type:'array',items:{type:'number'}},segmentTargetSec:{type:'number'},segmentMaxSec:{type:'number'},musicSections:arr,audioPlan:obj,audioCues:{type:'array',items:str},narrativeReasons:{type:'array',items:str},audioAnalysis:obj,motionStyle:str,motionSeed:str},[],a=>withExecutionContract(buildDirectorPlan(a))),
    makeTool('creative_thinking_manifest','思考清单生命周期（Round19）：create 从导演计划建不可变 revision（哈希系统派生）/validate 校验（校验≠批准）/status 查状态/approve 仅在宿主配置 delegatedApprovalPolicy 委托策略内批准（默认人审，agent 的 confirm/actor 无权威）。批准绑定 revision+planDigest+executionInputsHash+policyDigest。execution-permit 仅 approved revision 签发绑 shotTableDigest 的单次执行 permit（Round105/106，render 执行链默认复核）。',{action:str,projectId:str,plan:obj,audioDecision:str,rendererId:str,durationSec:{type:'number'},fps:{type:'number'},width:{type:'number'},height:{type:'number'},outputName:str,revision:{type:'integer'},reason:str,purpose:str,requireShotTable:{type:'boolean'},ttlMs:{type:'number'}},['action','projectId'],a=>thinkingManifestAction({dir:thinkingDir,policy:activeConfig?.delegatedApprovalPolicy||null},a)),
    makeTool('creative_anchor_plate_gate','素材发现静帧锚点门禁（Round21，证据绑定非素材验证）：版本化 anchor plates（同版异摘要冲突、谱系单调、stale 不自动升级）+静帧先审（批准绑定精确 plateDigest，撤销/过期在授权时查，v1 批准不继承 v2，真人同意绑定 subject+digest+用途）+嵌入相似度一致性（实测余弦、E0/E1 证据分级、覆盖率明示，非身份证明）+Licensed Usable Asset Yield（去重分母、原始发现审计差、拒绝原因分解，空发现 not_evaluated）。四命名空间分离，不合并 verified。',{plates:arr,request:obj,reviewEvents:arr,consentEvents:arr,embedding:obj,yield:obj},[],a=>evaluateAnchorPlateGate(a)),
    makeTool('creative_director_plan_with_presets','结合视频风格与动画预设生成导演初稿，并将已解析参数附加到计划供渲染场景消费。',{topic:str,goal:str,durationSec:{type:'number'},fps:{type:'number'},beats:arr,naturalBoundariesSec:{type:'array',items:{type:'number'}},segmentTargetSec:{type:'number'},segmentMaxSec:{type:'number'},musicSections:arr,audioPlan:obj,audioCues:{type:'array',items:str},narrativeReasons:{type:'array',items:str},audioAnalysis:obj,motionSeed:str,stylePreset:str,animationPreset:str,styleOverrides:obj,animationOverrides:obj},[],a=>{const style=resolveVideoStylePreset(a.stylePreset||'cinematic',a.styleOverrides||{});const animation=resolveAnimationPreset(a.animationPreset||'titleCinematic',a.animationOverrides||{},a.motionSeed||'dsh-director');if(!style.ok||!animation.ok)return {ok:false,errors:[!style.ok?style.error:null,!animation.ok?animation.error:null].filter(Boolean)};const plan=buildDirectorPlan({...a,motionStyle:style.profile.id});return {...plan,visualStyleProfile:style.profile,animationPreset:animation.recipe,presetBinding:{styleId:a.stylePreset||'cinematic',animationId:a.animationPreset||'titleCinematic',rendererMustConsume:true}}}),
    makeTool('creative_director_asset_match','根据调用方提供的素材元数据，为导演分镜生成可解释的候选素材排序；不读取素材内容、不自动绑定或批准授权。',{plan:obj,assets:{type:'array',items:obj,maxItems:2000},anchorGate:obj},['plan','assets'],a=>matchDirectorShotsToAssets(a.plan,a.assets,{anchorGate:a.anchorGate||null})),
    makeTool('creative_director_production_packet','将导演计划与素材目录组合为逐镜生产卡，明确未匹配镜头、素材选择、音频计划和审批门禁；不会自动装配或渲染。',{plan:obj,assets:{type:'array',items:obj,maxItems:2000},anchorGate:obj},['plan','assets'],a=>buildDirectorProductionPacket(a.plan,a.assets,{anchorGate:a.anchorGate||null})),
    makeTool('creative_director_decide','通过已配置的宿主 ctx.llm.stream 生成结构化导演/执行计划；不可用时明确降级。',{goal:str,context:str,constraints:{type:'array',items:str},deliverables:{type:'array',items:str},referenceSummary:str,provider:str,model:str,timeoutMs:{type:'number'}},['goal'],a=>{const route=activeConfig.routing?.roles?.director||{};return runPlanner(ctx,{provider:a.provider||route.provider||activeConfig.directorProvider||activeConfig.plannerProvider,model:a.model||route.model||activeConfig.directorModel||activeConfig.plannerModel},{goal:a.goal,context:a.context,constraints:a.constraints,deliverables:a.deliverables,referenceSummary:a.referenceSummary},{timeoutMs:a.timeoutMs})}),
    makeTool('creative_director_timeline_assemble','将确定性导演分镜计划转换为可编辑时间线；必须为每个镜头显式提供素材 assetId，不会伪造素材或执行渲染。Round23：gated packet 必须带 packet+bindingRecord 连续性（授权候选与绑定一致、无替换/回退），否则硬拒；legacy 明示 unverified。',{plan:obj,assetBindings:obj,packet:obj,bindingRecord:obj,anchorGate:obj,assetsById:obj},['plan','assetBindings'],a=>buildVideoTimelineFromDirectorPlan(a.plan,a.assetBindings,{packet:a.packet||null,bindingRecord:a.bindingRecord||null,anchorGate:a.anchorGate||null,assetsById:a.assetsById||{}})),
    makeTool('creative_studio_director_hub','【超级入口 5/5】统一导演与平面设计工程师中枢：同时或按 action 生成剧情分镜（director-plan）与 Apple/Microsoft 级平面设计规范（design-spec）。',{action:str,topic:str,goal:str,style:str,springPreset:str,durationSec:{type:'number'},bpm:{type:'number'},calloutCount:{type:'number'}},[],a=>{const act=String(a.action||'both');if(act==='director-plan')return withExecutionContract(buildDirectorPlan(a));if(act==='design-spec')return buildGraphicDesignSpec(a);return {ok:true,directorPlan:withExecutionContract(buildDirectorPlan(a)),designEngineerSpec:buildGraphicDesignSpec(a)}}),
    makeTool('creative_micro_shot_plan','【微镜头快切导演】支持双轨进场（平面表达走 0.22s–0.42s 加密快切+6种转场，3D表达走4阶Z轴循序进场），强制引擎轮换、3色锁定与素材清单输出。',{topic:str,durationSec:{type:'number'},bpm:{type:'number'},palette:str,cadence:str,expressionMode:str,staggerStepSec:{type:'number'},imageAssets:arr},[],a=>({ok:true,availablePalettes:Object.keys(COLOR_LOCKS),...buildMicroShotPlan(a)})),
    makeTool('creative_sequence_compose','【Remotion 式多镜头序列器】在单个分段内编排多个异质微镜头（<Sequence> 帧范围），可传 shots 或直接传 lyricCues+bpm+durationSec 自动拆分为 1.2s–2.4s 异质快切镜，镜间自动叠加 4–6 帧 Whip-Pan / RGB 色散 / Iris 转场，音频条仅作边角次要 HUD。',{shots:arr,directorShots:arr,topic:str,durationSec:{type:'number'},bpm:{type:'number'},lyricCues:arr,fps:{type:'number'},transitionFrames:{type:'number'},palette:str,width:{type:'number'},height:{type:'number'},engine:str,externalHtml:str,renderedVideoPath:str},[],a=>{const seq=compileSequenceTimeline(a);const overlapContactSheet=renderOverlapContactSheet({videoPath:a.renderedVideoPath||null,overlapCheckpoints:seq.overlapCheckpoints||[],ffmpegPath:activeConfig?.ffmpegPath||'ffmpeg'});return {ok:true,engine:a.engine||'builtin',rendererId:'chromium-webgl',sequence:seq,degradations:seq.degradations||[],overlapContactSheet,warnings:seq.warnings||[],html:buildSequenceTimelineHtml(a)}}),
  ], { requireExecute: false, requireDescription: false })
}
