# DSH-Ultimate 3.0.0 — Phase 51 单版本双模式 + 渲染入口物理接线说明

- **基线版本**：`3.0.0-phase50`
- **新版本**：`3.0.0-phase51`
- **核心目标**：不拆成两套插件，而是用**同一个插件版本 + `pipelineMode` 运行时开关**同时兼顾“严格防偷懒（`guided` 默认）”和“自由高上限（`studio` 显式切换）”，并把 `ui-reference-gate`、`title-3d-quality-gate` **真正接线进 `chromium-webgl-renderer.js` 的 `validateProjectShape()`**。

## 两个模式对比（同一版本内并存）

| 维度 | `guided`（严格流水线 · 默认） | `studio`（自由工作站 · 显式切换） |
| --- | --- | --- |
| 暴露工具面 | 收敛至 9 个核心入口（`GUIDED_CORE_TOOLS`） | 开放全部 150+ 工具 |
| UI 真实性门控 | **入口硬拦截**（缺图 / 缺 HTTPS URL / 跨品牌克隆直接拒跑） | 降级为不阻塞提示 |
| 3D 标题门控 | **入口硬拦截**（厚斜角金属字 / 彩虹塑料渐变 / 散景圆点 / `linear` 拒跑） | 降级为不阻塞提示 |
| 适用场景 | DeepSeek 等长任务易偷懒模型、商业/城市宣传片 | 高阶用户实验特效、非标定制渲染 |

切换方式：在 `project.pipelineMode` 传入 `'studio'`，或设置环境变量 `DSH_PIPELINE_MODE=studio`；默认始终为 `'guided'`。

## 本轮改动清单

1. **新增 `dsh-creative-orchestrator/lib/pipeline-mode.js`**：定义 `PIPELINE_MODES`、`GUIDED_CORE_TOOLS`（9 个核心入口）、`resolvePipelineMode()`、`isGuidedMode()`、`describePipelineMode()`。
2. **真接线 `dsh-creative-orchestrator/lib/chromium-webgl-renderer.js`**：在 `validateProjectShape(project)` 中接入 `verifyUiReferenceManifest()` 与 `audit3dTitleDesign()`。
   - 向下兼容：未携带 `promptText` / `uiReferences` / `title3dSpec` 的历史工程完全不受影响。
   - 硬拦截生效：携带相关字段且处于默认 `guided` 模式时，违规项直接写入 `errors` 阻塞 `validate` / `renderFrame` / `render`。
3. **升级 `dsh-creative-orchestrator/lib/rules-and-prompts.js`**：`buildDynamicDirectorPrompt()` 支持 `pipelineMode` 参数，默认 `guided` 模式下前置输出 4 步黄金路径与 9 个核心入口；`studio` 模式下放开自由提示。
4. **新增测试 `dsh-creative-orchestrator/tests/phase51-unified-modes-wiring.test.mjs`**，版本号升级至 `3.0.0-phase51`。
