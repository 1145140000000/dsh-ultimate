/**
 * Director & Sequence tool registrar extracted from index.js (phase29).
 * Preserves exact tool names, schemas, descriptions, and handlers.
 */
import { compileEffectiveDirectorPlan } from '../director-execution-contract.js'
import { thinkingManifestAction } from '../thinking-lifecycle.js'
import { evaluateAnchorPlateGate } from '../anchor-plate-gate.js'
import { validateMapSite } from '../map-site-selection.js'
import { planOsmWhitemodel } from '../osm-whitemodel.js'
import { planDemTerrain } from '../dem-terrain.js'
import { planMapOptionalSources } from '../map-optional-sources.js'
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
    makeTool('creative_map_site','地图选址（MAP-A/ae126）：中心经纬度+宽高米数生成WGS84 bbox或直接校验bbox，GCJ02/BD09与WGS84双向转换（境外直通），可选产出谷歌3D流式参考帧计划（无key仅出计划、不导出不缓存网格、成片不直接用谷歌网格渲染）。纯规划不取瓦片，key仅脱敏返回。',{action:str,centerLng:{type:'number'},centerLat:{type:'number'},lng:{type:'number'},lat:{type:'number'},widthM:{type:'number'},heightM:{type:'number'},coordSystem:str,bbox:obj,cameraTrajectory:arr,keyframes:arr,trajectory:arr,landmarks:arr,durationSec:{type:'number'},sampleIntervalSec:{type:'number'},amapKey:str,googleMapsKey:str,config:obj},[],a=>validateMapSite(a||{})),
    makeTool('creative_osm_whitemodel','OSM建筑白模（MAP-B/ae127）：WGS84 bbox（复用MAP-A选框格式）生成Overpass QL计划（way/relation building + out geom，端点默认overpass-api.de可配镜像、不内置key），Overpass JSON解析为本地米制建筑轮廓（bbox中心等距投影），高度四级解析 height>building:levels×3m>类型估算>默认值且逐栋标注heightSource，拉伸计划含面积/周长/质心/包围盒/顶点数/屋顶类型，并生成可运行bpy拉伸脚本字符串（白模材质+ODbL署名注释，blenderRender:false未真渲染）。无网络/未提供数据时诚实降级合成样本并标注synthetic:true，绝不假装真数据；真fetch走可注入fetchFn。',{action:str,bbox:obj,centerLng:{type:'number'},centerLat:{type:'number'},widthM:{type:'number'},heightM:{type:'number'},overpassEndpoint:str,endpoint:str,timeoutSec:{type:'number'},floorHeightM:{type:'number'},osmData:obj,overpassData:obj,data:obj,live:{type:'boolean'},synthetic:{type:'boolean'},useSynthetic:{type:'boolean'}},[],async a=>planOsmWhitemodel(a||{})),
    makeTool('creative_dem_terrain','DEM地形（MAP-C/ae128）：WGS84 bbox（复用MAP-A选框格式）+分辨率档位（GLO-30约30m/GLO-90约90m）生成Copernicus DEM高程采样计划（1°x1°瓦片命名Copernicus_DSM_COG、公开S3端点配置位、不内置key、Copernicus/ESA署名），高程网格生成与样条净空同一真源格式的grid heightfield（bbox中心本地米制origin/cellSize，喂spline-clearance heightAt），含高程统计与坡度统计及网格下采样计划，并生成卫星XYZ瓦片贴图计划（Esri World Imagery公开瓦片端点配置位、zoom推导、UV映射四角、只出计划不真下载）与地形网格bpy脚本字符串（高度位移+卫星贴图材质节点+署名注释，blenderRender:false未真渲染）。无网络/未提供高程时诚实降级确定性seed合成山丘网格并标注synthetic:true，绝不假装真DEM；真fetch走可注入fetchFn。',{action:str,bbox:obj,centerLng:{type:'number'},centerLat:{type:'number'},widthM:{type:'number'},heightM:{type:'number'},resolutionTier:str,tier:str,resolutionM:{type:'number'},demEndpoint:str,endpoint:str,satelliteEndpoint:{type:'string'},targetResolutionM:{type:'number'},elevationGrid:arr,elevations:arr,maxRows:{type:'number'},maxCols:{type:'number'},targetRows:{type:'number'},targetCols:{type:'number'},cellSize:{type:'number'},seed:{type:'number'},live:{type:'boolean'},synthetic:{type:'boolean'},useSynthetic:{type:'boolean'}},[],async a=>planDemTerrain(a||{})),
    makeTool('creative_map_optional_sources','地图可选源（MAP-D/ae129）：Google Elevation/Google 3D Tiles流式预览/高德静态图三源注册表+条款清单+配额估算（elevation 5000次/月免费、tiles 1000次/月免费后$6/千次需绑卡、单价以材料包核实为准）+请求计划（用户自备key复用MAP-A配置位googleMapsKey/amapKey、无key或未确认条款诚实降级planned-only回退OSM+Copernicus DEM主线、endpoint脱敏不含key值、绝不真发请求）+高程采样计划（与MAP-C同格式grid heightfield）；3D Tiles流式预览专用禁止导出/缓存网格、参考帧喂AI构图、高德GCJ-02偏移且3D楼块不可导出。',{action:str,sourceId:str,id:str,source:str,plannedUsage:{type:'number'},usage:{type:'number'},alreadyUsed:{type:'number'},used:{type:'number'},keyConfigured:{type:'boolean'},termsAcknowledged:{type:'boolean'},googleMapsKey:str,amapKey:str,hasGoogleMapsKey:{type:'boolean'},hasAmapKey:{type:'boolean'},config:obj,bbox:obj,samplePoints:arr,locations:arr,cameraTrajectoryFrames:arr,cameraTrajectory:arr,keyframes:arr,frames:arr,rows:{type:'number'},cols:{type:'number'},cellSizeM:{type:'number'},spacingM:{type:'number'}},[],a=>planMapOptionalSources(a||{})),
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
