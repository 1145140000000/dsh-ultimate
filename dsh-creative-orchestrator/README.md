# dsh-ultimate-creative-orchestrator

DSH Ultimate 的**唯一安装包**（`dsh-ultimate-creative-orchestrator`）：在 DeepSeek Harness 中提供**确定性代码渲染、音视频工具、质量门禁、任务与时间线编排、Web 工作台与 `dsh-studio` CLI**。参考视频蒸馏（`modules/atomstudy`，10 工具）与动效技能/预设（`modules/svg-motion`，15 工具）是内置模块，由本包 `apply` 统一装配，设置页已并入 Creative Studio；不要单独安装旧独立包。纯 Node.js ESM，不读取宿主凭据，不修改宿主源码。

## 主要能力

- **双模式工具面**：单包共 303 个工具（主包 279 + 内置 atomstudy 9 + 内置 svg-motion 15）；默认 `guided` 注册 11 个（8 + 1 + 2，关键门禁 fail-closed），`studio` 暴露全部 303 个。
- **配置档案**：`creative_setup_profiles` / `creative_setup_apply` / `creative_setup_status` / `creative_setup_diagnose` / `creative_setup_history` / `creative_setup_rollback`。配置保存在插件数据目录 `settings.json`（原子写入、0600），不保存模型密钥或宿主凭据；可用 `overrides` 覆盖默认项。
- **任务编排**：`creative_task_*` 持久任务、有限状态机、步骤级状态、检查点、幂等键、Worker 租约与恢复、审批闭环；`creative_task_page` / `creative_task_events` 分页与增量读取。
- **Worker 运行时**（`dsh-ultimate-creative-orchestrator/worker`）：`createWorker()` 支持轮询、租约心跳、优雅停止；manual 不领取任务，copilot 对副作用/中高风险步骤等待审批，autopilot 需显式授权。必须由调用方注入 `executeStep`，插件不会自动启动 Worker。
- **媒体工具链**：`creative_media_*` / `creative_video_*` / `creative_audio_*` 提供 FFprobe 预检、场景切点、亮度/饱和度采样、联系表、抽帧、静音检测、两遍 EBU R128 响度标准化、转码、音轨/字幕提取等。所有路径限制在 `mediaRoots`，使用无 shell 子进程与原子发布。
- **代码渲染管线**：Canvas2D / SVG / WebGL / Three.js / Chromium 逐帧 / Python 动画 / Blender 适配器，支持并发分段、断点缓存与确定性排序（`lib/render-executor.js`、`lib/sequence-composer.js`）。
- **质量门禁**：`lib/quality-pipeline.js`、`render-source-audit.js`、`frame-pixel-audit.js` 等实现源码审计、素材来源核验、3D 标题预审与成片像素审计。
- **WebUI**：`ui/production-dashboard.html` 生产仪表盘与 `ui/preset-showcase.html` 预设展厅（零外部 CDN）。
- **CLI**：`bin/dsh-studio.mjs`（`doctor` / `capabilities` / `render` 等）。
- **专业流程与设计器**：`lib/design-engineer.js`、`lib/ae-post-fx.js`、`lib/video-pipeline.js`、`lib/audio-workstation.js` 等模块与对应工具。

## 配置

插件 config 常用项：

- `enableWebUI`、`webUiHost`（默认 `127.0.0.1`）、`webUiPort`（默认 `0` 自动分配）
- `mediaRoots`：允许媒体工具访问的绝对目录数组
- `dataRoot`：默认 `~/.dsh/creative-orchestrator`
- `ffmpegPath` / `ffprobePath`：自定义 FFmpeg 二进制路径

## 安装

只装本包：`dsh plugin --profile web add "file:$REPO/dsh-creative-orchestrator"`，profile 的 `cordis.patch.yml` 只留 `id: dsh-creative-orchestrator` 一条（本包 `cordis.patch.yml` 提供默认装配行）。旧三包布局的实机升级步骤（卸载 `dsh-ultimate-atomstudy` / `dsh-ultimate-svg-motion`、删 profile 里 `dsh-atomstudy` / `dsh-svg-motion` 两行）见仓库根目录 [docs/INSTALL.md](../docs/INSTALL.md) 第 7 节。

## 开发与测试

```bash
npm test                      # 运行本包测试
node ../scripts/verify-release.mjs --check-only
```

## 数据与安全

- 设置存储拒绝 token、secret、password、API key、cookie、session、credential、auth 等凭据类字段。
- 写入文件的步骤在持久任务中标记为 filesystem 副作用并要求审批；外部副作用默认不会被自动重放。
- 完整边界见 [../docs/EXECUTION-POLICY-AND-APPROVALS.md](../docs/EXECUTION-POLICY-AND-APPROVALS.md) 与 [../SECURITY.md](../SECURITY.md)。

## 许可证

MIT

## 已知限制与安全边界 (phase31)

- **证据密钥**：音频/渲染证据的 HMAC 校验依赖环境变量 `DSH_AUDIO_EVIDENCE_SECRET`；未配置时相关校验返回 `secret-not-configured`，不会伪造通过。跨进程校验需要调用方显式传入同一密钥。
- **隔离边界**：插件运行在宿主同一进程（V8 isolate）内，并非沙箱；只应安装可信来源的插件与媒体工具二进制。
- **环境诊断**：使用 `creative_setup_diagnose` 检查 FFmpeg/FFprobe、Chromium、媒体目录与模型路由的真实状态；缺失依赖会明确报告，不会假定可用。
- **质量门禁不等于审美判断**：像素/黑帧/冻结/来源校验只能拦截硬性缺陷，主观审美与叙事仍建议人工复核。
