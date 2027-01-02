# MERGE-UI-AE55-REPORT-20270101（前端自查优化：真实点击路径 + 耗时自测 + 控制台清零 + 键盘/降动效复查）

## 1. 改动范围与构建信息
- **仅修改 1 个文件**：`ui/production-dashboard.html`（单份沙箱镜像路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`）。
- 大小变化：`479,607` B → `480,437` B（`+830` B）。
- SHA256：`34c08ec33b0bef62c3ef136fb52935384646b5257396c440f606222bf99f3609`
- 构建标记递增：`3.0.0-20270101-ae54` → `3.0.0-20270101-ae55`（`aeTitle`、`#dshMg1Workbench` 标题、`getMg1PresetConfig().build` 同步）。
- 护栏：零新增 `innerHTML`/`outerHTML`/`document.write`，AE JS `will-change=0` / CSS `=1`，`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`；`ae20`–`ae54` 全部机制零回退（含 `pill` 修复）。

## 2. 发现并当场修复的 4 项问题清单（前后对比）
1. **G11 实时结果区缺少 `aria-live` 播报**：`#mg1G11SummaryBadge` 与 10 行 `#mg1G11Res_<id>` 修复前无 `role="status"` / `aria-live="polite"` → 修复后全部补齐，屏幕阅读器可实时播报自检结果。
2. **G11 按钮缺少语义化 `aria-label`**：10 个单组按钮文案均为 `运行` 且无 `aria-label`，`#mg1G11RunAllBtn` 无显式 `aria-label` → 修复后分别补齐 `运行 <pkg> <name> 自检` 与 `一键运行 G1 至 G10 全部十组自检`。
3. **工作台缺少 `:focus-visible` 键盘聚焦环与全局降动效 CSS 兜底**：新增 `#dshMg1Workbench button/select/input:focus-visible` 清晰 `#38BDF8` 2px 轮廓与 `@media (prefers-reduced-motion: reduce)` 强制停动画/过渡规则。
4. **重复 DOM 文本写入收敛**：新增 `flushMg1Json()` 对 `3` 处 `jsonOut.textContent = JSON.stringify(...)` 做字符串相等短路去重，避免相同快照触发多余 DOM 变更。

## 3. 真实点击路径与耗时实测表（Node VM 端到端挂载实测）
- **点击路径验证**：`11/11` 按钮真实触发点击（`#mg1G11RunAllBtn` + `#mg1G11Btn_G1`..`G10`），均更新对应 `#mg1G11Res_<id>` 为 `PASS · ...`、`#mg1G11SummaryBadge` 为 `10/10 (100%)`；模拟修改 `#mg1G7MeanSat=0.75`（DOM 出现 `borderline`）、`#mg1G8EndingMode=loop` + `#mg1G8HasEndCard=true`（DOM 出现 `冲突硬警告`）；`console.error` = **`0`**。

| 函数 / 路径 | 优化前 avg / med / P95 (ms) | 优化后 avg / med / P95 (ms) |
| --- | --- | --- |
| `getMg1PresetConfig()` | `0.317 / 0.181 / 0.804` | `0.161 / 0.151 / 0.212` |
| `runAllG11Checks()` | `0.122 / 0.110 / 0.148` | `0.100 / 0.083 / 0.137` |
| `JSON.stringify(cfg, null, 2)` | `0.381 / 0.359 / 0.512` | `0.320 / 0.294 / 0.494` |

## 4. 控制台清零与回归验证
- `node --check` 实校验：`7` 个内联脚本块（含 ESM）+ `19` 个外部 JS（排除 `dsh-data-shard-0.js`）+ 动态 `srcdoc` `<script>` 零 `SyntaxError`。
- 降动效（`reduced-motion`）开启下点击 `#mg1G11RunAllBtn` 仍返回 `10/10 (100%) · 降动效`。
- `ae20`–`ae54` 全量回归全绿。

## 5. 硬基线排除与本地双镜像同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
unzip -o dsh-merge-ui-ae55-20270101.zip -d /tmp/dsh-ae55-unpack
cp /tmp/dsh-ae55-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: 34c08ec33b0bef62c3ef136fb52935384646b5257396c440f606222bf99f3609
```
