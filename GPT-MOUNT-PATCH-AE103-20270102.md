# GPT-MOUNT-PATCH-AE103-20270102

- 构建标签：`3.0.0-20270102-ae103`
- 挂载模块数：`14` 个路由组（`backend/*.cjs` 共 `17` 个文件，`0` 个 `.js`）
- 挂载顺序：`['hw33','hw32','hw31','hw30','hw29','hw22','hw15','hw14','hw13','hw12','hw7','hw9','hw10','hw11']`
- 新增 `backend/hw33-flags-tools-routes.cjs`（`11,993` B，SHA256 `1bb6814182c1ebad244a92a0e54eafad5c1e4fe9616edc7cfd23530893d0a2b8`）：
  - 辅助页 6 项功能开关：`GET /api/studio/hw33/flags`、`PATCH /api/studio/hw33/flags/:flagKey`（跨模块 `enforceFlag` 拦截关闭后返回 `503 feature-disabled`）
  - 工具三级分类暴露控制：`GET /api/studio/hw33/tools?tier=&q=`、`PATCH /api/studio/hw33/tools/tier/:tier`、`PATCH /api/studio/hw33/tools/:id`（总 `12` 代表工具 / `2170` 估算 token）
- 硬护栏：`FRP=0`、`aipj=0`、`credentialRef=4`、`G5=1`、`303` 总工具数不变、`HAS_SHARD0=False`。
