# DSH Ultimate

[![License: MITNC-1.1](https://img.shields.io/badge/license-MITNC--1.1-orange.svg)](./LICENSE)
[![Node](https://img.shields.io/badge/node-%3E%3D20-339933.svg)](https://nodejs.org/)
[![CI](https://github.com/1145140000000/dsh-ultimate/actions/workflows/ci.yml/badge.svg)](https://github.com/1145140000000/dsh-ultimate/actions/workflows/ci.yml)

给 [DeepSeek Harness](https://github.com/deepseek-ai/dsh) 用的视频插件。说白了就是想让 DeepSeek 自己写代码做动画、剪视频，而不是只会调生图生视频接口。分镜、动效、配乐、渲染、验收都走代码，能改、能复现、出错能定位。

现在能跑通的东西不少，但离「做得好看」还有距离，下面有实机图和已知短板，不吹。

![工作台](assets/readme/dashboard.png)

*工作台首页（`ui/production-dashboard.html`，单文件，无外部 CDN）。*

## 实机

复古 glitch 短片，插件后端真渲染、140 BPM 卡点：

![复古 glitch demo](assets/readme/retro-glitch.gif)

《光》，EffectCraft 后端渲染的 12 秒片子：

![光 demo](assets/readme/light-demo.gif)

国风场景复刻尝试。机制对了，质感还差得远——建筑还是扁平图标、饱和度过冲，这是目前最典型的短板，贴出来不藏：

![国风复刻抽帧](assets/readme/guofeng-frames.png)

## 仓库里有什么

| 包 | 干什么的 |
| --- | --- |
| `dsh-creative-orchestrator` | 主包。279 个工具：分镜、时间线、渲染、音频、质检、工作台、`dsh-studio` CLI |
| `dsh-svg-motion` | 动效技能注入、风格/转场/节奏预设 |
| `dsh-atomstudy` | 拆参考视频：抽帧、节奏和色板分析、风格蒸馏 |
| `engine/dsh-audio-engine` | 音频节拍与特征分析 |

纯 Node ESM，不用构建。渲染后端有 Canvas2D、SVG、Three.js、Chromium 逐帧、Blender，Linux 上还接了 [EffectCraft](https://github.com/storytold/effectcraft) 当 AE 的替代。音频这边有节拍分析、响度标准化、程序化合成鼓组。

工具分两种模式：`guided` 只暴露 9 个入口，门禁卡得严，适合直接让模型干活；`studio` 全量 279 个，自由但费上下文。

门禁是这个项目花时间最多的地方。模型很容易交「看起来完成了」的假货：占位图、没抠的图、黑帧、冻结帧、嘴上说做了 3D 实际是平面。所以验收不看它说什么，看像素：全时长扫黑场和冻结、查素材来源、查抠图像素。过不了就打回。

## 安装

需要 Node >= 20 和 DeepSeek Harness 本体。FFmpeg、Chromium、Blender 是可选的，缺哪个就少哪条渲染线，`doctor` 会告诉你缺什么。

```bash
git clone https://github.com/1145140000000/dsh-ultimate.git
cd dsh-ultimate
node dsh-creative-orchestrator/bin/dsh-studio.mjs doctor
node examples/quickstart-check.mjs
```

装进 DSH（以 web profile 为例）：

```bash
dsh plugin --profile web add "file:/abs/path/dsh-ultimate/dsh-creative-orchestrator"
dsh plugin --profile web add "file:/abs/path/dsh-ultimate/dsh-svg-motion"
dsh plugin --profile web add "file:/abs/path/dsh-ultimate/dsh-atomstudy"
```

然后重启宿主。宿主没自动合并 bundle 配置的话，把各包 `cordis.patch.yml` 的 insert 条目手动合进 profile 的 `cordis.patch.yml`，细节和回滚见 [docs/INSTALL.md](./docs/INSTALL.md)。

插件带 GitHub 热更新：工作台里点「检查更新」，下载 Release 包、校验 SHA-256、备份旧版再覆盖，更新完自动重载，不行就提示重启。也能一键回滚。更新源默认就是这个仓库，token 只在单次请求里用，不落盘。

## 已知短板

- **画面质感**。函数画出来的东西就是难看，国风那组图是证据。正在补 Blender 建模、手绘线稿、骨骼编排，让模型自己做素材而不是找平替，但还没到能看的程度。
- **Blender 动画逐帧慢**。无 GPU 时 Cycles 一帧几分钟，长动画得外包到 Colab 之类的地方渲染。
- **Three.js 不内置**。发行包不带 UMD 大文件，本地 `assets/libs/` 没有就联网拉，离线环境要自己放。
- **测试有 6 项长期失败**（面板顺序、index 体积之类），是记账状态不是新回归，CI 红的原因之一，别被吓到。
- 工具太多，`studio` 模式上下文开销大；一般用 `guided`。

## 文档

- [docs/QUICKSTART.md](./docs/QUICKSTART.md) — 上手
- [docs/INSTALL.md](./docs/INSTALL.md) — 安装、配置、回滚
- [ARCHITECTURE-CURRENT.md](./ARCHITECTURE-CURRENT.md) — 架构现状
- [ATTRIBUTIONS.md](./ATTRIBUTIONS.md) — 第三方项目与素材出处
- [CHANGELOG.md](./CHANGELOG.md) — 版本记录

## 测试

```bash
npm test
```

全量五千多项，跑完要几十分钟。只想快速确认环境没坏，跑 `node examples/quickstart-check.mjs` 就够。

## 许可证

[MITNC-1.1](./LICENSE)，MIT 基础上加了 No-Capture 条款，属于 Source-Available，不是 OSI 开源。第三方素材和参考项目见 [ATTRIBUTIONS.md](./ATTRIBUTIONS.md)；仓库里 `nachoneko` 主题的插画和视频素材版权归原权利人。

贡献看 [CONTRIBUTING.md](./CONTRIBUTING.md)，安全问题按 [SECURITY.md](./SECURITY.md) 私下报，别开公开 Issue。
