# GPT-MOUNT-PATCH-AE99-20270102

- 构建标签：`3.0.0-20270102-ae99`
- 挂载模块数：`10` 个路由组（`backend/*.cjs` 共 `13` 个文件，`0` 个 `.js`）
- 挂载顺序：`['hw29','hw22','hw15','hw14','hw13','hw12','hw7','hw9','hw10','hw11']`
- 新增 `hw29-guided-setup-routes.cjs`（`15,664` B，SHA256 `8f3410c351eb053aa84c69fb8755b9e8289fdffccd849ca4ff01d247f8165883`）：
  - `GET /api/studio/guided/config`（汇总脱敏回读，仅 `hasSecret` 与 `maskedHint`）
  - `GET /api/studio/guided/{colab|ssh|audio}/config`
  - `POST /api/studio/guided/{colab|ssh|audio}/config`（`timingSafeEqual` `x-dsh-csrf-token` 校验缺/错 `403`；字段校验失败 `400` + `fieldErrors`）
  - `POST /api/studio/guided/{colab|ssh|audio}/test`（缺 CSRF `403`；未配置诚实返回 `503 feature-disabled`；不可达/超时诚实返回 `502`/`504` + `durationMs`）
- `lib/webui-server.js`（`13,437` B，SHA256 `6a3f639d5a7cad6a9bd58be047be8de4495c7daeea5f3d3b2ecb03e7d736d194`）：ESM `createRequire` 单例挂载 + 动态 `buildEvidenceIndex`。
- `node backend/mount-hw-routes.cjs --self-check`：`11/11`（无 `package.json` 与 ESM `"type":"module"` 双场景通过）。
- 硬护栏：`FRP=0`、`aipj=0`、`credentialRef=4`、`var G5_STYLE_REGISTRY =` 计数 `1`、`HAS_SHARD0=False`。
