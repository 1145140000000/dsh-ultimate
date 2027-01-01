/**
 * dsh-svg-motion/semantic-motion-mapper.js
 *
 * 普通用户口语化/模糊需求 → 高阶 AE 动效自动翻译表（12 大高频场景）。
 * 即使提示词只有简短一句话（如“做个宇宙感”“燃一点”“做个聊天视频”），
 * 也能自动映射到对应的 6 大类工作流、运镜语言、缓动曲线与避坑底线。
 */

export const SEMANTIC_MOTION_RULES = Object.freeze([
  {
    id: 'sci-fi-cosmos',
    expressionDimension: '3d-staggered',
    triggers: ['宇宙', '星空', '科幻', '太空', '星河', '未来', '银河', 'space', 'cosmos', 'sci-fi'],
    label: '宇宙 / 科幻 / 未来感',
    workflowIds: ['space-warp-3d-lyrics', '3d-dof-text-flythrough'],
    cameraGrammar: '3D 摄像机持续 Z 轴推拉 + 旋转星轨速度拉伸 + 景深焦距锁定（|z - focusZ| 动态模糊）',
    visualGrammar: '主视觉/星球主体必须抠像去黑框，3D 轨道环分前后 Z 层包裹；配等宽英文数字角标',
    easing: 'Expo Out / 陡峭 S 曲线甩镜',
    forbid: ['静止星空底图', '四角贴矩形图片'],
  },
  {
    id: 'hype-beat-hypercut',
    expressionDimension: '2d-hypercut',
    triggers: ['燃', '卡点', '电音', '炸裂', '高潮', '节奏', '踩点', '黑白闪', '黑白帧', '闪帧', 'impact frame', 'hypercut', 'beat', 'edm'],
    label: '燃向 / 鼓点卡点 / 高潮混剪',
    workflowIds: ['card-wipe-text-morph-rgb', 'elastic-shape-smear-reveal'],
    cameraGrammar: '0.5–1.2s 高频硬切 + 鼓点瞬态镜头微震（Wiggle）+ ae-whip 速度曲线',
    visualGrammar: 'Card Wipe 25×25 矩阵重组 + 错帧描边 + RGB 三通道色散 + 扇形残影甩出主标题',
    easing: 'Expo Out + Overshoot 弹性回弹',
    forbid: ['单镜停留超过 2.5 秒', '线性匀速移动'],
  },
  {
    id: 'chat-ui-drama',
    triggers: ['搞笑', '聊天', '吐槽', '微信', 'qq', 'gemini', 'chatgpt', 'discord', '对话', '剧场', '段子'],
    label: '搞笑 / 聊天 / 对话剧场',
    workflowIds: ['chat-ui-typewriter-drama'],
    cameraGrammar: '竖屏拟真软件 UI 卡片 + 列表随新消息平滑上推滚动',
    visualGrammar: '优先调用 svg_motion_chat_ui（6 大软件主题）：输入框敲字→发送上推→思考三点→流式打字→报错/荧光高亮→底部角色表情反应区',
    easing: 'Spring 气泡弹出 + 打字机逐字节拍',
    forbid: ['干巴巴纯黑底白字念台词'],
  },
  {
    id: 'anime-magazine-collage',
    expressionDimension: 'hybrid',
    triggers: ['二次元', '立绘', '拼贴', '杂志', '海报', '潮酷', '构成主义', '克莱因蓝', 'anime', 'collage'],
    label: '二次元 / 拼贴 / 杂志感',
    workflowIds: ['anime-magazine-3d-collage-reverse', 'constructivist-klein-collage', 'cobalt-wavy-split-card'],
    cameraGrammar: '3D 卡片倾斜层叠 + 中心向四周先快后慢爆出 + 1–2 帧抽帧频闪 + 时间倒流回溯',
    visualGrammar: '人物高精 RGBA 抠像 + 吸色极简外框 + 水平翻转眼部特写条 + 3D 拍立得卡片 + 锯齿波浪星',
    easing: 'Expo Out + 抽帧硬切',
    forbid: ['未抠像方框直接盖字', '文字遮挡角色面部'],
  },
  {
    id: 'manga-wall-mad',
    expressionDimension: '3d-staggered',
    triggers: ['漫画', '回忆', '漫剪', 'mad', '热血', '分镜墙', '火影', 'manga'],
    label: '漫画分镜墙 / 热血回忆 MAD',
    workflowIds: ['3d-manga-wall-dof-mad'],
    cameraGrammar: '3D 摄像机在多层 Z 深度漫画卡片间推近与横摇 + 真实 DOF 景深逐张聚焦',
    visualGrammar: '高反差青灰/黑白单色调色 + 胶片竖向划痕 + 暗角 + 切片闪切过渡',
    easing: '陡峭 S 曲线横摇推镜',
    forbid: ['全片平面幻灯片翻页'],
  },
  {
    id: 'cute-chibi-bounce',
    expressionDimension: '2d-hypercut',
    triggers: ['可爱', '萌', 'q版', '表情包', '治愈', '甜', '元气', 'cute', 'chibi', 'kawaii'],
    label: '可爱 / Q版 / 萌系卡点',
    workflowIds: ['chibi-checkerboard-squash-mv'],
    cameraGrammar: '轻快节拍弹跳 + 循环滚动背景',
    visualGrammar: '青白/马卡龙细纹棋盘格滚动 + 云朵星月固定边框 + 头像体积守恒挤压弹跳 + 背景半透明放大残影 + 粗圆体白描边歌词',
    easing: 'Elastic / Squash & Stretch 挤压回弹',
    forbid: ['重度故障撕裂', '暗黑血腥滤镜'],
  },
  {
    id: 'explainer-tech-clean',
    expressionDimension: '3d-staggered',
    triggers: ['科普', '教程', '介绍', '产品', '数据', '汇报', '极简', '高级感', 'apple', 'explainer', 'product'],
    label: '科普 / 教程 / 产品高级感',
    workflowIds: ['3d-folded-card-lockup', 'angled-matte-window', 'hierarchy-trim-petals'],
    cameraGrammar: 'Anti-AI-Camera 2.5D 运镜（微缩背景+景深虚化+前景悬浮 Pop-Out 玻璃卡片）',
    visualGrammar: '严格三色锁 + WCAG 高对比度排版 + 超粗主标题配 12px 等宽微标签 + Trim Paths 路径描绘',
    easing: 'Apple Keynote / Fluent 阻尼弹簧',
    forbid: ['强闪白屏', '花哨故障干扰阅读'],
  },
  {
    id: 'live-action-spatial-reveal',
    triggers: ['实拍', 'vlog', '街景', '走路', '旅行', '风景', '探店', '实景', '路牌'],
    label: '实景 / Vlog / 空间跟踪转场',
    workflowIds: ['3d-camera-tracked-tile-matte-reveal', 'corner-pin-sign-replacement'],
    cameraGrammar: '3D 摄像机反求跟踪 / 四点单应性透视边角定位（Corner Pin）',
    visualGrammar: '3D 透视方块错峰遮罩拼合开场，或无缝替换实景路牌/屏幕并开启运动模糊',
    easing: '平滑跟踪 + 运动模糊匹配',
    forbid: ['硬贴不跟镜头晃动的悬浮贴纸'],
  },
  {
    id: 'static-photo-to-3d',
    triggers: ['照片动起来', '静图', '插画动', '立体化', '视差', '2d转3d', 'parallax', 'depth'],
    label: '静图变活 / 2D 转 3D 视差',
    workflowIds: ['depth-map-2d-to-3d-parallax', '3d-subject-cutout-z-occlusion'],
    cameraGrammar: '深度图（Depth Map）驱动首尾闭环 3D 视差摆动',
    visualGrammar: '前景人物 RGBA 抠像独立分层 + 背景 Displacement Map 置换 + Motion Tile 镜像边缘消除黑边',
    easing: '首尾一致正弦/缓动闭环',
    forbid: ['四周露出位移黑边', '人物与背景黏连撕裂'],
  },
  {
    id: 'shatter-impact-break',
    triggers: ['崩坏', '破碎', '碎裂', '炸开', '冲击', '破防', 'shatter', 'break'],
    label: '物理破碎 / 文字局部崩坏',
    workflowIds: ['masked-shatter-disintegration'],
    cameraGrammar: '爆发瞬间加 Wiggle 相机微震动脉冲',
    visualGrammar: '蒙版渐变精确控制局部碎裂区域 + 大块/细末双层玻璃碎片 + 边缘 Bevel 立体倒角',
    easing: '瞬间爆发冲量 + 零重力漂浮扩散',
    forbid: ['整屏糊掉看不清主体'],
  },
  {
    id: 'cyber-glitch-retro',
    expressionDimension: '2d-hypercut',
    triggers: ['赛博', '故障', '复古', '暗黑', '鬼畜', '像素', 'glitch', 'cyber', 'retro'],
    label: '赛博 / 故障 / 复古暗黑',
    workflowIds: ['glitch-invert-box-montage'],
    cameraGrammar: '高频硬切 + 扫描线水平错位撕裂',
    visualGrammar: '粗颗粒黑白噪点底 + 局部矩形负片反色框（Invert Box）+ 黄蓝高饱和单色短切 + 胶片齿孔',
    easing: '阶梯/抽帧跳变',
    forbid: ['柔美慢速淡入淡出'],
  },
  {
    id: 'magic-portal-vfx',
    triggers: ['传送门', '魔法', '奇幻', '异世界', '特效', '电弧', '光效', 'portal', 'vfx'],
    label: '奇幻传送门 / 实景能量 VFX',
    workflowIds: ['3d-tracked-electric-portal-vfx'],
    cameraGrammar: '3D 空间地面坐标锁定随镜头自然透视放大',
    visualGrammar: 'Turbulent Displace 沸腾有机遮罩 + 多层 Saber 蓝光电弧辉光 + 门内异世界合成 + 地面倒影与漂浮粒子',
    easing: 'Expo Out 中心爆裂展开',
    forbid: ['死板正圆描边贴图'],
  },
])

export function resolveSemanticMotionIntent(prompt = '') {
  const text = String(prompt || '').trim().toLowerCase()
  if (!text) return []
  const matches = []
  for (const rule of SEMANTIC_MOTION_RULES) {
    const hits = rule.triggers.filter((kw) => text.includes(kw.toLowerCase()))
    if (hits.length > 0) {
      matches.push({ ...rule, matchedKeywords: hits, score: hits.length })
    }
  }
  matches.sort((a, b) => b.score - a.score)
  return matches
}
