# MERGE-UI-AE98-REPORT-20270102（HW28 增量报告）

- **构建版本**：`3.0.0-20270102-ae98`（增量自 `3.0.0-20270102-ae97`）
- **核心产物**：
  - `ui/production-dashboard.html`：`1,074,308` B（SHA256 `48640d828c9d28e113c7834c7f7fd6311bdd3bf797046a962f2bab5e1c59937b`）
  - `lib/webui-server.js`：`13,429` B（SHA256 `76d68f64b6acf8c17070317dea67626aa3965454e6b81036d586e7069aab8978`）
  - `backend/hw24-screenshot-harness.cjs`：`29,857` B（SHA256 `1fae8f7ae1919c7176fbc1c19e690df41027a04280c76113de4ef98edf01f849`）
  - `SCREENSHOT-CHECKLIST-AE98.json`、`LEDGER-SIGNOFF-AE98-20270102.md`、`GPT-MOUNT-PATCH-AE98-20270102.md`

## 本轮闭环

1. **同源联调真截图尝试与诚实回退**：优先尝试 `http://127.0.0.1:<port>/production-dashboard.html`，沙箱隔离策略拦截 loopback（返回 `chrome-error://chromewebdata/`），诚实标注 `navigationOrigin: "file-fallback-sandbox-http-blocked"` 后捕获 `30/30` 张有效 PNG（`consoleErrors: 0`）。
2. **服务端动态 `index.json` 闭环**：`lib/webui-server.js` 新增 `buildEvidenceIndex(evidenceDir)`，支持目录缺失诚实 `404`、损坏 `index.json` 诚实 `500`、仅存 PNG 时动态扫描生成 `index.json` 并逐张重验魔数/尺寸/SHA256。
3. **Providers 三态复核**：`GET /config` → `200`（零密钥/token/CSRF）；缺 CSRF `POST /test` → `403`；有效 CSRF 但未配置 4 个 provider（`webSearch`/`enhanceEngine`/`sfxLibrary`/`animeParser`）→ 全部诚实返回 `503 feature-disabled`。
