# Merge UI Report — `20270102-ae113` (HW43)

## 核心修复与路径选择

1. **根治 `/ui/theme/theme-assets.js` 404（选择路径 ②：删除无效 `import` 并内联轻量 shim）**：
   - 理由：全包扫描发现 `/ui/theme/theme-engine.js`、`/ui/theme/theme-motion.js`、`/ui/theme/theme-assets.js` **三个模块均不存在**。采用路径 ② 将 3 条死 `import` 替换为内联零依赖 shim（导出 `createThemeEngine`、`renderStarfieldLayer`、`createIdleSleepController`、`triggerPawFeedback`、`renderNachonekoSvg`、`ASSISTANT_STATES`），不仅彻底消除 HTTP 404，同时确保在 `file://` 离线环境下也不再触发 ES module CORS 导入错误，且无需新增 3 个额外 JS 文件。
   - 验证：CDP 运行时 `importErrorsCount=0`、`typeof window.switchView === "function"`、13 页真实 `.click()` 回归 **`13/13`** 通过。
2. **全包静态与动态引用完整性扫描（`13 -> 0`）**：
   - 扫描口径：覆盖 `ui/production-dashboard.html` 内全部 `src`/`href` 属性、静态/动态 `import` 语句、以及 `nachoAsset('...')` 动态拼接调用。
   - **改前 → 改后**：缺失引用 **`13 -> 0`**（清除了 `3` 处 `/ui/theme/*.js` 死 `import`、`2` 处 `/preset-showcase` 无效路由引用及 `1` 处运行时赋值、`8` 处 `nachoAsset(...)` 缺失静态资产调用替换为内联 SVG 占位或空串）。
3. **`09 配置中心` / `10 解析中心` 真功能闭环**：
   - **`09 配置中心`**：`GET /api/studio/config-guide` `200`、缺 CSRF `403`、非法端口 `400`、保存 `200` 且回读一致、`POST /api/studio/config-guide/test` `403`/`400`/`200`，零凭据回显（`sensitiveLeaked=false`）。
   - **`10 解析中心` 三入口真实 `.click()`**：

| 入口 | 点击按钮 | 落点 `view id` | 目标区段 `id` | 区段文本长度 / 按钮数 | 关键接口状态码 |
| --- | --- | --- | --- | --- | ---: |
| MusicFree 音乐解析 | `#hw39ParserMusicBtn` | `view-monitor` | `hw31MusicParserSection` | `455` 字符 / `4` 按钮 | `GET /api/studio/hw31/music/sources` → **`200`** |
| Kazumi 规则 | `#hw39ParserKazumiBtn` | `view-monitor` | `hw30KazumiRulesSection` | `388` 字符 / `3` 按钮 | `GET /api/studio/kazumi/rules` → **`200`** |
| 短视频解析 | `#hw39ParserShortVideoBtn` | `view-monitor` | `hw31ShortVideoSection` | `409` 字符 / `3` 按钮 | `GET /api/studio/hw31/shortvideo/scripts` → **`200`** |

4. **对比度、品牌清零与 26 图不回归**：
   - `dreamy-night` 对比度：`heroTitle` `17.68:1`、`navInactive` `16.39:1`、`navGroupLabel` `10.65:1`、`brandSub` `10.65:1`。
   - 可见品牌残留：`0`（非可见 JS 标识符 `27 -> 18`）。
   - `hw24-screenshot-harness.cjs`（`1440×900` + `480×900`）：`26/26` 有效 PNG（魔数 + `IHDR`），`consoleErrors=0`，`navigationOrigin: "file-fallback-sandbox-http-blocked"`。

**无实机同源联调截图不标真完成。**
