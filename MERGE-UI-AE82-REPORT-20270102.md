# MERGE-UI-AE82-REPORT-20270102（HW12：视频动态识别真闭环 + 音频情绪分析与转场配合）

- **基准版本**：`3.0.0-20270102-ae81`（`ui/production-dashboard.html` `948,994` B，SHA256 `c7c84b5062d61676f78efc33d0fdc333e8775f5b574e6a0946b0556815d89fd8`）
- **当前版本**：`3.0.0-20270102-ae82`（`AE82_COUNT=37`，`AE81_LEFT=0`）
- **范围声明**：仅视频制作相关，`FRP=0`，`aipj=0`，未改 `ci.yml`/`release.yml`，未动 303 工具与 `ui/dsh-data-shard-0.js`（打包已严格排除）。

## 1. 交付文件字节与 SHA256

| 文件 | 大小 (Bytes) | SHA256 |
| --- | ---: | --- |
| `ui/production-dashboard.html` | `969,293` | `9971e029e07fc6cd44ed7204e26618f01f87c74c4af561bc2b58fc86b377dcdb` |
| `backend/hw7-perf-routes.js` | `7,008` | `9f2431ed44257a680cb83494e21c31393e7f0c613e459716e73329e9b1d160c4` |
| `backend/hw9-routes.js` | `10,832` | `eaa52f0d41b086a40ab30300547cdc40a2ce39512ca4b7671be10761a2644103` |
| `backend/hw10-remote-render-routes.js` | `11,819` | `8123f43b81ad18c142cc60fd651edc91eb23da86d72bb7e2fdf9e6f2b3173657` |
| `backend/hw11-studio-routes.js` | `9,754` | `ab5575faea5571c3534d87ef6f026aee921e84019179e1160ba25939a9cffa91` |
| `backend/hw12-motion-emotion-routes.js` | `13,700` | `3f1682841adffb862038b559d99b2a0d117fe4817d7df3502efacccca69dd431` |

## 2. 挂载顺序（重要）

请在 `lib/webui-server.js` 中按以下顺序挂载，`hw12-motion-emotion-routes.js` **必须位于 `hw11-studio-routes.js` 之前**，以覆盖 HW11 对以下 2 个 GET 端点的 `501` 占位：

1. `backend/hw12-motion-emotion-routes.js`（新增真计算：`POST /api/studio/autostudy/motion-analyze`、`GET /api/studio/autostudy/motion-analysis`、`POST /api/studio/audio/emotion-analyze`、`GET /api/studio/audio/emotion-curve`）
2. `backend/hw7-perf-routes.js`
3. `backend/hw9-routes.js`
4. `backend/hw10-remote-render-routes.js`
5. `backend/hw11-studio-routes.js`

## 3. 本轮变更与护栏核验

- 新增 `#hw12MotionEmotionSection`（紧随 `#hw11AuditSummarySection`）与 `window.DSH_HW12_UI`：
  - 连续帧动态识别：至少 2 帧连续特征输入（单帧 `400` 拒绝），输出 `shots`、`cameraMotion`（`static`/`pan`/`tilt`/`zoom-in`/`zoom-out`/`compound`）、`motionParams`（`avgMotionMag`、`peakMotionTMs`、`peakMotionMag`、`rapidChangeRatio`、`blurRisk`）、`transitions`（高亮 `flash-cut` 黑白闪帧）。
  - 音频情绪分析与转场配合：至少 3 个真实采样点输入，无样本时诚实显示 `无真实采样数据，不绘制假曲线` 且不渲染任何柱条节点；有样本时纯 DOM 渲染情绪柱状曲线、分段 `segments`、`dropPoints`、`transitionSuggestions` 及与 `motionCuts` 的对齐率 `alignmentMatchRatio`。
- 硬性护栏全绿：`AE81_LEFT=0`、`UNIQUE_HW_IDS=305`、`credentialRef=4`、`runtime-jobs-ring=0`、`logTail=0`、`G5_STYLE_REGISTRY=1`、`FRP=0`、`aipj=0`、零新增 `innerHTML`/`outerHTML`/`document.write`/裸 `setInterval`/`will-change`。
- 实测结果（`node` 联调 5 模块挂载 + VM E2E）：`SYNTAX_CHECK_OK=5_BACKEND_PLUS_INLINE`、`ALL_5_BACKEND_MODULES_COMBINED_OK=true`、`HW12_EMPTY_STATE_HONEST=true`、`HW12_E2E_UI_OK=true`、`CONSOLE_ERRORS: 0`。

## 4. 未完成项与验收说明

- 沙箱环境无 `playwright` 且无头 Chromium 截图超时，**无实机截图不算真完成**；请在本地双镜像同步后补齐真实浏览器截图（含桌面与 `≤480px` 窄屏）及 GPT 挂载 `lib/webui-server.js` 联调。
- 同步命令示例：
  - `cp ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html`
  - `cp backend/*.js ~/workspace/dsh-gemini-rewrite/repo/backend/`
