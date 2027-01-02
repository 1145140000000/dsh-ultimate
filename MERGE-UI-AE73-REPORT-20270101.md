# DSH Merge UI `20270101-ae73` 交付报告（HW3：思维流程开关 + 视频动态识别 + 音频情绪转场）

- **构建标记**：`3.0.0-20270101-ae73`（`20270101-ae72` 残留 `0`，现存 `20270101-ae73` 共 `20` 处）
- **改动文件**：`ui/production-dashboard.html`（只改前端，未改后端 `lib`）
  - 大小：`784,924` B → `805,997` B（`+21,073` B）
  - SHA256：`e1045e434861aa3746dc92e8f912b016651fbd1e2f1b95fdc6649e12ef07e18b`
- **硬基线排除**：已严格排除 `ui/dsh-data-shard-0.js`（保留用户本地 `hf*` 三 ID 修复版为唯一权威基线）
- **合并入口**：直接并入既有 `#taxonomyFlowPanel` 下的单一扁平 `#hw3ThinkingAnalysisSection`（零嵌套 `.card`、零渐变、90/10 深色中性配色、4px 栅格、Geist / Geist Mono、`:focus-visible`、`aria-live="polite"`、窄屏 `≤480px`、`prefers-reduced-motion: reduce`）。

## 逐项对照台账销项表

| 台账项 | 前端状态 | 后端状态 / 缺口 | 销项说明 |
|---|---|---|---|
| 思维流程开关组（P0）：先思考再制作 / 十二原则 / 剪辑六原则 | 已落地 | `GET /api/studio/thinking-flow` 已存在；`POST` 写入待确认 | 复用 `GET`，写入走 `DSHDashboardBridge.post`；失败/501/离线**立即回滚**勾选态并展示真实原因 |
| 视频动态识别（AutoStudy 细化 / 不只截图帧） | 已落地 | `GET /api/studio/autostudy/motion-analysis` 待后端接通 | 展示联系帧/连续帧口径与全部 9 项细化字段（动效类型/参数/模糊度/快变效/3D 运镜/转场逻辑/黑白闪帧/降花费标记/音频联动）；404/离线诚实降级 |
| 音频情绪曲线与转场建议（超 BPM / 鼓点） | 已落地 | `GET /api/studio/audio/emotion-curve` 待后端接通 | 展示情绪分段、节奏突变点、建议转场；无真实数据时显示中性占位与「不绘制假曲线」说明 |
| 子代理复审状态与反馈（优先于硬规则：写一段先审再渲染） | 已落地 | `GET /api/studio/review/status` 待后端接通 | 展示复审状态、阶段/门禁（写一段先审再渲染）与反馈明细列表；三态降级不假数据 |
| Playwright / 无头截图证据 | 环境限制待本地补齐 | — | 沙箱无 `playwright` 包且 `/usr/bin/chromium --headless=new` 在当前容器内超时退出，待本地真机环境补拍 |

## 发现的后端接口缺口清单（未改后端，绝不造假数据）
1. `POST /api/studio/thinking-flow`：前端已有 `GET /api/studio/thinking-flow`，但写回开关状态（`enabled` / `injectPrinciples12` / `injectRuleOfSix`）的 `POST` 接口与字段持久化待后端确认接通。
2. `GET /api/studio/autostudy/motion-analysis`：当前 dashboard 内 grep `autostudy` 为 `0` 命中，需后端提供连续帧动态识别 9 项细化字段。
3. `GET /api/studio/audio/emotion-curve`：当前仅有占位文案 `#musicEmotionBox`，无真实曲线/突变点/建议转场端点。
4. `GET /api/studio/review/status`：当前 dashboard 内 grep `subagent` / `复审` 为 `0` 命中，需后端提供子代理复审状态与反馈数组。

## 验证与护栏结果
- `verify_ae73.mjs`：通过（`HW3_DESIGN_SPEC_AND_GUARDRAILS_OK`、`HW3_IDS_OK: 22 unique IDs, 0 collisions, 0 nested cards`、`SYNTAX_OK: 10 inline blocks + 19 external JS`、`HW3_THINKING_SWITCHES_ROLLBACK_OK`、`HW3_MOTION_9_FIELDS_AND_404_OK`、`HW3_AUDIO_EMOTION_AND_NO_FAKE_CURVE_OK`、`HW3_SUBAGENT_REVIEW_OK`、`CONSOLE_ERRORS: 0`、`ALL_AE73_CHECKS_PASSED`）。
- `verify_ae72_for_ae73.mjs` 回归：通过（`ALL_AE72_CHECKS_PASSED`、`CONSOLE_ERRORS: 0`）。
- 护栏计数：`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、`var G5_STYLE_REGISTRY =` 为 `1`、`FRP=0`。

## 沙箱镜像与本地同步命令
- 沙箱单份镜像：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`
- 本地双镜像同步：
```bash
cp ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
```
