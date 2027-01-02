# DSH UI 合并报告 — `20270101-ae29`

- **Build 标记**：`3.0.0-20270101-ae29`
- **基准版本**：`20270101-ae28`
- **硬排除基线（未修改、未回滚、未打包）**：**`EXCLUDED: ui/dsh-data-shard-0.js`**（本地 `hf*` 三 ID 修复版为唯一权威基线）
- **改动文件（仅 1 个）**：
  - `ui/production-dashboard.html` — `309,553` B，SHA256：`2a87bcaa32f668221d1ef3975e5de5d2e5ca9bc4f1b168ba237883ba50f5baac`

## 1. 选型理由（通扫 `ae28` 后补齐剩余 3 个 AE 交互模块语义）

在 `ae26`（聊天 `tablist`）、`ae27`（主导航 `aria-current="page"` + `monitor` 重复事件修复 + `forced-colors`）、`ae28`（动效预设区 `5` 卡键盘导航与舞台 `aria-live`）之后，扫描剩余 3 个 AE 核心模块定位到明确语义缺口（零行为破坏）：

1. **`#dshSkillsStatusText`**：异步拉取 `/api/studio/skills` 的状态提示缺少 `role="status"`、`aria-live="polite"`、`aria-atomic="true"`，加载/报错/重试状态更新无法播报。
2. **`#dshWorkflowGraphPreview` / `#dshWorkflowGraphTrack` / `#dshWorkflowConnectorLine`**：导演阶段连线图缺少 `role="region"`、`role="list"` 与装饰连线 `aria-hidden="true"`。
3. **`#dshAudioBeatSnapCard`**：音频波形 BPM 吸附标尺缺少 `role="region"` 与 `aria-label`。

## 2. 前后量化对比

| 指标 | `ae28`（前） | `ae29`（后） | 变化 |
| --- | ---: | ---: | --- |
| `aria-live` 属性计数（静态） | `7` | `8` | **`+1`**（`#dshSkillsStatusText`） |
| `aria-label` 属性计数（静态） | `28` | `31` | **`+3`**（音频节拍卡、工作流预览区、阶段列表） |
| `aria-atomic` 属性计数（静态） | `1` | `2` | **`+1`**（`#dshSkillsStatusText`） |
| `role="status"` / `role="list"` / `aria-hidden` 装饰线 | 缺失 | 已补齐 | 完整播报 + 过滤装饰性连线 |
| `node --check`（7 内联 + 20 外链 JS） | `0` 错误 | `0` 错误 | 全过 |

## 3. 校验结果（`/tmp/verify_ae29.mjs`）

- `[OK]` `ae29` build 标记 `3.0.0-20270101-ae29`、`fetchpriority`、`4/4` `<head>` `preload`（`< 3 KB`）
- `[OK]` `ae29` 静态与动态 ARIA 检查全过（`aria-live=8`, `aria-label=31`, `aria-atomic=2`）
- `[OK]` `ae28`/`ae27`/`ae26`/`ae25` 回归全过（`#dshAePresetGrid` 5 卡方向键、`#dshAePresetStage` `aria-live`、`dsh-monitor-view-active=1`、`aria-current="page"`、`Escape` 清空、`forced-colors`、聊天 `tablist`、基础 `:focus-visible=11`、`dshAePanelOpen`）
- `[OK]` `node --check` 覆盖全部 `7` 个内联 `<script>`/`type="module"` 块 + `20` 个外链 JS（`0 SyntaxError`）
- `[OK]` 全量回归全过：CSS 花括号平衡 `0`、FOUC 保护、`dashboard-bugfix-20270101`、6 层降级横幅、能力门禁、聊天 `6/6`、`content-visibility: auto`、`DocumentFragment`、`120ms` 防抖、`v410`/`v2539`/`/api/studio/skills`、`will-change=1`（AE JS=`0`）、`dsh-data-index.js` `3,286` 键、`dsh-panel-index.js` `186,705` B（`< 204,800` B，`3,373` 项）、8 视图方向切页、`animationend` 清理、`stagger 12/38`、`isAeReducedMotion()` 三源（`0` reflow）

## 4. 本地镜像同步命令（保护 `ui/dsh-data-shard-0.js`）

> **注意**：`EXCLUDED: ui/dsh-data-shard-0.js` — 以下命令明确排除该文件，防止覆盖本地 `hf*` 三 ID 修复版。

```bash
# 1. 解压到临时目录
mkdir -p /tmp/ae29-unpack && unzip -o dsh-merge-ui-ae29-20270101.zip -d /tmp/ae29-unpack

# 2. 确认包内不含 ui/dsh-data-shard-0.js
test ! -e /tmp/ae29-unpack/ui/dsh-data-shard-0.js && echo "OK: ui/dsh-data-shard-0.js excluded"

# 3. 仅同步 ae29 变更的 1 个 UI 文件到 ~/workspace/dsh-gemini-rewrite/repo/
cp /tmp/ae29-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html

# 4. 校验 SHA256
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
```

## 5. 实机截图验收清单

1. 硬刷新确认 `<meta name="dsh-dashboard-build" content="3.0.0-20270101-ae29">`，控制台 `0` JS 错误。
2. 检查 `#dshAudioBeatSnapCard`、`#dshWorkflowGraphPreview`、`#dshWorkflowGraphTrack`、`#dshSkillsStatusText` 的 `role`/`aria-*` 属性均已生效。
3. 确认本地 `ui/dsh-data-shard-0.js`（`hf*` 版）SHA256 未变化。
