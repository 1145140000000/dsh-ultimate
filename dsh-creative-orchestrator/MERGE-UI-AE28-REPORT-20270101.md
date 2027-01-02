# DSH UI 合并报告 — `20270101-ae28`

- **Build 标记**：`3.0.0-20270101-ae28`
- **基准版本**：`20270101-ae27`
- **硬排除基线（未修改、未回滚、未打包）**：**`EXCLUDED: ui/dsh-data-shard-0.js`**（本地 `hf*` 三 ID 修复版为唯一权威基线）
- **改动文件（仅 1 个）**：
  - `ui/production-dashboard.html` — `308,998` B，SHA256：`5c93d3b7e835cfdb9e11ec22355b43dda71595560b62dc9dad0337b78384921e`

## 1. 选型理由（通扫 `ae27` 后选定 `#dshAePresetStage` / `#dshAePresetGrid` 缺口）

在 `ae26` 补齐聊天 6 变体 `tablist` 与方向键导航、`ae27` 修复 `dsh-monitor-view-active` 重复派发与主导航 `aria-current="page"` 后，扫描发现动效预设区的 5 张交互卡片（`#dshAePresetGrid`）及其预览舞台（`#dshAePresetStage`）仍存在两处无障碍与键盘可达性缺口：

1. `#dshAePresetStage` 缺少 `role="region"`、`aria-label` 与 `aria-live="polite"`，切换预设时舞台标题与节拍元数据更新无法被屏幕阅读器播报。
2. `#dshAePresetGrid` 缺少 `role="group"`、`aria-label` 及 `ArrowLeft`/`ArrowRight`/`Home`/`End` 键盘切换与焦点跟随。

## 2. 前后量化对比

| 指标 | `ae27`（前） | `ae28`（后） | 变化 |
| --- | ---: | ---: | --- |
| `aria-live` 属性计数（静态） | `6` | `7` | **`+1`**（`#dshAePresetStage`） |
| `aria-label` 属性计数（静态） | `26` | `28` | **`+2`**（`#dshAePresetStage`、`#dshAePresetGrid`） |
| `#dshAePresetGrid` 键盘导航（`5` 张卡） | 不支持 | `ArrowRight`/`ArrowLeft`（循环）/`Home`/`End` | 同步更新 `aria-pressed`、重播舞台动画并移动焦点 |
| `#dshAePresetStage` 区域语义 | 无 | `role="region"` + `aria-live="polite"` | 预设切换实时播报 |
| `node --check`（7 内联 + 20 外链 JS） | `0` 错误 | `0` 错误 | 全过 |

## 3. 校验结果（`/tmp/verify_ae28.mjs`）

- `[OK]` `ae28` build 标记 `3.0.0-20270101-ae28`、`fetchpriority`、`4/4` `<head>` `preload`（`< 3 KB`）
- `[OK]` `ae28` ARIA 静态检查（`aria-live=7`, `aria-label=28`）
- `[OK]` `ae28` 动态实测 `#dshAePresetGrid`（`5` 张卡）：`ArrowRight`/`ArrowLeft` 首尾循环、`Home`/`End`、`aria-pressed` 与焦点移动全过
- `[OK]` `ae27`/`ae26`/`ae25` 回归全过：`dsh-monitor-view-active=1`、`aria-current="page"`、`Escape` 清空、`forced-colors`、聊天 `tablist`、基础 `:focus-visible=11`、`dshAePanelOpen`
- `[OK]` `node --check` 覆盖全部 `7` 个内联 `<script>`/`type="module"` 块 + `20` 个外链 JS（`0 SyntaxError`）
- `[OK]` 全量回归全过：CSS 花括号平衡 `0`、FOUC 保护、`dashboard-bugfix-20270101`、6 层降级横幅、能力门禁、聊天 `6/6`、`content-visibility: auto`、`DocumentFragment`、`120ms` 防抖、`v410`/`v2539`/`/api/studio/skills`、`will-change=1`（AE JS=`0`）、`dsh-data-index.js` `3,286` 键、`dsh-panel-index.js` `186,705` B（`< 204,800` B，`3,373` 项）、8 视图方向切页、`animationend` 清理、`stagger 12/38`、`isAeReducedMotion()` 三源（`0` reflow）

## 4. 本地镜像同步命令（保护 `ui/dsh-data-shard-0.js`）

> **注意**：`EXCLUDED: ui/dsh-data-shard-0.js` — 以下命令明确排除该文件，防止覆盖本地 `hf*` 三 ID 修复版。

```bash
# 1. 解压到临时目录
mkdir -p /tmp/ae28-unpack && unzip -o dsh-merge-ui-ae28-20270101.zip -d /tmp/ae28-unpack

# 2. 确认包内不含 ui/dsh-data-shard-0.js
test ! -e /tmp/ae28-unpack/ui/dsh-data-shard-0.js && echo "OK: ui/dsh-data-shard-0.js excluded"

# 3. 仅同步 ae28 变更的 1 个 UI 文件到 ~/workspace/dsh-gemini-rewrite/repo/
cp /tmp/ae28-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html

# 4. 校验 SHA256
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
```

## 5. 实机截图验收清单

1. 硬刷新确认 `<meta name="dsh-dashboard-build" content="3.0.0-20270101-ae28">`，控制台 `0` JS 错误。
2. 在动效预设区聚焦 `#dshAePresetGrid` 任意预设卡，使用左右方向键、`Home`、`End` 切换，确认 `2px` 焦点环跟随移动、舞台标题与预览动画同步切换。
3. 确认本地 `ui/dsh-data-shard-0.js`（`hf*` 版）SHA256 未变化。
