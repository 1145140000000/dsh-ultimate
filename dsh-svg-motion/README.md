# dsh-svg-motion · SVG 动效工坊

把 ChatGPT 完善过的《SVG 动效与视觉工作流总 Skill》（`SVG_Motion_AI_Workflow_Master_Skill.zip`）
装成一个**宿主级 DSH bundle 插件**。原来是"把 SKILL.md 交给 AI 当长期系统指令"，
现在变成：技能正文注入系统提示词 + 一组确定性工具 + 一个可开关的设置页。

## 结构

```
index.js           宿主半边：Config / 两段技能注入 / 任务艺术指导与工作流工具 / 设置桥装配
distill.js         蒸馏导演段的 3 个工具（采样计划 / 需求提取 / 三件套）
styles.js          风格预设库：列表/取卡/关键词匹配/注入块/视觉缩略目录
art-direction.js   任务驱动审美决策树、视觉家族、检查点与按需工具链
presets/           styles.json（20 套风格卡）+ rhythm.json（4 套节奏卡）
bridge.js          /api/dsh-svg-motion-settings 路由（describe / mutate / styles）
client.js          客户端：settings.section 设置页 + composer.dock 状态胶囊
cordis.patch.yml   装配行（字段必须与 Config 一致）
skill/             两段技能正文：SVG_Motion_AI_Workflow_Master_Skill.md（order 9500）
                   + SVG_Distillation_Director.md（order 9600，蒸馏导演段）
locale/{zh,en}.json 插件卡片显示文案
icon.svg           插件卡片图标
node_modules/@deepseek-ai/schemastery → profile 内那份（软链）
```

## 三个能力

**① 技能注入** — `ctx.systemPrompt.section({ name: 'svg-motion:skill', order: 9500 })`。
9500 落在「内置工具指引 1000–3100」之后、「AI-PJ 末端区 10250–10400」之前：
既能压住工具清单，又不与 AI-PJ 抢末位区。关掉 `enableSkill` 即整段消失。

**② 确定性工作流工具（新增任务艺术指导；风格库与蒸馏工具受各自开关控制）**。工具不直接调用第三方生成服务；`svg_motion_plan` 仅经宿主 `ctx.llm.stream` 调用已配置的决策模型，`svg_distill_emit` 仅在显式允许时写盘。

| 工具 | 对应技能节 | 产出 |
|---|---|---|
| `svg_motion_art_direction` | §14 / §15 | 任务类型判断、视觉家族、主体/构图/背景/文字/动效方向、稳定检查点与按需工具链 |
| `svg_motion_brief` | §1.2 / §1.4 / §2.2 | 七项设计简报 + 画布/色板/缓动/时间预设（可带 `styleId` / `rhythmId` / atomstudy `referenceCard`） |
| `svg_motion_plan` | 任务决策层 | 经宿主 `ctx.llm.stream` 生成 3–8 步结构化计划；失败回退到确定性计划，不执行副作用 |
| `svg_motion_style` | 附录 E | 风格预设库：20 套风格卡 + 4 套节奏卡，`list` / `get` / `match` / `apply` |
| `svg_motion_storyboard` | §2.5 | 分镜表（9 列）+ 视觉连续性检查 |
| `svg_motion_transition` | §9 | 转场预设 A–J（适用场景 / 实现要点 / 硬参数） |
| `svg_motion_prompts` | §6.2 / §6.3 / §4.2 | 生图素材板 / 二次润色交接 / 音效提示词 |
| `svg_motion_score` | §12 | 14 维评分 → 总分 → 阈值判定 + 最终七问 |
| `svg_motion_task` | §7.2 / §7.3 / §8.1 | 标准任务对象 + 失败回传模板 + 路由登记 |
| `svg_motion_profile` | §0 | 版本 / 载荷 sha256 / 模块开关 / 边界声明 |

**③ 设置页** — 「设置 → SVG 动效工坊」：模块开关（10 项，逐项即写即生效）、
画布与节奏与色板、强模型决策路由、能力边界说明。配置落在宿主 `settings` 命名空间
`dsh-svg-motion`，插件自身不落盘。

## 设置分区

| 区 | 内容 |
|---|---|
| ① 模块开关 | 技能注入 / 工作流工具 / 审美验收门 / 分镜 / 音频 / 转场库 / 生图交接 / 流式输出 / 实验性进阶 / AI-PJ 融合 |
| ② 画布与节奏 | 画布宽高、帧率、时长、验收阈值、修复轮次、规划请求超时、三色板 |
| ③ 风格预设 | 20 套风格视觉卡（本地 SVG 缩略预览、色板、字体、构图、动效、后期参数）+ 4 套节奏下拉；选中即成为简报/分镜的默认风格 |
| ④ 模型路由 | 决策层通过 `svg_motion_plan` 调用宿主 `ctx.llm.stream`；执行 / 读图 / 聊天仍为登记字段 |
| ⑤ 能力边界 | 不代连服务、不碰密钥、实验性默认关 |

## 显式边界（技能 §0 诚实执行规则）

- 只提供流程、模板、参数与开关；**不代连**第三方账号、API、图像/视频/音频服务。
- **不读取、不落盘、不改写任何 `api_key`**；密钥去「设置 → 模型」配置。
- 决策层仅通过宿主 `ctx.llm.stream` 运行 `svg_motion_plan`，不绕过宿主凭据；执行/读图/聊天路由仍是登记字段。缺路由或模型输出不合规时自动回退到确定性计划。
- 实验性进阶模块（豆包 / GPT 生图桥 / 视频模型 / Agent 服务 / Computer Use）默认关闭，
  与技能 §7.5「高风险或未验证集成默认关闭」一致。
- 设置桥只接受 loopback 来源的 POST，请求体上限 64 KiB，只放行本命名空间已存在的字段。

## 决策规划器

- `svg_motion_plan` 使用已配置的决策层 provider/model，经宿主 `ctx.llm.stream` 输出 schemaVersion 1 结构化计划。
- 规划器只决定步骤，不执行工具、不写文件；执行由当前 Agent 接手。
- `maxTokens=1600`、输出上限 32 KiB、步骤上限 8；JSON 校验失败或路由缺失时回退到确定性五阶段计划。
- `atomstudy_learn_video` 的 `styleCard` 可通过 `svg_motion_brief.referenceCard` 传入，供设计简报消费。

## 安装 / 卸载

```sh
# 安装（bundle 形态，由 plugin_manager install_bundle 完成 pnpm 与 bundle 选择）
#   target: /home/jeson/dsh-plugins/dsh-svg-motion
# 卸载：plugin_manager action=remove_bundle target=@local/dsh-svg-motion
```

首次安装后若技能段未出现，重启一次 dsh web（新 bundle 的 JS 模块代际需要重建）。

## 已验证 / 未验证

- 已验证：三文件 `node --check` 通过；`Config` 是原生 schemastery 图；patch 的 config
  块能过 `Config['~standard'].validate`；bundle 装入 profile 并出现在 `list_bundles`。
- 未验证：视觉呈现（设置页与状态胶囊的实际观感）——需在浏览器里刷新页面确认。
- 已知限制：客户端 UI 文案当前为中文硬编码（与同机其它自建插件一致），未走 Client locale 服务。


## v1.1 · 蒸馏导演段（2026-10-18）

来源：`SVG_Distillation_Skill_Pack.zip`（SKILL.md + DEEPSEEK_COMMAND.md + 8 张手写页）。
它解决的是**动手之前**那一步：手里有一支参考片 + 一叠手写要求，怎么把"好看"翻译成能写进代码的规则。

- 技能段 `svg-motion:distill`，order 9600，紧随主技能之后；关 `enableDistill` 即整段消失。
- 工具 3 个：
  | 工具 | 做什么 |
  | --- | --- |
  | `svg_distill_ingest` | 给参考片路径与时长，出 8 点采样计划（首帧/首切点前/峰值/末帧…）+ ffprobe/ffmpeg 命令；只出命令，不代跑 |
  | `svg_req_extract` | 手写页文本 → 需求表（类别 / 优先级 P0-P2 / 可执行验收项 / 已辨认-待确认），一行一条，不补写 |
  | `svg_distill_emit` | 风格蒸馏 + 需求验收 + 分镜三件套；`distillAllowWrite=true` 且给了 `outDir` 才落盘 |
- 新增 Config：`enableDistill` / `distillSkillOrder` / `distillSampleCount` / `distillAllowWrite` / `distillOutDir`。
- 自检：`bash tools/selfcheck.sh` → 47 pass / 0 fail。

## v1.2 · 风格预设库（2026-11-01）

来源：`Opus_5.5_视频风格展示_提示词.txt`（61 秒纯代码卡点片）。把它从「一次性的成片规格」蒸馏成**可复用、可切换的风格参数卡**。

- 数据：`presets/styles.json`（20 套：00 编辑自然 + 01–11 主风格 + 12–19 八连闪风格）、`presets/rhythm.json`（beat-120 / beat-100 / beat-140 / none）。
- 每张风格卡：色板（bg/surface/ink/muted/accent/accent2/accent3）、字体与字号、构图与安全区、动效语言与母题、后处理起手值、转场偏好、配器、SVG 实现要点、生图尾巴、禁忌、出处。
- 新工具 `svg_motion_style`：`list` 列全部 / `get` 取一套 / `match` 按一句话匹配（中文关键词 + 英文别名）/ `apply` 输出「风格 × 节奏」注入块（可直接贴进分镜或任务对象）。
- `svg_motion_brief` 新增 `styleId` / `rhythmId`，简报里的色板与色彩纪律随风格卡变化。
- 设置页新增「③ 风格预设」下拉 + 色板预览；新增 Config：`enableStyleLibrary` / `stylePreset` / `rhythmPreset`。
- 桥新增只读路由 `/api/dsh-svg-motion-settings/styles`（供下拉与预览，不含任何密钥）。
- 技能正文新增「附录 E · 风格预设库」（id 速查 + 取卡规则 + 硬约束）；`knowledge/styles.md` 由 `node tools/gen-styles-md.mjs` 从 JSON 生成，改预设请改 JSON。
- 自检：`bash tools/selfcheck.sh`（含 `gen-styles-md --check` 一致性门）。


## v1.4 · 任务驱动艺术指导与可视风格卡（R7.8.4）

- 新增 `svg_motion_art_direction`：纯本地、确定性规则；按任务识别二次元插画、UI、科普数据、动态文字、产品短片、MV、纪实等视觉家族。
- 返回主体、构图、背景、色彩、字体、材质、动效和声音方向；已知素材事实与待确认项分离，不会伪装成已读图。
- 新增稳定检查点 ID（`art-direction:01-intent` 等），状态为 `pass / review / pending / blocked`，每项带 evidence 与 gate；提供通用映射契约，但不声称已连接 Kilo。
- 输出条件化工具链，区分必需/可选调用时机，避免每个任务都把所有工具跑一遍。
- 设置页的 20 套风格卡增加本地 SVG 结构缩略图和参数摘要；不请求外部图片、字体 CDN 或第三方服务。
- 不增加模型、Provider、npm dependency 或 devDependency。
- 自检新增任务分类、无匹配风格不强套、检查点状态和工具链选择测试。
