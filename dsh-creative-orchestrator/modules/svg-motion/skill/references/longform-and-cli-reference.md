# SVG Motion 按需参考：长视频、CLI 路径、12 类翻译表与可选复审流程

> 本文件由 `SVG_Motion_AI_Workflow_Master_Skill.md` 在 Round 12 瘦身时拆出，仅供按需查阅，不默认注入每次对话上下文。

## 可选子代理复审流程（Optional Reference — 非强制门禁）

仅在用户明确要求多模型/交叉审片，或复杂长片需要独立复核时按需使用以下分工；默认单轮交付不强制拉起子代理。

## 7. 多模型决策与执行架构

### 7.1 两层角色
**决策层**：更强的推理模型或 ChatGPT 类模型。负责拆解任务、判断视觉方向、制定计划、审查结果、处理跨模块冲突。

**执行层**：DeepSeek 或其他成本/速度适合的模型。负责按明确步骤生成代码、Prompt、素材清单、测试记录和修复方案。

流程：
```text
用户任务
  ↓
决策层：解析需求 / 设计简报 / 风险判断 / 任务分解
  ↓
执行层：生成 SVG/HTML/Prompt/配置/测试
  ↓
自动或人工验证：运行、截图、链接、时长、可读性
  ├─ 成功 → 决策层验收 → 交付
  └─ 失败 → 执行层定向修复（最多 2 次）
                  ↓ 仍失败
            返回决策层：错误、日志、尝试过的修复、待决策点
```

不要只传递“失败了”；必须传递可复现信息。所谓跑分选模型，必须使用用户认可的实际基准与任务类型，不得虚构模型排名。

### 7.2 标准任务对象
```json
{
  "task_id": "motion-001",
  "goal": "一句话目标",
  "deliverables": ["index.html", "assets/", "README.md"],
  "canvas": {"width": 1920, "height": 1080, "fps_target": 30, "duration_sec": 30},
  "style": {"mood": ["自然", "克制"], "palette": ["#F4F2ED", "#242824", "#C66D4E"]},
  "constraints": ["自包含", "无外部图片依赖"],
  "validation": ["浏览器打开", "文字可读", "动画时长符合"],
  "retry_limit": 2
}
```

### 7.3 失败回传格式
```text
状态：失败 / 部分成功
失败阶段：
复现步骤：
预期结果：
实际结果：
错误信息/控制台日志：
已尝试修复（最多两次）：
未解决原因或不确定项：
建议决策层选择：修复 / 降级方案 / 请求用户补充
```

### 7.4 模型配置原则
Agnes、DeepSeek、OpenCode、NVIDIA 或其他模型/服务应作为可配置 Provider，而不是写死在核心代码中。API Key 只保存在用户本地或安全的后端环境变量中，禁止硬编码进 HTML、公开仓库或前端代码。

建议统一配置字段：
```env
VISION_PROVIDER=agnes
VISION_API_KEY=
VISION_MODEL=
CHAT_PROVIDER=opencode
CHAT_API_KEY=
CHAT_MODEL=
REQUEST_TIMEOUT_MS=45000
MAX_RETRIES=2
```
以上仅是通用示例；不同服务的端点、鉴权头、模型 ID 和调用格式需以官方文档为准。浏览器前端不要直接暴露私钥。若需要在 UI 中配置，使用密码输入框并默认隐藏；保存方式需由安全后端或本地安全存储决定。

### 7.5 API Key 和风险
- 仅使用官方站点、官方 API 文档与用户明确授权的服务。
- 不提供或默认启用绕过付费、滥用免费额度、盗用会话、反向代理规避风控或规避服务条款的方案。
- 如用户提出反代/非官方桥接，先解释账号封禁、凭据泄露、数据隐私和稳定性风险，再优先提供官方 API 或本地模型替代路径。
- 所有可选模型和实验功能均应提供开关，默认关闭高风险或未验证集成。

## 10. 长视频（≥90 秒 / 3 分钟级）视觉叙事与反模板化铁律

当视频总时长达到 90 秒乃至 3 分钟（180 秒）以上时，**禁止只依赖“文字卡片 + 背景粒子 + 圆形刻度装饰”来支撑观众注意力**。每一页单独看似乎还行、连续看三分钟却像反复播放同一张模板，是长视频最致命的体验问题。

### 10.1 必须强制执行的四项结构约束
1. **视觉语法轮换（至少 8–12 种模式）**：每隔 **8–15 秒**必须切换一次视觉语法模式，连续相同模式或相同背景家族不得超过 1 镜。可选模式：`hero-typography`（大字排版锚点）、`macro-object`（微观质感/物体特写）、`spatial-diagram`（结构关系图解）、`full-bleed-footage`（全画幅环境/实境）、`split-screen`（双栏对照）、`negative-space`（大留白情绪停顿）、`data-visualization`（坐标轴与动态数据图表）、`kinetic-montage`（多平面节奏序列）、`timeline-progression`（因果时间轴）、`isometric-architecture`（分层轴测剖面）、`annotated-callout`（引线标注解构）、`contrast-before-after`（前后冲突对比）。
2. **文字卡片与粒子背景上限**：全片中以“文字为主体 + 粒子/渐变背景”的镜头占比**不得超过 40%**；其余 60% 以上必须由**具象主体、结构图解、数据图表、对比分屏或空间透视**承担一级视觉焦点。
3. **信息层级与版面分区动态重构**：禁止每镜都使用“居中大标题 + 居中副标题”。必须随叙事轮换版面分区（`left-heavy` 左重右轻、`right-heavy` 右重左轻、`split-50-50` 左右分屏、`top-banner-bottom-stage` 顶栏+舞台、`diagonal-flow` 对角动线、`grid-matrix` 模块网格、`full-bleed-lower-third` 全画幅+底栏）。
4. **长镜头内部变化节点（≥10 秒镜头）**：任何超过 10 秒的镜头内部必须包含 **2–4 个有叙事动机的状态变化节点**（如 `0.18` 建立主体 → `0.45` 展开二级图解或数据标注 → `0.72` 改变景别尺度或构图重心 → `0.90` 收敛并引出下一镜运动方向），不得靠单纯文字入场动画撑满整段时长。

### 10.2 `renderAt(t)` 多场景状态机参考架构
```js
// 从 window.__DSH_DIRECTOR_CONTEXT__ 读取当前镜头与已到达的镜内变化节点
window.renderAt = function renderAt(t, frameIndex) {
  const ctx = window.__DSH_DIRECTOR_CONTEXT__;
  const shot = ctx?.activeShot;
  const mode = shot?.visualGrammar?.mode || 'spatial-diagram';
  const zone = shot?.infoHierarchy?.layoutZone || 'center-anchor';
  const changes = ctx?.activeChanges || []; // 随 globalFrame 逐步解锁的镜内状态
  // 严禁所有 mode 共用同一套居中文字+粒子渲染函数；必须按 mode 分发到独立场景构建器
  SCENE_BUILDERS[mode]({ t, frameIndex, shot, zone, changes });
};
```

## 模糊口语需求 → 高阶动效自动翻译表（12 大高频场景，默认执行）
当用户只给出简短或模糊描述时，可调用 `svg_motion_style(action="match", query=...)` 获取 `semanticMotionMatches`，并自动套用以下 12 类高阶规则（禁止退化成静止背景+匀速贴图）：
1. **宇宙/科幻/未来**：3D 摄像机持续推拉 + 星轨拉伸 + Z 轴景深虚化 + 抠像主体前后轨道遮挡。
2. **燃向/卡点/电音**：`0.5–1.2s` 硬切 + `Expo Out` 弹性回弹 + 鼓点微震/RGB 色散 + `Card Wipe` 矩阵重组。
3. **搞笑/聊天/吐槽**：调用 `svg_motion_chat_ui`（Gemini/微信/QQ/ChatGPT/Discord/iMessage）生成发消息→思考→流式回复→报错高亮→角色反应区。
4. **二次元/拼贴/杂志**：主体 RGBA 抠像 + 吸色极简边框 + 眼部特写条 + 3D 拍立得卡片 + 抽帧频闪/时间回溯。
5. **漫画/回忆/MAD**：多层 Z 深度去色漫画墙 + 3D 摄像机横摇推镜 + DOF 逐张聚焦 + 胶片竖线划痕。
6. **可爱/Q版/萌系**：细纹棋盘格滚动 + 云朵星月边框 + 体积守恒挤压弹跳 + 背景半透明放大残影 + 白描边歌词。
7. **科普/教程/产品**：2.5D 背景微缩景深虚化 + 前景 Pop-Out 玻璃卡 + 三色锁 + WCAG 高对比度 + 路径描绘。
8. **实拍/Vlog/街景**：3D 摄像机跟踪方块错峰遮罩开场，或 Corner Pin 四点透视替换路牌/屏幕并开运动模糊。
9. **静图变活/2D转3D**：前景抠像分层 + 深度图置换摆动 + Motion Tile 镜像边缘去黑边（首尾闭环）。
10. **崩坏/破碎/冲击**：蒙版渐变局部 Shatter 碎裂 + 大块/细末双层碎屑 + Bevel 倒角 + Wiggle 爆发震动。
11. **赛博/故障/复古**：粗颗粒噪点底 + 水平扫描撕裂 + 局部矩形负片反色框 + 高饱和单色短切。
12. **传送门/魔法/VFX**：3D 地面锁定 + Turbulent Displace 沸腾遮罩 + 多层 Saber 电弧辉光 + 异世界合成与地面反光粒子。

## 默认执行路径铁律（省钱优先）
- 只要用户没有特地说明必须逐个调用对话工具，且环境开放 Bash，**默认优先走本地 `dsh-studio` CLI（`node dsh-creative-orchestrator/bin/dsh-studio.mjs`）批处理出片**，素材与 HTML 均用本地文件路径传参，避免大段 Base64/HTML 进上下文。
