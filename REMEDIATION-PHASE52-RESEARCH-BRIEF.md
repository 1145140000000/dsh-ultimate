# DSH-Ultimate 3.0.0 — Phase 52 渲染前研学简报（`researchBrief`）门控说明

- **基线版本**：`3.0.0-phase51`
- **新版本**：`3.0.0-phase52`
- **核心目标**：把“硬塞大量 skill”升级为受控的 **Think → Search → Distill → Render** 闭环——让 DeepSeek 在渲染核心难点前先查 GitHub/设计案例，提炼出**带 URL 和可执行参数**的简短 `researchBrief`，并真正接线进 `chromium-webgl-renderer.js` 的 `guided` 模式入口。

## 为什么不会失控膨胀

- **数量封顶**：最多聚焦 `1–3` 个核心难点，每个难点最多 `1–2` 个参考源，防止上下文被大仓库吞没。
- **复用现有精选库**：`suggestReferenceRepos()` 直接复用 `aesthetic-search-guide.js` 里的 `REFERENCE_DESIGN_SOURCES` 精选仓库清单（GLSL、Three.js、GSAP、Blender、排版、音效、调色）。
- **必须落地参数**：拒绝只写“已阅读 README”，强制要求 `adoptedParams` 非空且含有效 HTTP(S) `sourceUrl`。

## 本轮改动清单

1. **新增 `dsh-creative-orchestrator/lib/research-brief-gate.js`**：提供 `RESEARCH_BRIEF_ERRORS`、`suggestReferenceRepos()`、`verifyResearchBrief()`。
2. **真接线 `dsh-creative-orchestrator/lib/chromium-webgl-renderer.js`**：在 `validateProjectShape()` 的 `guided` 分支接入 `verifyResearchBrief()`（当 `project.requireResearchBrief === true` 或携带 `project.researchBrief` 时硬校验；旧工程无此字段保持 100% 兼容；`studio` 模式放行不阻塞）。
3. **更新 `dsh-creative-orchestrator/lib/rules-and-prompts.js`**：在 `guided` 模式头提示中补充 `researchBrief` 简报闭环指引。
4. **新增测试 `dsh-creative-orchestrator/tests/phase52-research-brief-gate.test.mjs`**，版本号升级至 `3.0.0-phase52`。
