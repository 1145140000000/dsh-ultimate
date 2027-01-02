# LEDGER-SIGNOFF-AE97-20270102（手写台账三档销项表）

> **销项原则**：虽已完成 **`30/30`** 张新 `chromium-cdp` 真实 PNG、修复了 `480px` 真实像素缺陷，并落地启动验证了 **`lib/webui-server.js`**（含同源 `/index.json` 与 `/screenshots/*.png`），但仍待在用户本地真实仓库与 `303` 工具环境中完成全量联调签收，因此本表严格保持 **「真完成：0」**、绝不假标。

## 逐页目视核查发现的视觉缺陷与修复前后尺寸断言

| 缺陷项 | 修复前（`ae96` 实拍证据） | 修复动作（`ae97`） | 修复后实测断言 |
| --- | --- | --- | --- |
| 移动端底栏 `nav.sidenav` 两行孤儿换行 | `480px` 实拍显示 5 枚图标 + 第 2 行孤儿 `动效预设展厅` 遮挡 KPI 卡片 | `#hw27MobilePixelFix` 改单行横向可滚图标条（`flex:0 0 78px`） | **`navHeight: 60`、`navSingleRow: true`**（目视确认 6 枚等宽整齐单行） |
| 移动端顶栏 `同步` 竖折与主题下拉截断 | `同步` 折成 `同`/`步` 两行，`Dreamy Night` 截断为 `Dreamy Nigh` | `header.topbar button{white-space:nowrap;flex-shrink:0}` + `select{max-width:132px}` | 目视确认 `Dreamy Night` 完整显示、`↻ 同步` 单行清晰 |
| `480px` 底栏 `footer.bottom-drawer` 横向溢出 | `ae96` 初测 `footRight: 485.09375` | 保持 `#hw26BottomDrawerCascadeFix` | **`scrollWidth: 480`、`footRight: 480`、`footOverflow: false`、`docOverflow: false`** |

## 三档销项明细（与 `index.json` 及导出报告 `verdict` / `defectNote` / `pass` 严格一致）

| HW / 主题 | 档位 (`verdict`) | `domId` | `defectNote` | `index.json` 证据指针（`desktop` / `480px`） | 未闭环原因 |
| --- | --- | --- | --- | --- | --- |
| HW1 文件夹映射与音频历史 | **部分** (`partial`) | `hw1FolderMappingSection` | `none` | `screenshots/HW1-desktop.png` / `screenshots/HW1-480px.png` | 待合入本地既有仓联调签收 |
| HW2 配置引导与参数 | **部分** (`partial`) | `hw2ConfigGuideSection` | `none` | `screenshots/HW2-desktop.png` / `screenshots/HW2-480px.png` | 待合入本地既有仓联调签收 |
| HW3 思维流程开关与动态分析 | **部分** (`partial`) | `hw3ThoughtFlowSection` | `none` | `screenshots/HW3-desktop.png` / `screenshots/HW3-480px.png` | 待合入本地既有仓联调签收 |
| HW4 超分/补帧/音效 | **未完成** (`unconfigured`) | `hw4MediaEnhanceSection` | `missing-user-provider-endpoint` | 未纳入真接验收 | 缺用户自备真实外部引擎/音效库 endpoint |
| HW5 联网搜索/内存 Token/外部记忆库 | **部分** (`partial`) | `hw5SearchMemorySection` | `none` | `screenshots/HW5-desktop.png` / `screenshots/HW5-480px.png` | 用户自备搜索 endpoint + 待联调 |
| HW6 Astra 3D 片场闭环 | **部分** (`partial`) | `hw6Astra3dSection` | `none` | `screenshots/HW6-desktop.png` / `screenshots/HW6-480px.png` | 待合入本地既有仓联调签收 |
| HW7 架构/通道/配置性能 | **部分** (`partial`) | `hw7ArchPerfSection` | `none` | `screenshots/HW7-desktop.png` / `screenshots/HW7-480px.png` | 待合入本地既有仓联调签收 |
| HW8 剪辑技能/录屏入口 | **部分** (`partial`) | `hw8EditCaptureSection` | `none` | `screenshots/HW8-desktop.png` / `screenshots/HW8-480px.png` | 待合入本地既有仓联调签收 |
| HW9 动漫规则/海报/仿真指标 | **部分** (`partial`) | `hw9StudioSuiteSection` | `none` | `screenshots/HW9-desktop.png` / `screenshots/HW9-480px.png` | 待合入本地既有仓联调签收 |
| HW10 SSH 远程渲染配置与任务状态机 | **部分** (`partial`) | `hw10RemoteRenderSection` | `none` | `screenshots/HW10-desktop.png` / `screenshots/HW10-480px.png` | 待合入本地既有仓联调签收 |
| HW11 收口总览与对齐状态 | **部分** (`partial`) | `hw11AuditSummarySection` | `none` | `screenshots/HW11-desktop.png` / `screenshots/HW11-480px.png` | 待合入本地既有仓联调签收 |
| HW12 视频动态识别与音频情绪转场 | **部分** (`partial`) | `hw12MotionEmotionSection` | `none` | `screenshots/HW12-desktop.png` / `screenshots/HW12-480px.png` | 待合入本地既有仓联调签收 |
| HW13 思维开关门禁 + 12/6 原则 + AE/Blender 排队 | **部分** (`partial`) | `hw13WorkflowGateSection` | `none` | `screenshots/HW13-desktop.png` / `screenshots/HW13-480px.png` | 待合入（与 HW11 共用 `hw11-studio-state.json`） |
| HW14 Colab 配置测连 + 用户自备源 + 短视频脚本自选 | **部分** (`partial`) | `hw14SourcesColabSection` | `none` | `screenshots/HW14-desktop.png` / `screenshots/HW14-480px.png` | 待合入本地既有仓联调签收 |
| HW15 音乐解析 + 短视频分享解析 + 功能开关真停用 | **部分** (`partial`) | `hw15ParsersFlagsSection` | `none` | `screenshots/HW15-desktop.png` / `screenshots/HW15-480px.png` | 待合入本地既有仓联调签收 |
| HW16–HW27 像素修复 + `lib/webui-server.js` 挂载 + 证据闭环 | **部分** (`partial`) | `hw22ProviderConfigSection` | `none` | `screenshots/HW16_23-desktop.png` / `screenshots/HW16_23-480px.png` | 待合入本地既有仓联调签收 |
| FRP（用户明确延期） | **未完成（不在本轮范围）** | — | `out-of-scope` | 全量扫描 `FRP=0` | 按硬约束不做 |

## 统计摘要

- **统一挂载层纯写死 `501`**：**`0` 个**
- **真完成**：**`0` 项**（无实机联调签收前绝不假标真完成）
- **部分**：**`15` 项**（`30/30` 真实 PNG 已复核，移动端顶/底栏像素缺陷已修复，`lib/webui-server.js` 已实测启动）
- **未完成**：**`2` 项**（HW4、FRP）
