/**
 * dsh-svg-motion/ae-workflow-catalog.js
 *
 * 统一整理的 AE 导演工作流与动效手法分类目录（5 大类 · 19 套标准化工作流）。
 * 消除分散常量堆叠，供 aesthetic-director.js 与 svg_motion_reference_catalog 统一检索与复用。
 */

export const AE_WORKFLOW_CATEGORIES = Object.freeze([
  {
    id: 'kinetic-typography',
    name: '动态排版与文字特效',
    enName: 'Kinetic Typography & Text FX',
    description: '围绕歌词/标题节奏的 3D 空间穿梭、透视房间、卡片矩阵重组与留白嵌套排版。',
  },
  {
    id: '3d-camera-spatial',
    name: '3D 空间跟踪与景深视差',
    enName: '3D Camera Tracking & Spatial Parallax',
    description: '3D 摄像机反求、透视边角替换、深度图 2D→3D 视差摆动与主体抠像前后 Z 遮挡规范。',
  },
  {
    id: 'collage-graphic-layout',
    name: '拼贴平面、杂志版式与分屏',
    enName: 'Collage, Magazine Layout & Split-Screen',
    description: '构成主义拼贴、二次元杂志 3D 卡片、波浪分屏、胶片齿孔与斜切纹理视窗。',
  },
  {
    id: 'shatter-glitch-reveal',
    name: '物理破碎、故障风与弹性揭示',
    enName: 'Shatter, Glitch & Elastic Reveal',
    description: '蒙版可控碎片崩坏、高对比噪点故障反色快切与弹性落块扇形残影甩出。',
  },
  {
    id: 'vfx-portal-compositing',
    name: '能量光效与实景 VFX 合成',
    enName: 'Energy Glow & Live-Action VFX',
    description: '实拍镜头空间锚定、沸腾电弧能量环（Saber）与异世界遮罩合成。',
  },
  {
    id: 'ui-chat-storytelling',
    name: '拟真软件 UI 与聊天剧场演示',
    enName: 'Mockup UI & Chat Storytelling',
    description: '复刻 Gemini / 微信 / QQ / ChatGPT / Discord / iMessage 聊天页面，模拟发送上推、思考加载、流式打字机、荧光高亮与底部角色反应剧场。',
  },
])

export const AE_WORKFLOW_CATALOG = Object.freeze([
  // ── 1. 动态排版与文字特效（kinetic-typography） ──
  {
    id: '3d-perspective-room',
    category: 'kinetic-typography',
    sourceRef: '1000010487.mp4',
    name: '3D 透视房间与地面平躺文字',
    observedGrammar: '文字按地面与左右墙面三面正交透视排布，摄像机沿 Z 轴陡峭曲线推拉。',
    aeMethod: '开启文字 3D 开关，地面文字绕 X 轴旋转 75–90°，左右墙面文字绕 Y 轴旋转 ±75–90°，配合 3D 摄像机陡峭速度曲线沿 Z 轴推拉。',
    codeMapping: 'CSS perspective + transform-style: preserve-3d / 3D 单应性透视矩阵（对应 lyric-room-3d）。',
  },
  {
    id: 'hierarchy-trim-petals',
    category: 'kinetic-typography',
    sourceRef: '1000010487.mp4',
    name: '强反差留白嵌套 + 修剪路径波浪花瓣',
    observedGrammar: '主关键词超大字号+单一高纯点色，副句极小字号嵌在留白间隙，末尾波浪线沿路径发射粒子。',
    aeMethod: '主关键词超大字号+单一高纯点色，英文/副句极小字号嵌在留白间隙；末尾用 Trim Paths 画波浪线并沿线发射碎片粒子。',
    codeMapping: 'SVG stroke-dashoffset 路径绘制 + 2D 花瓣粒子（对应 lyric-petals-wave）。',
  },
  {
    id: 'space-warp-3d-lyrics',
    category: 'kinetic-typography',
    sourceRef: '1000010663.mp4',
    name: '3D 空间穿梭歌词排版（星轨 + 摄像机急转推拉）',
    observedGrammar: '纯黑宇宙星轨旋转与四角星芒闪烁；每句英文主歌词按不同 3D 空间坐标与 X/Y/Z 倾角排布，摄像机配合陡峭速度曲线在字句间 3D 甩镜穿梭，左下角保留稳定中文字幕。',
    aeMethod: '全文字开启 3D Layer + Null 绑定 3D Camera（陡峭 S 曲线急转推镜 + 180° Motion Blur）+ CC Star Burst/粒子星轨。',
    codeMapping: '3D 摄像机姿态插值（pos/rot）+ 速度拉伸星轨背景 + 前景稳定字幕层。',
  },
  {
    id: '3d-dof-text-flythrough',
    category: 'kinetic-typography',
    sourceRef: '1000010670.mp4',
    name: '3D 景深文字矩阵穿梭（35mm 摄像机 + 空对象 + DOF 焦距锁定）',
    observedGrammar: '十余组双语词组散布在 X/Y/Z 三维空间不同深度；35mm 摄像机父级绑定 Null 空对象，Z 轴推近并伴随 -90°→0° 旋转（F9 陡峭速度曲线），开启景深虚化并在结尾把焦距锁定到核心标语（可叠加粒子与光晕）。',
    aeMethod: '3D Layer 散布 + 35mm Camera + Null (Position Z + Z Rotation -90->0) + Camera DOF & Focus Distance 关键帧。',
    codeMapping: '3D 文本节点云 + 虚拟焦距景深模糊（|z - focusZ| 驱动高斯模糊半径）+ 摄像机 Z 轴推近旋转。',
  },
  {
    id: 'card-wipe-text-morph-rgb',
    category: 'kinetic-typography',
    sourceRef: '1000010677.mp4',
    name: '卡片擦除文字重组 + 错帧描边 + RGB 通道分离辉光（Card Wipe + Find Edges + Shift Channels）',
    observedGrammar: '渐变大字瞬间打散为 25×25 高彩方块矩阵并在 3D 空间抖动翻转，同时伴随错帧线框轮廓碎片与红绿蓝边缘色散，随后平滑重组为另一组渐变文字，周身带柔和暗角辉光。',
    aeMethod: '前后两句文字加 Gradient Ramp 分别预合成 → 前层加 Card Wipe（25×25 网格、随机时间 1、背面选后层、过渡 0→100 + XYZ 位置抖动 0→峰→0 F9 缓动）→ 复制中间层加 Fill 丰富色块 → 整体预合复制一层加 Find Edges（反转）并错后 5 帧 → 再预合复制 3 层用 Shift Channels 拆出 R/G/B 改 Screen 叠加 → 顶层 Adjustment Layer 加 Glow(350/0.8) + Noise(5)。',
    codeMapping: '双文字渐变贴图 25×25 网格分块（独立延迟+3D 翻转+XYZ 抖动归位）+ 错后 5 帧线框边缘层 + RGB 三通道分离 Screen 叠加 + 大半径软辉光与细噪点。',
  },

  // ── 2. 3D 空间跟踪与景深视差（3d-camera-spatial） ──
  {
    id: '3d-camera-tracked-tile-matte-reveal',
    category: '3d-camera-spatial',
    sourceRef: '1000010671.mp4',
    name: '3D 摄像机跟踪方块空间出场（3D Solid + 错峰时轴 + Alpha 轨道遮罩）',
    observedGrammar: '纯黑底色下，随前推实拍行走镜头（森林步道）的空间透视，按近景地面、左右植被、树干与树冠等不同 Z 深度依次弹出多个倾斜 3D 透视方块视窗，每个方块内部同步呈现对应透视区域的动态实景画面，最终拼合铺满全屏。',
    aeMethod: '3D Camera Tracker（勾选 Detailed Analysis）解算空间跟踪点 → 在不同景深平面选点右键 Create Solid and Camera 并微调 XYZ 角度与大小 → 错开各 3D Solid 图层入场时间 → 每层实拍素材置于对应 Solid 下方并开启 Alpha Track Matte 轨道遮罩。',
    codeMapping: '3D 摄像机位姿 / 单应性透视投影矩阵 + 分块矩形/梯形 polygon clip-path 错峰入场遮罩，底层同步播放同一路稳态前推实景视频。',
  },
  {
    id: 'corner-pin-sign-replacement',
    category: '3d-camera-spatial',
    sourceRef: '1000010673.mp4',
    name: '透视边角定位路牌/广告牌画面替换（Corner Pin + 预合成模板 + Keylight）',
    observedGrammar: '实拍街景中的高架路牌保持自然手持晃动与透视角度，牌面蓝底被无缝替换为二次元角色绿幕动画与标题排版，边缘透视与运动模糊完全贴合实景。',
    aeMethod: 'Track Motion 选 Perspective Corner Pin → 清晰帧对齐四角并拉大搜索框前后跟踪 → 建匹配底色纯色层应用跟踪目标 → Ctrl+Shift+C 预合成作模板 → 预合成内 Keylight 抠绿幕+叠字 → 主合成开 Motion Blur。',
    codeMapping: '四点单应性透视追踪（Homography / Corner Pin）+ RGBA 色键抠像 + 独立预合成画布透视变形贴图 + 运动模糊。',
  },
  {
    id: 'depth-map-2d-to-3d-parallax',
    category: '3d-camera-spatial',
    sourceRef: '1000010674.mp4',
    name: '平面图转 3D 立体视差空间（深度图 + 置换图 + 动态拼贴镜像去黑边）',
    observedGrammar: '将纵深感强烈的平面插画/实景与抠好的前景人物分层，画面产生柔和且首尾无缝循环的 3D 视差摆动，近景建筑与栏杆错位明显且四周无任何黑边。',
    aeMethod: 'Depth Scanner 生成远黑近亮深度图 → 色阶（Levels）拉大灰阶层次并预合成 → 原图加 Displacement Map 绑定深度图并给水平/垂直置换打首尾一致缓动关键帧 → 顶部加 Motion Tile（宽高 200 + Mirror Edges）消除黑边 → 叠入抠像前景人物层。',
    codeMapping: '深度灰度图驱动 UV 视差位移映射（Parallax Displacement）+ 首尾闭环缓动关键帧 + 镜像边缘填充（Mirror Padding）+ RGBA 抠像前景分层。',
  },
  {
    id: '3d-subject-cutout-z-occlusion',
    category: '3d-camera-spatial',
    sourceRef: 'workflows/video_3d_production',
    name: '主体 RGBA 抠像 + 真 3D 前后 Z 深度遮挡合成规范',
    observedGrammar: '实景或网络图片先抠出前景主体，置入中景 Z 平面，3D 轨道环/几何体按 z > subject_z 与 z < subject_z 拆层渲染形成真实前后遮挡，杜绝整张未抠图矩形硬贴。',
    aeMethod: 'Roto/Keylight 抠像分离主体 → 3D 空间建透视网格与地平线辉光 → 几何体按 Z 深度拆前后两层包裹主体（不遮挡核心识别区）。',
    codeMapping: 'RGBA 前景分离 + 3D 透视投影 + 深度排序双层遮挡渲染（THREE_D_COMPOSITING_RULES）。',
  },

  {
    id: '3d-manga-wall-dof-mad',
    category: '3d-camera-spatial',
    sourceRef: '1000009989.mp4',
    name: '3D 漫画墙景深穿梭 MAD（3D 分层去色分镜 + Camera DOF 逐张聚焦 + 胶片划痕）',
    observedGrammar:
      '青灰暗调黑白去色背景下，大量漫画分镜页与角色立绘卡片按不同 Z 深度与倾角铺陈在 3D 空间；3D 摄像机配合真实景深虚化（DOF）在卡片间推近、横摇与穿切，焦点所在卡片锐利清晰而前后景自然虚化，伴随胶片竖线划痕、暗角与墨迹/切片转场。',
    aeMethod:
      '素材去色提对比（Tint/Curves）→ 全部开启 3D Layer 散布不同 X/Y/Z 深度 → 建 35mm 3D Camera（开启 Depth of Field 与 Aperture）→ 关键帧驱动 Camera Position/POI 与 Focus Distance 逐张锁定主体 → 叠竖向胶片划痕、暗角与快速切片遮罩过渡。',
    codeMapping:
      '3D 透视相机位姿插值 + 按 |z - focusZ| 动态计算各层高斯模糊半径（模拟真实 DOF 景深）+ 高反差青灰单色 LUT + 竖向胶片噪点划痕。',
  },

  // ── 3. 拼贴平面、杂志版式与分屏（collage-graphic-layout） ──
  {
    id: 'angled-matte-window',
    category: 'collage-graphic-layout',
    sourceRef: '1000010487.mp4',
    name: '斜切纹理视窗与斜边排版',
    observedGrammar: '斜角多边形视窗内部叠纹理与蓝色调，标题沿斜边旋转对齐。',
    aeMethod: '使用轨道遮罩（Track Matte）或斜角多边形蒙版切出视窗，内部素材叠像素化/蓝色色调，标题沿斜边旋转对齐。',
    codeMapping: 'SVG <clipPath> 或 CSS clip-path: polygon(...)。',
  },
  {
    id: 'filmstrip-mirror-stamp',
    category: 'collage-graphic-layout',
    sourceRef: '1000010487.mp4',
    name: '胶片齿孔 + 灰度实景 + 镜像警示牌',
    observedGrammar: '胶片齿孔边框配合去色暗角实景底图，中心标牌弹性砸入，两侧镜像标签对称锁定。',
    aeMethod: 'Repeater 胶片齿孔边框 + 去色暗角实景底图 + overshoot-pop 弹性缩放砸入中心标牌 + 两侧 Scale X=-100% 镜像标签。',
    codeMapping: '对应 lyric-filmstrip-no 模板与 overshoot-pop 贝塞尔曲线。',
  },
  {
    id: '3d-folded-card-lockup',
    category: 'collage-graphic-layout',
    sourceRef: '1000010487.mp4',
    name: '3D 翻页夹角立体卡片 + 竖排锁扣条幅',
    observedGrammar: '双页 3D 图层沿中轴折出 V 字夹角投射真实阴影到深色桌面，中央压黑白反色竖排条幅。',
    aeMethod: '两页 3D 图层以中心轴折出 V 字夹角并开启 Cast Shadows 投射到深色桌面，中央压黑白反色竖排条幅锁定视线。',
    codeMapping: '3D 双平面夹角透视投影 + 中心竖排高对比遮罩条。',
  },
  {
    id: 'cobalt-wavy-split-card',
    category: 'collage-graphic-layout',
    sourceRef: '1000010662.mp4',
    name: '钴蓝波浪分屏 + 3D 折角卡片 + 螺旋刻度盘',
    observedGrammar: '黑底像素字引入 → 居中 S 形波浪网格分屏与十字准星 → 3D 卷角渐变卡片（带柔和投影）→ 倾斜椭圆放射线 → 8×13 钴蓝方块矩阵波浪 → 同心刻度盘与繁花曲线（Spirograph）→ 去色黑白复现收尾。',
    aeMethod: 'Wave Warp / 贝塞尔遮罩波浪分屏 + CC Page Turn 卡片卷角 + Polar Coordinates / Repeater 刻度环与繁花曲线。',
    codeMapping: 'SVG 波浪分屏路径 + 卷角渐变卡片 + 极坐标刻度与 Spirograph 参数曲线。',
  },
  {
    id: 'constructivist-klein-collage',
    category: 'collage-graphic-layout',
    sourceRef: '1000010665.mp4',
    name: '构成主义克莱因蓝拼贴海报（阈值山体 + 等高线稿 + 方形波浪星 + 粗环剪贴）',
    observedGrammar: '浅灰纸纹底 + 阈值山体剪影 + 等高线枯树线稿 + 克莱因蓝(#0B28FF)错位锯齿四角星 + 夜景圆环剪贴 + 最前景抠像主体。',
    aeMethod: '六层平面拼贴（纸纹噪点 / Threshold / Find Edges 去白底 / 1% 四角星+Square Wave / 粗描边圆环 Alpha Matte / 前景抠像主体）。',
    codeMapping: '多层 SVG/Canvas 混合叠加 + 阈值与边缘提取滤镜 + 方形波锯齿路径 + 环形 clipPath。',
    layers: [
      '背景质感层：浅灰纸纹（杂色 + 浮雕颗粒感）',
      '基底剪影层：实景山体/天际线经高反差阈值（Threshold）提取暗部轮廓并叠加浅灰',
      '中景线稿层：枯树/建筑/主体经黑白去色 + 等高线（Contour/Edge）提取纯线稿并去白底叠加',
      '核心故障星层：1% 星形比例四角星 + 方形波浪（Square Wave）锯齿边缘 + 错位克莱因蓝（#0B28FF）双层叠加 + 内部剪切水泥墙质感',
      '粗描边圆环层：粗环作为剪切蒙版，内部贴入夜景城市/纹理（点光/高对比）',
      '前景主体层：高精抠像主视觉置于最前景，周边点缀小四角星与细线构图',
    ],
  },
  {
    id: 'anime-magazine-3d-collage-reverse',
    category: 'collage-graphic-layout',
    sourceRef: '1000010676.mp4',
    name: '二次元杂志风 3D 拼贴排版 + 频闪抽帧 + 时间回溯循环（CC Jaws + 3D 卡片 + Time-Reverse）',
    observedGrammar: '吸取角色深浅同色系做底色与杂志外框，右下角放置抠像人物，左上角垫水平翻转白边眼部特写条，右下方叠两张 3D 倾斜拍立得卡片，中景散布 3D UI 信息卡与人物下层错落大字；所有元素从中心向四周先快后慢爆出并夹带 1–2 帧抽帧频闪，末尾时间倒流回溯收拢。',
    aeMethod: '抠像主体右下定位 → 吸色深底 + 浅色 CC Jaws(Height=0, Completion=94) 边框 → 复制人物切眼部蒙版+白描边+水平翻转 → 复制头部+白底预合开 3D 做拍立得卡 → 3D UI 信息卡与下层文字（不挡主体）→ 0s 收拢拉远 Z 轴→1s 展开（Expo Out 先快后慢）→ Ctrl+Shift+D 空 1–2 帧做频闪 → 整体预合成复制后 Time-Reverse Layer 实现时间回溯。',
    codeMapping: '同色系双层底框 + 局部裁剪描边特写条 + 3D 倾斜卡片/UI 浮层 + 中心向四周 Expo Out 爆出 + 随机 1–2 帧黑场/抽帧频闪 + 逆序时间轴回溯闭环。',
  },

  {
    id: 'chibi-checkerboard-squash-mv',
    category: 'collage-graphic-layout',
    sourceRef: '1000009766.mp4',
    name: 'Q版可爱风棋盘格卡点 MV（滚动纹理棋盘格 + 弹性挤压弹跳 + 半透明放大残影 + 描边卡点歌词）',
    observedGrammar:
      '高明度青白双色纹理棋盘格连续水平滚动，左下角固定云朵星月装饰边框；Q版透明抠像头像随节拍做弹性挤压弹跳（Squash & Stretch）与垂直拉伸下落，背景同步叠一层半透明放大版角色投影缩放淡出；粗圆体白描边歌词卡点弹出，结尾双份镜像淡出。',
    aeMethod:
      '偏移/表达式驱动纹理棋盘格背景循环滚动 → 固定前景云朵星月矢量框 → 抠像 Q 版表情层打 Scale/Position 弹性挤压关键帧（按节拍切换表情）→ 复制底层放大并降不透明度做背景投影 → 粗圆体加白描边与浅蓝投影卡点切字。',
    codeMapping:
      '双色细纹棋盘格 UV 滚动 + 固定矢量装饰框 + 弹性挤压形变矩阵（scaleX*scaleY≈1 体积守恒）+ 背景放大半透明投影层 + 描边卡点字幕。',
  },

  // ── 4. 物理破碎、故障风与弹性揭示（shatter-glitch-reveal） ──
  {
    id: 'elastic-shape-smear-reveal',
    category: 'shatter-glitch-reveal',
    sourceRef: '1000010669.mp4',
    name: '弹性落块 + 扇形残影拖尾展开（Logo/文字甩出）',
    observedGrammar: '高纯度圆角矩形弹跳挤压落地后高速旋转，向后拉出连续扇形/梯形运动拖尾并逐步铺满全屏，顺势甩出隐藏品牌字标。',
    aeMethod: 'Position/Scale 弹性关键帧 + Echo / 多重残影拖尾 + 遮罩同步揭示主文字。',
    codeMapping: 'Elastic 弹性落位 + 多帧残影扇形扫描填充 + Clip 揭示品牌字标。',
  },
  {
    id: 'glitch-invert-box-montage',
    category: 'shatter-glitch-reveal',
    sourceRef: '1000010668.mp4',
    name: '粗糙噪点故障快切 + 局部负片反色框 + 高饱和黄调混剪',
    observedGrammar: '粗颗粒黑白噪点底 + 黄蓝白故障文字 + 水平扫描线撕裂 + 实拍/影视片段内嵌局部矩形负片反色框（Invert Box）与高亮黄色滤镜卡点切换。',
    aeMethod: 'Turbulent Displace / Wave Warp 扫描撕裂 + 局部矩形 Invert 调整层 + Hue/Tint 高饱和黄色短切。',
    codeMapping: '颗粒噪点底 + 水平切片位移撕裂 + 局部矩形反色 ROI + 高饱和单色卡点滤镜。',
  },
  {
    id: 'masked-shatter-disintegration',
    category: 'shatter-glitch-reveal',
    sourceRef: '1000010675.mp4',
    name: '蒙版可控局部崩坏/碎片爆破（Shatter + Gradient Mask + 双层碎屑 + 震动）',
    observedGrammar: '主体（文字、Logo 或实物）保持清晰完整，仅在指定区域内瞬间裂解为大小两层不规则玻璃/多边形碎片向外飞散，边缘带立体倒角厚度并伴随爆发瞬间的镜头微震动。',
    aeMethod: '主体 Pre-compose 便于随时换图/换字 → 建隐藏纯色层 Mask 钢笔画触发区 → Shatter（Glass 图案 + Gravity=0 + Force 1 Radius 关键帧 + Gradient Layer 绑定 Mask 的 Effects & Masks，阈值 1%）→ 复制一层 Repeats=200 做细碎末 + Bevel and Emboss 立体边缘 → 顶层 Adjustment Layer 加 Wiggle-position 脉冲震动。',
    codeMapping: 'Voronoi/多边形网格切分 + 蒙版渐变阈值局部触发（未覆盖区保持静态完整）+ 双尺度粒子/刚体飞散（大块+细末）+ 边缘倒角高光 + 瞬态相机 Wiggle 脉冲。',
  },

  // ── 5. 能量光效与实景 VFX 合成（vfx-portal-compositing） ──
  {
    id: '3d-tracked-electric-portal-vfx',
    category: 'vfx-portal-compositing',
    sourceRef: '1000010679.mp4',
    name: '3D 摄像机跟踪空间电弧传送门（3D Camera Tracker + Turbulent Displace + Saber + 异世界合成）',
    observedGrammar: '冷暗紫灰调的实拍林间小路前推镜头中，路中央凭空撕开一座不规则沸腾电弧蓝光传送门；门内透出高对比晴朗草地异世界，门框带强辉光与地面蓝光倒影，周围飘浮发光粒子，且传送门严格锁定地面 3D 透视随镜头推近放大。',
    aeMethod: '3D Camera Tracker 解算前推镜头并在地面建 3D Solid 锚点 → 建 Portal Matte 合成（钢笔不规则 Mask + Turbulent Displace + time*150 Evolution 表达式 + Mask Path/Feather 爆开关键帧）→ Portal 合成内用 Matte 做 Alpha 遮罩透出第二段实景 → 复制建 Portal Light 合成加 Saber(Layer Masks) 设 Screen 贴合边缘 → 整体预合为 Portal Engine 叠地面倒影、粒子与冷暗调色。',
    codeMapping: '3D 摄像机前推透视投影 + 噪声扰动不规则有机遮罩（Turbulent Displace）展开动画 + 内外双实景世界合成 + 多层高斯辉光/电弧描边 + 地面反射光斑与漂浮粒子。',
  },

  // ── 6. 拟真软件 UI 与聊天剧场演示（ui-chat-storytelling） ──
  {
    id: 'chat-ui-typewriter-drama',
    category: 'ui-chat-storytelling',
    sourceRef: '1000010684.mp4',
    name: '拟真聊天 UI 剧场（多软件主题 + 发送上推 + 流式打字 + 荧光高亮 + 角色反应区）',
    observedGrammar:
      '竖屏黑底双行大字标题 + 顶部滑动弹幕；中景为高还原度的聊天软件卡片（Gemini/微信/QQ/ChatGPT/Discord/iMessage），底部输入框逐字输入后上推发送成用户气泡，触发「正在输入/自省」三点动画，随后流式逐字回复、弹出红色报错代码框、彩色荧光笔划线与模型切换芯片，底部同步嵌入 Q 版角色立绘表情反应框。',
    aeMethod:
      '绘制目标 App 拟真 UI 框架（顶栏/气泡/输入框）→ 打字机表达式逐字输出 + 红色报错/荧光高亮矩形动画 → 列表随新消息平滑上推滚动 → 底部固定/切换 Q 版透明立绘表情与「质变/玉玉了」标签 → 顶部加滚动弹幕层与双行大字标题。',
    codeMapping:
      '使用 chat-ui-presets.js（CHAT_APP_THEMES + buildChatTimelineScript + renderChatUiHtml）直接生成 6 大聊天软件 UI 与 window.renderFrame(t) 逐帧时间轴。',
  },
])

export function listAeWorkflowCategories() {
  return AE_WORKFLOW_CATEGORIES.map((cat) => {
    const items = AE_WORKFLOW_CATALOG.filter((w) => w.category === cat.id)
    return {
      ...cat,
      count: items.length,
      workflowIds: items.map((w) => w.id),
    }
  })
}

export function listAeWorkflows(categoryId) {
  if (categoryId) {
    return AE_WORKFLOW_CATALOG.filter((w) => w.category === categoryId)
  }
  return AE_WORKFLOW_CATALOG.slice()
}

export function getAeWorkflow(id) {
  const key = String(id || '').trim()
  return AE_WORKFLOW_CATALOG.find((w) => w.id === key || w.sourceRef === key) || null
}
