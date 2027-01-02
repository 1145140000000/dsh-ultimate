# MERGE-UI-AE93-REPORT-20270102（HW23：15 项演示种子/一键自检/复位 + Provider 持久化/测连/脱敏导入导出）

- **基线版本**：`20270102-ae92`（`ui/production-dashboard.html` `1,040,178` B，SHA256 `e762c844708094ffb429f2731ae3b4c26812c616b9bb29b22a8523e4a362201b`）
- **本版构建**：`3.0.0-20270102-ae93`（`AE93_COUNT=44`、`AE92_LEFT=0`）

## 改动文件与校验值

| 文件 | 字节数 | SHA256 |
| --- | --- | --- |
| `ui/production-dashboard.html` | `1,049,240` | `e77dc3474b6188c46f3769d1122c942fa7d2a2cd369ae101bda857b1d6dce514` |
| `backend/hw22-provider-routes.cjs` | `18,618` | `3fc191a8a565eef6513b7bdbd8cc18a9ff392e170aa7fa9648591ddf421bf9f1` |
| `SCREENSHOT-CHECKLIST-AE93.json` | `14,741` | `ba56c8e1e226dd2451d1042f13f590ba65128ffd9fc614fa9ed67c203f07bdd5` |

其余 `10` 个 `backend/*.cjs` 模块未改动。

## 实测结果摘要（`verify_ae93.cjs` `35/35`）

- **`#hw23DemoSeedToolbar` 闭环**：载入演示种子（非敏感 `localStorage` 持久化）→ 一键自检 `15/15` → 复位为空态（清除 `localStorage`）；明标 **「演示数据 · 非真实外部接入」**。
- **Provider 配置闭环真实 HTTP Mock 实测**：
  - 未配置 `POST /api/studio/providers/test`：`503 feature-disabled`
  - 保存后新建实例重启读回：`hasKey: true`、`configured: true`、**零回显 key 原文**
  - 连接测试三态：`200` 可达 / `504 provider-timeout` / `502 provider-http-error`
  - `GET /api/studio/providers/export`：`secretsExcluded: true`，零 `apiKey`/secret 泄露
  - `POST /api/studio/providers/import`：坏配置被 `400` 拒绝、合法配置 `200` 生效
- **机读清单 `SCREENSHOT-CHECKLIST-AE93.json`**：**`15/15 PASS`**。
- **ESM 双场景复验**（`backend/` 严格 `11` `.cjs`、`0` `.js`）：场景 A（`{"type":"module"}`）与场景 B（无 `package.json`）均通过 `hw16-smoke-check.cjs`（`25/25`）与 `mount-hw-routes.cjs --self-check`（`11/11`, `mutatingPaths=37`）。
- **护栏**：`UNIQUE_HW_IDS=408`、`credentialRef=4`、`G5_STYLE_REGISTRY=1`、`FRP=0`、`aipj=0`、`runtime-jobs-ring=0`、`logTail=0`、`CONSOLE_ERRORS=0`。
- **三档销项统计**：真完成 `0` / 部分 `15` / 未完成 `2`（**无实机截图不算真完成**）。
