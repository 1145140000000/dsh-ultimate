# MERGE-UI-AE96-REPORT-20270102（HW26 增量报告）

- **构建版本**：`3.0.0-20270102-ae96`（增量自 `3.0.0-20270102-ae95`）
- **核心产物**：
  - `ui/production-dashboard.html`：`1,072,307` B（SHA256 `65ac6cbf292964b3527906718f4c4e665de7350e52d9d3f03c5c1b72d0e45535`）
  - `backend/hw24-screenshot-harness.cjs`：`28,427` B（SHA256 `65ce0a48691e6833e02d8d807f58b154e63e8fdad80c2780b3565795579fe9a2`）
  - `SCREENSHOT-CHECKLIST-AE96.json`：`15×2=30` 校验点（含 `480px` 底栏无溢出断言）
  - `GPT-MOUNT-PATCH-AE96-20270102.md` & `LEDGER-SIGNOFF-AE96-20270102.md`

## 本轮关键突破与修复

1. **零依赖 CDP `Page.captureScreenshot` 真截图打通**：
   - 在 `backend/hw24-screenshot-harness.cjs` 内置极简 RFC 6455 WebSocket CDP 客户端（零外部依赖），启动沙箱系统 `Chromium 156.0.8078.114`（`--no-sandbox`、`--disable-gpu`、`--disable-dev-shm-usage`、`--hide-scrollbars`、独立 `--user-data-dir`、`DBUS_SESSION_BUS_ADDRESS=disabled:`）。
   - 沙箱实跑：`detectedEngine: "chromium-cdp"`、`engine: "chromium-cdp"`、**`totalChecks: 30`、`passed: 30`、`failed: 0`、`validScreenshotsCount: 30`、`screenshotCapturedAny: true`、`consoleErrors: 0`**（每张桌面 PNG `1440×900` ~`1.09 MB`，每张窄屏 PNG `480×900` ~`289 KB`，全部通过 PNG 魔数 + `IHDR` + SHA-256 严格校验）。
2. **`≤480px` 底栏溢出根因修复与实测验证**：
   - 实拍首次定位 `footer.bottom-drawer` 在 `480px` 下 `footRight: 485.09375`（`+5.09px` 横向溢出）。
   - 在 `</body>` 前注入级联覆盖样式 `#hw26BottomDrawerCascadeFix`，复跑 CDP 实测：**`scrollWidth: 480`, `innerWidth: 480`, `docOverflow: false`, `footRight: 480`, `footOverflow: false`**。
3. **`#hw25EvidenceSection` 自动同源加载**：
   - 页面加载时自动 `GET ./index.json`，无文件/404 诚实显示空态并保留手动选择文件入口。

## 护栏核对

- `FRP=0`、`aipj=0`、`credentialRef=4`、`G5_STYLE_REGISTRY=1`、`runtime-jobs-ring=0`、`logTail=0`。
- `HAS_SHARD0=False`、`BACKEND_JS_IN_ZIP=0`、`testzip() == None`。
- 三档销项：真完成 `0` / 部分 `15` / 未完成 `2`（HW4、FRP）。
