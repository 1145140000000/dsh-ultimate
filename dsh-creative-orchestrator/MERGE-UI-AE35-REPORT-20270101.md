# DSH UI 合并报告 — `20270101-ae35`

- **Build 标记**：`3.0.0-20270101-ae35`
- **基准版本**：`20270101-ae34`
- **硬排除基线（未修改、未回滚、未打包）**：**`EXCLUDED: ui/dsh-data-shard-0.js`**（本地 `hf*` 三 ID 修复版为唯一权威基线）
- **改动文件（仅 1 个）**：
  - `ui/production-dashboard.html` — `311,592` B，SHA256：`ffff26811359ce9cd27ce02605e74f23f11cdb13078001a15a6449aad5b5b31d`

## 1. 选型理由（`fetchWithTimeout` 同步抛错定时器泄漏 + Skill/规则开关无障碍命名）

通扫 `ae34` 全部 `JSON.parse` / `localStorage` 访问与 Skill 开关链路后确认：`production-dashboard.html` 与 `dsh-core.js` 内未保护的 `JSON.parse` 和 `storage` 访问均为 `0`，真正存在的两处短板位于 Skill 请求与开关节点：

1. **`fetchWithTimeout` 同步抛错导致定时器泄漏**：当 `fetch(url, opts)` 同步抛出异常（例如无效 URL 或策略拦截）时，原先未包裹 `try/catch`，`.finally()` 永不执行，`setTimeout(ctrl.abort, ms)` 定时器泄漏且直接向外抛同步异常。本轮改为 `try { return Promise.resolve(fetch(url, opts)).finally(...); } catch (_fetchErr) { clearTimeout(timer); return Promise.reject(_fetchErr); }`。
2. **Skill / 规则开关复选框缺少唯一 `aria-label`**：可见标签均为通用的 `'规则开关'` / `'Skill 开关'`，屏幕阅读器无法区分操作对象。本轮补齐 `aria-label`（`切换规则：<name>` / `切换 Skill：<name>`）。

## 2. 前后量化对比

| 指标 | `ae34`（前） | `ae35`（后） | 变化 |
| --- | ---: | ---: | --- |
| `fetchWithTimeout` 同步抛错时泄漏定时器数 | `1` | **`0`**（立即 `clearTimeout`） | 消除定时器泄漏 |
| `fetchWithTimeout` 同步抛错返回形态 | 同步抛异常（跳过 `.catch()`） | Rejected Promise | 统一异步错误链路 |
| Skill/规则开关唯一 `aria-label` 覆盖 | `0%`（通用文案） | **`100%`**（含规则/Skill 名称） | 可访问命名明确 |
| `node --check`（7 内联 + 20 外链 JS） | `0` 错误 | `0` 错误 | 全过 |

## 3. 校验结果（`/tmp/verify_ae35.mjs`）

- `[OK]` `ae35` build 标记 `3.0.0-20270101-ae35`、`fetchpriority`、`4/4` `<head>` `preload`（`< 3 KB`）
- `[OK]` 动态 VM 实测 **`fetchWithTimeout`**：模拟 `fetch()` 同步抛出 `TypeError`，验证返回 rejected Promise 且超时定时器被清理（`clearedIds.length === 1`）
- `[OK]` `ae34`..`ae25` 全部回归全过（含双分片超时与 `<script>` 清理、`_skillsReqSeq`、`quantizeToBeat`、`animateAeNumberRoll` 动态验证）
- `[OK]` `node --check` 覆盖全部 `7` 个内联 `<script>`/`type="module"` 块 + `20` 个外链 JS（`0 SyntaxError`）
- `[OK]` 全量回归全过：CSS 花括号平衡 `0`、FOUC 保护、`dashboard-bugfix-20270101`、6 层降级横幅、能力门禁、聊天 `6/6`、`content-visibility: auto`、`DocumentFragment`、`120ms` 防抖、`v410`/`v2539`/`/api/studio/skills`、`will-change=1`（AE JS=`0`）、`dsh-data-index.js` `3,286` 键、`dsh-panel-index.js` `186,705` B（`< 204,800` B，`3,373` 项）、8 视图方向切页、`animationend` 清理、`stagger 12/38`、`isAeReducedMotion()` 三源（`0` reflow）

## 4. 本地镜像同步命令（保护 `ui/dsh-data-shard-0.js`）

> **注意**：`EXCLUDED: ui/dsh-data-shard-0.js` — 以下命令明确排除该文件，防止覆盖本地 `hf*` 三 ID 修复版。

```bash
# 1. 解压到临时目录
mkdir -p /tmp/ae35-unpack && unzip -o dsh-merge-ui-ae35-20270101.zip -d /tmp/ae35-unpack

# 2. 确认包内不含 ui/dsh-data-shard-0.js
test ! -e /tmp/ae35-unpack/ui/dsh-data-shard-0.js && echo "OK: ui/dsh-data-shard-0.js excluded"

# 3. 仅同步 ae35 变更的 1 个 UI 文件到 ~/workspace/dsh-gemini-rewrite/repo/
cp /tmp/ae35-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html

# 4. 校验 SHA256
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
```

## 5. 实机截图验收清单

1. 硬刷新确认 `<meta name="dsh-dashboard-build" content="3.0.0-20270101-ae35">`，控制台 `0` JS 错误。
2. 检查 Skill / 规则开关 `<input type="checkbox" data-skill-toggle="...">` 具备唯一 `aria-label`。
3. 确认本地 `ui/dsh-data-shard-0.js`（`hf*` 版）SHA256 未变化。
