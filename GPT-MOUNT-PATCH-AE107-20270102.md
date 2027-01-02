# GPT-MOUNT-PATCH-AE107-20270102

- 构建标签：`3.0.0-20270102-ae107`
- 挂载模块数：`18` 个路由组（`backend/*.cjs` 共 `21` 个文件，`0` 个 `.js`）
- 挂载顺序：`['hw37','hw36','hw35','hw34','hw33','hw32','hw31','hw30','hw29','hw22','hw15','hw14','hw13','hw12','hw7','hw9','hw10','hw11']`
- 新增 `backend/hw37-colab-canvas-routes.cjs`（`20,566` B，SHA256 `bd4dfd0715c427413c0575f619cb8e609871605820a0ff110790bff270337f88`）：
  - Colab 进度：`GET /colab/state`、`PATCH /colab/enabled`、`GET/POST /colab/jobs`、`GET /colab/jobs/:jobId`、`POST /colab/jobs/:jobId/poll`、`GET /colab/jobs/:jobId/export?format=json|md`（缺 CSRF `403`、非法参数 `400`、未知任务 `404`、模块停用 `409`；`sensitiveStripped: true`）
  - 画布与预设：`GET /canvas/capabilities`、`GET/POST /canvas/presets`、`GET/PATCH/DELETE /canvas/presets/:id`、`POST /canvas/render`（真实渲染无引擎诚实 `503 feature-disabled`；fixture 元数据严格一致）
- `backend/mount-hw-routes.cjs`（`16,647` B，SHA256 `6d79da0615f663a1c1f8bbaa6a4ef86696c1c49728d4af868881b8b5fe96d171`）：`--self-check` 通过 `11/11`（`mutatingPaths: 50`）。
- 硬护栏：`FRP=0`、`aipj=0`、`credentialRef=4`、`G5=1`、`303` 总工具数不变、`HAS_SHARD0=False`。
