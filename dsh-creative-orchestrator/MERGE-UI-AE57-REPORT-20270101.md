# MERGE-UI-AE57-REPORT-20270101

- **构建号**：`3.0.0-20270101-ae57`（基于 `ae56` `485,010` B）
- **Schema**：`dsh.mg1-g11.ae-distill.v11`
- **基线排除**：`EXCLUDED: ui/dsh-data-shard-0.js`（用户本地 `hf*` 三 ID 修复版为唯一权威基线）
- **改动文件**：`ui/production-dashboard.html`（`485,010` B → `491,534` B，`+6,524` B）
- **改动文件 SHA256**：`a96e9f400428098c82ae326b8bda0d8474c0f1818471f22584b28f6dbdec3876`

## 本轮核心交付
1. **G11 索引点组名定位引擎（联动工作台与报告）**：
   - `#mg1G11IndexPanel` 内 `M-G1`–`G10` 十组组名升级为原生 `<button type="button" id="mg1G11Jump_<id>" class="mg1-g11-jump-btn">`，具备清晰 `aria-label` 与 `:focus-visible` 焦点环。
   - 点击或按 `Enter`/`Space` 后：① 滚动定位至目标引擎区块（降动效下 `behavior: 'auto'`，无闪烁）并聚焦首个可交互控件；② 设置 `data-g11-highlight="true"` 柔和描边临时高亮（2.6s 自动清除，切换组时先清旧高亮）；③ 同步刷新 `#mg1G11ReportOut` 并标记 `focusedGroup` 与 `[当前聚焦]`，同时在 `#mg1G11ReportStatus` 播报已定位目标。
   - 已暴露 `focusG11EngineSection(groupId)` 至 `window.DSH_MG1_ENGINE`。
2. **报告一键复制必含 `build` 号**：
   - 点击 `#mg1G11CopyReportBtn` 时强制调用 `refreshG11ReportView()` 生成最新报告文本，显式包含 `3.0.0-20270101-ae57`、`dsh.mg1-g11.ae-distill.v11`、`10/10 (100%)` 与 `[M-G1]`–`[G10]`。
   - 同时支持 `navigator.clipboard.writeText` 与无剪贴板 API 时的 `<textarea>` + `document.execCommand('copy')` 回退路径；成功均在 `#mg1G11ReportStatus` 反馈 `已复制报告（含 3.0.0-20270101-ae57）`。
3. **窄屏与键盘路径复验**：
   - `@media (max-width: 480px)` 下 `#mg1G11IndexPanel [id^="mg1G11Jump_"]` 允许换行（`white-space: normal !important; word-break: break-word; overflow-wrap: anywhere`），高亮 `outline-offset: 1px`，避免窄屏溢出。
   - 键盘 `Tab` 可完整遍历 `#mg1G11IndexPanel` 内全部 `24` 个可聚焦元素（`10` 个组名定位按钮 + `10` 个运行按钮 + 一键全检 + 生成报告 + 复制报告 + 报告 `<pre tabindex="0">`）。

## 验收结果
- 语法检查：`node --check` 通过 `7` 个内联脚本块（含 ESM）+ `19` 个外部 JS（不含 `dsh-data-shard-0.js`）+ 动态 `srcdoc` `<script>`（`SRCDOC_SYNTAX_OK`）。
- 联动自测：`10/10` 组名定位按钮点击、高亮切换、滚动、聚焦、报告联动全部通过；`focusG11EngineSection('G4')` 正常、无效 ID 安全返回 `ok: false`。
- 复制自测：无剪贴板回退路径与 Clipboard API 路径均校验通过（报告 `1,149` 字符，含 `3.0.0-20270101-ae57` 与 `[M-G1]`–`[G10]`）。
- 降动效与控制台：`reduced-motion` 下滚动切换为 `auto`、高亮保留无动画/过渡；`CONSOLE_ERRORS: 0`。
- 护栏：`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、AE JS `will-change=0`、零新增 `innerHTML`/`outerHTML`/`document.write`。

## 双镜像路径与本地同步
- **单份沙箱镜像路径**：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`
- **本地仓库同步命令**（排除 `ui/dsh-data-shard-0.js`）：
```bash
unzip -o dsh-merge-ui-ae57-20270101.zip -x "ui/dsh-data-shard-0.js" -d ~/workspace/dsh-gemini-rewrite/repo/
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期: a96e9f400428098c82ae326b8bda0d8474c0f1818471f22584b28f6dbdec3876
```
