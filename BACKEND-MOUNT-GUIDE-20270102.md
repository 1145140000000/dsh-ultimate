# BACKEND-MOUNT-GUIDE-20270102（8 个独立后端模块挂载顺序与冒烟指引）

## 1. 强制挂载顺序（`lib/webui-server.js`）

请按以下顺序依次调用 `handleRequest(req, res, pathname)`，命中返回 `true` 即停止向下传递：

1. `backend/hw15-music-shortvideo-flags-routes.cjs` — `/api/studio/hw15/flags`、`/api/studio/hw15/music/*`、`/api/studio/hw15/short-video/*`
2. `backend/hw14-sources-colab-routes.cjs` — `/api/studio/hw14/colab/*`、`/api/studio/hw14/sources/*`、`/api/studio/hw14/short-video/*`
3. `backend/hw13-workflow-gate-routes.cjs` — `/api/studio/thinking-flow/plan`、`gate-check`、`principles/validate`、`pipeline/auto-route*`
4. `backend/hw12-motion-emotion-routes.cjs` — `/api/studio/autostudy/motion-analyze`、`motion-analysis`、`audio/emotion-analyze`、`emotion-curve`
5. `backend/hw7-perf-routes.cjs` — `/api/studio/perf/*`、`models/channel-status`
6. `backend/hw9-routes.cjs` — `/api/studio/anime/*`、`poster/spec-validate`、`sim/validate-metrics`
7. `backend/hw10-remote-render-routes.cjs` — `/api/studio/remote-render/*`
8. `backend/hw11-studio-routes.cjs` — 兜底处理 HW3–HW6 持久化开关与诚实 `501` 占位

## 2. 共用状态文件与覆盖 / 冲突点

- **`hw13` ↔ `hw11` 共用状态文件**：实例化 `createHw13WorkflowGateRoutes` 时，`options.hw11StateFile` **必须**指向与 `createHw11StudioRoutes` 相同的 `hw11-studio-state.cjson`，确保 `gate-check` 读取的是真实开关状态。
- **`hw12` 覆盖 `hw11`**：`hw12` 必须在 `hw11` 之前挂载，否则 `GET /api/studio/autostudy/motion-analysis` 与 `GET /api/studio/audio/emotion-curve` 会落入 `hw11` 的 `501` 占位。
- **`hw15` 真停用拦截**：当 `musicParser === false` 时，所有 `/api/studio/hw15/music/*` 请求（含 GET）均直接返回 `503 { ok: false, code: 'feature-disabled', feature: 'musicParser' }`；`shortVideoParser === false` 同理。
- **CSRF 统一要求**：所有写接口均通过 `timingSafeEqual` 校验请求头 `x-dsh-csrf-token`（缺失/错误返回 `403`）。

## 3. 各模块最小冒烟请求对照表

| 模块 | 方法与路径 | 请求体/头 | 期望状态码 |
| --- | --- | --- | ---: |
| `hw7` | `GET /api/studio/perf/config-status` | — | `200` |
| `hw7` | `POST /api/studio/perf/lazy-load` | `{ "lazyLoad": true }`（无 CSRF） | `403` |
| `hw9` | `POST /api/studio/anime/rule-validate` | `{ "rule": {} }`（带 CSRF） | `400` |
| `hw10` | `GET /api/studio/remote-render/config` | — | `200` |
| `hw11` | `GET /api/studio/review/status` | — | `501` |
| `hw11` | `POST /api/studio/web-search` | `{ "query": "x" }`（带 CSRF） | `501` |
| `hw12` | `GET /api/studio/autostudy/motion-analysis` | — | `200`（`hasData: false`） |
| `hw12` | `POST /api/studio/autostudy/motion-analyze` | 单帧（带 CSRF） | `400` |
| `hw13` | `POST /api/studio/thinking-flow/gate-check` | `{}`（开关 ON 且无计划） | `409` |
| `hw13` | `POST /api/studio/principles/validate` | `{ "easing": "linear" }`（带 CSRF） | `400` |
| `hw14` | `POST /api/studio/hw14/colab/test-connection` | 未配置（带 CSRF） | `400` |
| `hw14` | `GET /api/studio/hw14/sources` | — | `200`（`builtInSourcesCount: 0`） |
| `hw14` | `POST /api/studio/hw14/short-video/parse-test` | 公网 URL（带 CSRF） | `501` |
| `hw15` | `GET /api/studio/hw15/music/playlists` | `musicParser=false` 时 | `503`（`feature-disabled`） |
| `hw15` | `POST /api/studio/hw15/music/search` | `musicParser=true` 时（带 CSRF） | `501` |

## 4. 一键运行冒烟脚本

```bash
node backend/hw16-smoke-check.cjs
```

本轮实测输出：`HW16_SMOKE_CHECK_OK=true PASSED=25/25`。


## AE89 / HW19 兼容更新

全部 10 个 `backend/*` 模块已统一为 `.cjs`（无 `.js` 重复副本）。在 `"type": "module"` 的 ESM 仓根下请使用 `createRequire(import.meta.url)` 加载 `./backend/mount-hw-routes.cjs`，详见 `GPT-MOUNT-PATCH-AE89-20270102.md`。
