# GPT-MOUNT-PATCH-AE108-20270102

- 构建标签：`3.0.0-20270102-ae108`
- **关键缺陷修复**：`lib/webui-server.js`（`13,441` B，SHA256 `0316b48cda51d08f4e92cc0b3fc06d370160099427905b477708c632a62b6603`）的 `GET /api/health` 不再硬编码 `mountOrder`，改为直接从 `backend/mount-hw-routes.cjs` 导入并实时返回真实 `MOUNT_ORDER`（实测 `mountOrder[0..3] = ['hw38','hw37','hw36','hw35']`，共 `19` 个路由组）。
- 挂载模块数：`19` 个路由组（`backend/*.cjs` 共 `22` 个文件，`0` 个 `.js`）
- 新增 `backend/hw38-ui-sim-patterns-routes.cjs`（`13,183` B，SHA256 `a310b33557890848c7b1ef2a6977b1582cf5bd0b88bff623e6c70dd348a2d026`）：
  - `GET /api/studio/hw38/variants`、`GET /variants/:id`、`PATCH /variants/active`（缺 CSRF `403`、非法变体 `400` `fieldErrors`、未知 `404`）
  - `GET/POST /api/studio/hw38/patterns`、`GET/PATCH/DELETE /patterns/:id`、`GET /patterns/export?format=json|md`（缺要素 `400` `fieldErrors`、缺 CSRF `403`、未知 `404`、`sensitiveStripped: true`、`brandAssetsUsed: false`）
- 硬护栏：`FRP=0`、`aipj=0`、`credentialRef=4`、`G5=1`、`303` 总工具数不变、`HAS_SHARD0=False`。
