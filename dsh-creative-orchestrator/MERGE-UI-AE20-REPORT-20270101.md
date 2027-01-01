# MERGE-UI-AE20-REPORT-20270101

- **构建标记**: `20270101-ae20`（基于 `20270101-ae19` 现役 UI 文件）
- **硬基线排除**: **`EXCLUDED: ui/dsh-data-shard-0.js`**（严格保留用户本地 `hf*` 三 ID 修复版，已通过 `zipfile` 回读确认包内不含该文件）
- **包内容**: `22` 个 UI 文件（剔除 `ui/dsh-data-shard-0.js`）+ 本报告 = **`23` 个文件**

## 1. 方向选型与理由

本轮选中 **方向 ②：长列表 / 面板目录滚动与搜索性能**。

- 扫描 `ae19` 现役代码发现：`content-visibility` 为 **`0`**、`contain-intrinsic-size` 为 **`0`**、`createDocumentFragment` 为 **`0`**，且 `#dshPanelSearchInput` 的 `input` 事件未做防抖（每次按键直接同步全量扫描 `3,373` 条索引并逐个挂载 DOM）。
- 相比之下，方向 ① 关键首屏 gzip 已压至 `327,423` B（6 个文件合计）且 `dsh-panel-index.js` 刚在 `ae19` 完成 `17.95x` 单遍正则提速；方向 ③/④ 在 `ae18`/`ae19` 已完成三源降动效、命名一致、rAF 取消与 12+ 连点竞态修复。因此方向 ② 是当前实测收益最大、风险最低的落点。

## 2. 本轮 3 项真落地优化与前后实测数据

| 优化项 | `ae19`（改动前） | `ae20`（改动后） | 实测变化 |
| --- | ---: | ---: | --- |
| `DocumentFragment` 批量挂载（每页 12 项） | `12` 次 live `listEl.appendChild` | **`1` 次** live `listEl.appendChild` | **`-91.7%`** live DOM 变更次数 |
| `#dshPanelSearchInput` 搜索防抖（10 字符连打 `musicBeatA`） | `10` 次全量过滤（`33,730` 次行比较） | **`1` 次**全量过滤（`3,373` 次行比较） | **`-90.0%`** 冗余扫描（清空/`Enter` 立即刷新） |
| 屏外渲染跳过（`content-visibility: auto`） | `0` 个选择器覆盖 | **`7` 个选择器**（`#dshPanelMountedList > details` `56px` + 6 个业务长列表 `72px`） | 屏外元素自动跳过 layout/paint |

## 3. 本轮改动文件清单（仅 2 个文件）

| 相对路径 | 字节数 | SHA256 | 变更说明 |
| --- | ---: | --- | --- |
| `ui/production-dashboard.html` | `303,181` | `268581e9179006b75c8e454cd5a06d4b29d3fec839a36dc67f80e71bd7c8b17a` | 构建标记 `20270101-ae20`、`dsh-styles-core.css?v=20270101-ae20`、`DocumentFragment` 批量挂载、`120ms` 搜索防抖 + `Enter`/清空瞬刷 |
| `ui/dsh-styles-core.css` | `50,119` | `dfdae0e6fdb6ca2173ec42ece33f365ba9bc4e5fa0bc077fd7effc3a32cad7f8` | 为 `#dshPanelMountedList > details` 及 6 个业务长列表新增 `content-visibility: auto; contain-intrinsic-size: auto ...` |

- **其余 20 个随包 UI 文件**: 与 `ae19` 完全一致，未改动。
- **`EXCLUDED: ui/dsh-data-shard-0.js`**: 已严格排除。

## 4. 自测结果（`/tmp/verify_ae20.mjs`，`exit 0`）

- `[OK]` `node --check` passed on ALL `7` inline blocks + `20` external JS (`0 SyntaxError`)
- `[OK]` `content-visibility:auto` (`7` selectors), balanced CSS, FOUC, `6`-layer banners, `will-change=1` (AE JS=`0`), anchors verified
- `[OK]` `dsh-panel-index.js=186705 B < 204800 B` (`3373` entries), `v410` & `v2539` verified
- `[OK]` `DocumentFragment` batch mount verified: `12` nodes -> `1` live DOM append (`-91.7%` live mutations)
- `[OK]` Search debounce (`120ms`) verified: `10` rapid keystrokes -> `1` filter pass (`-90.0%` work), instant flush on clear/Enter
- `[OK]` Regressions passed: `8/8` views, chat `6` variants, stagger `12/38`, `isAeReducedMotion()` 3-source

## 5. 双镜像同步与核验命令（明确排除 `ui/dsh-data-shard-0.js`）

```bash
rm -rf /tmp/ae20_extract && unzip -o dsh-merge-ui-ae20-20270101.zip -d /tmp/ae20_extract
test ! -e /tmp/ae20_extract/dsh-creative-orchestrator/ui/dsh-data-shard-0.js && echo "OK: shard-0 excluded"
cp -f /tmp/ae20_extract/dsh-creative-orchestrator/ui/* ~/workspace/dsh-gemini-rewrite/repo/dsh-creative-orchestrator/ui/
cp -f /tmp/ae20_extract/MERGE-UI-AE20-REPORT-20270101.md ~/workspace/dsh-gemini-rewrite/repo/
cd ~/workspace/dsh-gemini-rewrite/repo/dsh-creative-orchestrator && sha256sum ui/production-dashboard.html ui/dsh-styles-core.css
```

## 6. 实机验收点

1. 首屏：控制台 `0 SyntaxError`、`0` 错误横幅、暗色无闪烁、`0` 分片请求、`0` 挂载 `<details>`。
2. 面板目录搜索与分页：在 `#dshPanelSearchInput` 快速输入关键词（停止 `120ms` 后出结果，按 `Enter` 或清空立即刷新），点击「加载更多」观察列表滚动顺滑无跳动。
3. 8 视图与聊天 6 变体：切页无残留 `opacity: 0`，降动效三源立即落定终值。
4. 基线保护确认：本地 `ui/dsh-data-shard-0.js`（`hf*` 三 ID 修复版）未改动。
