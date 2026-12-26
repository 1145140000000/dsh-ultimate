# DSH Creative Orchestrator — 锐评、收官清单与下一阶段路线图 (phase38)

> 本文件承接 phase23–38 硬化收官，记录从 v36 到 phase38 的客观评估、已闭环项、仍需宿主配合的真实联调项与下一阶段优先级。

## 当前阶段真实评估（v36 → phase38）

1. **架构与可维护性（已达标）**：`index.js` 从 194KB 拆至 `117,996` bytes（≤ 120KB），域工具拆分到 `lib/registrars/*`，255 个工具全部保留且零回归；`dsh-aipj-preset/` 全程未动。
2. **证据信任与防伪边界（已闭环）**：公开层只读（`lib/evidence-trust.js`），内部封签隔离（`lib/internal/evidence-seal.js`，`exports` 显式封死），音频台账支持跨进程 HMAC 校验（`DSH_AUDIO_EVIDENCE_SECRET`），缺 secret 报 `secret-not-configured` 不再误报篡改；渲染产物自动写 `.manifest.json` 双哈希绑定，`sourceHtml`/`sourceHtmlPath` 互斥并显式返回 `bindingSource`。
3. **诊断与真实渲染闭环（已闭环）**：`diagnoseEnvironment` 严格校验可执行文件身份、`mediaRoots`、可选 CDP 实时握手（`verificationLevel`）及 `ctx.llm.stream` 形状（`async-generator-shape` 才计 ready；`presence-only` 假函数如 `stream: () => 42` 不计 ready 且 `mode` 明示 `degraded-deterministic`）。端到端闭环与 `kinetic` CDP 统一已实跑通过。
4. **LLM 契约与回归入口（已闭环）**：`HOST_LLM_CONTRACT` 与 `runPlanner` 统一并兼容 `string | { type: 'text-delta' | 'text', text: string }`，`createMockHostLlm -> runPlanner` 与 `creative_director_decide` 工具层均实测 `status === 'planned'`；`npm run host:check` 独立输出 `diagnoseReady` 与 `gatesSummary`。

## 收官清单（phase38 已完成）

- [x] `index.js` ≤ 120KB（实测 `117,996` bytes），255 工具完整保留。
- [x] `lib/internal/evidence-seal.js` 导出隔离 + 跨进程台账 HMAC 校验 + `.manifest.json` 自动双哈希绑定。
- [x] `creative_video_finalize` 支持 `sourceHtml` / `sourceHtmlPath` 互斥并输出 `bindingSource`。
- [x] `runKineticPrimitiveSmokeCdp` 统一接入工具层，旧 CLI 死代码清除。
- [x] `creative_setup_diagnose` 落盘 `apply-defaults`、防 `overwrite` 误删已有配置、传导 `host-llm-stream` `presence-only` 分级（假 stream 不计 ready）。
- [x] `runPlanner` 复用 `inspectHostLlm` 并兼容 `{ type: 'text-delta' }` 与旧 `{ type: 'text' }` chunk。
- [x] `npm run host:check` 挂入 `package.json`，分离 `diagnoseReady` 与 `gatesSummary`，含 `llm-mock-planner-e2e` 自检 gate。

## 仍需宿主侧配合 / 下一阶段方向（按优先级）

### P0 — 真实 DSH 宿主注入联调（**需宿主侧配合**）
- **缺口**：插件仓库与沙箱内无法替代真实 DSH 宿主运行时（`ctx.llm.stream` 真实模型网关、用户配置的持久化 `mediaRoots`）。
- **需宿主侧提供**：
  1. 在真实 DSH 宿主中注入符合 `HOST_LLM_CONTRACT` 的 `ctx.llm.stream`（必须为 `async *stream` 返回 `AsyncIterable`）。
  2. 配置持久化 `mediaRoots` 与可用的 Chromium 路径。
- **验收标准**：真实宿主执行 `npm run host:check -- --media-root <dir>` 返回 `ok=true`、`diagnoseReady=5/5`、`host-llm-stream` 为 `PASS`，且 `creative_director_decide` 实机返回 `status === 'planned'`。

### P1 — 真实素材长片（≥ 60s）画质与性能验收（**需宿主/素材配合**）
- **缺口**：当前 E2E 为短片合成音频与测试 HTML，尚未覆盖长片渲染耗时、内存峰值与真实人声/配乐切镜观感。
- **验收标准**：用真实音频 + 真实文案完成 60s 成片，`auditHtmlSceneLayout` 通过且无黑场/卡顿/字幕碰撞。

### P2 — 140+ 全量测试分层治理
- **缺口**：`node scripts/run-tests.mjs core` 已稳定可控，其余历史测试文件尚未全量归档或修复断言漂移。
- **验收标准**：补齐 `nightly` 分组并给出 `node scripts/run-tests.mjs all` 的 pass/fail/skip 基线。

### P2 — 生产默认收敛至 `compact` 模式
- **缺口**：全量暴露 255 个工具 schema 对模型调用心智负担较高。
- **验收标准**：默认推荐 `compact`（核心超级入口 + `search/describe/invoke`），在该模式下跑通策划→合成→预检闭环。
