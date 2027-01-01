# Architecture & Module Boundary Map (`v3.0.48`)

> 数据来源：基于当前仓库精简树实测扫描（`dsh-creative-orchestrator/lib/*.js` 共 **153** 个文件、**43,871** 行），不改动任何既有导出与工具契约（单包 `304` manifest / `304` live = 279 + atomstudy 10 + svg-motion 15）。

## 1. 前 7 个最大核心文件与建议拆分切面

| 文件路径 | 行数 | 字节数 | 建议拆分切面 |
| --- | ---: | ---: | --- |
| `dsh-creative-orchestrator/ui/production-dashboard.html` | 2,089 | 152,976 B | 将 CSS 抽入 `theme/`、将 JS 拆为 `panels/runs.js`、`panels/rules.js`、`panels/preview.js` |
| `dsh-creative-orchestrator/lib/blender-renderer.js` | 1,628 | 69,709 B | 拆分 Python 模板生成 (`blender-scripts.js`) 与预览帧检测 (`blender-preview-inspect.js`) |
| `dsh-creative-orchestrator/ui/preset-showcase.html` | 1,495 | 132,185 B | 抽离配方数据 JSON 与画廊交互脚本 |
| `dsh-creative-orchestrator/lib/webui-server.js` | 1,487 | 71,551 B | 按路由拆分为 `routes/studio-api.js`、`routes/assets.js`、`routes/sse.js` |
| `dsh-creative-orchestrator/lib/sequence-composer.js` | 1,415 | 74,405 B | 抽离 HTML/CSS 舞台模板与时间轴片段编排函数 |
| `dsh-creative-orchestrator/lib/see-through-bridge.js` | 1,141 | 43,527 B | 抽离桥接脚本模板与参数校验/结果归一化层 |
| `dsh-creative-orchestrator/lib/github-updater.js` | 1,065 | 43,734 B | 拆分 GitHub API 拉取/版本比较 与 安全解压/回滚执行器 |

## 2. `audio-*` 模块边界表

| 模块 | 行数 | 层级定位 | 核心职责与导出（实测） | 本地依赖 |
| --- | ---: | --- | --- | --- |
| `audio-analyzer.js` | 422 | 主路径 | `analyzeAudio`（音频特征与节拍分析入口） | `./audio-analysis.js`, `./internal/evidence-seal.js` |
| `audio-analysis.js` | 192 | 底层/辅助 | 节拍网格、分段标注与证据令牌（9 个导出：`buildBeatGrid`, `annotateAudioSections`, `beatPhase`, …） | `./evidence-trust.js`, `./internal/evidence-seal.js` |
| `audio-edit-project.js` | 339 | 主路径 | 音频多轨工程模型与校验（24 个导出：`createAudioProject`, `createAudioTrack`, `createAudioBus`, `createAudioClip`, `validateAudioProject`, …） | `./audio-workstation.js` |
| `audio-project-renderer.js` | 266 | 主路径 | 渲染整条工程/单轨/预览区间（`renderAudioProject`, `renderAudioTrack`, `renderAudioPreviewRange`） | `./process-supervisor.js`, `./audio-edit-project.js`, `./audio-workstation.js` |
| `audio-workstation.js` | 63 | 底层/辅助 | 效果器与自动化曲线归一化（5 个导出：`normalizeAudioEffect`, `normalizeAudioAutomation`, `AUDIO_EFFECT_TYPES`, …） | — |
| `audio-timeline.js` | 55 | 底层/辅助 | 时间轴视口、量化、吸附与放片段（5 个导出） | `./audio-edit-project.js` |
| `audio-edit-history.js` | 69 | 底层/辅助 | 音频工程 Undo/Redo 历史栈（7 个导出） | `./audio-edit-project.js` |
| `audio-project-document.js` | 67 | 底层/辅助 | 工程文档导入/导出格式封装（5 个导出） | `./audio-edit-project.js` |
| `audio-transport.js` | 79 | 底层/辅助 | 播放头与传输控制状态机（3 个导出） | — |
| `audio-waveform.js` | 165 | 底层/辅助 | 波形数据服务（`createAudioWaveformService`） | — |
| `audio-quality.js` | 144 | 质量检查 | `measureAudioQuality`, `inspectAudioSafety` | `./process-supervisor.js` |
| `audio-mastering-qa.js` | 58 | 质量检查 | `parseEbur128Summary`, `measureEncodedAudioMastering` | `./process-supervisor.js` |
| `audio-motion-director.js` | 173 | 跨模态编排 | `buildAudioMotionPlan`, `sampleAudioMotionPlan` | `./motion-style-profile.js` |

## 3. `video-*` / `render-*` / `sequential-renderer.js` 边界表

| 模块 | 行数 | 层级定位 | 核心职责与导出（实测） | 本地依赖 |
| --- | ---: | --- | --- | --- |
| `video-pipeline.js` | 119 | 主路径 | `renderVideoPipeline`（分片渲染调度与 FFmpeg 合成主入口） | `./render-manifest.js`, `./render-executor.js`, `./ffmpeg-finalizer.js` |
| `render-executor.js` | 558 | 主路径 | `computeRecommendedConcurrency`, `computeSegmentCacheKey`, `createRenderExecutor` | `./renderer-contract.js`, `./process-supervisor.js`, `./pipeline-mode.js`, `./quality-pipeline.js` |
| `video-timeline-renderer.js` | 434 | 主路径 | `compileVideoTimelineRender`, `renderVideoTimeline`, `renderVideoTimelinePreview` | `./process-supervisor.js`, `./color-grade.js`, `./audio-project-renderer.js`, `./audio-edit-project.js`, `./subtitle-workbench.js` |
| `video-edit-project.js` | 582 | 主路径 | 视频时间轴工程模型与历史（32 个导出） | `./color-grade.js` |
| `video-presets.js` | 110 | 预设目录 | 风格/动画/工作流预设集合（9 个导出） | `./motion-style-profile.js`, `./motion-recipes.js`, `./external-integrations.js`, `./visual-style-cards.js` |
| `render-graph.js` | 197 | 底层/辅助 | 有理数时间与渲染图构建（6 个导出） | — |
| `render-manifest.js` | 19 | 底层/辅助 | 分片清单与进度汇总（3 个导出） | — |
| `render-scheduler.js` | 129 | 底层/辅助 | 任务调度器（`createRenderScheduler`） | — |
| `render-source-audit.js` | 161 | 质量检查 | 源码注释剥离与渲染源审计（2 个导出） | — |
| `sequential-renderer.js` | 93 | 历史/专项 | `buildSequentialPhysicsTrailsHtml`（物理拖尾序列 HTML 生成） | `./micro-shot-director.js` |

## 4. 新增收口边界

- `dsh-creative-orchestrator/ui/` 是 UI **单一事实源**，根 `ui/` 为同步镜像；通过 `node scripts/sync-ui-mirrors.mjs --check/--write` 维护一致性。
- `dsh-creative-orchestrator/lib/anti-ppt-gate.js` 独立于渲染器，供 `dsh-studio audit-reel` 与 `report-run` 复用。
