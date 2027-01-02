# LEDGER-SIGNOFF-AE91-20270102（手写台账三档销项表 + `501` 消灭明细）

> **销项原则**：无桌面端与 `≤480px` 窄屏实机浏览器截图的项，**严禁标注「真完成」**。

## 本包消灭的 `501` 占位（`8` 个，全部改为真实本地持久化/校验/搜索）

| # | 端点 | 模块 | 升级后行为 |
| --- | --- | --- | --- |
| 1 | `GET /api/studio/review/status`（+ `POST /api/studio/review/submit`） | `hw11-studio-routes.cjs` | 基于 `hw11-studio-state.json` 原子读写审片阶段、门禁状态与反馈数组；空态 `hasData: false, status: 'idle', feedbacks: []` |
| 2 | `GET /api/studio/astra/review-loop`（+ `POST`） | `hw11-studio-routes.cjs` | 本地持久化 `passCount` 与 `defects[]`；空态 `hasData: false` |
| 3 | `GET /api/studio/astra/dual-agent-review`（+ `POST`） | `hw11-studio-routes.cjs` | 本地持久化 `findings[]`，强制 `scope === 'video_only'`（非视频范围 `400 scope-violation`） |
| 4 | `GET /api/studio/astra/passes`（+ `POST`） | `hw11-studio-routes.cjs` | 本地持久化 `clay`/`wire`/`timeLock` 三通道状态并真实计算一致性 `consistent` |
| 5 | `GET /api/studio/external-memory/status` | `hw11-studio-routes.cjs` | 读取真实本地 JSON 文件 `hw11-external-memory.json`（无文件安全初始化 `entryCount: 0`），`mode: 'local-file'`, `connected: true` |
| 6 | `POST /api/studio/external-memory/sync` | `hw11-studio-routes.cjs` | CSRF 校验后原子落盘并回读 `hw11-external-memory.json`，更新 `lastSyncAt` |
| 7 | `POST /api/studio/hw14/short-video/parse-test` | `hw14-sources-colab-routes.cjs` | SSRF 拦截 `400` + 校验脚本与 `params` + 提取域名/`platformHint`/`shareKey` 落盘历史；诚实返回 `200` `mode: 'local-meta-only'`, `directUrl: null` |
| 8 | `POST /api/studio/hw15/music/search` | `hw15-music-shortvideo-flags-routes.cjs` | 开关拦截 + CSRF + SSRF `400`；真实搜索本地持久化用户歌单元数据（`builtInSourcesCount: 0`，零盗版源、零假音频流直链） |

## 剩余诚实 `501` 占位清单（`5` 个，确需外部 provider/引擎）

1. `POST /api/studio/web-search` — 缺外部联网搜索 provider
2. `POST /api/studio/enhance/submit` — 缺外部视频超分/补帧执行引擎
3. `GET /api/studio/enhance/status` — 缺外部视频超分/补帧执行引擎
4. `GET /api/studio/sfx` — 缺真实音效库与音频 URL 服务
5. `POST /api/studio/anime/parse-test` — 缺外部动漫源抓取解析器

## 三档销项表（`SCREENSHOT-CHECKLIST-AE91.json` `15/15`）

| HW / 主题 | 档位 | 具体证据指针 | 未闭环原因 / 所需条件 |
| --- | --- | --- | --- |
| HW1 文件夹映射与音频历史 | **部分** | `SCREENSHOT-CHECKLIST-AE91.json#HW1`（`PASS`） | 缺实机截图 |
| HW2 配置引导与参数 | **部分** | `SCREENSHOT-CHECKLIST-AE91.json#HW2`（`PASS`） | 待挂载 `lib/webui-server.js` + 缺实机截图 |
| HW3 思维流程开关与动态分析 | **部分** | `SCREENSHOT-CHECKLIST-AE91.json#HW3`（`PASS`）、`review/status`+`submit` 已消灭 `501` | 待挂载 + 缺实机截图 |
| HW4 超分/补帧/音效（含本地音频导入兜底） | **未完成** | `#hw4MediaEnhanceSection`、`#hw4LocalAudioFallback`（本地兜底） | 仍缺外部超分/补帧引擎与后端音效库（诚实 `501`） |
| HW5 联网搜索/内存 Token/外部记忆库 | **部分** | `SCREENSHOT-CHECKLIST-AE91.json#HW5`（`PASS`）、`external-memory` 已消灭 2 个 `501` | `web-search` 仍诚实 `501`；缺实机截图 |
| HW6 Astra 3D 片场闭环 | **部分** | `SCREENSHOT-CHECKLIST-AE91.json#HW6`（`PASS`）、Astra 三接口已消灭 3 个 `501` | 待挂载 + 缺实机截图 |
| HW7 架构/通道/配置性能 | **部分** | `SCREENSHOT-CHECKLIST-AE91.json#HW7`（`PASS`） | 待挂载 + 缺实机截图 |
| HW8 剪辑技能/录屏入口 | **部分** | `SCREENSHOT-CHECKLIST-AE91.json#HW8`（`PASS`） | 缺实机截图 |
| HW9 动漫规则/海报/仿真指标 | **部分** | `SCREENSHOT-CHECKLIST-AE91.json#HW9`（`PASS`） | `anime/parse-test` 诚实 `501`；缺实机截图 |
| HW10 SSH 远程渲染配置与任务状态机 | **部分** | `SCREENSHOT-CHECKLIST-AE91.json#HW10`（`PASS`） | 待挂载 + 缺实机截图 |
| HW11 收口总览与对齐状态 | **部分** | `SCREENSHOT-CHECKLIST-AE91.json#HW11`（`PASS`）、`#hw11SummaryNote` | 待挂载 + 缺实机截图 |
| HW12 视频动态识别与音频情绪转场 | **部分** | `SCREENSHOT-CHECKLIST-AE91.json#HW12`（`PASS`） | 待挂载 + 缺实机截图 |
| HW13 思维开关门禁 + 12/6 原则 + AE/Blender 排队 | **部分** | `SCREENSHOT-CHECKLIST-AE91.json#HW13`（`PASS`） | 待挂载 + 缺实机截图 |
| HW14 Colab 配置测连 + 用户自备源 + 短视频脚本自选 | **部分** | `SCREENSHOT-CHECKLIST-AE91.json#HW14`（`PASS`）、`short-video/parse-test` 已消灭 `501`（`local-meta-only`） | 待挂载 + 缺实机截图 |
| HW15 音乐解析 + 短视频分享解析 + 功能开关真停用 | **部分** | `SCREENSHOT-CHECKLIST-AE91.json#HW15`（`PASS`）、`music/search` 已消灭 `501`（`local-store`） | 待挂载 + 缺实机截图 |
| HW16–HW21 统一挂载器、ESM `.cjs`、8 个 `501` 消灭与机读清单 | **部分** | `SCREENSHOT-CHECKLIST-AE91.json#HW16_21`（`PASS`）、`GPT-MOUNT-PATCH-AE91-20270102.md` | **待本地补齐实机截图 + GPT 合入 `lib/webui-server.js`** |
| FRP（用户明确延期） | **未完成（不在本轮范围）** | 全量扫描 `FRP=0` | 按硬约束不做 |

## 统计摘要

- **本包消灭 `501`**：**`8` 个**
- **剩余诚实 `501`**：**`5` 个**
- **真完成**：`0` 项（**无实机截图不算真完成**）
- **部分**：`15` 项
- **未完成**：`2` 项（HW4、FRP）
