# MERGE-UI-AE85-REPORT-20270102（HW15：音乐解析页 + 短视频解析页 + 功能开关真停用）

- **基准版本**：`3.0.0-20270102-ae84`（`ui/production-dashboard.html` `1,008,590` B，SHA256 `697976241de034b1caadeea50d0336c0d46fbd90450088b8db8e217db5455db3`）
- **当前版本**：`3.0.0-20270102-ae85`（`AE85_COUNT=43`，`AE84_LEFT=0`）
- **范围声明**：仅视频制作相关，`FRP=0`，`aipj=0`，未改 `ci.yml`/`release.yml`，未动 303 工具与 `ui/dsh-data-shard-0.js`（打包已严格排除）；零内置盗版源（`builtInSourcesCount === 0`），严禁假播放与伪造直链。

## 1. 交付文件字节与 SHA256

| 文件 | 大小 (Bytes) | SHA256 |
| --- | ---: | --- |
| `ui/production-dashboard.html` | `1,025,365` | `1b9072f12c5571cef9ec33e42c80d1e2dc4189be5a9debb1d47f4ed23a174be3` |
| `backend/hw15-music-shortvideo-flags-routes.js` | `13,725` | `a04ab4024c96aff537d5eed271783dfc5a39f09ec1282d1ec4258b39d858ecd1` |
| `backend/hw14-sources-colab-routes.js` | `21,121` | `e96d50d5f93a6f297da78887f2e5d375e08fc23dd5f0c0c91504efa1f42904bd` |
| `backend/hw13-workflow-gate-routes.js` | `16,913` | `4211debbb8d4d731fb78d1156a965a75303e67067c79a3a75da23e022c16b132` |
| `backend/hw12-motion-emotion-routes.js` | `13,700` | `3f1682841adffb862038b559d99b2a0d117fe4817d7df3502efacccca69dd431` |
| `backend/hw7-perf-routes.js` | `7,008` | `9f2431ed44257a680cb83494e21c31393e7f0c613e459716e73329e9b1d160c4` |
| `backend/hw9-routes.js` | `10,832` | `eaa52f0d41b086a40ab30300547cdc40a2ce39512ca4b7671be10761a2644103` |
| `backend/hw10-remote-render-routes.js` | `11,819` | `8123f43b81ad18c142cc60fd651edc91eb23da86d72bb7e2fdf9e6f2b3173657` |
| `backend/hw11-studio-routes.js` | `9,754` | `ab5575faea5571c3534d87ef6f026aee921e84019179e1160ba25939a9cffa91` |

## 2. GPT 挂载顺序说明

请在 `lib/webui-server.js` 中按以下顺序挂载：

1. `backend/hw15-music-shortvideo-flags-routes.js`（新增 `/api/studio/hw15/flags`、`/api/studio/hw15/music/*`、`/api/studio/hw15/short-video/*`）
2. `backend/hw14-sources-colab-routes.js`
3. `backend/hw13-workflow-gate-routes.js`（`hw11StateFile` 需指向与 `hw11` 相同的 `hw11-studio-state.json`）
4. `backend/hw12-motion-emotion-routes.js`（覆盖 `hw11` 的 `motion-analysis` 与 `emotion-curve` `501` 占位）
5. `backend/hw7-perf-routes.js`
6. `backend/hw9-routes.js`
7. `backend/hw10-remote-render-routes.js`
8. `backend/hw11-studio-routes.js`

## 3. 本轮变更与实测结果

- 新增扁平三栏区块 `#hw15ParsersFlagsSection`（紧随 `#hw14ColabSourcesSection`）与 `window.DSH_HW15_UI`，更新 `#hw11SummaryNote` 与跳转标签 `hw11JumpHw15`；零渐变、零嵌套 `.card`、零新增 `innerHTML`/`outerHTML`/`document.write`/裸 `setInterval`/`will-change`。
  - **功能开关真停用与重启恢复**：原子持久化 `musicParser`/`shortVideoParser`/`autoThinkingGate`/`audioEmotionAnalysis`/`remoteRender`；关闭 `musicParser` 或 `shortVideoParser` 后，对应写/查端点后端真实返回 `503 { ok: false, code: 'feature-disabled', feature }`，新实例读同一状态文件完整恢复。
  - **音乐解析页（MusicFree/洛雪式扁平界面）**：`builtInSourcesCount === 0`，拦截 SSRF（`400`），搜索返回诚实 `501` 与 `tracks: []`，无真实音频流 URL 时播放按钮禁用（零假播放）。
  - **短视频分享链接解析与复用历史**：拦截 SSRF（`400`），从分享文案提取域名/`platformHint`/`shareKey` 原子落盘为可复用记录，诚实标注 `directUrl: null`、`directUrlStatus: 'unavailable'`。
- 硬性护栏全绿：`AE85_COUNT=43`、`AE84_LEFT=0`、`UNIQUE_HW_IDS=383`、`credentialRef=4`、`runtime-jobs-ring=0`、`logTail=0`、`G5_STYLE_REGISTRY=1`、`FRP=0`、`aipj=0`。
- 8 模块 `node:http` 联调 + `ae84` 回归 + VM E2E：`SYNTAX_CHECK_OK=8_BACKEND_PLUS_INLINE`、`ALL_8_BACKEND_MODULES_COMBINED_OK=true`、`HW15_FLAGS_REAL_DISABLE_AND_RESTART_OK=true`、`HW15_MUSIC_ZERO_FAKE_PLAYBACK_OK=true`、`HW15_SHORT_VIDEO_REUSABLE_HISTORY_OK=true`、`AE84_REGRESSION_OK=true`、`CONSOLE_ERRORS: 0`。

## 4. 未完成项与验收说明

- 沙箱缺少 `playwright` 且无头 Chromium 截图超时，**无实机截图不算真完成**；请在本地双镜像同步后补齐真实浏览器截图（含桌面与 `≤480px` 窄屏）并完成 `lib/webui-server.js` 挂载联调。
- 双镜像同步命令：
  - `cp ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html`
  - `cp backend/*.js ~/workspace/dsh-gemini-rewrite/repo/backend/`
