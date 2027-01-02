# MERGE-UI-AE92-REPORT-20270102（HW22：用户自备 Provider 接入框架 + 纯写死 `501` 清零）

- **基线版本**：`20270102-ae91`（`ui/production-dashboard.html` `1,033,281` B，SHA256 `321814b72084f055f5bdcb1d72ce9e66c81e10bd1b7998f13de5d3adf73418b6`）
- **本版构建**：`3.0.0-20270102-ae92`（`AE92_COUNT=44`、`AE91_LEFT=0`）

## 改动/新增文件与校验值

| 文件 | 字节数 | SHA256 |
| --- | --- | --- |
| `ui/production-dashboard.html` | `1,040,178` | `e762c844708094ffb429f2731ae3b4c26812c616b9bb29b22a8523e4a362201b` |
| `backend/hw22-provider-routes.cjs`（新增） | `14,393` | `718f3d2e474d3796790b943d603d4fa5ba66b76cb2c0f9665dc05e997876bcbb` |
| `backend/mount-hw-routes.cjs` | `13,985` | `269b752c36b1889b59a7e2f3fcb630bc46038ba1ff233f95457bc28a129a354e` |
| `SCREENSHOT-CHECKLIST-AE92.json` | `14,662` | `092e8ca6bad339ca3676e88459e70e3ea52db5bc46f711b1d2fbbf7386e41ae2` |

## 实测结果摘要（`verify_ae92.cjs` `33/33`）

- **`5` 个 Provider 端点 × `5` 种真实 HTTP 状态**：全部通过（未配置 `503 feature-disabled` / `provider-unconfigured`、正常转发 `200` + `Authorization: Bearer` 抵达 mock、超时 `504 provider-timeout`、上游非 2xx `502 provider-http-error`、坏 JSON `502 provider-bad-json`），且 `GET /api/studio/providers/config` **零回显 key 原文**。
- **全链路路由对账**：扫描 HTML 共 `79` 条 `/api/studio/...` 引用，其中 `49` 条直接命中 `backend/*.cjs`（其余 `30` 条属既有 `lib/webui-server.js`）。
- **机读清单 `SCREENSHOT-CHECKLIST-AE92.json`**：**`15/15 PASS`**。
- **ESM 双场景复验**（`backend/` 严格 `11` `.cjs`、`0` `.js`）：场景 A（`{"type":"module"}`）与场景 B（无 `package.json`）均通过 `hw16-smoke-check.cjs`（`25/25`）与 `mount-hw-routes.cjs --self-check`（`11/11`, `mutatingPaths=35`）。
- **护栏**：`UNIQUE_HW_IDS=398`、`credentialRef=4`、`G5_STYLE_REGISTRY=1`、`FRP=0`、`aipj=0`、`runtime-jobs-ring=0`、`logTail=0`、`CONSOLE_ERRORS=0`。
- **三档销项统计**：真完成 `0` / 部分 `15` / 未完成 `2`（**无实机截图不算真完成**）。
