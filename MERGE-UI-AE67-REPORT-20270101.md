# MERGE-UI-AE67-REPORT-20270101

## 1. 版本与产物
- Build 标记：`3.0.0-20270101-ae67`（`20270101-ae66` 残留：`0`，`20270101-ae67` 命中：`13`）
- 改动文件：`ui/production-dashboard.html`
  - 变更前：`627,338` B（`ae66` 基线）
  - 变更后：`671,434` B（`+44,096` B）
  - SHA256：`3d2491f9d36e19ad8537842a2fb99b91685624e783942b73b49b4457e99df63a`
- **硬基线排除**：`ui/dsh-data-shard-0.js` 未修改、未回滚、未打包进 zip（唯一权威基线为用户本地 `hf*` 三 ID 修复版）。

## 2. 核心交付：M-UPD-G 上游项目自动同步更新面板（`#upstreamUpdatePanelSection`）
- **布局与风格**：挂载于 `#view-monitor` 内 `#exportSpecPreflightSection` 之后，CSS 前缀 `upd-*`，严格遵循 `design-spec`（扁平 `.panel`、零嵌套 `.card`、零渐变、90/10 深色中性配色、4px 栅格、Geist / Geist Mono、`:focus-visible`、`aria-live="polite"`、窄屏 `@media (max-width: 480px)`、`@media (prefers-reduced-motion: reduce)`）。
- **约定接口契约**：
  - `GET /api/studio/upstream/status`（逐项校验 `missing`/`invalid-type`/`empty` 写入 `fieldIssues`，零硬编码假列表）
  - `POST /api/studio/upstream/check`（一键检查全部）
  - `POST /api/studio/upstream/update`（`{ id, confirmed: true, channel? }`）
  - `POST /api/studio/upstream/rollback`（`{ id }`）
  - `POST /api/studio/upstream/config`（`{ id, autoUpdate, checkIntervalHours, channel }`）
  - 所有写操作统一走 **CSRF 三级优先**：`DSHDashboardBridge.post` → `window.__DSH_CSRF_TOKEN__` + `x-dsh-csrf-token` header → 皆无显式报 `403` / 未接通（严禁将 token 或私有材料写入日志）。
- **三类项目严格区分**：
  - **A 类 `binary`**：BAE 行突出显示 `data-bae="true"`、渠道（`正式 stable` / `prerelease` / `try`）与频率（默认 `6h`），非 `stable` 时提示须显式选择；提供**两步二次确认条**（显示 `X → Y`、SHA256/签名校验与 smoke 门禁、失败自动回滚）、回滚上一版按钮、自动更新开关、频率（`6/12/24/168h`）与渠道选择；操作/保存失败立即回滚至 `_confirmedState`。
  - **B 类 `material`**：仅显示 `上游有更新·待蒸馏` + `license` + `attribution`，**无任何自动合并/更新/回滚按钮**。
  - **系统包 `detect-only`**：仅显示检测到的版本与状态，**无更新/回滚按钮**。
- **三态降级与受管刷新**：`404`/断连超时（`unavailable`）、`401`/`403`（`unauthorized`）、空列表/畸形数据（`empty`/`invalid-payload`）均展示中文说明与「重新检查」按钮，零假列表；`_reqSeq` 防乱序覆盖；递归 `setTimeout` + `visibilitychange` 暂停 + `pagehide` 清理（零裸 `setInterval`）。
- **对外 API**：`window.DSH_UPSTREAM_UPDATE_UI`（`loadStatus`、`checkAll`、`updateItem`、`rollbackItem`、`saveConfig`、`requestUpdateConfirm`、`confirmPendingUpdate`、`cancelPendingUpdate`、`setStateForPreview`、`validateUpstreamPayload`、`formatTimestampUnified`、`redactText`、`getState`、`getConfirmedState`、`startPolling`、`stopPolling`、`getPollingInfo`）。

## 3. 定向自测与回归结果
- `node /tmp/verify_ae67.mjs`（`exit 0`）：`SYNTAX_OK: 7 inline blocks + 19 external JS`、`SRCDOC_SYNTAX_OK`、`UPD_CSS_DESIGN_SPEC_OK`、`FIVE_PANEL_IDS_OK: triOv=22, aeBackend=11, colab=26, exportPreflight=16, upstream=13 (0 collisions, 0 nested cards)`、`THREE_STATES_AND_KIND_RULES_OK`、`UPDATE_TWO_STEP_CONFIRM_OK`、`CSRF_3_LEVEL_AND_ROLLBACK_OK`、`DEGRADE_404_401_403_MALFORMED_OK`、`FIELD_TOLERANCE_OK`、`CONSOLE_ERRORS: 0`、`ALL_AE67_CHECKS_PASSED`。
- `node /tmp/verify_ae66_on_ae67.mjs`（`exit 0`）：`ALL_AE66_CHECKS_PASSED`（`CONSOLE_ERRORS: 0`）。
- 护栏计数：`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、内联 `<script>`=7、M-UPD-G JS 零 `innerHTML`/`outerHTML`/`document.write`/`setInterval`/`will-change`。

## 4. 双镜像路径与本地同步命令
- 沙箱镜像单份路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`
- 本地仓库同步命令：
```bash
cp /tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: 3d2491f9d36e19ad8537842a2fb99b91685624e783942b73b49b4457e99df63a
```
