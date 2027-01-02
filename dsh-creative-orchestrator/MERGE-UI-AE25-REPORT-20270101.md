# DSH UI 合并报告 — `20270101-ae25`

- **Build 标记**：`3.0.0-20270101-ae25`
- **基准版本**：`20270101-ae24`
- **硬排除基线（未修改、未回滚、未打包）**：**`EXCLUDED: ui/dsh-data-shard-0.js`**（本地 `hf*` 三 ID 修复版为唯一权威基线）
- **改动文件（仅 2 个）**：
  - `ui/dsh-styles-core.css` — `55,951` B，SHA256：`f024cc88bfafcdbdd8b2a7eec920d9c02872323e653927f9aa22bb625300d014`
  - `ui/production-dashboard.html` — `306,038` B，SHA256：`633858d9e954327fca8e7a6301fded7a972817351e4b27f11fbd752fa535b7ba`

## 1. 选型理由（通扫 `ae24` 后选定收益最高、零回归风险项）

在 `ae20`（长列表虚拟化 / `DocumentFragment` / `120ms` 防抖）、`ae21`（数据索引双后缀压缩）、`ae22`（聊天六变体 + 能力门禁）、`ae23`（8 视图方向感知切页）、`ae24`（首屏 `fetchpriority` + 4 条 `<head>` `preload`）均已落地后，本轮对 `ae24` 现役 UI 做全量排查，定位到两处可直接落地、零行为破坏的真实短板：

1. **键盘可访问焦点环缺口**：`dsh-styles-core.css` 中既有 `:focus-visible` 仅覆盖 `4` 个基础选择器，7 个 AE/目录高频交互控件缺乏统一键盘焦点环。
2. **按需目录展开缺少 AE 入场过渡**：`#dshPanelMountedList > details[open]` 展开时直接瞬显，缺少与主界面一致的 GPU `transform + opacity` 入场过渡及三源 `reduced-motion` 覆盖。

同时确认了另外两项无需动刀的安全现状（避免无效改动）：
- 4 条 `<link rel="preload" as="script">` 与对应 `<script src="..." defer>` **4/4 完全一致**，且全部在 `<head>` 前 `3 KB` 内被发现。
- AE CSS 中出现的 `6` 处十六进制色值均已位于 `var(--..., #hex)` fallback 内，保留以保护首屏 FOUC 兜底。

## 2. 前后量化对比

| 指标 | `ae24`（前） | `ae25`（后） | 变化 |
| --- | ---: | ---: | --- |
| `:focus-visible` CSS 选择器数（去注释） | `4` | `11` | **`+7`** 个控件补齐统一 `2px solid var(--dsh-ae-primary)` 焦点环 |
| `#dshPanelMountedList > details[open]` AE 入场动效 | `0` | `1` | 新增 `dshAePanelOpen`（`220ms var(--dsh-ease-enter)`，仅 `transform + opacity`） |
| `details[open]` 三源 `reduced-motion` 覆盖 | `0` | `3/3` | `data-reduced-motion="true"`、`data-animations="off"`、`prefers-reduced-motion: reduce` |
| AE25 新增硬编码色值（非 `var()` fallback） | — | `0` | 纯语义 CSS 变量 |
| `preload` 与 `<script defer>` href 一致性 | `4/4` | `4/4` | 全数 `< 3 KB` 首屏发现 |
| `dsh-styles-core.css` `will-change` 计数 | `1` | `1` | 未新增（AE 动效 JS 为 `0`） |
| `node --check`（7 内联 + 20 外链 JS） | `0` 错误 | `0` 错误 | 全过 |

新增覆盖的 7 个 `:focus-visible` 控件：
- `.dsh-chat-variant-btn:focus-visible`
- `.dsh-ae-preset-card:focus-visible`
- `#dshPanelLoadMoreBtn:focus-visible`
- `#dshPanelSearchInput:focus-visible`
- `#dshPanelMountedList > details > summary:focus-visible`
- `.dsh-skill-toggle-lbl input:focus-visible`
- `#dshReplayWorkflowGraphBtn:focus-visible`

## 3. 校验结果（`/tmp/verify_ae25.mjs`）

- `[OK]` `ae25` build 标记、`dsh-styles-core.css?v=20270101-ae25`、`fetchpriority`、`4/4` preload-to-script 一致（`< 3 KB`）
- `[OK]` `:focus-visible` `4 -> 11`（`+7` 控件）& `dshAePanelOpen` `0 -> 1`（`220ms` GPU `transform+opacity` + 3 源 `reduced-motion`）
- `[OK]` AE25 CSS 块 `0` 硬编码 hex
- `[OK]` `node --check` 覆盖全部 7 个内联 `<script>` 块 + 20 个外链 JS（`0 SyntaxError`）
- `[OK]` 全量回归全过：CSS 花括号平衡 `0`、FOUC 保护、6 层降级横幅、能力门禁、聊天六变体、`content-visibility`、`DocumentFragment`、`120ms` 搜索防抖、`v410`/`v2539`、`will-change=1`
- `[OK]` 动态校验：8 视图方向切页、`animationend` 清理、`stagger 12/38`、`isAeReducedMotion()` 三源（`0` reflow）

## 4. 本地镜像同步命令（保护 `ui/dsh-data-shard-0.js`）

> **注意**：`EXCLUDED: ui/dsh-data-shard-0.js` — 以下同步命令明确排除该文件，防止覆盖本地 `hf*` 三 ID 修复版。

```bash
# 1. 解压到临时目录
mkdir -p /tmp/ae25-unpack && unzip -o dsh-merge-ui-ae25-20270101.zip -d /tmp/ae25-unpack

# 2. 确认包内不含 ui/dsh-data-shard-0.js
test ! -e /tmp/ae25-unpack/ui/dsh-data-shard-0.js && echo "OK: ui/dsh-data-shard-0.js excluded"

# 3. 仅同步 ae25 变更的 2 个 UI 文件到 ~/workspace/dsh-gemini-rewrite/repo/
cp /tmp/ae25-unpack/ui/dsh-styles-core.css ~/workspace/dsh-gemini-rewrite/repo/ui/dsh-styles-core.css
cp /tmp/ae25-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html

# 4. 校验 SHA256
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/dsh-styles-core.css ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
```

## 5. 实机截图验收清单

1. 硬刷新后确认 `<meta name="dsh-dashboard-build" content="3.0.0-20270101-ae25">`，控制台 `0` JS 错误。
2. 用 `Tab` 键遍历聊天变体按钮、AE 预设卡、搜索框、目录展开标题、加载更多按钮、技能开关、重播按钮，确认均显示清晰的 `2px` 主题色焦点环。
3. 在面板目录中点击任意 `<details>` 展开，确认内容有轻微 `6px` 上浮淡入；开启减少动效后展开应瞬时就位。
4. 确认本地 `ui/dsh-data-shard-0.js`（`hf*` 版）SHA256 未变化。
