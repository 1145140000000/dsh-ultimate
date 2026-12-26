/**
 * Web Search Aesthetic Thinking Loop (⑦), High-Precision Modeling Source Rules (⑧),
 * and Cross-End AI Collaboration Policy Config (⑬ — ready for tomorrow's standalone script).
 */

export const AESTHETIC_SEARCH_WORKFLOW = Object.freeze([
  { step: 1, id: 'intent', title: '明确视频骨架与要求', detail: '拆解主题、节奏、目标工具（AE级动效 / Blender / 3D / Linux工具）与未约束项。' },
  { step: 2, id: 'dual-lookup', title: '插件内置 + 联网搜索', detail: '同时检索内置预设与外部高质量案例，补齐专业术语（如“黑白闪烁冲击动画”）的精确定义与实现逻辑。' },
  { step: 3, id: 'aesthetic-synthesis', title: '结合思考与审美', detail: '评估平面设计高级感、海报字体混排、三色锁定、构图呼吸感与运镜曲线。' },
  { step: 4, id: 'loop-refine', title: '联网补齐审美（可循环换思路）', detail: '若审美方案单一或与主题不符，更换关键词再次检索并迭代方案，直到达标后再进入创作。' },
  { step: 5, id: 'create', title: '开始创作与复盘', detail: '生成确定性渲染工程；如开启自主学习开关，完成后归档有效检索结果与总结至 .md 目录。' },
])

export const REFERENCE_DESIGN_SOURCES = Object.freeze([
  { domain: 'behance.net', category: '海报/平面/品牌视觉' },
  { domain: 'are.na', category: '排版/色彩/情绪板参考' },
  { domain: 'motionographer.com', category: 'AE级动效/动态设计案例' },
  { domain: 'typeroom.eu', category: '瑞士排版/字体设计' },
  { domain: 'polyhaven.com', category: 'CC0 HDRI/PBR材质与3D资产' },
  { domain: 'docs.blender.org', category: 'Blender 官方节点与渲染文档' },
  { domain: 'github.com/komako-workshop/stringers', category: '开源设计Skill库(807)、60fps动效(100)与爆款视频拆解库(1939)' },
  { domain: 'github.com/sirioberati/ai-filmmaking-camera-control-seedance-2-5', category: '137套电影级3D运镜预演与条纹胶囊代理工作流(MIT)' },
  { domain: 'github.com/vargHQ/awesome-ai-video-agents', category: 'AI视频Agent技能、Prompt与MCP总索引（含86组Prompt包与Three.js灰盒预演）' },
  { domain: 'github.com/sasateguh/awesome-ai-video-for-creators', category: '创作者向开源AI剪辑与Agent工具清单' },
  { domain: 'github.com/remotion-dev/skills', category: 'Remotion官方Agent Skills（动效/字幕/地图/OTIO导出/最佳实践）' },
  { domain: 'github.com/kajisho5/ffmpeg-skill', category: '本地41工具FFmpeg MCP契约参考（MIT，无云端API）' },
  { domain: 'github.com/FireRedTeam/FireRed-OpenStoryline', category: '自然语言导演与可复用Style Skills编排参考（Apache-2.0）' },
  { domain: 'github.com/YeJe-cpu/SeeCut', category: 'AI自看剪辑结果并导出剪映分层草稿工作流参考' },
  { domain: 'github.com/ronak-create/FableCut', category: '零依赖JSON时间线+MCP/REST浏览器剪辑器参考（MIT）' },
  { domain: 'github.com/google-gemini/gemini-cli', category: '可选Headless CLI多AI补充通道（Apache-2.0）' },
  { domain: 'github.com/renezander030/capcut-cli', category: '零依赖JSON-in/JSON-out剪映草稿编辑门控（无MCP/无Python）' },
  { domain: 'github.com/bangtutorial/bang-motion', category: '单HTML动效Skill（?debug=1时间轴拖拽与配色溯源）' },
  { domain: 'github.com/Ar9av/framesmith', category: '确定性Python+FFmpeg动效引擎（哈希随机f(t)与Contact Sheet审片）' },
  { domain: 'github.com/iart-ai/awesome-motion-skills', category: '动态设计/动效文字/WebGL/纯JS音画同步Skill合集' },
  { domain: 'github.com/openmontageinc/openmontage', category: '多点成片自审门控与7维可审计Provider评分参考' },
  { domain: 'github.com/mao-data/vidcut', category: '本地AI时间线剪辑与跨项目原地引用素材库参考' },
  { domain: 'github.com/Immunogenic-prismspectroscope589/Blender_mcp', category: 'Blender MCP主线程bpy.app.timers安全调度参考' },
  { domain: 'github.com/givemotion/givemotion', category: 'MIT HTML/CSS/JS视频引擎（自动重叠/对比度check、settled-moment snapshot与分段指纹缓存）' },
  { domain: 'github.com/lampo-vr/lampo', category: '帧级视频审片+MCP闭环（mm:ss:ff批注/绘制/修改前后对比）' },
  { domain: 'github.com/itsloukman/telestrator', category: 'MIT 帧级点选DOM元素回传源代码行号+MCP critique模式' },
  { domain: 'github.com/sirlifehacker/open-story', category: '浏览器3D片场布景/镜头取景与Prompt导出参考' },
  { domain: 'github.com/Motionsites-AI/claude-skill', category: '高端落地页视觉与反AI味排版参考（仅网页/海报审美，非视频渲染）' },
  { domain: 'github.com/JuneYaooo/rea-video', category: '逆向拉片与Auto Study核心参考（分层VIDEO.md低Token拆解/实拍vsAIvs代码分类/独立音效轨）' },
  { domain: 'github.com/nexu-io/openmotion', category: 'Apache-2.0 Agent视频工作室（原生含 integrations/dsh/README.md 与 Keep/Replace Motion.md 格式）' },
  { domain: 'github.com/mromidev/claude-animated-shorts', category: 'MIT 2D角色置入3D世界短片工作流（Three.js + Remotion）' },
  { domain: 'github.com/thuann-vn/claude-3d-animated-shorts', category: '3D骨架角色版竖屏故事短片（Three.js + CC0家具 + Mixamo骨架）' },
  { domain: 'github.com/heygen-com/hyperframes', category: 'Apache-2.0 HTML直接渲染MP4引擎参考' },
  { domain: 'github.com/soCzech/TransNetV2', category: '深度学习镜头边界与渐变转场检测（准确率高于纯直方图）' },
  { domain: 'github.com/Gruver87/dup-presenter', category: 'MIT 5套字幕预设+ASR缺失时显式标记estimated的诚实降级' },
  { domain: 'github.com/owoevan-dev/sfx-skill', category: '分层合成+CC0实录音效Skill（48kHz/24bit WAV、数值频谱检测与“AI不能听”诚实规则）' },
  { domain: 'github.com/eakbulut/foley', category: '零依赖纯数据Foley音效（限8层参数夹紧、60ms冷却防哒哒声、屏幕坐标立体声Pan）' },
  { domain: 'github.com/wyzowl/sfx-kit', category: 'CC0 320个视频/动效音效库（附带供AI选配与混音的结构化元数据）' },
  { domain: 'github.com/CyberTimon/RapidRAW', category: 'Rust无损调色（AgX高光裁剪、参数遮罩、LUT导出与重复/模糊图剔除）' },
  { domain: 'github.com/lonecatone23/ComfyUI_LC_AV_nodes', category: '输出秒数与视频帧号双格式BPM/onset节拍节点参考' },
  { domain: 'github.com/IamNishant51/Blender-MCP', category: 'Blender 4.2 headless MCP：research_model米制尺寸锚定、Z-up接地、5视角审片与UNVERIFIED告警' },
  { domain: 'github.com/Samffprice/loopcut', category: 'Blender AI Agent：审批门控Python步骤、基于真实场景的diff与单轮checkpoint回滚不覆盖源.blend' },
  { domain: 'github.com/apekshik/anyscene', category: 'Blender 5.0+写实室内流水线：从大到小陈设、碰撞/漂浮检测与实用灯薄雾分层' },
  { domain: 'github.com/MengTo/Skills', category: 'relight-layers-in-blender：侧掠主光、受限低密度体积雾保面部通透与机位弧度极值检查' },
  { domain: 'github.com/simon-lowes/montage', category: '专业NLE支持GPU/CPU一致执行的GLSL特效（最多8输入15参数）' },
  { domain: 'github.com/pinepaper/mcp-server', category: 'CLI+MCP server自带doctor自检WebCodecs/WebGL与GLSL ES 3.00渲染环境' },
  { domain: 'github.com/BubbleBrainBB/BB-Video', category: 'WebGL光效应几何场与暖灰颗粒平涂矢量视觉风格参考' },
  { domain: 'github.com/sirdath/frontendmaxxing', category: '帧确定性文字动效手册（50+技法 + 授权雷区：GSAP v3.13全免费/typed.js GPL-3.0/Motion splitText付费）' },
  { domain: 'github.com/calesthio/generative-media-skills', category: 'MIT GSAP帧可寻址时间线、SVG绘制变形与FLIP连续转场Skill' },
  { domain: 'github.com/Codeptor/ascii-dither-shader', category: 'WebGL2全屏后处理管线与半调/抖动Shader Agent Skill' },
  { domain: 'github.com/freshtechbro/claudedesignskills', category: 'MIT Three.js WebGL/WebGPU入门与InstancedMesh/6大常见坑点Skill' },
  { domain: 'github.com/JularDepick/Agent-Video-Driver', category: 'Remotion + HyperFrames无视频模型脚本化出片Skill' },
])

export const STREETVIEW_MODELING_PRIORITY = Object.freeze([
  { priority: 1, source: 'Google Maps / 3D Street View', when: '已明确具体地点、方位或真实街景地标时优先检索多视角街景参考' },
  { priority: 2, source: 'OpenStreetMap / 卫星与等高线图', when: '核对道路宽度、建筑轮廓与朝向比例' },
  { priority: 3, source: '公开实拍摄影与建筑图库', when: '补充立面材质、光照氛围与细节纹理' },
])

/**
 * Policy configuration for Cross-End AI Collaboration (ChatGPT / Gemini Web Bridge
 * + optional headless CLI channel such as google-gemini/gemini-cli).
 * Ready to bind directly once the user provides their standalone web-bridge script.
 */
export const CROSS_END_AI_POLICY = Object.freeze({
  status: 'integrated-webchannel-and-loop',
  webChannels: Object.freeze({
    module: 'lib/multi-ai-webchannel.js',
    ports: Object.freeze({ gpt: 9225, gemini: 9224, doubao: 9223 }),
    probeMode: '/json/list + target host verification',
    exitCodes: Object.freeze({ ok: 0, notReadyOrLoggedOut: 2, sendFailed: 3, timeout: 4, shortReply: 5 }),
  }),
  loopEngine: Object.freeze({
    module: 'lib/multi-ai-loop.js',
    reviewerReadOnly: true,
    quotaStopRule: 'exitCode !== 0 && log regex match',
    resumeStrategy: 'round-(N-1) review or latest existing review',
  }),
  sessionTurnWindow: Object.freeze({ min: 15, max: 30, resetOnTaskComplete: true }),
  gptRules: Object.freeze({
    maxUploadImagesPerMessage: 2,
    overflowStrategy: 'categorize-and-zip',
    storageLimitMb: 500,
    cleanupOnFull: 'evict-oldest-unused',
    continueWithoutDataAnalysis: true,
    resetSessionOnFatalError: true,
  }),
  imageGenerationRules: Object.freeze({
    dailyGeneralModel: { id: 'banana', strengths: '速度快、无明确日额度限制', useFor: '日常/通用生图' },
    animeModel: { id: 'image-2.5', dailyQuota: 2, strengths: '二次元动漫深度优化、质量高', useFor: '二次元/动漫关键帧与海报' },
    exhaustionFallback: 'use-other-model-with-img2img-style-lock',
  }),
  headlessCliChannels: Object.freeze({
    'gemini-cli': Object.freeze({
      id: 'gemini-cli',
      repo: 'https://github.com/google-gemini/gemini-cli',
      license: 'Apache-2.0',
      command: 'gemini',
      supportedFormats: Object.freeze(['text', 'json', 'stream-json']),
      defaultFormat: 'json',
      authNote: '可复用本机已缓存 Google 登录；无缓存环境需 GEMINI_API_KEY 或 Vertex AI',
      mcpHeadlessCaveat: '非交互 -p 模式下需实测 MCP 连接状态（社区曾反馈 #26021）',
      role: 'supplementary-reasoning-code-analysis',
      replacesWebBridge: false,
    }),
  }),
})

export function buildAestheticSearchGuide({ comprehensive = true, hasRealLocation = false } = {}) {
  return {
    ok: true,
    comprehensiveWebSearch: Boolean(comprehensive),
    workflow: AESTHETIC_SEARCH_WORKFLOW,
    referenceSources: REFERENCE_DESIGN_SOURCES,
    streetViewPriority: hasRealLocation ? STREETVIEW_MODELING_PRIORITY : STREETVIEW_MODELING_PRIORITY.slice(0, 1),
    crossEndAiPolicy: CROSS_END_AI_POLICY,
  }
}
