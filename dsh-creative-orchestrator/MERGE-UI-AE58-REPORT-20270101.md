# MERGE-UI-AE58-REPORT-20270101（M-BAE-G）

- **构建号**：`3.0.0-20270101-ae58`（基于 `ae57` `491,534` B）
- **基线排除**：`EXCLUDED: ui/dsh-data-shard-0.js`（用户本地 `hf*` 三 ID 修复版为唯一权威基线）
- **改动文件**：`ui/production-dashboard.html`（`491,534` B → `515,184` B，`+23,650` B）
- **改动文件 SHA256**：`f0f5f411f4bc0ddfdeac056a3d50da4e4c48360494a7148ec0f7fbd45f8c464d`

## 1. 约定服务端接口字段（`/api/studio/ae-backend`）

### `GET /api/studio/ae-backend`（状态探测）
| 字段 | 类型 | 必填 | 前端缺失回退 | 说明 |
| --- | --- | --- | --- | --- |
| `mode` | `'auto' \| 'BAE' \| 'EC'` | 是 | 降级 `missing-fields` | 用户选择的后端模式 |
| `effectiveBackend` | `'BAE' \| 'EC'` | 是 | 降级 `missing-fields` | 当前实际生效后端 |
| `status` | `'ok' \| 'fallback' \| 'unavailable' \| 'unverified'` | 是 | 降级 `missing-fields` | 检测状态 |
| `gpuName` | `string \| null` | 否 | `未上报` | 服务端实测显卡名 |
| `perfTier` | `string \| null` | 否 | `未上报` | 性能分级 |
| `frameTimeMs` | `number \| null` | 否 | `未上报` | 实测帧耗时（渲染为 `ms/帧`） |
| `baePath` | `string \| null` | 否 | `不可用` | BAE 可执行路径 |
| `reasonCode` / `reason` | `string \| null` | 否 | — | 发生回退或失败时的原因 |

### `POST /api/studio/ae-backend`（模式切换）
- 请求体：`{ "mode": "auto" | "BAE" | "EC" }`
- 成功：返回同上状态对象（必须包含 `mode` / `effectiveBackend` / `status`）。
- 失败：HTTP 非 2xx 或 `{ "ok": false, "reasonCode": "...", "reason": "..." }`；前端立即回滚至上一个服务端确认态 `_confirmedState` 并按规则分类展示原因。

## 2. 三类失败原因分类规则（`classifyFailureReason`）
| `reasonCode` | 匹配关键词 | 界面中文文案 |
| --- | --- | --- |
| `missing-libxkbcommon-x11` | `libxkbcommon-x11` / `libxkbcommon` / `xkbcommon` | `缺 libxkbcommon-x11` |
| `no-gpu` | `no-gpu` / `no gpu` / `gpu unavailable` / `vulkan unavailable` / `no vulkan` / `无 GPU` / `无可用显卡` | `无 GPU` |
| `software-render-slow` | `software-render-slow` / `software render` / `swiftshader` / `llvmpipe` / `软件渲染慢` / `cpu raster` | `软件渲染慢` |
| `unknown` | 其余未匹配错误 | `未知后端错误`（保留截断详情） |

## 3. 前端暴露接口（`window.DSH_AE_BACKEND_UI`）
- `ENDPOINT`: `'/api/studio/ae-backend'`
- `loadStatus(timeoutMs)`: 带 `AbortController` 超时与请求序号守卫 `_reqSeq` 的 `GET` 探测，覆盖 404 / 断连超时 / 字段缺失三态降级。
- `switchMode(mode, timeoutMs)`: `POST` 三态切换，失败自动回滚并提示分类原因。
- `classifyFailureReason(raw)`: 失败原因归一化分类器。
- `formatTaskCardBackend(job)` / `formatAeBackendBadge(job)` / `annotateTaskCards(containerEl, jobs)`: 纯 DOM（零 `innerHTML`）渲染任务卡后端徽标，回退时显式展示 `BAE不可用已回退EC：<原因>`。
- `getState()` / `getConfirmedState()`: 只读状态快照。

## 4. 自测与回归结果
- 语法检查：`node --check` 通过 `7` 个内联脚本块（含 ESM）+ `19` 个外部 JS（排除 `dsh-data-shard-0.js`）+ 动态 `srcdoc` `<script>`（`SRCDOC_SYNTAX_OK`）。
- 场景 1（正常 `BAE`）：真实字段（GPU/tier/frameTimeMs/baePath）与 `aria-checked="true"` 正确渲染，零硬编码假数据。
- 场景 2（切换失败回滚）：`missing-libxkbcommon-x11` / `no-gpu` / `software-render-slow` / `unknown` 独立文案展示并回滚至上一确认态。
- 场景 3（`GET` 三态降级）：404 / 断连超时 / 字段缺失均显式提示，无伪造设备列表。
- 场景 4（乱序守卫）：旧慢响应自动丢弃（`stale: true`），不覆盖新状态。
- 场景 5（任务卡标注）：`后端 BAE · 4.5 ms/帧` 与 `BAE不可用已回退EC：缺 libxkbcommon-x11 · 820 ms` 渲染通过。
- 场景 6（回归与 `design-spec`）：无嵌套卡片、无渐变、4px 网格、Geist 字体栈、`:focus-visible`、`aria-live`、`reduced-motion`；`ae20`–`ae57` 全绿（`10/10 (100%)`），`CONSOLE_ERRORS: 0`。
- 护栏：`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、AE JS `will-change=0`、M-BAE-G 零 `innerHTML`/`outerHTML`/`document.write`。

## 5. 双镜像路径与本地同步
- **单份沙箱镜像路径**：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`
- **本地仓库同步命令**（排除 `ui/dsh-data-shard-0.js`）：
```bash
unzip -o dsh-merge-ui-ae58-20270101.zip -x "ui/dsh-data-shard-0.js" -d ~/workspace/dsh-gemini-rewrite/repo/
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期: f0f5f411f4bc0ddfdeac056a3d50da4e4c48360494a7148ec0f7fbd45f8c464d
```
