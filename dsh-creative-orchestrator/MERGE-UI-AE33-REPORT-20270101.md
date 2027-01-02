# DSH UI 合并报告 — `20270101-ae33`

- **Build 标记**：`3.0.0-20270101-ae33`
- **基准版本**：`20270101-ae32`
- **硬排除基线（未修改、未回滚、未打包）**：**`EXCLUDED: ui/dsh-data-shard-0.js`**（本地 `hf*` 三 ID 修复版为唯一权威基线）
- **改动文件（仅 1 个）**：
  - `ui/production-dashboard.html` — `310,421` B，SHA256：`ad8d243f619f4c1b07d7e52b1afa2a94f870c530df4315df11f33db59f786512`

## 1. 选型理由（真实异步乱序覆写竞态 bug）

通扫 `ae32` 异步 API 逻辑后，定位到 **`loadStudioSkillsLive()`**（`ui/production-dashboard.html:11893–11931`）存在经典的乱序返回覆写竞态：

- 原先无请求序号守卫。若用户快速连续点击「刷新状态」或在切换 Skill 后触发两次请求，慢速返回的旧请求会在新请求渲染完毕后：
  1. 用过期数据覆写 `skillsBody` 与 `#dshSkillsStatusText`；
  2. 或在旧请求超时/失败时误清空新列表并弹出错误提示。
- 本轮新增单调递增序号 `_skillsReqSeq`，在 `res`、`data`、`catch` 三处校验 `reqSeq !== _skillsReqSeq`，彻底丢弃过期响应与过期错误。

## 2. 前后量化对比

| 指标 | `ae32`（前） | `ae33`（后） | 变化 |
| --- | ---: | ---: | --- |
| `loadStudioSkillsLive` 请求序号守卫数 | `0` | `3`（`res` / `data` / `catch`） | 全链路防乱序 |
| 旧请求晚于新请求成功时覆写新列表次数 | `1`（脏覆写） | **`0`**（返回 `false` 并忽略） | 消除闪烁与旧态回退 |
| 旧请求晚于新请求失败时误报错误横幅次数 | `1`（误清列表） | **`0`**（保持最新成功态） | 消除假错误 |
| `node --check`（7 内联 + 20 外链 JS） | `0` 错误 | `0` 错误 | 全过 |

## 3. 校验结果（`/tmp/verify_ae33.mjs`）

- `[OK]` `ae33` build 标记 `3.0.0-20270101-ae33`、`fetchpriority`、`4/4` `<head>` `preload`（`< 3 KB`）
- `[OK]` 动态 VM 竞态实测通过：请求 `#2` 先返回渲染 `2` 项新数据后，旧请求 `#1` 晚到成功与晚到拒绝均返回 `false`，新列表与状态文本零覆写、零假报错
- `[OK]` `ae32`..`ae25` 全量回归全过（含 `ensureDataShard`、`ensureShard`、`quantizeToBeat`、`animateAeNumberRoll` 动态验证）
- `[OK]` `node --check` 覆盖全部 `7` 个内联 `<script>`/`type="module"` 块 + `20` 个外链 JS（`0 SyntaxError`）
- `[OK]` 全量回归全过：CSS 花括号平衡 `0`、FOUC 保护、`dashboard-bugfix-20270101`、6 层降级横幅、能力门禁、聊天 `6/6`、`content-visibility: auto`、`DocumentFragment`、`120ms` 防抖、`v410`/`v2539`/`/api/studio/skills`、`will-change=1`（AE JS=`0`）、`dsh-data-index.js` `3,286` 键、`dsh-panel-index.js` `186,705` B（`< 204,800` B，`3,373` 项）、8 视图方向切页、`animationend` 清理、`stagger 12/38`、`isAeReducedMotion()` 三源（`0` reflow）

## 4. 本地镜像同步命令（保护 `ui/dsh-data-shard-0.js`）

> **注意**：`EXCLUDED: ui/dsh-data-shard-0.js` — 以下命令明确排除该文件，防止覆盖本地 `hf*` 三 ID 修复版。

```bash
# 1. 解压到临时目录
mkdir -p /tmp/ae33-unpack && unzip -o dsh-merge-ui-ae33-20270101.zip -d /tmp/ae33-unpack

# 2. 确认包内不含 ui/dsh-data-shard-0.js
test ! -e /tmp/ae33-unpack/ui/dsh-data-shard-0.js && echo "OK: ui/dsh-data-shard-0.js excluded"

# 3. 仅同步 ae33 变更的 1 个 UI 文件到 ~/workspace/dsh-gemini-rewrite/repo/
cp /tmp/ae33-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html

# 4. 校验 SHA256
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
```

## 5. 实机截图验收清单

1. 硬刷新确认 `<meta name="dsh-dashboard-build" content="3.0.0-20270101-ae33">`，控制台 `0` JS 错误。
2. 连续快速点击 Skill 面板「刷新状态」，确认列表始终稳定停留在最后一次请求的最新结果。
3. 确认本地 `ui/dsh-data-shard-0.js`（`hf*` 版）SHA256 未变化。
