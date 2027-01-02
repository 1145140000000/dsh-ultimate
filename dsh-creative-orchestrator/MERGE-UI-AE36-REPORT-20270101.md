# DSH UI 合并报告 — `20270101-ae36`

- **Build 标记**：`3.0.0-20270101-ae36`
- **基准版本**：`20270101-ae35`
- **硬排除基线（未修改、未回滚、未打包）**：**`EXCLUDED: ui/dsh-data-shard-0.js`**（本地 `hf*` 三 ID 修复版为唯一权威基线）
- **改动文件（仅 1 个）**：
  - `ui/production-dashboard.html` — `312,337` B，SHA256：`e2f1c33abfc373c1fc959a9f69b278e98d6400677cb44b948d3f1931d0aaad08`

## 1. 选型理由（后台轮询定时器生命周期管理与 `pagehide` 泄漏修复）

通扫 `ae35` 发现 `production-dashboard.html:11971` 存在裸 `setInterval(refreshOpsPanel, 5000);`：

1. **未保存句柄无法清理**：页面离开/卸载（`pagehide`）时定时器不会被清除。
2. **后台标签页持续空转**：标签页处于 `document.hidden` 状态时仍每 `5s` 执行 `refreshOpsPanel()`，浪费 CPU 与 DOM 读取。

本轮将其升级为受管生命周期 `_opsPollTimer`（`startOpsPoll` / `stopOpsPoll`）：后台隐藏时立即暂停轮询（`0` 活跃 interval），切回前台时先即时刷新 `1` 次再恢复轮询，`pagehide` 时彻底清理。

## 2. 前后量化对比

| 指标 | `ae35`（前） | `ae36`（后） | 变化 |
| --- | ---: | ---: | --- |
| 后台标签页（`document.hidden=true`）活跃轮询数 | `1`（持续每 `5s` 空转） | **`0`**（自动暂停） | **`-100%`** 后台无效刷新 |
| `pagehide` 后残留 `refreshOpsPanel` 定时器数 | `1`（无句柄泄漏） | **`0`**（自动清理） | 消除定时器泄漏 |
| 切回前台时刷新即时性 | 最多等待 `5,000ms` | **`0ms`**（即时触发 `1` 次） | 恢复即最新 |
| `node --check`（7 内联 + 20 外链 JS） | `0` 错误 | `0` 错误 | 全过 |

## 3. 校验结果（`/tmp/verify_ae36.mjs`）

- `[OK]` `ae36` build 标记 `3.0.0-20270101-ae36`、`fetchpriority`、`4/4` `<head>` `preload`（`< 3 KB`）
- `[OK]` 动态 VM 实测 `_opsPollTimer` 生命周期：初始化 `1` 个 interval → `hidden=true` 归 `0` → `hidden=false` 即时刷新 `1` 次并恢复 `1` 个 interval → `pagehide` 归 `0`
- `[OK]` `ae35`..`ae25` 全部回归全过（含 `fetchWithTimeout`、双分片超时与 `<script>` 清理、`_skillsReqSeq`、`quantizeToBeat`、`animateAeNumberRoll` 动态验证）
- `[OK]` `node --check` 覆盖全部 `7` 个内联 `<script>`/`type="module"` 块 + `20` 个外链 JS（`0 SyntaxError`）
- `[OK]` 全量回归全过：CSS 花括号平衡 `0`、FOUC 保护、`dashboard-bugfix-20270101`、6 层降级横幅、能力门禁、聊天 `6/6`、`content-visibility: auto`、`DocumentFragment`、`120ms` 防抖、`v410`/`v2539`/`/api/studio/skills`、`will-change=1`（AE JS=`0`）、`dsh-data-index.js` `3,286` 键、`dsh-panel-index.js` `186,705` B（`< 204,800` B，`3,373` 项）、8 视图方向切页、`animationend` 清理、`stagger 12/38`、`isAeReducedMotion()` 三源（`0` reflow）

## 4. 本地镜像同步命令（保护 `ui/dsh-data-shard-0.js`）

> **注意**：`EXCLUDED: ui/dsh-data-shard-0.js` — 以下命令明确排除该文件，防止覆盖本地 `hf*` 三 ID 修复版。

```bash
# 1. 解压到临时目录
mkdir -p /tmp/ae36-unpack && unzip -o dsh-merge-ui-ae36-20270101.zip -d /tmp/ae36-unpack

# 2. 确认包内不含 ui/dsh-data-shard-0.js
test ! -e /tmp/ae36-unpack/ui/dsh-data-shard-0.js && echo "OK: ui/dsh-data-shard-0.js excluded"

# 3. 仅同步 ae36 变更的 1 个 UI 文件到 ~/workspace/dsh-gemini-rewrite/repo/
cp /tmp/ae36-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html

# 4. 校验 SHA256
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
```

## 5. 实机截图验收清单

1. 硬刷新确认 `<meta name="dsh-dashboard-build" content="3.0.0-20270101-ae36">`，控制台 `0` JS 错误。
2. 切走标签页数秒后再切回，确认 Ops 面板即时刷新且无异常报错。
3. 确认本地 `ui/dsh-data-shard-0.js`（`hf*` 版）SHA256 未变化。
