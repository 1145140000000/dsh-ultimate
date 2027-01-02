# DSH FilmWorks

[![License: MITNC-1.1](https://img.shields.io/badge/license-MITNC--1.1-orange.svg)](./LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20-339933.svg)](https://nodejs.org/)
[![CI](https://github.com/1145140000000/dsh-filmworks/actions/workflows/ci.yml/badge.svg)](https://github.com/1145140000000/dsh-filmworks/actions/workflows/ci.yml)

DSH FilmWorks 3.3.15（build 3.3.15-20270102-ae151）是面向 [DeepSeek Harness (DSH)](https://github.com/deepseek-ai/dsh) 的**单包插件**（`dsh-ultimate-creative-orchestrator`），为宿主中的模型提供代码驱动的动效、视频与音频编排工具。参考视频蒸馏（atomstudy）与动效技能/预设（svg-motion）是包内内置模块（`dsh-creative-orchestrator/modules/{atomstudy,svg-motion}`），由主包 `apply` 统一装配，**不要单独安装**。纯 Node.js ESM，无强制构建步骤。

## 部署

### 前置条件

- Node.js >= 20
- 已初始化的 DSH profile（下文以 `web` 为例）
- 可选：FFmpeg/FFprobe（媒体分析与合成）、Chromium/Chrome（逐帧网页渲染，可用 `DSH_CHROMIUM_PATH` 指定路径）、Blender（3D 渲染）、Python 3（校验生成的 `bpy` 脚本）

### 安装

```bash
git clone https://github.com/1145140000000/dsh-filmworks.git
cd dsh-filmworks

REPO="$PWD"
# 只装这一个包（atomstudy / svg-motion 已内置，不要再装旧独立包）
dsh plugin --profile web add "file:$REPO/dsh-creative-orchestrator"
# 可选：音频引擎独立包
dsh plugin --profile web add "file:$REPO/engine/dsh-audio-engine"
```

也可以在 DSH Web UI 的插件管理器中按本地目录安装 `dsh-creative-orchestrator` 这一个包。

### 配置

检查 profile 的 `cordis.patch.yml` 是否已有本插件的一条 `- insert:` 条目（`id: dsh-creative-orchestrator`）。若没有，将 `dsh-creative-orchestrator/cordis.patch.yml` 中的 `- insert:` 段复制到 profile 的 `cordis.patch.yml`（不要覆盖已有配置）。profile 里只应有这一行，不要再加 `dsh-atomstudy` / `dsh-svg-motion` 行。

本包（含内置模块）通过 `peerDependencies` 依赖宿主的 `@deepseek-ai/schemastery`（`>=3.19.0 <4.0.0`）。若激活时报找不到该模块，将宿主自带的包链接到 profile，方法见 [docs/INSTALL.md](./docs/INSTALL.md)。

### 环境变量

可选环境变量（在进程环境中设置，不要把 token 值写进仓库）：

| 变量 | 用途 |
| --- | --- |
| `SEE_THROUGH_DIR` | See Through 桥接的外部仓库目录 |
| `SEE_THROUGH_PYTHON` | See Through 桥接使用的 Python 可执行文件 |
| `GH_TOKEN` | GitHub 更新检查/下载使用的 token（也认 `DSH_ULTIMATE_GITHUB_TOKEN`、`GITHUB_TOKEN`） |

### 从旧三包布局升级（实机）

旧版本装过 `dsh-ultimate-atomstudy` / `dsh-ultimate-svg-motion` 独立包的，按顺序处理：

1. 卸载旧独立包：`dsh plugin --profile web remove dsh-ultimate-atomstudy`、`dsh plugin --profile web remove dsh-ultimate-svg-motion`（或在 Web UI 插件管理器中移除）。
2. 编辑 profile 的 `cordis.patch.yml`，删掉 `id: dsh-atomstudy` 与 `id: dsh-svg-motion` 两条 `- insert:` 条目，只留 `id: dsh-creative-orchestrator` 一条。
3. 安装/刷新单包：`dsh plugin --profile web add "file:$REPO/dsh-creative-orchestrator"`。
4. 重启宿主后验证（见下）：`--dump-config` 里只剩一行 `dsh-ultimate-creative-orchestrator`；工具面 studio/full 共 303 个（主包 279 + atomstudy 9 + svg-motion 15）。

### 重启与验证

安装或修改 `cordis.patch.yml` 后重启宿主：

```bash
systemctl --user restart dsh-web   # 按实际服务名调整
```

验证安装：

```bash
dsh --profile web --dump-config | grep -n "dsh-ultimate-"
node dsh-creative-orchestrator/bin/dsh-studio.mjs doctor
node examples/quickstart-check.mjs
```

`doctor` 输出环境检查结果（Chromium、FFmpeg、编码器等可用性）；`quickstart-check` 做快速自检。

## 使用

### 工具模式

单包注册 303 个工具（主包 279 + 内置 atomstudy 模块 9 + 内置 svg-motion 模块 15，含蒸馏 3 个），分两种暴露模式：

- `guided`（默认）：注册 11 个（主包核心 8 + atomstudy 1 + svg-motion 2），质量门禁 fail-closed，适合直接让模型执行任务。
- `studio`：暴露全部 303 个工具，适合需要细粒度控制的场景，上下文占用更高。

渲染后端包括 Canvas2D、SVG、Three.js、Chromium 逐帧截取、Blender；Linux 上可接 [EffectCraft](https://github.com/storytold/effectcraft) 作为 AE 风格效果的后端。音频工具覆盖节拍分析、响度标准化（两遍 EBU R128）与程序化合成。验收环节对成片做全时长像素审计（黑场、冻结帧、素材来源、抠图检查），不通过则打回。

### CLI

`dsh-studio` 可脱离宿主单独使用：

```bash
node dsh-creative-orchestrator/bin/dsh-studio.mjs capabilities
node dsh-creative-orchestrator/bin/dsh-studio.mjs doctor
node dsh-creative-orchestrator/bin/dsh-studio.mjs plan --topic "FUTURE" --duration 30 --bpm 128
node dsh-creative-orchestrator/bin/dsh-studio.mjs compose --mode sequence --out scene.html
node dsh-creative-orchestrator/bin/dsh-studio.mjs audit --html scene.html
node dsh-creative-orchestrator/bin/dsh-studio.mjs render --html scene.html --out out.mp4 --parallel 4
```

完整子命令：`capabilities`、`doctor`、`bootstrap`、`plan`、`compose`、`audit`、`audit-reel`、`audit-stage`、`pace-review`、`rehearse-script`、`verify-manifest`、`recover-jobs`、`export-capture-plan`、`capture-stage`、`produce-reel`、`scaffold-stage`、`report-run`、`render`、`quick-mv`、`workflow`、`inspect-frame`。

### 场景模板与部署布局

场景组件库内置 26 个场景模板（可复用的构图与制作结构）与 4 个 master 模板。26 是场景模板数量，不是视觉风格数量；选模板作起点，再按制作需要配置内容与视觉处理。

部署布局支持 `installed-package`（按插件包结构安装，运行时、lib 与 UI 资源保持在预期路径）。`doctor` 报告 `threeBundled=false`：Three.js 不随包离线内置，需要时经 bootstrap 拉取到 `assets/libs` 或安装 npm 包 `three`。

### 工作台

Web 工作台为单文件页面 `ui/production-dashboard.html`（镜像位于 `dsh-creative-orchestrator/ui/production-dashboard.html`），零外部 CDN，可直接在浏览器打开；`ui/preset-showcase.html` 为预设展厅。

### 热更新

插件内置 GitHub Release 热更新：工作台中点击「检查更新」读取最新 Release，点击「立即更新」下载归档、校验 SHA-256、备份当前安装后覆盖 `dsh-creative-orchestrator/` 并重载；支持一键回滚。更新源默认为本仓库，可用配置项 `updaterRepo` 覆盖。Token 仅在单次请求中使用，不写入磁盘。模型侧对应工具：`creative_update_status`、`creative_update_check`、`creative_update_apply`、`creative_update_rollback`。

### 测试

```bash
npm test
```

全量五千余项，耗时数十分钟。快速确认环境可用 `node examples/quickstart-check.mjs`。

## 包结构

| 包 / 模块 | 说明 |
| --- | --- |
| `dsh-creative-orchestrator`（唯一安装包） | 303 个工具（分镜、时间线、渲染、音频、质检）、工作台（含 Creative Studio 设置页）、`dsh-studio` CLI |
| `dsh-creative-orchestrator/modules/svg-motion`（内置模块） | 动效技能注入、风格/转场/节奏预设，15 个工具 |
| `dsh-creative-orchestrator/modules/atomstudy`（内置模块） | 参考视频拆解：抽帧、节奏与色板分析、风格蒸馏，10 个工具 |
| `engine/dsh-audio-engine` | 音频节拍与特征分析（独立包，可选） |

## 文档

- [docs/QUICKSTART.md](./docs/QUICKSTART.md) — 上手
- [docs/INSTALL.md](./docs/INSTALL.md) — 安装、配置、回滚
- [ARCHITECTURE-CURRENT.md](./ARCHITECTURE-CURRENT.md) — 架构现状
- [CHANGELOG.md](./CHANGELOG.md) — 版本记录

## 许可证

[MITNC-1.1](./LICENSE)：MIT 基础上增加 No-Capture 条款，属 Source-Available，非 OSI 开源。第三方项目与素材出处见 [ATTRIBUTIONS.md](./ATTRIBUTIONS.md)；仓库内 `nachoneko` 主题插画与视频素材版权归原权利人。

贡献见 [CONTRIBUTING.md](./CONTRIBUTING.md)，安全问题按 [SECURITY.md](./SECURITY.md) 私下报告。
