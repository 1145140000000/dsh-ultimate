# ACCEPTANCE-CHECKLIST-AE80-AE85-20270102（手写台账总验收清单）

> **验收红线**：沙箱环境缺少 Playwright 且无头 Chromium 截图超时，所有需要桌面端与 `≤480px` 窄屏实机截图核验的条目当前均诚实标记为 **未完成（待补实机截图）**，绝不假通过。

## 1. 重点详列：HW10（`ae80`）– HW15（`ae85`）

| HW / Build | 页面入口 / DOM ID | 核心接口 | 实现状态 | 桌面与 `≤480px` 截图点 | 不合格判据 |
| --- | --- | --- | --- | --- | --- |
| HW10 / `ae80` | `#hw10RemoteRenderSection` | `GET`/`POST /api/studio/remote-render/config`、`POST /probe`、`GET`/`POST /jobs` | 已真实现 / 待挂载 `lib`；实机截图：**未完成** | 桌面三栏表单/任务状态机、窄屏 `≤480px` 单列堆叠 | 回显明文密码/私钥；未测连假成功；窄屏横向溢出 |
| HW11 / `ae81` | `#hw11AuditSummarySection`、`#hw11SummaryNote`、`#hw11JumpHw1*` | `GET`/`POST /api/studio/thinking-flow`、`memory-token`、`clay-gate`；其余 `501` 占位 | 已真实现 + 诚实 `501` / 待挂载；实机截图：**未完成** | 顶部汇总说明与 HW1–HW15 跳转 chip 换行表现 | 出现假绿灯；跳转锚点失效 |
| HW12 / `ae82` | `#hw12MotionEmotionSection`、`#hw12BlockMotion`、`#hw12BlockEmotion` | `POST /api/studio/autostudy/motion-analyze`、`GET /motion-analysis`、`POST /api/studio/audio/emotion-analyze`、`GET /emotion-curve` | 已真实现（覆盖 HW11 `501`）/ 待挂载；实机截图：**未完成** | 空态“无真实采样数据，不绘制假曲线”提示；有数据后柱条与 `data-flash="1"` 高亮 | 单帧未 `400` 拒绝；空态画出假曲线；窄屏柱状区裁切 |
| HW13 / `ae83` | `#hw13WorkflowGateSection`、`#hw13BlockThinkingGate`、`#hw13BlockPrinciples`、`#hw13BlockAutoRoute` | `POST /api/studio/thinking-flow/plan`、`gate-check`、`principles/validate`、`pipeline/auto-route`、`GET /queue` | 已真实现（共用 `hw11-studio-state.json`）/ 待挂载；实机截图：**未完成** | 三栏表单、12+6 校验失败红框修正建议、排队 `degraded-unavailable` 提示 | 开关 ON 缺计划未 `409` 拦截；原则缺项假通过；无工具假装已调用 |
| HW14 / `ae84` | `#hw14ColabSourcesSection`、`#hw14BlockColab`、`#hw14BlockSources`、`#hw14BlockShortVideo` | `GET`/`POST /api/studio/hw14/colab/config`、`test-connection`；`/sources*`；`/short-video/scripts`、`parse-test` | 已真实现 + `parse-test` 诚实 `501` / 待挂载；实机截图：**未完成** | 分步教程、渲染进度 `未知 / —`、三模式安装与删除/测源按钮 | 明文密钥落盘/回显；SSRF 未拦；`builtInSourcesCount !== 0`；假进度 `%` |
| HW15 / `ae85` | `#hw15ParsersFlagsSection`、`#hw15BlockFlags`、`#hw15BlockMusic`、`#hw15BlockShortVideo` | `GET`/`POST /api/studio/hw15/flags`；`/music/*`；`/short-video/analyze`、`history` | 已真实现 + 音乐搜索诚实 `501` / 待挂载；实机截图：**未完成** | 功能开关列表、MusicFree/洛雪式扁平音乐区（播放按钮禁用态）、分享历史复用列表 | 开关关闭未返回 `503 feature-disabled`；无流 URL 假播放；编造直链 |

## 2. HW1 – HW9 索引（均位于 `#taxonomyFlowPanel` 扁平体系内）

| HW | 页面入口 / DOM ID | 状态 |
| --- | --- | --- |
| HW1 | `#hw1FolderMappingSection`、`#hw1AudioProjectsSection` | 既有 `lib` 映射 |
| HW2 | `#hw2ConfigGuideSection` | 既有/配置引导（`params` 缺口已由 HW14 补齐） |
| HW3 | `#hw3ThinkingAnalysisSection` | 动态/情绪已由 HW12 覆盖真计算；审片 `501` 占位 |
| HW4 | `#hw4MediaEnhanceSection` | 外部引擎/音效库诚实 `501` 占位 |
| HW5 | `#hw5SearchMemorySection` | `memory-token` 真持久化；搜索/外部记忆库 `501` 占位 |
| HW6 | `#hw6AstraStudioSection` | `clay-gate` 持久化；审片/通道检测 `501` 占位 |
| HW7 | `#hw7ArchPerfSection` | 由 `backend/hw7-perf-routes.js` 真实现（待挂载） |
| HW8 | `#hw8EditCaptureSection` | 纯前端剪辑/录屏入口 |
| HW9 | `#hw9StudioSuiteSection` | 由 `backend/hw9-routes.js` 真实现（待挂载） |

## 3. 真正未完成 / 待本地或 GPT 收口项

1. **实机浏览器截图（桌面 + `≤480px` 窄屏）**：**未完成**（需本地 Playwright / 浏览器截取）。
2. **`lib/webui-server.js` 真实挂载与联调**：**未完成**（沙箱无 `lib/webui-server.js`，详见 `BACKEND-MOUNT-GUIDE-20270102.md` 与 `backend/hw16-smoke-check.js`）。
3. **外部 provider / 引擎类 `501` 占位**：审片子代理、超分/补帧、音效库、联网搜索、外部记忆库、Astra 通道检测、短视频直链解析、真实音源搜索，均为诚实 `501` 占位。
