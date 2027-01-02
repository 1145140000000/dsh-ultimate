# MERGE-UI-AE68-REPORT-20270101

## 1. 版本与产物
- Build 标记：`3.0.0-20270101-ae68`（`20270101-ae67` 残留：`0`，`20270101-ae68` 命中：`13`）
- 改动文件：`ui/production-dashboard.html`
  - 变更前：`671,434` B（`ae67` 基线）
  - 变更后：`674,497` B（`+3,063` B）
  - SHA256：`ac68c3aff6f60c2397492bc2a45bd7bcb5da6d1e8b16bb8e554b1b19b31a7647`
- **硬基线排除**：`ui/dsh-data-shard-0.js` 未修改、未回滚、未打包进 zip（唯一权威基线为用户本地 `hf*` 三 ID 修复版）。

## 2. 真后端联调修正点
1. **`A5 + B54`（共 `59` 项）滚动收敛**：在 `.upd-list` 增加 `max-height: 520px; overflow-y: auto; padding-right: 4px;`（`@media (max-width: 480px)` 下 `max-height: 420px;`），避免 `59` 项撑爆面板高度或导致窄屏溢出，保持扁平 `.panel`、零嵌套 `.card`、零渐变、`design-spec` 不回退。
2. **`501 { ok: false, error: 'not-implemented' }` 诚实展示**：
   - 新增 `classifyWriteError` 与 `formatWriteFailureLabel`，在 `postWithCsrf` 中解析 `!resp.ok` 的 JSON 错误体，精准识别 `501` / `not-implemented`（兼容 `Bridge.post`、`Response`-like 对象与 `fetch`）。
   - `updateItem` / `rollbackItem` 遇到 `501` 时以 `warn` 级别诚实提示「`后端暂未实现...（501 not-implemented）`」并回滚 UI 至 `_confirmedState`，绝不崩溃或伪装为普通未知报错。
3. **`403` / `405` / 离线降级与 `loadStatus` 补齐**：
   - 写操作（`check` / `update` / `rollback` / `config`）显式区分 `403`（`forbidden`）、`405`（`method-not-allowed`）、`501`（`not-implemented`）与离线/断连超时（`offline`）。
   - `loadStatus` 新增 `405`（`method-not-allowed`）显式降级，保持 `401`/`403`/`404`/`5xx`/离线零假列表。
4. **`export-preflight` 复核**：`#exportSpecPreflightSection` 与 `#triPanelStatusOverviewSection` 兼容无冲突（`ae66` 回归全绿）。

## 3. 定向自测与回归结果
- `node /tmp/verify_ae68.mjs`（`exit 0`）：`SYNTAX_OK: 7 inline blocks + 19 external JS`、`SRCDOC_SYNTAX_OK`、`UPD_SCROLL_AND_DESIGN_SPEC_OK`、`FIVE_PANEL_IDS_OK: triOv=22, aeBackend=11, colab=26, exportPreflight=16, upstream=13`、`RENDER_A5_PLUS_B54_59_ITEMS_OK`、`HTTP_501_NOT_IMPLEMENTED_HONEST_OK`、`CHECK_ALL_OK`、`CONFIG_SAVE_AND_403_405_OFFLINE_ROLLBACK_OK`、`LOAD_STATUS_403_405_OFFLINE_OK`、`CONSOLE_ERRORS: 0`、`ALL_AE68_CHECKS_PASSED`。
- `node /tmp/verify_ae67_on_ae68.mjs`（`exit 0`）：`ALL_AE67_CHECKS_PASSED`（`CONSOLE_ERRORS: 0`）。
- `node /tmp/verify_ae66_on_ae68.mjs`（`exit 0`）：`ALL_AE66_CHECKS_PASSED`（`CONSOLE_ERRORS: 0`）。
- 护栏计数：`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、内联 `<script>`=7。

## 4. 双镜像路径与本地同步命令
- 沙箱镜像单份路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`
- 本地仓库同步命令：
```bash
cp /tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: ac68c3aff6f60c2397492bc2a45bd7bcb5da6d1e8b16bb8e554b1b19b31a7647
```
