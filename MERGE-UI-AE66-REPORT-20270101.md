# MERGE-UI-AE66-REPORT-20270101

## 1. 版本与产物
- Build 标记：`3.0.0-20270101-ae66`（`20270101-ae65` 残留：`0`，`20270101-ae66` 命中：`12`）
- 改动文件：`ui/production-dashboard.html`
  - 变更前：`620,642` B（`ae65` 基线）
  - 变更后：`627,338` B（`+6,696` B）
  - SHA256：`6acb79526314132f56c21d2ab4a8f694f7b433b99bdd678940b0fa64465ac226`
- **硬基线排除**：`ui/dsh-data-shard-0.js` 未修改、未回滚、未打包进 zip（唯一权威基线为用户本地 `hf*` 三 ID 修复版）。

## 2. 核心修复（`export-preflight` CSRF 真联调）
- **三级传输优先级**：
  1. **优先 `window.DSHDashboardBridge.post('/api/studio/export-preflight', body)`**（自动注入 CSRF token），兼容解析对象与 `Response`-like 对象，保持 `_reqSeq` 乱序守卫与超时控制。
  2. **桥不可用时**：读取非空 `window.__DSH_CSRF_TOKEN__`，在 `fetch` headers 中注入 `'x-dsh-csrf-token'`，严禁将 token 明文写入 `console`、状态提示或复制原因。
  3. **两者皆无时**：明确置为 `403` / `forbidden` / `unconnected: true` 并提示缺少 CSRF 凭证，绝不伪造成功或假参数数组。
- **五类 HTTP 状态完整区分 + 总览同步**：
  - `400` → `invalid-params`（参数错误）
  - `403` → `forbidden`（CSRF 校验失败/未授权；缺凭证时总览标为 `未接通 · 403`）
  - `404` → `unavailable` + `unconnected: true`（总览显式显示 **`未接通`**）
  - `405` → `method-not-allowed`（方法不符）
  - `5xx` → `server-error`（服务端错误）
- **请求体与响应容错**：请求体严格保持 `{ profile, crf?, maxWidth?, maxHeight? }`，响应严格容错解析 `{ ok, blocked, issues, encoderArgsPreview, spec }`。

## 3. 定向自测与回归结果
- `node /tmp/verify_ae66.mjs`（`exit 0`）：`SYNTAX_OK: 7 inline blocks + 19 external JS`、`SRCDOC_SYNTAX_OK`、`FOUR_PANEL_IDS_OK: triOv=22, aeBackend=11, colab=26, exportPreflight=16 (0 collisions, 0 nested cards)`、`CSRF_PRIORITY_1_BRIDGE_OK`、`CSRF_PRIORITY_2_FETCH_HEADER_OK`、`CSRF_PRIORITY_3_MISSING_OK`、`FIVE_HTTP_STATUS_AND_OVERVIEW_SYNC_OK`、`CONSOLE_ERRORS: 0`、`ALL_AE66_CHECKS_PASSED`。
- `node /tmp/verify_ae65_on_ae66.mjs`（`exit 0`）：`ALL_AE65_CHECKS_PASSED`（`CONSOLE_ERRORS: 0`）。
- 护栏计数：`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、内联 `<script>`=7。

## 4. 双镜像路径与本地同步命令
- 沙箱镜像单份路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`
- 本地仓库同步命令：
```bash
cp /tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: 6acb79526314132f56c21d2ab4a8f694f7b433b99bdd678940b0fa64465ac226
```
