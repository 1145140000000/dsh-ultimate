# DSH UI 合并报告 — `20270101-ae30`

- **Build 标记**：`3.0.0-20270101-ae30`
- **基准版本**：`20270101-ae29`
- **硬排除基线（未修改、未回滚、未打包）**：**`EXCLUDED: ui/dsh-data-shard-0.js`**（本地 `hf*` 三 ID 修复版为唯一权威基线）
- **改动文件（仅 1 个）**：
  - `ui/production-dashboard.html` — `309,823` B，SHA256：`8081fd0c026f01d9abba58b98113d604eb6f455a4aaab94e7d646eff7e6136e5`

## 1. 选型理由（避开已完成的 ARIA 轮次，针对真实运行时边界缺陷加固）

通扫 `ae29` 现役 UI 文件时确认：`dsh-styles-core.css` 第 31 行起非 `var()` 硬编码 hex 已为 `0`，`safeReadStorage` 内两处 `JSON.parse` 已在 `try/catch` 中受保护；真正存在边界隐患的是监控区 **`animateAeNumberRoll`** 与 **`#dshMonitorMetricsStrip`**：

1. **`toFixed()` 越界与科学计数法精度缺陷**：`animateAeNumberRoll` 原先直接将 `opts.decimals` 或 `String(targetVal).split('.')[1].length` 传入 `toFixed()`。当传入 `decimals > 100` 时会直接抛出 **`RangeError`**；当传入科学计数法字符串（如 `'1.5e-7'`）时会将 `'5e-7'` 误计为 4 位小数（输出 `0.0000`）。本轮钳制 `decimals` 至 `[0, 20]`、过滤科学计数法字符串，并在 `fmt(v)` 内补齐 `Number.isFinite(v)` 兜底。
2. **`#dshMonitorMetricsStrip` 缺少区域语义**：补充 `role="region"` 与 `aria-label="运行监控关键指标"`。

## 2. 前后量化对比

| 指标 | `ae29`（前） | `ae30`（后） | 变化 |
| --- | ---: | ---: | --- |
| `animateAeNumberRoll(el, 12.5, {decimals: 150})` | 抛 `RangeError` | 钳制为 `decimals=20`（`12.50000000000000000000`） | 消除崩溃 |
| `animateAeNumberRoll(el, '1.5e-7', {})` | 误判 `decimals=4`（`'0.0000'`） | 安全归 `0`（不把指数字符计入小数位） | 修复精度误判 |
| `fmt(v)` 非有限值保护 | 无 | `Number.isFinite(v) ? v : num` | 防止插值异常输出 `NaN`/`Infinity` |
| `#dshMonitorMetricsStrip` 区域语义 | 无 | `role="region"` + `aria-label="运行监控关键指标"` | 监控 KPI 区域结构清晰 |
| `node --check`（7 内联 + 20 外链 JS） | `0` 错误 | `0` 错误 | 全过 |

## 3. 校验结果（`/tmp/verify_ae30.mjs`）

- `[OK]` `ae30` build 标记 `3.0.0-20270101-ae30`、`fetchpriority`、`4/4` `<head>` `preload`（`< 3 KB`）
- `[OK]` `ae30` 静态与动态实测通过：`decimals=150` 钳制为 `20`（`0` RangeError）、科学计数法 `'1.5e-7'` 安全输出 `'0'`、`fmt` 非有限值保护、`#dshMonitorMetricsStrip` 区域语义
- `[OK]` `ae29`/`ae28`/`ae27`/`ae26`/`ae25` 回归全过
- `[OK]` `node --check` 覆盖全部 `7` 个内联 `<script>`/`type="module"` 块 + `20` 个外链 JS（`0 SyntaxError`）
- `[OK]` 全部前轮回归全过：CSS 花括号平衡 `0`、FOUC 保护、`dashboard-bugfix-20270101`、6 层降级横幅、能力门禁、聊天 `6/6`、`content-visibility: auto`、`DocumentFragment`、`120ms` 防抖、`v410`/`v2539`/`/api/studio/skills`、`will-change=1`（AE JS=`0`）、`dsh-data-index.js` `3,286` 键、`dsh-panel-index.js` `186,705` B（`< 204,800` B，`3,373` 项）、8 视图方向切页、`animationend` 清理、`stagger 12/38`、`isAeReducedMotion()` 三源（`0` reflow）

## 4. 本地镜像同步命令（保护 `ui/dsh-data-shard-0.js`）

> **注意**：`EXCLUDED: ui/dsh-data-shard-0.js` — 以下命令明确排除该文件，防止覆盖本地 `hf*` 三 ID 修复版。

```bash
# 1. 解压到临时目录
mkdir -p /tmp/ae30-unpack && unzip -o dsh-merge-ui-ae30-20270101.zip -d /tmp/ae30-unpack

# 2. 确认包内不含 ui/dsh-data-shard-0.js
test ! -e /tmp/ae30-unpack/ui/dsh-data-shard-0.js && echo "OK: ui/dsh-data-shard-0.js excluded"

# 3. 仅同步 ae30 变更的 1 个 UI 文件到 ~/workspace/dsh-gemini-rewrite/repo/
cp /tmp/ae30-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html

# 4. 校验 SHA256
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
```

## 5. 实机截图验收清单

1. 硬刷新确认 `<meta name="dsh-dashboard-build" content="3.0.0-20270101-ae30">`，控制台 `0` JS 错误。
2. 切入监控视图查看 `#dshMonitorMetricsStrip` 3 张 KPI 卡正常滚动且带 `role="region"`。
3. 确认本地 `ui/dsh-data-shard-0.js`（`hf*` 版）SHA256 未变化。
