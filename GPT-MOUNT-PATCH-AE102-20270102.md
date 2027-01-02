# GPT-MOUNT-PATCH-AE102-20270102

- 构建标签：`3.0.0-20270102-ae102`
- 挂载模块数：`13` 个路由组（`backend/*.cjs` 共 `16` 个文件，`0` 个 `.js`）
- 挂载顺序：`['hw32','hw31','hw30','hw29','hw22','hw15','hw14','hw13','hw12','hw7','hw9','hw10','hw11']`
- 新增 `backend/hw32-enhance-sfx-routes.cjs`（`23,805` B，SHA256 `06b1004cc5a3a580499d4dc573f0bad9d167528ceefd3824d3522d7bc0fda644`）：
  - `GET /api/studio/hw32/sfx/test-sfx.wav`（本地生成 `12,844` B RIFF/WAVE PCM 测试音效）
  - 超分补帧引擎 CRUD & 三段任务链：`/api/studio/hw32/enhance/engines`、`export`、`import`、`:id`、`jobs`
  - 音效库 CRUD & 三段浏览链：`/api/studio/hw32/sfx/libraries`、`export`、`import`、`:id`、`test-browse`
- 硬护栏：`builtInEnginesCount=0`、`builtInSfxLibrariesCount=0`、`FRP=0`、`aipj=0`、`credentialRef=4`、`G5=1`、`HAS_SHARD0=False`。
