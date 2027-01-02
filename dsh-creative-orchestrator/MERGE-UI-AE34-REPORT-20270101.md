# DSH UI 合并报告 — `20270101-ae34`

- **Build 标记**：`3.0.0-20270101-ae34`
- **基准版本**：`20270101-ae33`
- **硬排除基线（未修改、未回滚、未打包）**：**`EXCLUDED: ui/dsh-data-shard-0.js`**（本地 `hf*` 三 ID 修复版为唯一权威基线）
- **改动文件（仅 1 个）**：
  - `ui/production-dashboard.html` — `311,297` B，SHA256：`a6f4747a80bebbb5d67dac55d0cd93bff5dc3e3a256777da12e3e39e5803f2ad`

## 1. 选型理由（双分片加载器失败 DOM 泄漏与挂死请求永久锁死修复）

通扫 `ae33` 现役 UI 文件发现：`ensureDataShard` 与 `ensureShard` 在 `ae31`/`ae32` 补齐幂等锁与回调隔离后，仍存在两处真实运行隐患：

1. **失败重试 `<script>` 节点泄漏**：`onerror` 或未注册 `onload` 触发 `finish(false)` 时，原 `<script>` 标签仍残留在 `document.head`，多次重试会持续累积无效 DOM 节点。
2. **网络挂死永久锁死**：若分片脚本既不触发 `onload` 也不触发 `onerror`，`inflightDataShards[shardIdx]` / `inflightShards[shardIdx]` 会永久占用，导致后续点击/搜索无法再次发起加载。

本轮为双分片加载器对称补齐 `15,000ms` 超时兜底（结算时清理定时器）与失败 `<script>` 节点自动移除（`parentNode.removeChild`）。

## 2. 前后量化对比

| 指标 | `ae33`（前） | `ae34`（后） | 变化 |
| --- | ---: | ---: | --- |
| 分片加载失败后残留 `document.head` `<script>` 数 | `1`（每次重试累加） | **`0`**（自动移除） | 消除重试 DOM 泄漏 |
| 分片挂死（无 `onload`/`onerror`）恢复时间 | 永久锁死（`∞`） | **`15,000ms`** 自动解锁重试 | 消除永久卡死 |
| `ensureDataShard` + `ensureShard` 超时与清理覆盖 | `0/2` | **`2/2`** | 双分片加载器完全对称 |
| `node --check`（7 内联 + 20 外链 JS） | `0` 错误 | `0` 错误 | 全过 |

## 3. 校验结果（`/tmp/verify_ae34.mjs`）

- `[OK]` `ae34` build 标记 `3.0.0-20270101-ae34`、`fetchpriority`、`4/4` `<head>` `preload`（`< 3 KB`）
- `[OK]` 动态 VM 实测通过：**`ensureDataShard`** 与 **`ensureShard`** 均在 `onerror` 后清除失效 `<script>`（`1 → 0`）并清理定时器；在挂死无响应时 `15,000ms` 超时触发 `finish(false)`、移除 `<script>` 并释放 `inflight` 锁
- `[OK]` `ae33`..`ae25` 全部回归全过（含 `_skillsReqSeq` 竞态、`quantizeToBeat`、`animateAeNumberRoll` 动态验证）
- `[OK]` `node --check` 覆盖全部 `7` 个内联 `<script>`/`type="module"` 块 + `20` 个外链 JS（`0 SyntaxError`）
- `[OK]` 全量回归全过：CSS 花括号平衡 `0`、FOUC 保护、`dashboard-bugfix-20270101`、6 层降级横幅、能力门禁、聊天 `6/6`、`content-visibility: auto`、`DocumentFragment`、`120ms` 防抖、`v410`/`v2539`/`/api/studio/skills`、`will-change=1`（AE JS=`0`）、`dsh-data-index.js` `3,286` 键、`dsh-panel-index.js` `186,705` B（`< 204,800` B，`3,373` 项）、8 视图方向切页、`animationend` 清理、`stagger 12/38`、`isAeReducedMotion()` 三源（`0` reflow）

## 4. 本地镜像同步命令（保护 `ui/dsh-data-shard-0.js`）

> **注意**：`EXCLUDED: ui/dsh-data-shard-0.js` — 以下命令明确排除该文件，防止覆盖本地 `hf*` 三 ID 修复版。

```bash
# 1. 解压到临时目录
mkdir -p /tmp/ae34-unpack && unzip -o dsh-merge-ui-ae34-20270101.zip -d /tmp/ae34-unpack

# 2. 确认包内不含 ui/dsh-data-shard-0.js
test ! -e /tmp/ae34-unpack/ui/dsh-data-shard-0.js && echo "OK: ui/dsh-data-shard-0.js excluded"

# 3. 仅同步 ae34 变更的 1 个 UI 文件到 ~/workspace/dsh-gemini-rewrite/repo/
cp /tmp/ae34-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html

# 4. 校验 SHA256
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
```

## 5. 实机截图验收清单

1. 硬刷新确认 `<meta name="dsh-dashboard-build" content="3.0.0-20270101-ae34">`，控制台 `0` JS 错误。
2. 展开按需面板触发分片加载；若模拟离线/失败并重试，确认 `document.head` 内无重复残留失败 `<script>` 节点。
3. 确认本地 `ui/dsh-data-shard-0.js`（`hf*` 版）SHA256 未变化。
