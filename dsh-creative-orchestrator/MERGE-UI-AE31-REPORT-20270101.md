# DSH UI 合并报告 — `20270101-ae31`

- **Build 标记**：`3.0.0-20270101-ae31`
- **基准版本**：`20270101-ae30`
- **硬排除基线（未修改、未回滚、未打包）**：**`EXCLUDED: ui/dsh-data-shard-0.js`**（本地 `hf*` 三 ID 修复版为唯一权威基线）
- **改动文件（仅 1 个）**：
  - `ui/production-dashboard.html` — `310,041` B，SHA256：`388efa6400b09e06db385acb7d0c8a06c03588496954a95454a3c4584ca4771c`

## 1. 选型理由（真实并发竞态与数值溢出边界缺陷）

通扫 `ae30` 关键运行时函数（`ensureShard`、`quantizeToBeat`、`fetchWithTimeout`）后，定位到两处真实隐患：

1. **`ensureShard(shardIdx, cb)` 缺少幂等保护与回调异常隔离**：
   - `finish(ok)` 无 `_shardSettled` 守卫，若 hook 或 `<script>` 的 `onload`/`onerror` 竞态触发两次，会重复调用全部等待回调。
   - `for (var i = 0; i < cbs.length; i++) cbs[i](ok);` 无 `try/catch`，一旦某个回调抛错，队列中后续所有等待者都会永久卡死。
2. **`quantizeToBeat(timeSec, bpm, subdiv, fps)` 缺少上下界钳制**：
   - 当输入极端值（如 `bpm = 1e-9`、`subdiv = 1e9`、`fps = 10000`）时，除数趋近 `0` 导致 `stepIndex` 溢出为 `Infinity`，进而算出 `quantizedSec: NaN`、`beatIndex: NaN`。本轮钳制 `bpm ∈ [1, 999]`、`subdiv ∈ [1, 64]`、`fps ∈ (0, 240]`。

## 2. 前后量化对比

| 指标 | `ae30`（前） | `ae31`（后） | 变化 |
| --- | ---: | ---: | --- |
| `ensureShard` 双重 `finish` 回调触发次数 | `2`（无守卫） | `1`（`_shardSettled` 幂等锁） | 消除竞态重复回调 |
| `ensureShard` 首个回调抛错时后续回调执行率 | `0%`（中断） | `100%`（逐回调 `try/catch` 隔离） | 消除等待者永久卡死 |
| `quantizeToBeat(2.5, 1e-9, 1e9, 10000)` | 溢出 / 非合理步进 | 钳制为 `bpm=1, subdiv=64, fps=240`（`0` `NaN`/`Infinity`） | 数值稳定可控 |
| `node --check`（7 内联 + 20 外链 JS） | `0` 错误 | `0` 错误 | 全过 |

## 3. 校验结果（`/tmp/verify_ae31.mjs`）

- `[OK]` `ae31` build 标记 `3.0.0-20270101-ae31`、`fetchpriority`、`4/4` `<head>` `preload`（`< 3 KB`）
- `[OK]` 动态 `ensureShard` 实测通过：双重 `finish(true)` + `finish(false)` 只执行 `1` 次；回调 1 抛错时回调 2 仍收到 `true` 并执行 `1` 次
- `[OK]` 动态 `quantizeToBeat` 实测通过：极端 `bpm=1e-9, subdiv=1e9, fps=10000` 安全钳制为 `[1,999]/[1,64]/[1,240]`，输出全有限值
- `[OK]` `ae30`/`ae29`/`ae28`/`ae27`/`ae26`/`ae25` 回归全过
- `[OK]` `node --check` 覆盖全部 `7` 个内联 `<script>`/`type="module"` 块 + `20` 个外链 JS（`0 SyntaxError`）
- `[OK]` 全量回归全过：CSS 花括号平衡 `0`、FOUC 保护、`dashboard-bugfix-20270101`、6 层降级横幅、能力门禁、聊天 `6/6`、`content-visibility: auto`、`DocumentFragment`、`120ms` 防抖、`v410`/`v2539`/`/api/studio/skills`、`will-change=1`（AE JS=`0`）、`dsh-data-index.js` `3,286` 键、`dsh-panel-index.js` `186,705` B（`< 204,800` B，`3,373` 项）、8 视图方向切页、`animationend` 清理、`stagger 12/38`、`isAeReducedMotion()` 三源（`0` reflow）

## 4. 本地镜像同步命令（保护 `ui/dsh-data-shard-0.js`）

> **注意**：`EXCLUDED: ui/dsh-data-shard-0.js` — 以下命令明确排除该文件，防止覆盖本地 `hf*` 三 ID 修复版。

```bash
# 1. 解压到临时目录
mkdir -p /tmp/ae31-unpack && unzip -o dsh-merge-ui-ae31-20270101.zip -d /tmp/ae31-unpack

# 2. 确认包内不含 ui/dsh-data-shard-0.js
test ! -e /tmp/ae31-unpack/ui/dsh-data-shard-0.js && echo "OK: ui/dsh-data-shard-0.js excluded"

# 3. 仅同步 ae31 变更的 1 个 UI 文件到 ~/workspace/dsh-gemini-rewrite/repo/
cp /tmp/ae31-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html

# 4. 校验 SHA256
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
```

## 5. 实机截图验收清单

1. 硬刷新确认 `<meta name="dsh-dashboard-build" content="3.0.0-20270101-ae31">`，控制台 `0` JS 错误。
2. 在面板目录按需展开若干分片，确认懒加载正常无重复请求报错。
3. 在音频/时间轴节拍输入极端 BPM 或细分值，确认吸附结果保持有限数值无 `NaN`。
4. 确认本地 `ui/dsh-data-shard-0.js`（`hf*` 版）SHA256 未变化。
