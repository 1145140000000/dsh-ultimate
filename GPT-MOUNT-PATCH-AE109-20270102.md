# GPT-MOUNT-PATCH-AE109-20270102

- 构建标签：`3.0.0-20270102-ae109`
- **双入口统一指引**：根 `lib/webui-server.js` 与 `dsh-creative-orchestrator/lib/webui-server.js` 均须统一指向真实存在的 `backend/mount-hw-routes.cjs`，并同步 `BUILD_TAG = "3.0.0-20270102-ae109"`，彻底消除 `MODULE_NOT_FOUND` 与停在 `ae105` 的旧 `BUILD_TAG`。
- `GET /api/health` 实时返回 `mountOrder`：`['hw39','hw38','hw37','hw36','hw35','hw34','hw33','hw32','hw31','hw30','hw29','hw22','hw15','hw14','hw13','hw12','hw7','hw9','hw10','hw11']`（共 `20` 个路由组，`backend/*.cjs` 共 `23` 个文件，`0` 个 `.js`）。
- 新增 `backend/hw39-nav-centers-routes.cjs`（`5,569` B，SHA256 `30ac29eea046a34b4e8148cc86bc06b1b809f34901e1cbfb71eb790bc16c7d54`）：
  - `GET /api/studio/hw39/centers`（返回 `brand: "DSH FilmWorks"`、`2` 个一级中心、`4` 个首页快捷入口、`builtInSourcesCount: 0`）
  - `POST /api/studio/hw39/centers/select`（缺 CSRF `403`、非法 `centerId` `400`）
- 硬护栏：`FRP=0`、`aipj=0`、`credentialRef=4`、`G5=1`、`303` 总工具数不变、`HAS_SHARD0=False`。
