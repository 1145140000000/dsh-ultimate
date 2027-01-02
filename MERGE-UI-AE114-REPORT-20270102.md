# Merge UI Report — `20270102-ae114` (HW44)

## 核心变更

1. **双入口 `webui-server.js` 统一（已打进 zip）**：
   - 新增真实 `dsh-creative-orchestrator/lib/webui-server.js`（`336` B，薄转发 `export * from '../../lib/webui-server.js';`），消除双目录代码分叉与版本漂移。
   - `verify_ae114.mjs` 模拟 **`dsh-creative-orchestrator/` 下无 `backend/` 子目录**（`nestedBackendExists: false`），分别启动两入口实测 `GET /api/health`：

| 入口路径 | HTTP | `build` | `mountOrder[0]` | `mountOrder` 长度 | 一致性 |
| --- | ---: | --- | --- | ---: | --- |
| `lib/webui-server.js` | `200` | `3.0.0-20270102-ae114` | `hw41` | `22` | MATCH |
| `dsh-creative-orchestrator/lib/webui-server.js` | `200` | `3.0.0-20270102-ae114` | `hw41` | `22` | MATCH |

2. **解析中心三入口落点分明（聚焦模式横幅）**：
   - 在 `#view-monitor` 内新增轻量聚焦横幅 `#hw44ParserFocusBar`（含醒目可见标题 `#hw44ParserFocusTitle`、副标题 `#hw44ParserFocusSub`、`← 返回解析中心` 按钮 `#hw44BackToParserBtn`、`查看全部监控面板` 按钮 `#hw44ShowAllMonitorBtn`），激活时隐藏同级干扰 `.panel` 并高亮目标区段，保留全部原有 `id` 无重复（`uniqueIdsChecked=668`，`dupIds=0`）。
   - 三入口真实 `.click()` 实测结果：

| 入口 | 点击按钮 | 落点 `view id` | 目标区段 `id` | 当前顶部醒目可见标题文本 | 状态 |
| --- | --- | --- | --- | --- | --- |
| MusicFree 音乐解析 | `#hw39ParserMusicBtn` | `view-monitor` | `hw31MusicParserSection` | **音乐解析（MusicFree）** | PASS |
| Kazumi 规则 | `#hw39ParserKazumiBtn` | `view-monitor` | `hw30KazumiRulesSection` | **Kazumi 动漫规则管理** | PASS |
| 短视频解析 | `#hw39ParserShortVideoBtn` | `view-monitor` | `hw31ShortVideoSection` | **短视频解析与自选脚本** | PASS |

   - 点击 `#hw44BackToParserBtn` 实测正确返回 `view-parser-center`（`backToParserOk: true`）。

3. **全量不回归与 26 图校验**：
   - `navPassed: 13/13`、`typeof window.switchView === "function"`、`missingRefsCount=0`、`importErrorsCount=0`、`visibleBrandCount=0`。
   - `dreamy-night` 对比度：`heroTitle` `17.68:1`、`navInactive` `16.39:1`、`navGroupLabel` `10.65:1`、`brandSub` `10.65:1`。
   - `config-guide`：`get200=true`、`missingCsrf403=true`、`badPort400=true`、`save200=true`、`readBackMatch=true`、`sensitiveLeaked=false`、`testOk200=true`。
   - 截图回归（`1440×900` + `480×900`）：`26/26` 有效 PNG（魔数 + `IHDR`），`consoleErrors=0`，`navigationOrigin: "file-fallback-sandbox-http-blocked"`。
   - 双场景挂载自检：`noPkg: 11/11`、`esm: 11/11`。

**无实机同源联调截图不标真完成。**
