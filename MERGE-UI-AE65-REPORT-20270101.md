# MERGE-UI-AE65-REPORT-20270101

## 1. 版本与产物
- Build 标记：`3.0.0-20270101-ae65`（`20270101-ae64` 残留：`0`，`20270101-ae65` 命中：`12`）
- 改动文件：`ui/production-dashboard.html`
  - 变更前：`611,131` B（`ae64` 基线）
  - 变更后：`620,642` B（`+9,511` B）
  - SHA256：`cf820a2ea6a40007db633f59146bb7633def0fa3cfdc5e3242c1dc528add2ffc`
- **硬基线排除**：`ui/dsh-data-shard-0.js` 未修改、未回滚、未打包进 zip（唯一权威基线为用户本地 `hf*` 三 ID 修复版）。

## 2. 本轮核心硬化交付
1. **`export-preflight` 契约严格对齐 + HTTP `400`/`405`/`404` 真实状态**：
   - `validatePreflightPayload` 严格逐项类型校验 `ok`、`blocked`、`issues`、`encoderArgsPreview`（`missing`/`invalid-type`/`empty` 写入 `fieldIssues`，零假数据）。
   - `runPreflight` 显式区分 `400`（`invalid-params`：参数错误）、`405`（`method-not-allowed`：方法不符）、`404`/断连/超时（`unconnected`：**未接通**）。
   - 总览 `normalizeExportPreflight` 同步区分 `invalid-params`、`method-not-allowed` 与 `未接通`。
2. **三面板总览刷新防竞态 + 可见性暂停 + 指数退避**：
   - 新增单调序号 `_refreshSeq`，丢弃旧响应（`stale: true`），绝不覆盖新状态。
   - 受管轮询采用递归 `setTimeout`（零裸 `setInterval`）：`15s → 30s → 60s → 120s` 指数退避；`visibilitychange` 隐藏暂停 / 切回可见立即补刷；`pagehide` 清理定时器。
3. **统一时间格式 + 失败原因脱敏可复制**：
   - `formatTimestampUnified` 统一格式化为 `YYYY-MM-DD HH:mm:ss`（空值 `未检查`，非法值 `—`），覆盖三栏与总览更新时间。
   - `redactReason` 复用 `DSH_COLAB_PANEL_UI.maskTunnelUrl`（含内置回退），脱敏 `https://` 隧道 URL、`Bearer`、`token`/`api_key`/`secret`/`key` 与 `sk-...` 凭据。
   - 每栏新增「复制原因」按钮（`triOvAeCopyBtn`、`triOvColabCopyBtn`、`triOvExpCopyBtn`），兼容无剪贴板 API 回退，仅复制脱敏文本，零 `console` 明文日志。

## 3. 定向自测与回归结果
- `node /tmp/verify_ae65.mjs`（`exit 0`）：`ALL_AE65_CHECKS_PASSED`（`CONSOLE_ERRORS: 0`）。
  - `SYNTAX_OK: 7 inline blocks + 19 external JS`、`SRCDOC_SYNTAX_OK`
  - `FOUR_PANEL_IDS_OK: triOv=22, aeBackend=11, colab=26, exportPreflight=16 (0 collisions, 0 nested cards)`
  - `PREFLIGHT_STRICT_CONTRACT_AND_400_405_404_OK`、`UNIFIED_TIMESTAMP_FORMAT_OK`、`REDACT_AND_COPY_REASON_OK`、`REFRESH_SEQ_RACE_PROTECTION_OK`、`MANAGED_POLLING_BACKOFF_AND_LIFECYCLE_OK`
- `node /tmp/verify_ae63_on_ae65.mjs`（`exit 0`）：`ALL_AE63_CHECKS_PASSED`（`CONSOLE_ERRORS: 0`）。
- 护栏计数：`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、内联 `<script>`=7、总览 JS 零 `innerHTML`/`outerHTML`/`document.write`/`setInterval`/`will-change`。

## 4. 双镜像路径与本地同步命令
- 沙箱镜像单份路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`
- 本地仓库同步命令：
```bash
cp /tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: cf820a2ea6a40007db633f59146bb7633def0fa3cfdc5e3242c1dc528add2ffc
```
