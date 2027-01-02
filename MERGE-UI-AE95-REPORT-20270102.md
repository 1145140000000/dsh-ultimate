# MERGE-UI-AE95-REPORT-20270102（HW25 增量报告）

- **构建版本**：`3.0.0-20270102-ae95`（增量自 `3.0.0-20270102-ae94`）
- **核心产物**：
  - `ui/production-dashboard.html`：`1,068,256` B（SHA256 `66e1a19197284c7fda25c340fe2f91e34edb965fe80277bbaec0766fdb6fdb7b`）
  - `backend/hw24-screenshot-harness.cjs`：`20,453` B（SHA256 `750e774debdca6624d464c7f0451e96ceccd6e140fa3a77e667f959e2b8bbfd0`）
  - `SCREENSHOT-CHECKLIST-AE95.json`：`15×2=30` 校验点
  - `GPT-MOUNT-PATCH-AE95-20270102.md` & `LEDGER-SIGNOFF-AE95-20270102.md`

## 变更要点

1. **多引擎截图 harness 升级（`backend/hw24-screenshot-harness.cjs`）**
   - 探测顺序：`playwright` → `puppeteer` → 系统 `chromium`/`google-chrome`（`7000ms` 超时 + 快速熔断）→ `unavailable`。
   - 严格校验 PNG 魔数 `89 50 4E 47 0D 0A 1A 0A`、`bytes > 0`、`IHDR` 宽高 `> 0` 与 SHA-256。
   - 沙箱实跑结果：`detectedEngine: "chromium"` → `fallbackReason: "chromium-timeout-7000ms"` → 诚实回退 `engine: "unavailable"`，`30/30` 断言通过、`validScreenshotsCount: 0`、`screenshotCapturedAny: false`、`consoleErrors: 0`。
2. **截图证据视图与报告导出联动（`#hw25EvidenceSection`）**
   - 支持 `<input type="file" accept=".json">` 载入本地 `index.json`，或点击读取同源 `./index.json`（404 诚实降级）。
   - 仅当 `pngValid === true` 且路径安全时渲染 `<img>`，否则展示未捕获原因 `reason`。
   - `#hw24ExportJsonBtn` / `#hw24ExportMdBtn` 导出同步携带 `screenshotCaptured`、`engine`、`path`、`bytes`、`sha256`、`reason`，零 key / 零敏感值。

## 护栏核对

- `FRP=0`、`aipj=0`、`credentialRef=4`、`G5_STYLE_REGISTRY=1`、`runtime-jobs-ring=0`、`logTail=0`。
- `HAS_SHARD0=False`、`BACKEND_JS_IN_ZIP=0`、`testzip() == None`。
- **无实机截图不算真完成**：真完成 `0` / 部分 `15` / 未完成 `2`（HW4、FRP）。
