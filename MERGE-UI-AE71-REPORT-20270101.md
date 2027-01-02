# DSH Merge UI `20270101-ae71` 交付报告（HW1：三 bug + 清理映射真接口对接）

- **构建标记**：`3.0.0-20270101-ae71`（`20270101-ae70` 残留 `0`，现存 `20270101-ae71` 共 `16` 处）
- **改动文件**：`ui/production-dashboard.html`（只改前端，未改后端 `lib`）
  - 大小：`729,616` B → `758,176` B（`+28,560` B）
  - SHA256：`c74d318870d4a84994d279d7f9101670872975266d106ecf36e8cddfa88d3047`
- **硬基线排除**：已严格排除 `ui/dsh-data-shard-0.js`（保留用户本地 `hf*` 三 ID 修复版为唯一权威基线）
- **合并原则**：直接并入现有「历史项目与文件夹」所在 `.panel`（扁平无嵌套 `.card`、无渐变、90/10 深色中性配色、4px 栅格、Geist / Geist Mono、`:focus-visible`、`aria-live="polite"`）

## 核心变更摘要（HW1）
1. **视频文件夹映射总览（#14）**
   - 对接 `GET /api/studio/folder-mapping`，顶部展示 `rendersRoot`、`dataRoot`、`mediaRoots` 与 `testProjectCount`。
   - 逐项目展示名称（含 `[测试]` 标记）、真实 `folderPath`（带复制按钮）、文件数、人类可读总大小（`statsTruncated=true` 标注「统计截断」）、更新时间。
   - 覆盖 `rendersRootExists=false`（「渲染目录不存在」降级态）、404、离线、`ok=false` 与空目录四态，绝不伪造数据。
2. **手动/全部清理安全与结果明细（#12）**
   - 保留单删 `POST /api/studio/projects/delete` `{name, confirm: name}`（经 `DSHDashboardBridge.post` CSRF 封装），确认框含名称与真实 `folderPath`。
   - 「清理测试项目」(`CLEAR-TEST`) 与「全部清除」(`CLEAR-ALL`) 先展示**删除前清单预览**（基于 `folder-mapping` 统计将删数量、名称列表、总大小与截断标记）；全部清除须勾选二次确认并明示不可恢复。
   - 执行后在 `#hw1ClearResultBox` 展示完整结果明细（`deleted`、`skipped` 含跳过原因、`remaining`），并自动联动刷新 `folder-mapping` 与历史项目列表（`__dshReloadProjectsOverview`）。
3. **音频项目列表与三态分离（#13）**
   - 新增可见扁平音频项目区 `#hw1AudioProjectsSection`，对接 `GET /api/studio/audio`，展示 `title`/`name`、轨道数、片段数、时长、采样率、状态/进度、更新时间，并附手动刷新按钮。
   - 严格区分三态：`storeAvailable=false` 显示后端 `error` 原文；`ok=true` 且空显示「暂无音频项目（store 可用）」；请求失败/离线显示真实失败原因。
   - 已移除旧取数路径 `api.getAudioProjects?.()).catch(() => ({ projects: [] }))` 的吞错行为，统一并入 `window.DSH_HW1_UI.loadAudioProjects()`。

## 验证与环境说明
- `verify_ae71.mjs`：通过（`HW1_DESIGN_SPEC_AND_GUARDRAILS_OK`、`HW1_IDS_OK: 11 unique IDs, 0 collisions, 0 nested cards`、`SYNTAX_OK: 8 inline blocks + 19 external JS`、`FOLDER_MAPPING_ALL_STATES_OK`、`CLEAR_PREVIEW_RESULT_AND_SINGLE_DELETE_OK`、`AUDIO_THREE_STATES_AND_RENDER_OK`、`CONSOLE_ERRORS: 0`、`ALL_AE71_CHECKS_PASSED`）。
- `verify_ae70_reg.mjs` 回归：通过（`m3dIds=49, hw1Ids=11, G5_DEFS=1, ALL_ATTRIBUTIONS_INTACT`）。
- 护栏计数：`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、`var G5_STYLE_REGISTRY =` 为 `1`；HW1 新增脚本零 `innerHTML`/`outerHTML`/`document.write`、零裸 `setInterval`、零 `will-change`。
- **待补项（环境限制如实说明）**：沙箱内未安装 `playwright` 包，且系统 `/usr/bin/chromium --headless=new --screenshot` 在当前容器内 20s 超时退出，未能生成 PNG 无头截图证据；已在 `/tmp/hw1_fixture_*.html` 准备 3 份 `fixture` 页面口径，待用户本地 Playwright/Chromium 真机环境补充截图与真接口联调。

## 沙箱镜像与本地同步命令
- 沙箱单份镜像：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`
- 本地双镜像同步命令：
```bash
cp ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
```
