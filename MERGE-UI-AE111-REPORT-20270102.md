# Merge UI Report — `20270102-ae111` (HW41)

## 变更摘要

1. **内联颜色收敛（`6 -> 0`）**：将 HW1–HW15 内联 `<script>` 中的 `6` 处硬编码色值（`#111113`、`#000`、`#93c5fd`）收敛为 `--dsh-*` token，复扫 `afterHexCount=0`。
2. **超长页默认折叠抽屉**：`view-monitor` 新增 `#hw41MonitorDrawer` 默认折叠 `<details>` 抽屉并保持原有 ID 唯一无重复（`uniqueIdsChecked=663`，`dupIds=0`）。
3. **真实 `config-guide` 路由挂载（方案 A）**：新增 `backend/hw41-polish-routes.cjs` 并在 `backend/mount-hw-routes.cjs` 首位挂载，提供 `GET/POST /api/studio/config-guide`、`/test`、`/import-rules` 与 `GET /api/studio/hw41/audit`，并通过 CSRF 403、非法参数 400、保存 200 回读校验及零敏感回显检查。
4. **静态 404 与 `ae17` 清理**：清除 `6` 处 `ae17` 构建字符串与 `50` 处 `ae110` 标记（`ae111Count=56`、`ae110Left=0`、`ae17Count=0`）；移除 `7` 处 `/assets/themes/nachoneko/` 静态死链及残留 `lemon-girl-loop.mp4` 引用（`missingLocalRefsCount=0`），并同步注释运行时 `heroAltVideo.src` 对 `lemon-girl-loop.mp4` 的赋值。
5. **健康检查与截图清单**：`lib/webui-server.js` `BUILD_TAG` 升至 `3.0.0-20270102-ae111`，`GET /api/health` 实时返回 `mountOrder` 首位 `hw41`（共 `22` 组）；生成 `SCREENSHOT-CHECKLIST-AE111.json`（`13` 页×`2` 档 = `26` 图）。

## 验证结果

- **`verify_ae111.mjs`**: `passed: true`
  - 静态：`ae111Count=56`、`ae110Left=0`、`ae17Count=0`、`nachoCount=0`、`afterHexCount=0`、`missingLocalRefsCount=0`、`credRefCount=4`、`g5Count=1`、`frpCount=0`、`aipjCount=0`、`cjsCount=25`、`jsCount=0`、`uniqueIdsChecked=663`、`dupIds=0`
  - 健康检查：`status=200`、`build="3.0.0-20270102-ae111"`、`mountOrderExact=true`、`mountOrder[0]="hw41"`、`validScreenshotsCount=26`
  - HW40 回归：`navGroupCount=3`、`tokenCount=20`
  - `config-guide`：`get200=true`、`missingCsrf403=true`、`badPort400=true`、`save200=true`、`readBackMatch=true`、`sensitiveLeaked=false`、`testNoCsrf403=true`、`testBad400=true`、`testOk200=true`、`importBad400=true`、`importOk200=true`、`auditOk=true`
  - 双场景：`noPkgMountSelfCheck="11/11"`、`noPkgSmokeOk=true`、`esmMountSelfCheck="11/11"`、`esmSmokeOk=true`
- **CDP 截图回归（最终 HTML 重跑）**：`hw24-screenshot-harness.cjs` 返回 `totalChecks=26`、`passed=26`、`failed=0`、`consoleErrors=0`、`validScreenshotsCount=26`，标注 `navigationOrigin: "file-fallback-sandbox-http-blocked"`。

**无实机同源联调截图不算真完成。**
