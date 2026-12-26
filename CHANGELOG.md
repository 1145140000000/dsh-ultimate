# 更新日志

本项目的格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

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
