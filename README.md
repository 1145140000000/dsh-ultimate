# DSH Ultimate 3.0

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](./LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20-339933.svg)](https://nodejs.org/)
[![CI](https://github.com/1145140000000/dsh-ultimate/actions/workflows/ci.yml/badge.svg)](https://github.com/1145140000000/dsh-ultimate/actions/workflows/ci.yml)

面向 [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/dsh) 的**代码驱动动效、视频与音频编排插件套件**。纯 Node.js ESM，默认零强制构建；Codex 风格的质量门禁让 AI 生成的视频从「能出片」走向「可验收」。

> 本仓库为开源适配版，包名统一为 `dsh-ultimate-*`，版本 `3.0.0`，许可证 MIT。第三方素材与设计参考见 [ATTRIBUTIONS.md](./ATTRIBUTIONS.md)。

## 内容一览

| 包 | 作用 | 规模 |
| --- | --- | --- |
| `dsh-creative-orchestrator` | 任务/时间线/渲染/音频/质检总控层与 Web 工作台、`dsh-studio` CLI | 265 个已注册工具（`studio` 模式），`guided` 模式暴露精简入口 |
| `dsh-svg-motion` | 设计与动效技能注入、分镜/风格/转场/评审工具、风格预设库 | 26 种视觉风格 · 13 转场 · 4 节奏；6 类聊天 UI 主题 |
| `dsh-atomstudy` | 参考视频风格蒸馏、14 维评审、抽帧与隧道状态 | 关联视频节奏/色板实测 |
| `engine/dsh-audio-engine` | 音频节拍与特征分析引擎（WAV 等） | 独立 Node 包 |

## 能力特性

- **双模式工具面**（`pipeline-mode.js`）：`guided`（默认，精简核心入口，关键门禁 fail-closed）与 `studio`（全量工具，实验自由）。
- **黄金四步工作流**：素材/来源核验 → 风格与分镜预设 → 预览帧质检 → 渲染成片与全时长像素审计。
- **多渲染后端**：Canvas2D / SVG / WebGL/Three.js / 聊天 UI 剧场 / Chromium 逐帧截取 / Python 动画 / Blender（EEVEE/Cycles）适配器。
- **音视频工具箱**：FFprobe 预检、场景切点、亮度/饱和度采样、两遍 EBU R128 响度标准化、H.264/H.265/VP9 转码、字幕与音轨提取。
- **程序化音频**：120 BPM 鼓组/铃声/拨弦合成、节拍网格与静音区间分析。
- **质量门禁**：来源核验、3D 标题预审、全时长黑场/冻结帧检测、像素统计、断点缓存渲染。
- **WebUI 工作台**：`ui/production-dashboard.html` 与零外部 CDN 的实时预设展厅 `ui/preset-showcase.html`。
- **CLI**：`dsh-creative-orchestrator/bin/dsh-studio.mjs`（doctor / capabilities / render 等）。
- **双部署布局**：monorepo 直接运行，或作为 `installed-package` 布局装入 DSH profile 的 `node_modules/`。

## 安装

### 前置条件

- Node.js **>= 20**（开发与测试）
- 已安装 [DeepSeek Harness](https://github.com/deepseek-ai/dsh)（插件运行宿主）
- 可选：FFmpeg/FFprobe、Chromium/Chrome（逐帧渲染）、Blender 5.x（3D 渲染）、Python 3（`bpy` 语法校验）

### 开发模式

```bash
git clone https://github.com/1145140000000/dsh-ultimate.git
cd dsh-ultimate
node scripts/verify-release.mjs --check-only
npm test
node examples/quickstart-check.mjs
```

### 作为 DSH 插件安装

三个包均为 DSH bundle 插件（各自带 `cordis.patch.yml`）。以 web profile 为例：

```bash
# 1) 安装三个包（也可以在 DSH Web UI 的插件管理器中按本地目录安装）
dsh plugin --profile web add "file:/abs/path/dsh-ultimate/dsh-creative-orchestrator"
dsh plugin --profile web add "file:/abs/path/dsh-ultimate/dsh-svg-motion"
dsh plugin --profile web add "file:/abs/path/dsh-ultimate/dsh-atomstudy"

# 2) 若宿主未自动合并 bundle 配置，将各包 cordis.patch.yml 的 insert 条目
#    合并到 profile 的 cordis.patch.yml（见 docs/INSTALL.md）

# 3) 重启 DSH 宿主
#    systemctl --user restart dsh-web   # 或按你的安装方式重启
```

详细步骤、依赖项（`@deepseek-ai/schemastery`）与回滚方法见 [docs/INSTALL.md](./docs/INSTALL.md)。

## 快速开始

```bash
# 探测本机环境（FFmpeg / Chromium / Blender / 字体等）
node dsh-creative-orchestrator/bin/dsh-studio.mjs doctor

# 查看可用能力
node dsh-creative-orchestrator/bin/dsh-studio.mjs capabilities

# 本地并行渲染（示例用法，参数见 --help）
node dsh-creative-orchestrator/bin/dsh-studio.mjs render --parallel=4

# 最小零依赖自检
node examples/quickstart-check.mjs
```

在 DSH 会话中，默认 `guided` 模式可以按以下流程驱动：

1. 调用 `creative_studio_director_hub` / `svg_motion_brief` 生成分镜与设计简报；
2. 使用 `creative_studio_scene_compose` 或 `svg_motion_chat_ui` 生成可预览场景；
3. 使用 `creative_studio_audio_mix` 分析与混合音频；
4. 使用 `creative_studio_render_hub` 预检并渲染，最终用 `auditVideoFileFrames` 全时长验收。

所有 265 个工具在 `studio` 模式下可见；在 `guided` 模式下仅保留 9 个核心入口以减少上下文开销。

## 离线与 Three.js 策略

发行包默认**不内置** Three.js UMD 大文件（`threeBundled=false`）。`dsh-creative-orchestrator/lib/motion-libs.js` 按以下顺序解析：

1. 本地 `dsh-creative-orchestrator/assets/libs/`（离线优先，支持 SHA-256 校验）；
2. 本地 `node_modules`；
3. 有外网时调用 `bootstrapMotionLibraries()` 拉取并写入 `manifest.json`。

缺失时 `loadMotionLibraryBundle()` 会明确报错并提示安装路径，不会静默黑屏。

## 质量门禁

默认 `guided` 模式对高风险问题 fail-closed，例如：

- 缺少项目/片段输入（`MISSING_PROJECT_INPUT`）
- 源码注释绕过与自报字段不符（`CLAIM_SOURCE_MISMATCH_3D` / `CLAIM_SOURCE_MISMATCH_CUTOUT`）
- 被拦截/占位图/未抠像或假透明 PNG 主体（`ASSET_SOURCE_BLOCKED`、`CUTOUT_FULLY_OPAQUE` 等）
- 成片黑帧段、冻结段、低运动长段、平铺遮罩

门禁逻辑位于 `dsh-creative-orchestrator/lib/quality-pipeline.js`，验收语义详见 [ARCHITECTURE-CURRENT.md](./ARCHITECTURE-CURRENT.md) 与 [docs/QUICKSTART.md](./docs/QUICKSTART.md)。

## 文档

- [docs/QUICKSTART.md](./docs/QUICKSTART.md) — 新手快速上手与规则开关
- [docs/INSTALL.md](./docs/INSTALL.md) — 安装、配置与回滚
- [ARCHITECTURE-CURRENT.md](./ARCHITECTURE-CURRENT.md) — 当前架构、双模式与黄金流程
- [docs/PLUGIN-INTEGRATION.md](./docs/PLUGIN-INTEGRATION.md) — 三插件集成流程
- [docs/DECISIONS-AND-NON-GOALS.md](./docs/DECISIONS-AND-NON-GOALS.md) — 已决策事项与不做清单
- [ATTRIBUTIONS.md](./ATTRIBUTIONS.md) — 第三方项目、素材与许可证
- [CHANGELOG.md](./CHANGELOG.md) — 版本记录

## 测试

```bash
node scripts/verify-release.mjs --check-only
npm run test:host-sim
npm --prefix dsh-creative-orchestrator test
npm --prefix dsh-svg-motion test
npm --prefix dsh-atomstudy test
npm --prefix engine/dsh-audio-engine test
npm test   # 全部
```

CI（`.github/workflows/ci.yml`）在 Node 20 上运行语法/清单校验、Blender `bpy` 语法检查与全量分层测试。

## 贡献与安全

- 贡献流程见 [CONTRIBUTING.md](./CONTRIBUTING.md)，行为准则见 [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)。
- 安全问题请不要公开 Issue，按 [SECURITY.md](./SECURITY.md) 私密报告。

## 许可证

本项目以 [MIT License](./LICENSE) 发布。第三方参考项目、素材与设计灵感见 [ATTRIBUTIONS.md](./ATTRIBUTIONS.md)；`assets/props/*.png` 为 CC BY 4.0 素材，`engine/dsh-audio-engine` 为 MIT。

---

> **说明**：开源版不包含任何私有人物/插画素材。`nachoneko` 主题仅保留资源清单与可替换插槽定义，相关图片/视频需由用户自行提供并遵守原作者许可。
