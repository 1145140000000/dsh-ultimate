# GPT-MOUNT-PATCH-AE106-20270102

- 构建标签：`3.0.0-20270102-ae106`
- 挂载模块数：`17` 个路由组（`backend/*.cjs` 共 `20` 个文件，`0` 个 `.js`）
- 挂载顺序：`['hw36','hw35','hw34','hw33','hw32','hw31','hw30','hw29','hw22','hw15','hw14','hw13','hw12','hw7','hw9','hw10','hw11']`
- 新增 `backend/hw36-motion-audio-routes.cjs`（`26,809` B，SHA256 `0a7d3bc15fa722198c1caae711cc2758e10a7f4d3a5987cee33a997a59b340d6`）：
  - `GET /api/studio/hw36/motion/tasks`（列出动态识别任务，含诚实空态与演示 fixture）
  - `GET /api/studio/hw36/motion/tasks/:taskId`（未知任务 `404`）
  - `POST /api/studio/hw36/motion/analyze`（连续读帧分析：缺 CSRF `403`、非法时间范围/阈值 `400` `fieldErrors`、未知任务 `404`）
  - `GET /api/studio/hw36/motion/tasks/:taskId/export?format=json|md`（`sensitiveStripped: true`，非法格式 `400`）
  - `GET /api/studio/hw36/audio/tasks`（列出音频情绪任务，含诚实空态与演示 fixture）
  - `GET /api/studio/hw36/audio/tasks/:taskId`（未知任务 `404`）
  - `POST /api/studio/hw36/audio/analyze`（RIFF/WAVE PCM16 分段能量/BPM/情绪与切点 `offsetMs` 对齐：缺 CSRF `403`、非法参数 `400` `fieldErrors`、未知任务/视频任务 `404`）
  - `GET /api/studio/hw36/audio/tasks/:taskId/export?format=json|md`（`sensitiveStripped: true`，非法格式 `400`）
- `backend/mount-hw-routes.cjs`（`16,370` B，SHA256 `a0e56003f1e1cb0b7a4305a8fcafdc1f0dc0e3f8f32ec4b96a743c9e0aa26433`）：`--self-check` 通过 `11/11`（`mutatingPaths: 50`）。
- 硬护栏：`FRP=0`、`aipj=0`、`credentialRef=4`、`G5=1`、`303` 总工具数不变、`HAS_SHARD0=False`。
