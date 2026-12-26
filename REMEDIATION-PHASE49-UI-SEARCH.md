# DSH-Ultimate 3.0.0 — Phase 49 联网核验与真实 UI 门控专项整治说明

- **基线包**：`phase48.zip`（版本 `3.0.0-phase48`）
- **新版本**：`3.0.0-phase49`
- **目标问题**：解决模型在长提示词下“以为自己知道”而跳过联网搜索、凭记忆手绘/复用统一山寨模板充当第三方 AI 网页界面（ChatGPT / Gemini / DeepSeek / 通义千问 Qwen / Google 搜索等）及静默降级的问题。

## 根因定位（phase48 实查）

1. **`rules-and-prompts.js` 把搜索规则放进了软建议**：`comprehensiveWebSearch` 为 `kind: 'guide'`、`autoSearch` 为 `kind: 'suggest'`，并在 `buildDynamicDirectorPrompt()` 中统一落入 `### 个性化引导建议（非硬性约束）`。模型在写代码时将其视为可选项直接跳过。
2. **`chatStoryboardThinking` 措辞诱导套模板**：原规则写为“聊天/软件界面模板拆分为推拉分镜”，缺少“先检索真实 UI 截图、禁止跨品牌复用模板”的前置要求。
3. **缺少针对多品牌 UI 偷懒套壳的硬校验函数**：虽然已有 `asset-token-gate.js`（校验 `STRICT_ASSET_KINDS` 与 HTTPS `sourceUrl`），但缺少按提示词自动识别品牌 UI 列表并拦截模板克隆（相同文件/hash）的校验门控。
4. **`phase44-anti-slop.js` 缺陷**：`createDegradationLedger()` 第 68 行引用了未声明变量 `provenance`，调用即触发 `ReferenceError`。

## 本轮改动清单

1. **新增 `dsh-creative-orchestrator/lib/ui-reference-gate.js`**
   - 导出 `UI_GATE_ERRORS`、`KNOWN_UI_BRANDS`、`detectUiBrandTargets()`、`verifyUiReferenceManifest()`、`buildUiSearchChecklist()`。
   - 自动识别提示词中的 ChatGPT、Gemini、DeepSeek、通义千问 Qwen、Claude、Google 搜索、Perplexity 等第三方界面。
   - 硬拦截 4 类违规：`UI_REFERENCE_MISSING`、`UI_SOURCE_URL_REQUIRED`、`UI_TEMPLATE_CLONE_DETECTED`（不同品牌复用同一文件/SHA-256）、`UI_HANDDRAWN_FALLBACK_BLOCKED`。
2. **更新 `dsh-creative-orchestrator/lib/rules-and-prompts.js`**
   - 新增硬规则开关 `uiRealReferenceGate`（`kind: 'hard'`，默认开启；`recommended` 与 `studio` 为 `true`，`minimal` 为 `false`）。
   - 将 `comprehensiveWebSearch` 由 `kind: 'guide'` 升级为 `kind: 'hard'`。
   - 改写 `chatStoryboardThinking` 为“基于真实界面素材拆分分镜，禁止跨品牌共用套壳模板”。
   - 在 `buildDynamicDirectorPrompt()` 中新增独立章节 `### 强制联网核验与真实 UI 门控（硬规则）`，明确“严禁以为自己知道 / 先搜后写两步走 / 失败显式上报禁止静默降级”。
3. **修复 `dsh-creative-orchestrator/lib/phase44-anti-slop.js`**
   - 为 `createDegradationLedger()` 补上默认参数 `provenance = 'unattested'`，消除 `ReferenceError`。
4. **新增测试 `dsh-creative-orchestrator/tests/phase49-ui-reference-gate.test.mjs`**
   - 覆盖规则开关、品牌 UI 识别、缺图/缺 URL/手绘兜底/跨品牌克隆拦截与 `createDegradationLedger` 回归修复。
5. **版本更新**：`VERSION` 与 `dsh-creative-orchestrator/VERSION` 更新为 `3.0.0-phase49`。
