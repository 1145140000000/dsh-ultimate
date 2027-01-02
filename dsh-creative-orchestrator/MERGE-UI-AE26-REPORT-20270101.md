# DSH UI 合并报告 — `20270101-ae26`

- **Build 标记**：`3.0.0-20270101-ae26`
- **基准版本**：`20270101-ae25`
- **硬排除基线（未修改、未回滚、未打包）**：**`EXCLUDED: ui/dsh-data-shard-0.js`**（本地 `hf*` 三 ID 修复版为唯一权威基线）
- **改动文件（仅 1 个）**：
  - `ui/production-dashboard.html` — `307,564` B，SHA256：`c5cca7795f83c9c200a569fc3fa1f35f982c38c08e84ac47aefd9bc1c131869f`

## 1. 选型理由（扫描 `ae25` 后选定真实缺口）

在 `ae25` 通扫 `ui/production-dashboard.html` 的无障碍语义与键盘可达性时，定位到三处明确缺口（零行为破坏、纯 WAI-ARIA + 键盘增强）：

1. **聊天 6 变体切换栏缺少 `tablist` 语义与方向键切换**：此前 `role="tablist"`、`role="tab"`、`aria-selected` 均为 `0`，切换按钮使用 `aria-pressed` 且不支持 `ArrowLeft`/`ArrowRight`/`Home`/`End`  roving `tabindex` 键盘导航。
2. **聊天预览区与面板搜索结果缺少状态播报**：`#dshChatVariantMeta`、`#dshChatBubblePreview`、`#dshPanelCatalogCount` 均未标记 `aria-live="polite"`，筛选或切换变体时屏幕阅读器无法感知结果更新。
3. **面板搜索框缺少可访问名称**：`#dshPanelSearchInput` 仅有 `placeholder`，无 `aria-label`。

## 2. 前后量化对比

| 指标 | `ae25`（前） | `ae26`（后） | 变化 |
| --- | ---: | ---: | --- |
| `aria-live` 属性计数（静态） | `3` | `6` | **`+3`**（聊天标题、气泡区、面板目录计数） |
| `aria-selected` 属性计数（静态） | `0` | `3` | **`+3`**（替代 tab 上的 `aria-pressed`，覆盖 6/6 运行时 tab） |
| `aria-label` 属性计数（静态） | `24` | `26` | **`+2`**（`#dshChatVariantPreviewBar`、`#dshPanelSearchInput`） |
| `role="tablist"` / `role="tab"` / `role="tabpanel"` | `0 / 0 / 0` | `1 / 6(运行时) / 1` | 完整 WAI-ARIA tablist 模式 |
| 聊天 6 变体键盘方向键导航 | 不支持 | `ArrowRight` / `ArrowLeft`（循环）/ `Home` / `End` | 同步更新 `aria-selected`、roving `tabindex` 与焦点 |
| `node --check`（7 内联 + 20 外链 JS） | `0` 错误 | `0` 错误 | 全过 |

## 3. 校验结果（`/tmp/verify_ae26.mjs`）

- `[OK]` `ae26` build 标记 `3.0.0-20270101-ae26`、`fetchpriority`、`4/4` preload-to-script 精确匹配（`< 3 KB`）
- `[OK]` `ae26` ARIA 静态断言（`aria-live=6`, `aria-label=26`, `aria-selected=3`）
- `[OK]` `ae26` 动态键盘导航实测：`ArrowRight`/`ArrowLeft` 首尾循环、`Home`/`End`、roving `tabindex`（`0`/`-1`）、焦点移动与 `data-chat-variant` 联动全过
- `[OK]` `ae25` 回归全过：`:focus-visible=11`、`dshAePanelOpen` + 3 源 `reduced-motion`
- `[OK]` `node --check` 覆盖全部 `7` 个内联 `<script>`/`type="module"` 块 + `20` 个外链 JS（`0 SyntaxError`）
- `[OK]` 全量回归全过：CSS 花括号平衡 `0`、FOUC 保护、`dashboard-bugfix-20270101`、6 层降级横幅、能力门禁、聊天 `6/6`、`content-visibility: auto`、`DocumentFragment`、`120ms` 搜索防抖、`v410`/`v2539`/`/api/studio/skills`、`will-change=1`（AE JS=`0`）、`dsh-data-index.js` `3,286` 键、`dsh-panel-index.js` `186,705` B（`< 204,800` B，`3,373` 项）
- `[OK]` 8 视图方向切页、`animationend` 清理、`stagger 12/38`、`isAeReducedMotion()` 三源（`0` reflow）通过

## 4. 本地镜像同步命令（保护 `ui/dsh-data-shard-0.js`）

> **注意**：`EXCLUDED: ui/dsh-data-shard-0.js` — 以下命令明确排除该文件，防止覆盖本地 `hf*` 三 ID 修复版。

```bash
# 1. 解压到临时目录
mkdir -p /tmp/ae26-unpack && unzip -o dsh-merge-ui-ae26-20270101.zip -d /tmp/ae26-unpack

# 2. 确认包内不含 ui/dsh-data-shard-0.js
test ! -e /tmp/ae26-unpack/ui/dsh-data-shard-0.js && echo "OK: ui/dsh-data-shard-0.js excluded"

# 3. 仅同步 ae26 变更的 1 个 UI 文件到 ~/workspace/dsh-gemini-rewrite/repo/
cp /tmp/ae26-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html

# 4. 校验 SHA256
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
```

## 5. 实机截图验收清单

1. 硬刷新确认 `<meta name="dsh-dashboard-build" content="3.0.0-20270101-ae26">`，控制台 `0` JS 错误。
2. 聚焦聊天 6 变体切换栏，按左右方向键、`Home`、`End`，确认选中的变体切换、`2px` 焦点环跟随移动、且气泡区同步更新。
3. 在面板目录搜索框输入关键词，确认计数文本正常刷新且具备 `aria-live="polite"`。
4. 确认本地 `ui/dsh-data-shard-0.js`（`hf*` 版）SHA256 未变化。
