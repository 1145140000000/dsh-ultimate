# GPT-MOUNT-PATCH-AE100-20270102

- 构建标签：`3.0.0-20270102-ae100`
- 挂载模块数：`11` 个路由组（`backend/*.cjs` 共 `14` 个文件，`0` 个 `.js`）
- 挂载顺序：`['hw30','hw29','hw22','hw15','hw14','hw13','hw12','hw7','hw9','hw10','hw11']`
- 新增 `backend/hw30-kazumi-rules-routes.cjs`（`22,747` B，SHA256 `3779a4e5cd59b2b029704f7470196a99662131d5be2b9b31505cd73583d18f0c`）：
  - `GET /api/studio/kazumi/rules`（`builtInSourcesCount: 0`，仅脱敏视图）
  - `GET /api/studio/kazumi/rules/export` & `GET /api/studio/kazumi/rules/:id/export`（`sensitiveStripped: true`）
  - `POST /api/studio/kazumi/rules/import`（CSRF `403`；字段校验 `400` + `fieldErrors`；敏感 header/字段落盘即脱敏）
  - `PATCH /api/studio/kazumi/rules/:id`（启停切换，CSRF `403`）
  - `DELETE /api/studio/kazumi/rules/:id`（删除，CSRF `403`）
  - `POST /api/studio/kazumi/test-parse`（三段提取：搜索 → 详情 → 剧集；未匹配/缺剧集 `422`、不可达 `502`、超时 `504`、停用 `409`，均含 `reason` 与 `durationMs`）
- `lib/webui-server.js`（`13,446` B，SHA256 `7fb0f8f69a31c6ed42fe8e6438e9e84c2cc3a97072796166f10a386c1ddd2baf`）：ESM `createRequire` 单例挂载 + 动态 `buildEvidenceIndex`。
- `node backend/mount-hw-routes.cjs --self-check`：`11/11`（无 `package.json` 与 ESM `"type":"module"` 双场景通过）。
- 硬护栏：`builtInSourcesCount=0`、`FRP=0`、`aipj=0`、`credentialRef=4`、`G5=1`、`HAS_SHARD0=False`。
