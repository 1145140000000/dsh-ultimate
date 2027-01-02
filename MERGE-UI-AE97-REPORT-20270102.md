# MERGE-UI-AE97-REPORT-20270102（HW27 增量报告）

- **构建版本**：`3.0.0-20270102-ae97`（增量自 `3.0.0-20270102-ae96`）
- **核心产物**：
  - `ui/production-dashboard.html`：`1,074,238` B（SHA256 `6d10c024628481432740adfd480f4497fad1a16b20af8739f0915691451350f5`）
  - `lib/webui-server.js`：`6,435` B（SHA256 `f9e87b017454295a3f4781422f0cd9cd6c4679f3ca0b096ec5001e1a6d0258fe`）
  - `backend/hw24-screenshot-harness.cjs`：`28,998` B（SHA256 `0096eff4185f809fdf14234594d1ccbaffd529fc2b3dbceec569daf8f08b7242`）
  - `SCREENSHOT-CHECKLIST-AE97.json`、`LEDGER-SIGNOFF-AE97-20270102.md`、`GPT-MOUNT-PATCH-AE97-20270102.md`

## 本轮闭环内容

1. **逐页目视判项与真实像素缺陷修复**：
   - 修复 `480px` 移动端底栏 `nav.sidenav` 两行孤儿换行（`动效预设展厅` 遮挡 KPI）→ 单行 6 枚等宽可滚图标条（`navHeight: 60`、`navSingleRow: true`）。
   - 修复 `480px` 顶栏 `同步` 竖向折行（`同`/`步`）与主题下拉截断（`Dreamy Nigh` → 完整 `Dreamy Night`）。
   - 保持 `footer.bottom-drawer` 在 `480px` 下 `footRight: 480`、`footOverflow: false`。
2. **`lib/webui-server.js` 后端挂载落地与实测**：
   - ESM 单例通过 `createRequire(import.meta.url)` 加载 `backend/mount-hw-routes.cjs`（`hw22 → hw15 → hw14 → hw13 → hw12 → hw7 → hw9 → hw10 → hw11`，`hw13` 与 `hw11` 共用 `hw11-studio-state.json`）。
   - 同源提供 `/index.json` 与 `/screenshots/*.png`（无文件返回诚实 `404`，带路径穿越防护）。
3. **证据闭环**：
   - `index.json` 自动写入 `verdict` / `defectNote` / `pass` 与 30 张有效 PNG 的字节数、宽高、SHA-256。
   - `#hw24ExportJsonBtn` / `#hw24ExportMdBtn` 导出字段与 `LEDGER-SIGNOFF-AE97-20270102.md` 严格一致，零密钥零 `credentialRef`。
