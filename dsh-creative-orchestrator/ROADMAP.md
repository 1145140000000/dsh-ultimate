# 路线图

本文件列出项目的阶段性目标。历史阶段编号（phase25–phase55）仅用于追溯测试与提交，当前发布版本为 `3.0.0`。

## P0 — 稳定性与安全边界

- [x] 质量门禁 fail-closed：缺少项目输入、来源不实、假透明 PNG、黑帧/冻结帧直接阻断。
- [x] 媒体工具路径白名单与无 shell 子进程调用。
- [x] 插件配置不保存凭据；模型调用只走宿主 `ctx.llm`。
- [x] 证据封存与验收记录可追溯。

## P1 — 核心创作流水线

- [x] 代码渲染：SVG / Canvas2D / WebGL / Three.js / Chromium 逐帧 / Blender 适配器。
- [x] 音频分析、节拍网格、程序化合成与 EBU R128 响度标准化。
- [x] 并发分段渲染、断点缓存与确定性排序。
- [x] `guided` / `studio` 双模式工具面。

## P2 — 生态与可用性

- [x] WebUI 生产仪表盘与预设展厅（零外部 CDN）。
- [x] 参考视频风格蒸馏与 14 维评审。
- [x] `dsh-studio` CLI 与开源社区文档。
- [ ] 更多渲染后端与预设的社区贡献。
- [ ] 文档英文化。

## 验收标准

- `node scripts/verify-release.mjs --check-only` 通过。
- 分层测试（`npm test`）通过。
- 对外行为变更附测试、文档与 CHANGELOG 记录。
- 安全相关问题遵循 SECURITY.md 流程。
