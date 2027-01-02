# MERGE-UI-AE24-REPORT-20270101

- **构建标记**: `20270101-ae24`（基于 `20270101-ae23` 现役 UI 文件）
- **硬基线排除**: **`EXCLUDED: ui/dsh-data-shard-0.js`**（严格保留用户本地 `hf*` 三 ID 修复版，已通过 `zipfile` 回读确认包内不含该文件）
- **包内容**: `22` 个 UI 文件（剔除 `ui/dsh-data-shard-0.js`）+ 本报告 = **`23` 个文件**

## 1. `ae23` 首屏关键资源全量量化表（23 文件）

| 资源文件 | Raw 字节 | Gzip-9 字节 | Node V8 编译均值 | 加载属性 / 时机 |
| --- | ---: | ---: | ---: | --- |
| `ui/production-dashboard.html` | `305,681` | `79,244` | `-` | 关键入口文档 |
| `ui/dsh-styles-core.css` | `54,802` | `11,486` | `-` | 关键 CSS（唯一渲染阻塞，**`ae24` 标 `fetchpriority="high"`**） |
| `ui/dsh-core.js` | `465,739` | `90,396` | `1.01 ms` | `defer`（**`ae24` `<head>` `preload` + `fetchpriority="high"`**） |
| `ui/dsh-panels.js` | `122,886` | `36,038` | `0.30 ms` | `defer`（**`ae24` `<head>` `preload`**） |
| `ui/dsh-panel-index.js` | `186,705` | `86,035` | `0.36 ms` | `defer`（**`ae24` `<head>` `preload`**） |
| `ui/dsh-data-index.js` | `57,714` | `23,670` | `1.42 ms` | `defer`（**`ae24` `<head>` `preload`**） |
| **关键首屏小计（6 文件）** | **`1,193,527`** | **`326,869`** | **`3.09 ms`** | **1 渲染阻塞 CSS + 0 解析阻塞 JS** |
| `ui/dsh-styles-panels.css` | `4,081,640` | `220,668` | `-` | 非阻塞异步（`media="print"`，**`ae24` 标 `fetchpriority="low"`**） |
| `ui/dsh-panel-shard-0..7.js`（8 个） | `670,198` | `151,614` | `0.10–0.17 ms`/片 | 按需懒加载（首屏 `0` 请求） |
| `ui/dsh-data-shard-0..7.js`（8 个） | `7,346,915` | `240,108` | `1.28–1.37 ms`/片 | 按需懒加载（首屏 `0` 请求，`shard-0` 本包排除） |
| **非阻塞/懒加载小计（17 文件）** | **`12,138,753`** | **`612,390`** | 按需 | 不阻塞首屏 |

## 2. 选型理由与前后对比

- **诊断发现**: `ae23` 中 4 个关键 `defer` JS 位于 HTML 尾部（`33 KB – 183 KB` 字节偏移处），无 `<head>` `preload` 提示；而体积高达 `4,081,640` B（`220,668` B gzip）的异步 `dsh-styles-panels.css` 却位于 `<head>` 第 14 行且无 `fetchpriority="low"`，会与关键 CSS/JS 抢占首屏带宽。
- **方案选型**: 在 **100% 保留既有 22 条外链白名单兼容性、零 FOUC、零 404 白屏、6 层横幅不回退**的前提下，于 `<head>` 添加 `fetchpriority` 优先级调度与 4 个关键脚本 `preload` 提示。

| 关键指标 | `ae23`（改动前） | `ae24`（改动后） | 变化 |
| --- | ---: | ---: | --- |
| `dsh-core.js` HTML 发现字节偏移 | `180,186` B | **`2,357` B** | **`-98.7%`**（提前 `177,829` B） |
| `dsh-panels.js` HTML 发现字节偏移 | `183,166` B | **`2,448` B** | **`-98.7%`**（提前 `180,718` B） |
| `dsh-data-index.js` HTML 发现字节偏移 | `173,694` B | **`2,597` B** | **`-98.5%`**（提前 `171,097` B） |
| `dsh-panel-index.js` HTML 发现字节偏移 | `33,861` B | **`2,520` B** | **`-92.6%`**（提前 `31,341` B） |
| 关键渲染阻塞请求数 | `1`（`dsh-styles-core.css`） | **`1`（`fetchpriority="high"`）** | 保持最小 |
| 异步 `dsh-styles-panels.css` 优先级 | 默认（与关键资源争抢） | **`fetchpriority="low"`** | 消除 `220.7 KB` gzip 抢跑 |
| HTML 体积（Raw） | `305,681` B | `306,038` B | `+357` B（仅 4 条 `<link rel="preload">` + 属性） |

## 3. 本轮改动文件清单（仅 1 个文件）

| 相对路径 | 字节数 | SHA256 | 变更说明 |
| --- | ---: | --- | --- |
| `ui/production-dashboard.html` | `306,038` | `1059de2e53ebe1876063f3b4e9a168017c2bff9257d8572aa746651a59ffee5e` | 构建标记 `20270101-ae24`、`fetchpriority="high/low"` 与 `<head>` 4 条 `preload` 提示 |

- **其余 21 个随包 UI 文件**: 与 `ae23` 完全一致，未改动。
- **`EXCLUDED: ui/dsh-data-shard-0.js`**: 已严格排除。

## 4. 自测结果（`/tmp/verify_ae24.mjs`，`exit 0`）

- `[OK]` `ae24` `fetchpriority` & `4` `<head>` script preloads verified (all discovered `< 3 KB`)
- `[OK]` `node --check` passed on ALL `7` inline blocks + `20` external JS (`0 SyntaxError`)
- `[OK]` All regressions passed: CSS/FOUC, `6`-layer banners, `capability`, chat `6/6`, `content-visibility`, `DocumentFragment`, `120ms` debounce, `v410`/`v2539`, anchors, `will-change=1`
- `[OK]` `8`-view directional switch, `animationend` cleanup, stagger `12/38`, `isAeReducedMotion()` 3-source (`0` reflow) verified

## 5. 双镜像同步与核验命令（明确排除 `ui/dsh-data-shard-0.js`）

```bash
rm -rf /tmp/ae24_extract && unzip -o dsh-merge-ui-ae24-20270101.zip -d /tmp/ae24_extract
test ! -e /tmp/ae24_extract/dsh-creative-orchestrator/ui/dsh-data-shard-0.js && echo "OK: shard-0 excluded"
cp -f /tmp/ae24_extract/dsh-creative-orchestrator/ui/* ~/workspace/dsh-gemini-rewrite/repo/dsh-creative-orchestrator/ui/
cp -f /tmp/ae24_extract/MERGE-UI-AE24-REPORT-20270101.md ~/workspace/dsh-gemini-rewrite/repo/
cd ~/workspace/dsh-gemini-rewrite/repo/dsh-creative-orchestrator && sha256sum ui/production-dashboard.html
```

## 6. 实机验收点

1. **Network 瀑布图**: 确认 `dsh-styles-core.css` 与 `dsh-core.js` 为 `High` 优先级、`dsh-styles-panels.css` 为 `Low` 优先级，首屏 `0` 分片请求。
2. **首屏与回归**: 控制台 `0 SyntaxError`、`0` 错误横幅、暗色无闪烁、`8` 视图方向切换、聊天 `6/6`、`capability` 未确认禁用、长列表与搜索防抖正常。
3. **基线保护**: 本地 `ui/dsh-data-shard-0.js`（`hf*` 三 ID 修复版）未改动。
