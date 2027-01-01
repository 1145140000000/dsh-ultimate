# DSH Ultimate 3.0（`3.0.0`）唯一当前架构说明

这是当前唯一权威的架构文档（取代分散在早期 `DIFF-FROM-*.txt` 与各阶段备忘中的过期说明）。

## 1. 单版本双模式（`pipeline-mode.js`）

同一个插件包同时支持两种运行模式，默认 **`guided`**：

| 维度 | `guided`（严格流水线 · 默认） | `studio`（自由工作站 · 显式切换） |
| --- | --- | --- |
| 宿主物理注册工具数 | **24 个**（Orchestrator 核心 `8` + 内置 atomstudy `1` + 内置 svg-motion `15`） | 全量 304 工具（279 + 10 + 15） |
| 绕行入口 `creative_tool_invoke` | 物理移除，禁止绕过 | 保留 |
| 质量门控策略 | `errors` 物理阻断渲染 | 降级为 `warnings`，允许实验 |
| 适用场景 | DeepSeek / 长任务 / 商业宣传片 | 高阶用户实验特效 / 非标定制 |

## 2. 黄金 4 步执行链

1. **Think & Research（`research-brief-gate.js`）**：挑选最难的 `1–3` 个镜头，通过 `suggestReferenceRepos()` 从 `aesthetic-search-guide.js` 精选 GitHub/设计案例，产出带 HTTPS URL 与可执行参数 `adoptedParams` 的简短 `researchBrief`。
2. **Lock Real Assets（`ui-reference-gate.js` + `asset-token-gate.js`）**：涉及 ChatGPT / Gemini / DeepSeek / 通义千问 Qwen / Google 搜索等第三方界面或真实地标时，必须检索独立真实素材并绑定有效 HTTPS `sourceUrl`，拦截跨品牌克隆模板与手绘兜底。
3. **Preset & Source Gate（`title-3d-quality-gate.js` + `render-source-audit.js`）**：优先路由至库内现代 3D 预设（`LiquidGlassHero`、`minimal-keynote`、`wireframe3dMonolith`、`CalligraphyVoxelMv`、`ParticleDissolve3D`、`KineticTextCylinder`），在渲染入口扫描真实 HTML/GLSL 源码，拦住厚金浮雕字、高强度网点遮罩和近黑星点背景（不误杀半透明暗角和正规丁达尔棱镜暗场）。
4. **Pixel Audit（`frame-pixel-audit.js`）**：纯 JS（基于 Node 内置 `node:zlib`）解码 Chromium 输出的 RGB/RGBA PNG 截帧，实测 `blackRatio`、`whiteRatio`、`meanLuminance`、`contrastStd`、`centerEdgeDelta`，识别黑帧、过曝、低对比糊死和主体分离不足。

## 3. 统一入口

- **预检与像素审计总入口**：`dsh-creative-orchestrator/lib/quality-pipeline.js`（导出 `runPreflightQualityPipeline()` 与 `auditRenderedFrame()`）。
- **物理接线点**：
  - 工具注册层：`dsh-creative-orchestrator/index.js` 统一装配主包与内置模块 `modules/{atomstudy,svg-motion}/index.js`（单包单入口）
  - 渲染执行层：`dsh-creative-orchestrator/lib/render-executor.js`
  - 浏览器渲染层：`dsh-creative-orchestrator/lib/chromium-webgl-renderer.js`
- **版本一致性**：根 `VERSION`、根 `package.json`、`dsh-creative-orchestrator/VERSION`、`dsh-creative-orchestrator/package.json` 全部对齐为 `3.0.0`。
