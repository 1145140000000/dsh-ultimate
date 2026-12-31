/**
 * 13 种可复用视频视觉风格卡 & 情绪-动效参数映射库
 *
 * 方法论：先定造型、色彩、材质、构图、光影，再填故事内容；
 * 先生成并锁定关键帧，再通过图生视频赋予克制、可保持的动作。
 */

import { clampValue, sanitizeNumber, sanitizeObject, sanitizeString } from './core/spec-engine.js'

const clone = (v) => JSON.parse(JSON.stringify(v))
const clamp = (v, min, max) => clampValue(v, min, max)

export const EMOTION_MOTION_PRESETS = Object.freeze({
  'calm-trustworthy': {
    id: 'calm-trustworthy',
    label: '安定、可信',
    visualHints: '较低色彩噪声、稳定网格、清晰对比、克制材质',
    motion: { ease: 'smoothstep', speed: 0.35, amplitude: 0.18, overshoot: 0.02, damping: 0.92, blur: 0.08, delayMs: 60, parallax: 0.08 },
    suitableFor: '科普讲解、品牌定调、正面肖像、东方清透群像',
    unsuitableFor: '强鼓点快切、高冲突预告片',
  },
  'light-nimble': {
    id: 'light-nimble',
    label: '轻盈、灵巧',
    visualHints: '明亮留白、轻薄形体、较细线条',
    motion: { ease: 'cubic-out', speed: 0.55, amplitude: 0.28, overshoot: 0.06, damping: 0.84, blur: 0.12, delayMs: 40, parallax: 0.14 },
    suitableFor: '水粉插画、剪纸拼贴、繁花漂浮、微幅摆动',
    unsuitableFor: '厚重工业质感、强压迫感镜头',
  },
  'powerful-decisive': {
    id: 'powerful-decisive',
    label: '有力量、果断',
    visualHints: '明确轮廓、强层级、聚焦的强调色',
    motion: { ease: 'expo-out', speed: 0.82, amplitude: 0.55, overshoot: 0.14, damping: 0.78, blur: 0.32, delayMs: 20, parallax: 0.2 },
    suitableFor: '先锋图形、强剪影对照、定格反应动作',
    unsuitableFor: '静态冥想氛围、极度柔和舒缓叙事',
  },
  'mysterious-immersive': {
    id: 'mysterious-immersive',
    label: '神秘、沉浸',
    visualHints: '深色环境、层次纵深、局部光源',
    motion: { ease: 'sine-in-out', speed: 0.25, amplitude: 0.15, overshoot: 0.0, damping: 0.96, blur: 0.14, delayMs: 100, parallax: 0.18 },
    suitableFor: '暗夜荧光森林、有机生物发光、缓慢极光与微距推移',
    unsuitableFor: '高频闪烁、搞笑夸张反应',
  },
  'warm-approachable': {
    id: 'warm-approachable',
    label: '温暖、亲近',
    visualHints: '柔和暖色、可触材质、自然比例',
    motion: { ease: 'smoothstep', speed: 0.4, amplitude: 0.22, overshoot: 0.04, damping: 0.88, blur: 0.1, delayMs: 50, parallax: 0.1 },
    suitableFor: '手工布偶、复古赛璐璐、日常室内生活场景',
    unsuitableFor: '冷峻极简科技、强对比机械硬切',
  },
})

export const VISUAL_STYLE_CARDS = Object.freeze([
  {
    id: '01-gouache-illustration',
    code: '01',
    name: '现代艺术水粉插画风',
    coreIdentity: '纯净克制的互补色、几何化大色块、个性造型与非对称留白；手绘边缘、轻干笔和细密排线共同构成辨识度。',
    controls: '夸张但非幼态的五官；纤细四肢与宽松大廓形形成反差；鲜明纯净的撞色；自然白背景、非对称平衡与充足负空间；水粉和彩色铅笔混合媒介，弱化立体光影。',
    moodInference: '鲜活、轻盈，带有独立艺术气质；留白与克制阴影缓和撞色的拥挤感。',
    emotionPreset: 'light-nimble',
    stylePrompt: '现代欧洲独立艺术插画，平面设计感的手绘水粉与彩色铅笔混合媒介，鲜明纯净且克制的互补色，大面积几何色块、不规则手绘边缘、轻微干笔纹理与细密铅笔排线；个性化非幼态造型，纤细线条与宽松廓形形成反差，自然白底、非对称平衡、充足负空间，弱化立体光影。',
    i2vMotion: '发丝或衣摆轻轻摆动，小元素缓慢飘移；镜头极轻微平移或推近。保持色块、轮廓、干笔与排线稳定。',
    continuityLock: '锁定纯净互补色、暖白留白、非对称构图、轻干笔与细排线。',
    avoidList: ['泛黄复古调', '灰雾复古调', '厚纸纹', '儿童绘本', '日漫', 'Q版', '光滑矢量图', '塑料 3D', '强写实光影'],
    motionMapping: {
      base: 'collage',
      intensity: 0.46,
      palette: ['#FAF8F3', '#2B4C7E', '#E86A4A', '#1E242B'],
      motion: { ease: 'cubic-out', overshoot: 0.06, blur: 0.08 },
      typography: { scale: 1.02, tracking: 0.025 },
      transitions: ['soft-dissolve', 'masked-reveal', 'hard-cut'],
      render: { motionBlurSamples: 1, grain: 0.08 },
    },
  },
  {
    id: '02-felt-puppet-stopmotion',
    code: '02',
    name: '手工织物布偶定格动画风',
    coreIdentity: '针毡羊毛、缝制织物与微缩实景形成鲜明纤维反差，配以有标志性轮廓的手工布偶。',
    controls: '立体眼球、略不对称雕塑五官、标志性发型或头饰；蓬松羊毛、柔软毛毡、粗织棉麻、手工缝线与微型服装；鲜明主色搭少量对比色；柔和自然侧光、真实接触阴影及适度浅景深。',
    moodInference: '亲切、奇趣且略带诗意，手作质感使微缩场景显得可触。',
    emotionPreset: 'warm-approachable',
    stylePrompt: '高品质欧洲独立手工布偶定格动画质感，羊毛针毡雕塑与手缝布艺角色，标志性发型、立体眼球、略不对称的雕塑五官；蓬松羊毛、柔软毛毡、粗织棉麻与缝线细节形成哑光纤维反差，鲜明主色点缀少量对比色，微缩实景布景，柔和自然侧光、真实接触阴影、适度浅景深。',
    i2vMotion: '轻微定格顿帧；布偶缓慢侧目、细微调整姿态；纤维小物或云状道具轻颤。',
    continuityLock: '锁定可辨纤维、手缝线、布偶轮廓、微缩布景及柔和侧光。',
    avoidList: ['光滑塑料', '商业 3D', '机械绒毛', '被抹平的纤维', '泛黄滤镜'],
    motionMapping: {
      base: 'collage',
      intensity: 0.52,
      palette: ['#EAE3D5', '#D25C3E', '#3A6B7C', '#2A2522'],
      motion: { ease: 'smoothstep', overshoot: 0.04, blur: 0.05 },
      typography: { scale: 1.0, tracking: 0.02 },
      transitions: ['hard-cut', 'soft-dissolve'],
      render: { motionBlurSamples: 1, grain: 0.16 },
    },
  },
  {
    id: '03-clay-stopmotion',
    code: '03',
    name: '手工雕塑黏土定格动画风',
    coreIdentity: '夸张而非幼态的几何五官、哑光手捏黏土表面与荒诞表演构成手工定格感。',
    controls: '细长脖颈、不对称圆眼、粗眉、雕塑式鼻子、简洁嘴型与雕刻发束；哑光黏土、轻微手捏痕迹；纯净色块冷暖对照；真实微缩布景、柔和侧光、接触阴影和适度浅景深。',
    moodInference: '古怪、幽默且带戏剧感；夸张表演不等同于幼态萌系。',
    emotionPreset: 'powerful-decisive',
    stylePrompt: '欧洲独立艺术黏土定格动画风，夸张但非幼态的比例，细长脖颈、不对称圆眼、粗眉与雕塑式鼻子，雕刻发束和简洁嘴型；哑光手捏黏土、微痕与自然红晕，纯净色块冷暖对照，真实微缩布景、柔和侧光、接触阴影与适度浅景深。',
    i2vMotion: '轻微转头或眨眼，以短促但克制的肢体动作做一次反应；头发或衣物轻微定格式摆动。',
    continuityLock: '锁定不对称五官、哑光黏土与微缩实景；防止黏土形体在动作中融化变形。',
    avoidList: ['光滑塑料', '商业 3D', '通用萌系脸', '黏土融化变形'],
    motionMapping: {
      base: 'collage',
      intensity: 0.58,
      palette: ['#E8DEC8', '#C8523B', '#3E6B89', '#25211E'],
      motion: { ease: 'back-out', overshoot: 0.1, blur: 0.04 },
      typography: { scale: 1.03, tracking: 0.025 },
      transitions: ['hard-cut', 'sticker-pop'],
      render: { motionBlurSamples: 1, grain: 0.14 },
    },
  },
  {
    id: '04-surreal-naturalism',
    code: '04',
    name: '超现实自然主义电影摄影风',
    coreIdentity: '以真实摄影质感呈现不可能的奇幻事物，通过人与巨型生物的尺度反差制造奇观，而非依赖魔法光效。',
    controls: '真实皮肤、动物毛发、织物与物理空间；人物自然松弛，巨型主体局部出框；明亮户外日光、柔和侧光、轻微胶片感；平视近景或中近景。',
    moodInference: '平静亲近又有奇观感；可信的自然光使超现实场景显得克制、可触。',
    emotionPreset: 'calm-trustworthy',
    stylePrompt: '超现实自然主义电影摄影，真实皮肤、动物毛发、织物与物理空间；自然松弛的人物与巨型生物并置，以尺度反差呈现奇观，不用魔法光效。明亮户外日光、柔和侧光、轻微胶片质感，平视近景，巨型主体局部出框。',
    i2vMotion: '巨型生物缓慢呼吸或轻微转头；发丝、草叶随风轻动；镜头缓慢平移，保持平视尺度关系与自然光线。',
    continuityLock: '锁定真实摄影质感、物理空间、人与巨物比例、自然日光。',
    avoidList: ['商业 CG', '游戏渲染', '塑料皮肤', '机械毛发', '魔法光效', '过度 HDR'],
    motionMapping: {
      base: 'restrained',
      intensity: 0.36,
      palette: ['#DCE3E8', '#526A5C', '#C79B6E', '#1E2326'],
      motion: { ease: 'smoothstep', overshoot: 0.02, blur: 0.16 },
      typography: { scale: 0.98, tracking: 0.02 },
      transitions: ['soft-dissolve', 'depth-pan'],
      render: { motionBlurSamples: 2, grain: 0.14 },
    },
  },
  {
    id: '05-bioluminescent-organic',
    code: '05',
    name: '有机生物发光奇幻电影风',
    coreIdentity: '可信有机结构承载组织内部的微小生物光，光线透过半透明材质照亮湿润生态，形成冷青环境与暖金主体的电影感。',
    controls: '柔软羽毛、半透明花瓣、植物纤维与细密绒毛；深青环境、珍珠白与琥珀金主体、少量珊瑚橙；湿润苔藓、水面反射与克制景深。形态遵循自然生长逻辑。',
    moodInference: '幽静、神秘而亲近自然，微光带来温柔奇异感。',
    emotionPreset: 'mysterious-immersive',
    stylePrompt: '电影级有机生物幻想，融合真实自然生态与微距电影摄影；可信有机结构由柔软羽毛、半透明花瓣、植物纤维和细密绒毛构成，微小生物光藏于组织内部并透光照亮周围；深青绿色环境、珍珠白与琥珀金主体、少量珊瑚橙，湿润苔藓、水面反射、克制景深。',
    i2vMotion: '生物缓慢呼吸，羽毛或叶片状组织轻柔舒展；内部微光自然起伏并照亮近旁苔藓；水面轻微流动或反射晃动，镜头克制微距缓移。',
    continuityLock: '锁定有机结构、半透明纤维材质、组织内生物光和冷暖关系。',
    avoidList: ['廉价霓虹', '游戏特效', '机械翅膀', '塑料材质', '过曝粒子'],
    motionMapping: {
      base: 'restrained',
      intensity: 0.44,
      palette: ['#0A2328', '#154448', '#F2C166', '#F4F1EA'],
      motion: { ease: 'smoothstep', overshoot: 0.01, blur: 0.18 },
      typography: { scale: 1.0, tracking: 0.03 },
      transitions: ['soft-dissolve', 'masked-reveal'],
      render: { motionBlurSamples: 3, grain: 0.1 },
    },
  },
  {
    id: '06-avant-garde-graphic',
    code: '06',
    name: '先锋图形艺术动画风',
    coreIdentity: '极端身体比例、弧形几何剪影与高对比平面色块；夸张透视和尺度反差增强戏剧性。',
    controls: '深靛蓝、午夜黑、珊瑚红、橙黄，局部蓝紫渐变；大胆弧形轮廓、富情绪的眼睛、弧直对比；以形状、疏密、纵横节奏和负空间组织画面，局部干笔刷痕。',
    moodInference: '戏剧张力、奇异感，尺度反差可能带来压迫感。',
    emotionPreset: 'powerful-decisive',
    stylePrompt: '先锋欧美独立二维动画风，大胆几何剪影、弧形轮廓与极端比例，夸张透视和富情绪的眼睛；深靛蓝、午夜黑、珊瑚红、橙黄高对比平面色块，局部蓝紫渐变，点缀干笔刷痕与粗细变化的手绘纹理，以疏密节奏和负空间构成戏剧画面。',
    i2vMotion: '主体轮廓轻微摆动、眼睛缓慢眨动或视线微移；前后景低幅度分层视差移动。',
    continuityLock: '锁定剪影、比例、色块边界及局部刷痕。',
    avoidList: ['写实 3D', '普通矢量', '儿童卡通', '复杂毛发', '无意义装饰', '形体融化', '比例突变'],
    motionMapping: {
      base: 'kinetic',
      intensity: 0.78,
      palette: ['#0B0F26', '#1D295E', '#E85349', '#F4A236'],
      motion: { ease: 'expo-out', overshoot: 0.14, blur: 0.24 },
      typography: { scale: 1.1, tracking: -0.02 },
      transitions: ['hard-cut', 'whip-pan', 'masked-reveal'],
      render: { motionBlurSamples: 2, grain: 0.12 },
    },
  },
  {
    id: '07-dreamy-floral-illustration',
    code: '07',
    name: '梦幻繁花艺术插画风',
    coreIdentity: '柔润肌肤、细腻笔触与繁花满版构图相结合，人物与幻想植物、动物紧密交叠。',
    controls: '优雅修长人物、清透眼睛、细长脖颈、纤细手指与珊瑚红唇；波浪发丝、复古碎花纹样；晴空蓝、翡翠绿、象牙白、蜜桃粉、珊瑚红；巨型花朵、宽叶与枝条满版环绕，弱化透视和硬阴影。',
    moodInference: '浪漫、清透、梦幻而亲密，繁盛装饰感中仍保有柔和优雅。',
    emotionPreset: 'light-nimble',
    stylePrompt: '现代浪漫主义梦幻植物艺术插画，融合装饰性植物艺术与超现实童话，细腻水粉和彩色铅笔手绘笔触；修长优雅人物、柔润象牙白与蜜桃粉肌肤，波浪发丝与复古碎花纹样；晴空蓝、翡翠绿、象牙白、蜜桃粉和珊瑚红柔和交织，巨型花朵、宽叶与枝条满版环绕，弱化透视与硬阴影。',
    i2vMotion: '花瓣、宽叶轻摇；发丝和衣料微幅飘动；人物自然眨眼或手指轻动。',
    continuityLock: '锁定满版花卉、柔润肌肤和二维手绘笔触。',
    avoidList: ['真人摄影', '日漫脸', '幼态造型', '塑料 3D', '厚重油画颗粒', '金色描边', '泛黄滤镜', '廉价光效'],
    motionMapping: {
      base: 'restrained',
      intensity: 0.42,
      palette: ['#78B9D9', '#2E7D5B', '#F8E3D4', '#E55A52'],
      motion: { ease: 'smoothstep', overshoot: 0.04, blur: 0.08 },
      typography: { scale: 1.0, tracking: 0.03 },
      transitions: ['soft-dissolve', 'masked-reveal'],
      render: { motionBlurSamples: 2, grain: 0.08 },
    },
  },
  {
    id: '08-nocturnal-glow-forest',
    code: '08',
    name: '暗夜荧光森林手绘幻想风',
    coreIdentity: '深蓝夜色、青色极光般光带、近景深黑树木剪影与微小动物剪影，共同构成以环境为主角的幻想森林纵深。',
    controls: '深靛蓝、午夜蓝、冷紫、孔雀绿与青黑；树干、垂落植物构成前景框景，中景安排小比例动物，远景层层幽蓝森林；修长叶片、卷曲枝条、蓝紫花朵与半透明蕨类。',
    moodInference: '神秘、空灵、静谧而略带奇异感。',
    emotionPreset: 'mysterious-immersive',
    stylePrompt: '暗夜荧光森林幻想艺术，独立二维手绘动画背景，数字水粉与表现性绘画质感；深蓝夜色中青绿极光流动，深黑树干前景框景，修长奇异植物与层叠幽蓝森林，动物剪影细小，平面色块、丰富纵深，以环境为主体。',
    i2vMotion: '极光缓慢流动，溪水细微涟漪，植物轻摇，动物微微转头；动作轻微。',
    continuityLock: '锁定深蓝夜景、青绿光带、前景框景、森林纵深与小比例动物。',
    avoidList: ['日间阳光', '黄色阳光', '普通日系治愈动画', '人物大特写', '写实 3D', '商业游戏 CG', '塑料植被', '过量粒子'],
    motionMapping: {
      base: 'restrained',
      intensity: 0.34,
      palette: ['#070E24', '#162955', '#2DD4BF', '#6D5CAE'],
      motion: { ease: 'smoothstep', overshoot: 0.0, blur: 0.14 },
      typography: { scale: 0.98, tracking: 0.04 },
      transitions: ['soft-dissolve', 'depth-pan'],
      render: { motionBlurSamples: 2, grain: 0.1 },
    },
  },
  {
    id: '09-retro-euro-sculpture',
    code: '09',
    name: '复古欧洲雕塑感手绘动画风',
    coreIdentity: '冷感正面肖像、几何化雕塑五官、服饰纹样与哑光细笔触，构成复古欧洲独立艺术动画辨识度。',
    controls: '正面半身、人物与动物轮廓紧密交叠；半睁杏仁眼、雀斑、红润鼻尖与克制神情；橄榄绿、墨黑、象牙白、深朱红；蛋彩水粉般哑光细笔触，大面积低饱和单色背景。',
    moodInference: '冷静、克制、略带疏离与复古寓言感。',
    emotionPreset: 'calm-trustworthy',
    stylePrompt: '复古欧洲独立艺术动画，民间绘画与几何雕塑造型，正面半身肖像，艺术化比例、半睁杏仁眼、淡红鼻颊与细雀斑，克制神情；概括发型与几何服饰纹样，蛋彩水粉般哑光细笔触，橄榄绿、墨黑、象牙白、深朱红，动物与人物轮廓交叠，平滑面部对照细密羽毛织物。',
    i2vMotion: '固定正面肖像；人物轻微眨眼，动物缓慢呼吸、羽毛微动，背景枝叶轻摇。',
    continuityLock: '锁定正面半身构图、面部特征、色彩关系与哑光细笔触；避免毛孔写实化、纹样及面部漂移。',
    avoidList: ['真人摄影', '写实油画', '甜美日漫', '塑料 3D', '厚重油彩', '剪纸', '面部漂移'],
    motionMapping: {
      base: 'restrained',
      intensity: 0.28,
      palette: ['#5D6B4E', '#191B18', '#F2EDE2', '#8E2D24'],
      motion: { ease: 'smoothstep', overshoot: 0.0, blur: 0.04 },
      typography: { scale: 0.96, tracking: 0.045 },
      transitions: ['soft-dissolve', 'hard-cut'],
      render: { motionBlurSamples: 1, grain: 0.12 },
    },
  },
  {
    id: '10-eastern-translucent-3d',
    code: '10',
    name: '东方清透三维艺术动画风',
    coreIdentity: '清透风格化三维造型，以修长非写实比例、几何化服装廓形和极简浅色空间构成东方动画群像辨识度。',
    controls: '简洁立体五官、哑光肌肤、克制神态；交领、宽袖、长袍、披肩；柔软丝绸和半透明薄纱自然垂坠；月白、雾蓝、青绿点缀淡朱砂与灰紫；浅灰蓝背景、正面全身群像、柔和漫射光与地面微反射。',
    moodInference: '清雅、安定、含蓄而轻盈。',
    emotionPreset: 'calm-trustworthy',
    stylePrompt: '东方清透风格化三维艺术动画，融合中国古典雕塑与东方水墨意境；修长非写实比例，简洁立体五官、哑光肌肤与克制神态。交领、宽袖、长袍、披肩形成鲜明几何廓形，柔软丝绸与半透明薄纱自然垂坠。月白、雾蓝、青绿点缀淡朱砂与灰紫，浅灰蓝极简背景，正面全身群像，柔和漫射光、地面微反射。',
    i2vMotion: '角色缓慢平稳地向前行走，宽袖与薄纱随步伐轻摆；固定正面平视镜头。',
    continuityLock: '锁定角色人数、五官、服装廓形、配色、浅色背景与正面构图；防止变脸、服装结构漂移和人数变化。',
    avoidList: ['真人摄影', '网游式复杂铠甲', '幼态化', '浓妆', '塑料皮肤', '夸张魔法特效', '人数变化'],
    motionMapping: {
      base: 'restrained',
      intensity: 0.34,
      palette: ['#E2EAF0', '#90AABF', '#5E8C84', '#C46C5E'],
      motion: { ease: 'smoothstep', overshoot: 0.02, blur: 0.1 },
      typography: { scale: 1.0, tracking: 0.05 },
      transitions: ['soft-dissolve', 'masked-reveal'],
      render: { motionBlurSamples: 2, grain: 0.05 },
    },
  },
  {
    id: '11-paper-cutout-collage',
    code: '11',
    name: '手工剪纸拼贴动画风',
    coreIdentity: '真实彩纸纤维、手工撕切边缘与纸片叠层接触阴影，构成几何纸偶式二维拼贴动画。',
    controls: '几何化发型、纤细四肢、不规则服装轮廓、简洁有表现力的五官；彩纸纤维、裁切/撕纸边缘、折痕与不同厚度纸片；深海蓝、朱红、向日葵黄、墨绿、自然纸白；前中远景叠层和轻微接触阴影。',
    moodInference: '亲切、灵巧，略带复古独立动画气息。',
    emotionPreset: 'light-nimble',
    stylePrompt: '复古欧洲独立手工剪纸动画，几何化二维纸偶与彩纸拼贴，纤细四肢、不规则服装轮廓、简洁有表现力的五官；真实纸纤维、撕切边缘、折痕与不同厚度纸片叠层，形成前中远景和轻微接触阴影，鲜明配色，保持平面纸艺质感。',
    i2vMotion: '纸偶定格般轻微动作；人物手臂缓缓抬起，发丝/衣摆轻摆；道具缓慢移动，前中远景仅有轻微视差。',
    continuityLock: '锁定纸纤维、手工边缘、折痕、几何纸偶与二维语言。',
    avoidList: ['光滑矢量', '塑料 3D', '传统红色镂空窗花', '过度泛黄', '装饰边框'],
    motionMapping: {
      base: 'collage',
      intensity: 0.54,
      palette: ['#F5F1E6', '#163B63', '#D44234', '#EAB32B'],
      motion: { ease: 'back-out', overshoot: 0.08, blur: 0.04 },
      typography: { scale: 1.04, tracking: 0.03 },
      transitions: ['paper-cut', 'sticker-pop', 'hard-cut'],
      render: { motionBlurSamples: 1, grain: 0.18 },
    },
  },
  {
    id: '12-european-folk-sculpture',
    code: '12',
    name: '欧洲民间雕塑绘画风',
    coreIdentity: '几何化雕塑式人物、细腻织物笔触和冷色环境中的克制暖光，融合欧洲民间艺术与当代独立手绘动画。',
    controls: '圆弧身体、宽大斗篷、细长鼻、小而传神的眼睛、红润脸颊与安静神情；服饰圆点、菱格、植物纹样；哑光蛋彩、水粉与细腻油彩笔触；深青蓝、墨绿、青黑、灰白，局部朱红和暖橙；平面构成、柔和空间层次、弱化写实透视。',
    moodInference: '安静、质朴、神秘而带诗意，像克制的民间寓言。',
    emotionPreset: 'mysterious-immersive',
    stylePrompt: '欧洲民间艺术融合当代独立手绘动画，雕塑式几何人物、圆弧轮廓与宽大斗篷，细长鼻、小而传神的眼睛；服饰有手绘圆点、菱格与植物纹样。哑光蛋彩、水粉与细腻油彩笔触，深青蓝墨绿冷调中点缀朱红与暖橙光，平面构成、柔和层次，质朴诗意。',
    i2vMotion: '人物缓慢行进，斗篷轻摆；暖色灯光或水面倒影微微晃动。保持动作克制。',
    continuityLock: '锁定几何体块、面部特征、织物纹样、哑光手绘质感及冷暖关系。',
    avoidList: ['剪纸', '纸雕', '儿童绘本萌系', '日漫', '商业 3D', '过度写实', '厚蜡笔颗粒', '泛黄滤镜'],
    motionMapping: {
      base: 'restrained',
      intensity: 0.36,
      palette: ['#182C3A', '#264336', '#D44C38', '#E09248'],
      motion: { ease: 'smoothstep', overshoot: 0.02, blur: 0.08 },
      typography: { scale: 0.98, tracking: 0.035 },
      transitions: ['soft-dissolve', 'depth-pan'],
      render: { motionBlurSamples: 1, grain: 0.14 },
    },
  },
  {
    id: '13-vintage-cel-animation',
    code: '13',
    name: '复古手绘赛璐璐动画风',
    coreIdentity: '深棕手绘轮廓、有限暖色平涂与简洁阴影，搭配生活化室内手绘背景，呈现复古二维赛璐璐动画感。',
    controls: '传统动画勾线、鲜明角色轮廓、生活化幽默表情与自然肢体；木棕、芥末黄、砖红、橄榄绿、奶油白；室内生活场景、平视舞台式构图、人物与道具互动；细腻手绘背景与轻微胶片质感。',
    moodInference: '温暖、亲切，带有日常小幽默与轻松怀旧感。',
    emotionPreset: 'warm-approachable',
    stylePrompt: '复古手绘二维赛璐璐动画，传统手绘勾线与鲜明轮廓，有限暖色板平涂、简洁阴影、生活化自然表情和肢体；细腻手绘室内背景，平视舞台式构图，突出角色与道具互动，轻微胶片质感。',
    i2vMotion: '角色做轻微自然手势或短暂叹息；道具轻轻晃动，室内蒸汽缓缓上升。保持动作克制。',
    continuityLock: '锁定深棕轮廓、有限暖色平涂、简洁阴影、二维手绘背景与轻微胶片感。',
    avoidList: ['3D', '商业日漫大眼睛', '厚重颗粒', '复杂写实光影', '光滑矢量'],
    motionMapping: {
      base: 'collage',
      intensity: 0.45,
      palette: ['#F4EAD5', '#C99E3C', '#A94635', '#4E392C'],
      motion: { ease: 'smoothstep', overshoot: 0.04, blur: 0.06 },
      typography: { scale: 1.0, tracking: 0.02 },
      transitions: ['hard-cut', 'soft-dissolve'],
      render: { motionBlurSamples: 1, grain: 0.2 },
    },
  },
])

export function listVisualStyleCards() {
  return VISUAL_STYLE_CARDS.map(({ id, code, name, coreIdentity, moodInference, emotionPreset, motionMapping }) => ({
    id,
    code,
    name,
    coreIdentity,
    moodInference,
    emotionPreset,
    palette: [...motionMapping.palette],
  }))
}

export function resolveEmotionMotionPreset(emotionId = 'calm-trustworthy', overrides = {}) {
  const base = EMOTION_MOTION_PRESETS[emotionId]
  if (!base) {
    return { ok: false, error: `unknown emotion motion preset: ${emotionId}`, available: Object.keys(EMOTION_MOTION_PRESETS) }
  }
  const merged = {
    ...clone(base),
    motion: {
      ...base.motion,
      ...sanitizeObject(overrides?.motion),
    },
  }
  merged.motion.speed = sanitizeNumber(merged.motion.speed, { fallback: base.motion.speed, min: 0.05, max: 1.5 })
  merged.motion.amplitude = sanitizeNumber(merged.motion.amplitude, { fallback: base.motion.amplitude, min: 0.01, max: 1.0 })
  merged.motion.overshoot = sanitizeNumber(merged.motion.overshoot, { fallback: 0, min: 0, max: 0.5 })
  merged.motion.damping = sanitizeNumber(merged.motion.damping, { fallback: base.motion.damping, min: 0.3, max: 1.0 })
  return { ok: true, emotion: merged }
}

export function resolveVisualStyleCard(idOrCode, options = {}) {
  const key = sanitizeString(idOrCode, { fallback: '', maxLength: 160 }).toLowerCase()
  const normalizedCode = /^\d+$/.test(key) ? key.padStart(2, '0') : null
  const card = VISUAL_STYLE_CARDS.find(
    (c) =>
      c.id.toLowerCase() === key ||
      c.code === normalizedCode ||
      c.id.replace(/^\d+-/, '').toLowerCase() === key ||
      c.name === sanitizeString(idOrCode, { fallback: '', maxLength: 160 })
  )
  if (!card) {
    return {
      ok: false,
      error: `unknown visual style card: ${idOrCode}`,
      available: VISUAL_STYLE_CARDS.map((c) => `${c.code} (${c.id}: ${c.name})`),
    }
  }
  const emotionId = options.emotion || card.emotionPreset
  const emotionRes = resolveEmotionMotionPreset(emotionId, options.emotionOverrides || {})
  if (!emotionRes.ok) return emotionRes
  return {
    ok: true,
    card: clone(card),
    emotionMotion: emotionRes.emotion,
  }
}
