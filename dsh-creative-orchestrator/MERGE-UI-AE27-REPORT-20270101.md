# DSH UI 合并报告 — `20270101-ae27`

- **Build 标记**：`3.0.0-20270101-ae27`
- **基准版本**：`20270101-ae26`
- **硬排除基线（未修改、未回滚、未打包）**：**`EXCLUDED: ui/dsh-data-shard-0.js`**（本地 `hf*` 三 ID 修复版为唯一权威基线）
- **改动文件（仅 2 个）**：
  - `ui/production-dashboard.html` — `307,897` B，SHA256：`6e77b32f984ce0f8f5cc8b72c6f578671c6d00c19229771055db71e0f0d0a473`
  - `ui/dsh-styles-core.css` — `56,685` B，SHA256：`afd1fd317137ec2c315aca4abcc6b177642851e50c0658ae90918906e793705d`

## 1. 选型理由（通扫 `ae26` 发现的真实缺陷与无障碍缺口）

1. **真实 JS 重复派发 bug**：`switchView(name)` 在切换 `.nav-item` 的前后各写了一次 `if (name === 'monitor') window.dispatchEvent(new CustomEvent('dsh-monitor-view-active'));`，导致每次切入监控视图都会重复派发 **2 次** `dsh-monitor-view-active`。本轮已去重为 **1 次**。
2. **主导航 8 个视图按钮缺少 `aria-current="page"`**：此前全站 `aria-current` 计数为 `0`。本轮在首屏 `dashboard` 按钮补初始 `aria-current="page"`，并在 `switchView(name)` 内动态同步唯一激活项（其余移除 `aria-current`）。
3. **面板搜索框缺少 `Escape` 快捷清空**：`#dshPanelSearchInput` 支持 `Enter` 立即搜索，但不支持 `Escape` 清空并取消未触发的 `120ms` 防抖定时器。本轮已补齐。
4. **高对比度模式（`forced-colors`）兼容缺失**：`dsh-styles-core.css` 中 `@media (forced-colors: active)` 为 `0`。本轮补齐系统 `Highlight` 轮廓，覆盖当前导航、激活变体 tab、激活预设卡及 7 个焦点控件。

## 2. 前后量化对比

| 指标 | `ae26`（前） | `ae27`（后） | 变化 |
| --- | ---: | ---: | --- |
| 切入 `monitor` 视图派发 `dsh-monitor-view-active` 次数 | `2`（重复 bug） | `1` | **`-50%`**（消除重复触发） |
| 主导航 `.nav-item` `aria-current="page"` | `0` | `1`（首屏 `dashboard` + 动态同步 8 视图） | 完整 WAI-ARIA 当前页语义 |
| `#dshPanelSearchInput` `Escape` 清空 & 取消防抖 | 不支持 | 支持 | 一键清空并立即重绘 |
| `dsh-styles-core.css` `@media (forced-colors: active)` | `0` | `1` | 覆盖活跃态 + 焦点态高对比度轮廓 |
| `dsh-styles-core.css` 基础 `:focus-visible` 选择器 | `11` | `11`（+ 高对比度块内 `7`） | 未回退 |
| `node --check`（7 内联 + 20 外链 JS） | `0` 错误 | `0` 错误 | 全过 |

## 3. 校验结果（`/tmp/verify_ae27.mjs`）

- `[OK]` `ae27` build 标记 `3.0.0-20270101-ae27`、`./dsh-styles-core.css?v=20270101-ae27`、`fetchpriority`、`4/4` `<head>` `preload`（`< 3 KB`）
- `[OK]` `ae27` 专项验证通过：`switchView("monitor")` 动态同步 `aria-current="page"` 并只派发 **1 次** `dsh-monitor-view-active`（`2 -> 1`）、`Escape` 清空、高对比度块完整
- `[OK]` `ae26` ARIA 与 `ae25` 回归全过（基础 `:focus-visible=11`、`dshAePanelOpen` 完整）
- `[OK]` `node --check` 覆盖全部 `7` 个内联 `<script>`/`type="module"` 块 + `20` 个外链 JS（`0 SyntaxError`）
- `[OK]` 全部前轮回归全过：CSS 花括号平衡 `0`、FOUC 保护、`dashboard-bugfix-20270101`、6 层降级横幅、能力门禁、聊天 `6/6`、`content-visibility: auto`、`DocumentFragment`、`120ms` 搜索防抖、`v410`/`v2539`/`/api/studio/skills`、`will-change=1`（AE JS=`0`）、`dsh-data-index.js` `3,286` 键、`dsh-panel-index.js` `186,705` B（`< 204,800` B，`3,373` 项）
- `[OK]` 动态校验通过：聊天 `tablist` 方向键导航、8 视图方向切页、`animationend` 清理、`stagger 12/38`、`isAeReducedMotion()` 三源（`0` reflow）

## 4. 本地镜像同步命令（保护 `ui/dsh-data-shard-0.js`）

> **注意**：`EXCLUDED: ui/dsh-data-shard-0.js` — 以下命令明确排除该文件，防止覆盖本地 `hf*` 三 ID 修复版。

```bash
# 1. 解压到临时目录
mkdir -p /tmp/ae27-unpack && unzip -o dsh-merge-ui-ae27-20270101.zip -d /tmp/ae27-unpack

# 2. 确认包内不含 ui/dsh-data-shard-0.js
test ! -e /tmp/ae27-unpack/ui/dsh-data-shard-0.js && echo "OK: ui/dsh-data-shard-0.js excluded"

# 3. 仅同步 ae27 变更的 2 个 UI 文件到 ~/workspace/dsh-gemini-rewrite/repo/
cp /tmp/ae27-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
cp /tmp/ae27-unpack/ui/dsh-styles-core.css ~/workspace/dsh-gemini-rewrite/repo/ui/dsh-styles-core.css

# 4. 校验 SHA256
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/dsh-styles-core.css
```

## 5. 实机截图验收清单

1. 硬刷新确认 `<meta name="dsh-dashboard-build" content="3.0.0-20270101-ae27">`，控制台 `0` JS 错误。
2. 切换左侧主导航 8 个视图，检查 `aria-current="page"` 始终只出现在当前激活按钮上；切入监控视图时 `dsh-monitor-view-active` 仅触发 `1` 次。
3. 在面板目录搜索框输入关键词后按 `Escape`，确认输入立即清空且结果恢复默认视图。
4. 确认本地 `ui/dsh-data-shard-0.js`（`hf*` 版）SHA256 未变化。
