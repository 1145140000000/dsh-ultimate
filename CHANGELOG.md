# 更新日志

本项目的格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

## [3.0.8] - 2026-12-26

### 修复与加固

- **僵尸 `running` 任务根治**：`bin/dsh-studio.mjs` 在 `recordCliRun()` 中记录 `pid`、补全 `quick-mv` 审计失败/渲染失败收尾以及 `SIGINT`/`SIGTERM`/`uncaughtException` 安全退出标记；`webui-server.js` 读取 `cli-runs.json` 时通过 `process.kill(pid, 0)` 将已退出的 `running`/`queued` 任务非破坏性地标为 `interrupted`（`stale: true`）。
- **更新器降级态完整性保护**：`github-updater.js` 在 `atom-fallback` / `redirect-fallback`（无 SHA-256 校验信息）下默认阻止自动覆盖安装，并在 `state.lastCheck` 中保留 `sourceKind` / `rateLimitFallback` 供 UI 诚实提示。

## [3.0.1 - 3.0.7] - 2026-12-26

### 汇总变更

- **GitHub 更新器限流兜底**：优先 `/releases/latest`，支持 10 分钟 TTL + `ETag` `304` 有界缓存（`MAX_CACHE_ENTRIES = 64`），`403`/`429` 自动回退 `releases.atom`（含 `CDATA` 解包）与重定向 URL，支持可选环境变量 `GH_TOKEN` / `GITHUB_TOKEN`；Dashboard 明确提示免限流兜底可能缺少 SHA-256 校验信息。
- **Dashboard 黑屏、去重与探针过滤**：首页与任务中心默认过滤测试探针并合并重复 `quick-mv`（`×N` 徽标）；`Look-Dev` 参数（`stiffness`/`damping`/`glowIntensity`/`parallaxDepth`/`foregroundCard`）打通 `/api/studio/segment-rerender` 与本地兜底预览；补全 `copyJsonBtn` / `copyPrompt()` 的 HTTP 局域网剪贴板降级。
- **安全与边界加固**：`buildLocalFallbackPreviewHtml()` 转义防 XSS 与 hex 校验；`/api/studio/segment-rerender` 增加 `engineMode`/`templateId` 白名单与 `try/catch`；`composeHybrid3dPopoutHtml` 2D fallback 完成 VM 实测。
- **可选 `see-through` 分层桥接**：新增 `lib/see-through-bridge.js`（上游 `https://github.com/shitagaki-lab/see-through`，零强制依赖，支持 `SEE_THROUGH_DIR` / `SEE_THROUGH_PYTHON`），含 `realpathSync` 符号链接越界防护、缺失 `partseg` 诚实拦截与 `buildLayeredParallaxManifest()` 数值边界校验。
- **预设展厅与审美配方库**：新增 6 套 `v3.0.3` 独立 `@keyframes` 动态风格及 12 套 `v3.0.4` 参考片审美配方，零外部 CDN，双 HTML 镜像字节同步。

## [3.0.0] - 2026-12-26

首个开源发布版本。

### 新增

- **三插件工作区**：`dsh-ultimate-creative-orchestrator`（265 个工具）、`dsh-ultimate-svg-motion`（技能注入 + 动效工作流工具）、`dsh-ultimate-atomstudy`（参考片风格分析与评审）以及 `engine/dsh-audio-engine` 音频分析引擎。
- **双模式工具面**：`guided`（默认，精简核心入口，关键质量门禁物理阻断）与 `studio`（全量工具）。
- **代码渲染视频管线**：Canvas2D / WebGL / SVG / Three.js / Python 动画 / Blender 渲染适配器，FFmpeg 合成与 EBU R128 响度处理。
- **质量门禁**：源码审计、素材来源核验、3D 标题预检、全时长像素与黑场/冻结帧审计。
- **拟真聊天 UI 与动效预设**：6 大聊天 UI 主题、26 种视觉风格、转场与节奏预设、AE 导演工作流目录。
- **Web UI 工作台**：生产仪表盘与预设展厅，零外部 CDN 依赖。
- **CLI**：`dsh-creative-orchestrator/bin/dsh-studio.mjs`。

### 开源适配

- 包名由 `@local/*` 统一改为 `dsh-ultimate-*`，版本归一为 `3.0.0`。
- 移除内部迭代文档、个人路径与本地配置；新增 MIT 许可证、贡献指南、安全策略与 Issue/PR 模板。

[Unreleased]: https://github.com/1145140000000/dsh-ultimate/compare/v3.0.0...HEAD
[3.0.0]: https://github.com/1145140000000/dsh-ultimate/releases/tag/v3.0.0
