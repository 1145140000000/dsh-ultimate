# MERGE-UI-AE56-REPORT-20270101（十组引擎自包含验收报告视图 + 移动窄屏防溢出复查）

## 1. 改动范围与构建信息
- **仅修改 1 个文件**：`ui/production-dashboard.html`（单份沙箱镜像路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`）。
- 大小变化：`480,437` B → `485,010` B（`+4,573` B）。
- SHA256：`253e87437aa3de28f4f406d4a58616a6e8702107795a3f40a1e14c8334c43e33`
- 构建标记递增：`3.0.0-20270101-ae55` → `3.0.0-20270101-ae56`（`aeTitle`、`#dshMg1Workbench` 标题、`getMg1PresetConfig().build` 同步）。
- 护栏：零新增 `innerHTML`/`outerHTML`/`document.write`，AE JS `will-change=0` / CSS `=1`，`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`；`ae20`–`ae55` 全部机制零回退（含 `pill` 修复）。

## 2. 十组引擎自包含验收报告视图
- 新增 **`buildG11AcceptanceReport()`**（挂载至 `window.DSH_MG1_ENGINE`），实跑 `runAllG11Checks()` 并输出自包含 Markdown/纯文本报告（含 `build: 3.0.0-20270101-ae56`、`schema: dsh.mg1-g11.ae-distill.v11`、时间戳、`reducedMotion`、`10/10 (100%)` 与 `M-G1`..`G10` 全量结果/耗时/控件数/摘要，实测长度 `1,092` 字符）。
- 新增 UI 入口（位于 `#mg1G11IndexPanel` 内）：
  - `#mg1G11ExportReportBtn`（「生成验收报告」，带 `aria-label`）
  - `#mg1G11CopyReportBtn`（「复制报告」，兼容无 Clipboard API 回退并更新 `#mg1G11ReportStatus`）
  - `#mg1G11ReportOut`（`<pre>`, `role="region"`, `aria-label`, `aria-live="polite"`, `tabindex="0"`）
- 点击 `#mg1G11RunAllBtn` 或初始化时自动刷新 `#mg1G11ReportOut`。

## 3. 移动窄屏防溢出复查与修复清单（`390×844` / `360px` / `≤480px`）
1. **盒模型与最大宽度兜底**：修复前局部容器缺少 `box-sizing: border-box` / `min-width: 0` → 修复后统一覆盖 `#dshMg1Workbench`、`#mg1G11IndexPanel`、`#dshMg1ConfigJson`、`#mg1G11ReportOut`。
2. **代码/报告长文本防横向撑破**：新增 `overflow-x: auto; white-space: pre-wrap; word-break: break-word;`。
3. **窄屏 `@media (max-width: 480px)` 折叠规则**：
   - G11 行 `[id^="mg1G11Row_"]` 允许 `flex-wrap: wrap`，结果文本 `[id^="mg1G11Res_"]` 占满行并 `overflow-wrap: anywhere`。
   - `mg1G4`–`mg1G10LiveDemoStrip` 与 G11 网格在窄屏下折叠为 `grid-template-columns: 1fr !important`。
   - `#dshMg1DemoStage svg` 增加 `max-width: 100%; height: auto`。

## 4. 回归与语法检查
- `node --check` 实校验：`7` 个内联脚本块（含 ESM）+ `19` 个外部 JS（排除 `dsh-data-shard-0.js`）+ 动态 `srcdoc` `<script>` 零 `SyntaxError`。
- 点击 `#mg1G11ExportReportBtn`、`#mg1G11CopyReportBtn`、`#mg1G11RunAllBtn`（含 `reduced-motion` 开启态）均正常更新且 `console.error = 0`。
- 保留 `:focus-visible` 与 `prefers-reduced-motion` 规则；`ae20`–`ae55` 回归全绿。

## 5. 硬基线排除与本地双镜像同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
unzip -o dsh-merge-ui-ae56-20270101.zip -d /tmp/dsh-ae56-unpack
cp /tmp/dsh-ae56-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: 253e87437aa3de28f4f406d4a58616a6e8702107795a3f40a1e14c8334c43e33
```
