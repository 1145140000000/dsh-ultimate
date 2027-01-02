# LEDGER-SIGNOFF-AE87-20270102（手写台账三档销项表）

> **销项原则**：无桌面端与 `≤480px` 窄屏实机浏览器截图的项，**严禁标注「真完成」**；仅当代码、实测、挂载与截图全部闭合方可标「真完成」。

| HW / 主题 | 档位 | 具体证据指针 | 未闭环原因 / 所需条件 |
| --- | --- | --- | --- |
| HW1 文件夹映射与音频历史 | **部分** | `#hw1FolderMappingSection`、`#hw1AudioProjectsSection` | 既有 `lib` 映射；缺实机截图 |
| HW2 配置引导与参数 | **部分** | `#hw2ConfigGuideSection`、`hw14-sources-colab-routes.js`（补齐 `params`） | 待挂载 `lib/webui-server.js` + 缺实机截图 |
| HW3 思维流程开关与动态分析 | **部分** | `#hw3ThinkingAnalysisSection`、`backend/hw12-motion-emotion-routes.js`、`backend/hw11-studio-routes.js` | `review/status` 为诚实 `501` 占位；待挂载 + 缺实机截图 |
| HW4 超分/补帧/音效 | **未完成** | `#hw4MediaEnhanceSection`、`backend/hw11-studio-routes.js`（`501`） | 缺外部超分/补帧执行引擎与真实音效库 URL |
| HW5 联网搜索/内存 Token/外部记忆库 | **部分** | `#hw5SearchMemorySection`、`backend/hw11-studio-routes.js` | `memory-token` 已持久化；搜索与外部记忆库为诚实 `501`；缺实机截图 |
| HW6 Astra 3D 片场闭环 | **部分** | `#hw6AstraStudioSection`、`backend/hw11-studio-routes.js` | `clay-gate` 已持久化；审片/通道检测为诚实 `501`；缺实机截图 |
| HW7 架构/通道/配置性能 | **部分** | `#hw7ArchPerfSection`、`backend/hw7-perf-routes.js` | 代码与冒烟通过；待挂载 `lib` + 缺实机截图 |
| HW8 剪辑技能/录屏入口 | **部分** | `#hw8EditCaptureSection` | 纯前端入口就绪；缺实机截图 |
| HW9 动漫规则/海报/仿真指标 | **部分** | `#hw9StudioSuiteSection`、`backend/hw9-routes.js` | 代码与冒烟通过；待挂载 `lib` + 缺实机截图 |
| HW10 SSH 远程渲染配置与任务状态机 | **部分** | `#hw10RemoteRenderSection`、`backend/hw10-remote-render-routes.js`、`mount-hw-routes.js`（受 `remoteRender` 开关控制） | 代码与冒烟通过；待挂载 `lib` + 缺实机截图 |
| HW11 收口总览与对齐状态 | **部分** | `#hw11AuditSummarySection`、`backend/hw11-studio-routes.js` | 代码与冒烟通过；待挂载 `lib` + 缺实机截图 |
| HW12 视频动态识别与音频情绪转场 | **部分** | `#hw12MotionEmotionSection`、`backend/hw12-motion-emotion-routes.js`、`AE87_MOUNT_TEST_OK=true` | 已覆盖 HW11 `501` 且受 `audioEmotionAnalysis` 开关联动；待挂载 `lib` + 缺实机截图 |
| HW13 思维开关门禁 + 12/6 原则 + AE/Blender 排队 | **部分** | `#hw13WorkflowGateSection`、`backend/hw13-workflow-gate-routes.js`、`hw11-studio-state.json` | 开关联动与 `degraded-unavailable` 已实测；待挂载 `lib` + 缺实机截图 |
| HW14 Colab 配置测连 + 用户自备源 + 短视频脚本自选 | **部分** | `#hw14ColabSourcesSection`、`backend/hw14-sources-colab-routes.js`（`builtInSourcesCount=0`） | `parse-test` 为诚实 `501`；待挂载 `lib` + 缺实机截图 |
| HW15 音乐解析 + 短视频分享解析 + 功能开关真停用 | **部分** | `#hw15ParsersFlagsSection`、`backend/hw15-music-shortvideo-flags-routes.js` | 音乐搜索为诚实 `501`；开关关闭返回 `503 feature-disabled` 已实测；待挂载 + 缺实机截图 |
| HW16/HW17 验收包、统一挂载器与冲突自检 | **部分** | `backend/mount-hw-routes.js`、`backend/hw16-smoke-check.js`（`PASSED=25/25`）、`ROUTE_OVERLAPS=2（预期）` | 代码侧已全绿；**仍待本地补齐实机截图 + GPT 合入 `lib/webui-server.js`** |
| FRP（用户明确延期） | **未完成（不在本轮范围）** | 全量扫描 `FRP=0` | 按硬约束不做 |

## 统计摘要

- **真完成**：`0` 项（因全局缺本地桌面 + `≤480px` 窄屏实机浏览器截图，严格执行「无实机截图不得标真完成」）。
- **部分**：`15` 项（代码侧与 Node 联调已就绪，卡点仅剩实机截图 / `lib/webui-server.js` 合入 / 外部 provider）。
- **未完成**：`2` 项（HW4 缺外部引擎与音效库、FRP 按约束延期）。
