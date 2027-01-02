# MERGE-UI-AE63-REPORT-20270101

## 1. 版本与产物
- Build 标记：`3.0.0-20270101-ae63`（`20270101-ae62` 残留：`0`，`20270101-ae63` 命中：`11`）
- 改动文件：`ui/production-dashboard.html`
  - 变更前：`571,572` B（`ae62` 基线）
  - 变更后：`592,633` B（`+21,061` B）
  - SHA256：`f75608ee65935e601a57bcf25b8f925ef8a9d29e8f232d98398035ad5375265a`
- **硬基线排除**：`ui/dsh-data-shard-0.js` 未修改、未回滚、未打包进 zip（唯一权威基线为用户本地 `hf*` 三 ID 修复版）。

## 2. 变更内容（导出规格预检前端展示 + 三面板联调自查）
- **新增导出规格预检面板（`#exportSpecPreflightSection`）**：挂载于 `#view-monitor` 内 `#colabLivePanelSection` 之后，严格遵循 `design-spec`（扁平 `.panel`、零嵌套 `.card`、零渐变、4px 栅格、Geist / Geist Mono、`:focus-visible`、`@media (max-width: 480px)`、`@media (prefers-reduced-motion: reduce)`）。
  - 控件：`#expPfProfile`（`mp4-h264` / `mp4-h265` / `webm-vp9`）、`#expPfCrf`、`#expPfMaxWidth`、`#expPfMaxHeight`、`#expPfRunBtn`。
  - 状态与输出：`#expPfStateBadge`、`#expPfNotice`、6 项 KV 行、`#expPfArgsOut`（`<pre>`）、`#expPfIssuesList`（`<ul>`）。
- **新增控制器 `window.DSH_EXPORT_PREFLIGHT_UI`**：位于既有第 7 个内联 `<script>` 块内（维持共 `7` 个内联脚本块），对接 `POST /api/studio/export-preflight`，暴露 `runPreflight`、`validatePreflightPayload`、`setStateForPreview`、`getState`。
- **三面板共存核查**：
  - `#aeBackendSettingsSection`（`ae-be-*`, `DSH_AE_BACKEND_UI`）：`11` DOM IDs
  - `#colabLivePanelSection`（`clb-*`, `DSH_COLAB_PANEL_UI`）：`26` DOM IDs
  - `#exportSpecPreflightSection`（`exp-pf-*`, `DSH_EXPORT_PREFLIGHT_UI`）：`16` DOM IDs
  - ID 冲突：`0`；嵌套 `.card`：`0`。

## 3. 回归验证与护栏计数
- 自动化校验（`node /tmp/verify_ae63.mjs`，`exit 0`）：
  - `SYNTAX_OK: 7 inline blocks + 19 external JS`
  - `SRCDOC_SYNTAX_OK`
  - `THREE_PANEL_IDS_OK: aeBackend=11, colab=26, exportPreflight=16 (0 collisions, 0 nested cards)`
  - `PREFLIGHT_OK_PASSED` / `PREFLIGHT_BLOCKED_PASSED` / `PREFLIGHT_DEGRADE_AND_TOLERANCE_OK`
  - `THREE_PANEL_PARALLEL_OK` / `ALL_AE63_CHECKS_PASSED`
  - `CONSOLE_ERRORS: 0`
- 护栏计数：`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、AE/Colab/Preflight JS `will-change=0`、新面板 CSS `will-change=0`、新面板 `innerHTML=0` / `outerHTML=0` / `document.write=0` / `setInterval=0`。
- 未触碰：`ui/dsh-data-shard-0.js`、`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js`、20 个并行通道文件、EC v0.27.0 40 项映射。

## 4. 双镜像路径与本地同步命令
- 沙箱镜像单份路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`
- 本地仓库同步命令：
```bash
cp /tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: f75608ee65935e601a57bcf25b8f925ef8a9d29e8f232d98398035ad5375265a
```
