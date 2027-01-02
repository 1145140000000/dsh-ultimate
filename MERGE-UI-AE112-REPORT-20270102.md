# Merge UI Report — `20270102-ae112` (HW42)

## 四项修复摘要

1. **`.nav-item` 统一点击绑定 + 全局 `window.switchView`**：
   - 根因定位：`ui/theme/theme-assets.js` 不存在导致原 `<script type="module">` 无法可靠执行，且此前仅挂载 `window.dshSwitchView`（缺 `window.switchView` 与 `.nav-item` 统一 click 绑定）。
   - 修复：在模块内补挂 `window.switchView = switchView;` 的同时，于 `</body>` 前注入独立非 module 脚本 `<script id="dshHw42NavFix">`，导出全局 `window.switchView` / `window.dshSwitchView`，在 `nav.sidenav` 上委托 `click` 与键盘 `Enter`/`Space` 并为所有 `.nav-item` 兜底逐项绑定（`dataset.hw42Bound` 防重），同步更新 `.active`、`section.view.active` 与 `aria-current="page"`。
2. **`dreamy-night` 深色对比度修复**：
   - 新增 `<style id="dshHw42Style">`，在 `html[data-theme="dreamy-night"]` / `html[data-theme-mode="dark"]` 下覆盖深色 token（`--dsh-bg: #0B0F17`、`--dsh-surface: #121824`、`--dsh-surface-subtle: #1A2232`、`--dsh-border: #2A3548`、`--dsh-text: #F2F6FC`、`--dsh-text-muted: #B6C2D4`、`--dsh-accent: #58A6FF`），浅色主题保持 `#181818` / `#6A6A6A` / `#0071E3`。
   - 实测 WCAG 2.1 对比度：`heroTitle` `17.68:1`、`navInactive` `16.39:1`、`navGroupLabel` `10.65:1`、`brandSub` `10.65:1`。
3. **可见品牌残留清零**：
   - Grep 口径：`/AMASHIRO|DSH\s+ULTIMATE|NACHONEKO|NACHO/gi`；可见文本扫描排除 `<script>`/`<style>`/注释，仅计文本节点与 `alt`/`title`/`aria-label`/`placeholder` 属性。
   - **改前 → 改后**：可见文本 **`12 -> 0`**；全文含非可见 JS/localStorage 标识符 `41 -> 27`（保留 `nachoAsset`、`HERO_PRESET_KEY`、`renderNachonekoSvg` 等非可见标识符以免破坏回归）。
4. **`config-guide` 回归**：
   - `GET /api/studio/config-guide` `200`、缺 CSRF `403`、非法端口 `400`、合法保存 `200` 且回读一致、`POST /api/studio/config-guide/test` `403`/`400`/`200`，零凭据回显（`sensitiveLeaked=false`）。

## 13 页真实 CDP `.click()` 对照表

| # | 页面 | 点击选择器 | 预期 View | 实际唯一可见 View | 状态 |
| ---: | --- | --- | --- | --- | --- |
| 1 | 01 首页 | `.nav-item[data-view="dashboard"]` | `view-dashboard` | `view-dashboard` | PASS |
| 2 | 02 视频项目 | `.nav-item[data-view="projects"]` | `view-projects` | `view-projects` | PASS |
| 3 | 03 任务编排 | `.nav-item[data-view="tasks"]` | `view-tasks` | `view-tasks` | PASS |
| 4 | 04 音频实验室 | `.nav-item[data-view="audio"]` | `view-audio` | `view-audio` | PASS |
| 5 | 05 工作流 | `.nav-item[data-view="workflows"]` | `view-workflows` | `view-workflows` | PASS |
| 6 | 06 生产监控 | `.nav-item[data-view="monitor"]` | `view-monitor` | `view-monitor` | PASS |
| 7 | 07 主题设置 | `.nav-item[data-view="theme"]` | `view-theme` | `view-theme` | PASS |
| 8 | 08 动效预设展厅 | `.nav-item[data-view="presets"]` | `view-presets` | `view-presets` | PASS |
| 9 | 09 配置中心 | `.nav-item[data-view="config-center"]` | `view-config-center` | `view-config-center` | PASS |
| 10 | 10 解析中心 | `.nav-item[data-view="parser-center"]` | `view-parser-center` | `view-parser-center` | PASS |
| 11 | 11 音乐解析(快捷入口) | `#hw39QuickMusic` | `view-monitor` | `view-monitor` | PASS |
| 12 | 12 Kazumi 规则(快捷入口) | `#hw39QuickKazumi` | `view-monitor` | `view-monitor` | PASS |
| 13 | 13 短视频解析(快捷入口) | `#hw39QuickShortVideo` | `view-monitor` | `view-monitor` | PASS |

**无实机同源联调截图不标真完成。**
