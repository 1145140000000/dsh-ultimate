# MERGE-UI-AE18-REPORT-20270101

- **构建标记**: `20270101-ae18`（基于 `20270101-ae17` 现役 UI 文件）
- **基线纠正（最高优先级）**: **`EXCLUDED: ui/dsh-data-shard-0.js`**（本包严禁包含或覆盖用户本地 `hf*` 三 ID 修复版 `ui/dsh-data-shard-0.js`，本轮未修改任何 `heightFog*` ID）
- **包内容**: `22` 个 UI 文件（`23` 个全量 UI 文件剔除 `ui/dsh-data-shard-0.js`）+ 本报告 = **`23` 个文件**

## 1. 本轮发现并直接修复的 6 个真实问题

1. **`ui/dsh-styles-core.css` 孤立 CSS 闭合花括号**
   - 原行 `612-613` 在 `.dsh-chat-bubble-list.is-switching { opacity: 0; }` 后残留孤立 `border-color: var(--dsh-ae-primary-border); }`，已彻底移除；全文件括号平衡校验 `minDepth=0`、`final depth=0`。
2. **`ui/dsh-styles-core.css` 降动效三源漏盖聊天切换态**
   - 原 `[data-reduced-motion="true"]`、`[data-animations="off"]` 与 `@media (prefers-reduced-motion: reduce)` 未覆盖 `.dsh-chat-bubble-list` / `.dsh-chat-bubble-list.is-switching`，已全部补齐 `opacity: 1 !important; transition: none !important; animation: none !important; transform: none !important;`。
3. **`aeReducedMotion` 静态快照未响应动态三源切换**
   - `heroSub`、预设卡片、初版 `applyAeCardStagger`、`selectChatVariantPreview`、`replayWorkflowGraph`、`wfStages` 全部改用实时 `isAeReducedMotion()`（统一判断系统 `prefers-reduced-motion: reduce`、DOM `[data-reduced-motion="true"]` / `[data-animations="off"]`、站内开关 `#optReduced.checked`）。
4. **降动效开启时仍触发同步强排 `offsetWidth`**
   - 为 `aeReplayBtn`、`selectAePreset`（`entry.bar` + `presetStage`）、`replayWorkflowGraph`（`wfLineEl` + `node`）加上 `if (!isAeReducedMotion())` 守卫，开启降动效时跳过强制 `offsetWidth`、立即显示终值。
5. **聊天六变体快速连点防抖与降动效竞态残留 `.is-switching`**
   - 在 `selectChatVariantPreview` 与 `40ms` 防抖点击回调内，当 `isAeReducedMotion()` 开启时立即 `clearTimeout(_chatSwitchTimer)` 并移除 `.is-switching`，避免气泡卡在透明态。
6. **`AE_STAGGER_MAX_ITEMS` 变量提升为 `undefined` 及函数命名不一致**
   - 将 `var AE_STAGGER_MAX_ITEMS = 12;` 提至导出前，确保 `window.AE_STAGGER_MAX_ITEMS === 12`（修复此前被提升为 `undefined` 的问题）。
   - 同时导出 `window.activateAeViewMotion` 与 `window.activateViewAeMotion` 指向同一函数，消除命名不一致。

## 2. 本轮改动文件清单（仅 2 个文件）

| 相对路径 | 字节数 | SHA256 | 变更说明 |
| --- | ---: | --- | --- |
| `ui/production-dashboard.html` | `300,350` | `83f9ef3b8bcb9b883a9b20750ce457c2b7310a86d8503a64eaa27103729f9075` | 构建标记 `20270101-ae18`；`dsh-styles-core.css?v=20270101-ae18`；上述修复 #3–#6 |
| `ui/dsh-styles-core.css` | `49,762` | `e49707ec6be498d0af5642097042916d2459798af3294dbf204ced16a5161059` | 上述修复 #1–#2 |

- **其余 20 个随包 UI 文件**: 与 `ae17` 完全一致，未修改（`dsh-panel-index.js` = `186,508` B `< 204,800` B，含 `v410`；`dsh-data-shard-4.js` 含 `v2539` 三 renderer）。
- **`EXCLUDED: ui/dsh-data-shard-0.js`**: **已从 zip 彻底排除**，严禁覆盖用户本地 `hf*` 三 ID 修复版。

## 3. 自测结果（`/tmp/verify_ae18.mjs`，`exit 0`）

- `[OK]` `node --check` passed on ALL `7` inline blocks + `20` external JS (`0 SyntaxError`)
- `[OK]` `dsh-styles-core.css` braces balanced (`0` orphans) & 3-source reduced-motion covers `.dsh-chat-bubble-list.is-switching`
- `[OK]` First-paint CSS/FOUC, `6`-layer banners, `will-change=1` (AE JS=`0`), anchors verified
- `[OK]` `dsh-panel-index.js=186508 B < 204800 B`, `v410` & `v2539` verified
- `[OK]` `8/8` views replay passed (both `activateAeViewMotion` & `activateViewAeMotion` consistent, `0` errors)
- `[OK]` Long list stagger cap verified: `12/38` animated, remaining `26` instant
- `[OK]` Chat `6` variants verified (`wechat`/`qq`/`discord`/`imessage`/`gemini`/`chatgpt`), rapid-click `40ms` debounce clears `.is-switching` cleanly
- `[OK]` `isAeReducedMotion()` 3-source consistency verified across all scenarios (`0` reflows, `0` rAF, immediate final values)

## 4. 双镜像同步与 SHA256 核验命令（明确排除 `ui/dsh-data-shard-0.js`）

```bash
rm -rf /tmp/ae18_extract && unzip -o dsh-merge-ui-ae18-20270101.zip -d /tmp/ae18_extract
# 确认包内不含 dsh-data-shard-0.js
test ! -e /tmp/ae18_extract/dsh-creative-orchestrator/ui/dsh-data-shard-0.js && echo "OK: shard-0 excluded"
# 同步（严格跳过 dsh-data-shard-0.js，保护本地 hf* 基线）
cp -f /tmp/ae18_extract/dsh-creative-orchestrator/ui/* ~/workspace/dsh-gemini-rewrite/repo/dsh-creative-orchestrator/ui/
cp -f /tmp/ae18_extract/MERGE-UI-AE18-REPORT-20270101.md ~/workspace/dsh-gemini-rewrite/repo/
cd ~/workspace/dsh-gemini-rewrite/repo/dsh-creative-orchestrator && sha256sum ui/production-dashboard.html ui/dsh-styles-core.css
```

## 5. Claude 截图验收清单

1. **首屏健康**: 控制台 `0 SyntaxError`、`0` 个错误横幅、暗色首屏无白屏闪烁、首屏 `0` 个分片请求、`0` 个已挂载 `<details>`。
2. **8 视图切换**: 依次点击 `dashboard` / `projects` / `tasks` / `presets` / `audio` / `workflows` / `monitor` / `theme` — 标题逐字错峰、工作流连线遮罩、监控 KPI 数字滚动正常，无任何元素卡在 `opacity: 0`。
3. **聊天 6 变体**: 在预览条快速连点 `微信` / `QQ` / `Discord` / `iMessage` / `Gemini` / `ChatGPT`，停手后气泡完整可见、无透明残影、文案正常。
4. **降动效三源**: 分别切换 `#optReduced`、DOM `data-reduced-motion="true"`、系统 `prefers-reduced-motion: reduce` — 切换视图、聊天变体与监控 KPI 时立即显示终值，无延迟与闪烁。
5. **基线保护确认**: `ui/dsh-data-shard-0.js` 保持用户本地 `hf*` 三 ID 修复版未改动。
