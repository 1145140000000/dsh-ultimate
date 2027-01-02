# DSH UI 合并报告 — `20270101-ae32`

- **Build 标记**：`3.0.0-20270101-ae32`
- **基准版本**：`20270101-ae31`
- **硬排除基线（未修改、未回滚、未打包）**：**`EXCLUDED: ui/dsh-data-shard-0.js`**（本地 `hf*` 三 ID 修复版为唯一权威基线）
- **改动文件（仅 1 个）**：
  - `ui/production-dashboard.html` — `310,190` B，SHA256：`3d76284fd0d4c4c43b6fb5202012864f1a15888931fce183f3f1517d8fe6f43d`

## 1. 选型理由（对称修复 `ensureDataShard` 同源竞态与异常隔离缺陷）

在 `ae31` 修复面板分片 `ensureShard` 后，通扫 `ae31` 现役 UI 发现数据分片加载器 **`ensureDataShard(shardIdx, cb)`**（`ui/production-dashboard.html:9350–9361`）存在完全相同的两处真实缺陷：

1. `finish(ok)` 缺少幂等守卫，若 `__dshDataShardLoaderHook` 或 `<script>` 的 `onload`/`onerror` 竞态触发两次，会重复调用全部等待回调。
2. `for (var i = 0; i < cbs.length; i++) cbs[i](ok);` 缺少 `try/catch` 隔离，任意回调抛错会中断队列，导致后续所有等待者永久卡死。

## 2. 前后量化对比

| 指标 | `ae31`（前） | `ae32`（后） | 变化 |
| --- | ---: | ---: | --- |
| `ensureDataShard` 双重 `finish` 回调触发次数 | `2`（无幂等守卫） | `1`（`_dataShardSettled` 幂等锁） | 消除竞态重复回调 |
| `ensureDataShard` 首回调抛错时后续回调执行率 | `0%`（中断） | `100%`（逐回调 `try/catch` 隔离） | 消除等待者永久卡死 |
| `ensureShard` + `ensureDataShard` 幂等与隔离覆盖 | `1/2` | **`2/2`** | 双分片加载器完全对称 |
| `node --check`（7 内联 + 20 外链 JS） | `0` 错误 | `0` 错误 | 全过 |

## 3. 校验结果（`/tmp/verify_ae32.mjs`）

- `[OK]` `ae32` build 标记 `3.0.0-20270101-ae32`、`fetchpriority`、`4/4` `<head>` `preload`（`< 3 KB`）
- `[OK]` 动态 `ensureDataShard` 实测通过：双重 `finish(true)`/`finish(false)` 只执行 `1` 次；回调 1 抛错时回调 2 仍收到 `true` 并执行 `1` 次
- `[OK]` `ae31`/`ae30`/`ae29`/`ae28`/`ae27`/`ae26`/`ae25` 回归全过（含 `ensureShard`、`quantizeToBeat`、`animateAeNumberRoll` 动态验证）
- `[OK]` `node --check` 覆盖全部 `7` 个内联 `<script>`/`type="module"` 块 + `20` 个外链 JS（`0 SyntaxError`）
- `[OK]` 全量回归全过：CSS 花括号平衡 `0`、FOUC 保护、`dashboard-bugfix-20270101`、6 层降级横幅、能力门禁、聊天 `6/6`、`content-visibility: auto`、`DocumentFragment`、`120ms` 防抖、`v410`/`v2539`/`/api/studio/skills`、`will-change=1`（AE JS=`0`）、`dsh-data-index.js` `3,286` 键、`dsh-panel-index.js` `186,705` B（`< 204,800` B，`3,373` 项）、8 视图方向切页、`animationend` 清理、`stagger 12/38`、`isAeReducedMotion()` 三源（`0` reflow）

## 4. 本地镜像同步命令（保护 `ui/dsh-data-shard-0.js`）

> **注意**：`EXCLUDED: ui/dsh-data-shard-0.js` — 以下命令明确排除该文件，防止覆盖本地 `hf*` 三 ID 修复版。

```bash
# 1. 解压到临时目录
mkdir -p /tmp/ae32-unpack && unzip -o dsh-merge-ui-ae32-20270101.zip -d /tmp/ae32-unpack

# 2. 确认包内不含 ui/dsh-data-shard-0.js
test ! -e /tmp/ae32-unpack/ui/dsh-data-shard-0.js && echo "OK: ui/dsh-data-shard-0.js excluded"

# 3. 仅同步 ae32 变更的 1 个 UI 文件到 ~/workspace/dsh-gemini-rewrite/repo/
cp /tmp/ae32-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html

# 4. 校验 SHA256
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
```

## 5. 实机截图验收清单

1. 硬刷新确认 `<meta name="dsh-dashboard-build" content="3.0.0-20270101-ae32">`，控制台 `0` JS 错误。
2. 展开多个按需面板触发数据分片加载，确认加载顺畅、无重复回调异常。
3. 确认本地 `ui/dsh-data-shard-0.js`（`hf*` 版）SHA256 未变化。
