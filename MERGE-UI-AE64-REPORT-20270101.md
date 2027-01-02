# MERGE-UI-AE64-REPORT-20270101

## 1. 版本与产物
- Build 标记：`3.0.0-20270101-ae64`（`20270101-ae63` 残留：`0`，`20270101-ae64` 命中：`12`）
- 改动文件：`ui/production-dashboard.html`
  - 变更前：`592,633` B（`ae63` 基线）
  - 变更后：`611,131` B（`+18,498` B）
  - SHA256：`54bb0604d847f38dd4ccb42f5296f897460e6f059256a13f1da1ec53ade181e4`
- **硬基线排除**：`ui/dsh-data-shard-0.js` 未修改、未回滚、未打包进 zip（唯一权威基线为用户本地 `hf*` 三 ID 修复版）。

## 2. 核心交付：三面板真机验收视图与状态总览（`#triPanelStatusOverviewSection`）
- **挂载位置**：`#view-monitor` 顶部，严格遵循 `design-spec`（扁平 `.panel`、零嵌套 `.card`、零渐变、90/10 深色中性配色、4px 栅格、Geist / Geist Mono、窄屏 `≤480px` 换行不溢出、`:focus-visible`、`aria-live="polite"`、`@media (prefers-reduced-motion: reduce)`）。
- **状态汇聚**：读取 `window.DSH_AE_BACKEND_UI.getState()`、`window.DSH_COLAB_PANEL_UI.getState()`、`window.DSH_EXPORT_PREFLIGHT_UI.getState()`（全量 `try/catch` 容错、零硬编码假数据）：
  - **AE 双后端（`aeBackend`）**：真实状态徽标 + 最近检查时间 + 失败原因一句话 + 跳转按钮（切至 `#view-theme` 并滚动聚焦 `#aeBackendSettingsSection`）。
  - **Colab 实时面板（`colab`）**：区分 `connected` / `tunnel_stale` / `no_session` / `mcp_unavailable` / `auth_expired` / `unavailable` + 最近检查时间 + 失败原因一句话 + 跳转按钮（滚动聚焦 `#colabLivePanelSection`）。
  - **导出规格预检（`exportPreflight`）**：区分 `ok` / `blocked` / **`未接通`**（`data-state="unconnected"`）。在 `DSH_EXPORT_PREFLIGHT_UI` 中补充记录 `lastCheckedAt`、`httpStatus`、`failureReason`、`unconnected`（保留 `ae63` 返回契约）；当返回 `404` / 断连 / 超时 / 未响应时明确显示「**未接通**」。
- **刷新与接口**：提供「全部刷新」按钮（`Promise.allSettled` 并发隔离 + 防重入 `_refreshing`）；暴露 `window.DSH_TRI_PANEL_OVERVIEW_UI`（`refresh()`、`getSnapshot()`、`jumpToPanel(key)`、`render()`）。

## 3. 定向自测与回归结果
- `node /tmp/verify_ae64.mjs`（`exit 0`）：`ALL_AE64_CHECKS_PASSED`（`CONSOLE_ERRORS: 0`）。
- `node /tmp/verify_ae63_on_ae64.mjs`（`exit 0`）：`ALL_AE63_CHECKS_PASSED`（`CONSOLE_ERRORS: 0`）。
- 护栏计数：`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、内联 `<script>`=7、新模块零 `innerHTML`/`outerHTML`/`document.write`/`setInterval`/`will-change`。

## 4. 双镜像路径与本地同步命令
- 沙箱镜像单份路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`
- 本地仓库同步命令：
```bash
cp /tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: 54bb0604d847f38dd4ccb42f5296f897460e6f059256a13f1da1ec53ade181e4
```
