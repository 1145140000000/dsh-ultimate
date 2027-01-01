# MERGE-UI-AE17-REPORT-20270101

- **构建标记**: `20270101-ae17`（基于 `20270101-ae16` 全套 23 个 UI 文件增量修复）
- **交付范围**: `ui/production-dashboard.html`（入口 HTML，1 个）+ `22` 个同目录外链静态文件（`2` CSS + `20` JS）= **`23` 个 UI 文件** + 本报告
- **外链静态白名单总数**: **`22` 条**（修正 `ae15`/`ae16` 误记的 `21` 条：漏计 1 条）

## 1. 本轮 3 项精准修复

1. **清零 `ui/production-dashboard.html` 3 处字面换行 `SyntaxError`**
   - **根因**: `ae-motion-js` 分段标记（`<!-- DSH-SPLIT:START ae-motion-js --> ... <!-- DSH-SPLIT:END ae-motion-js -->`）被误插入 `type="module"` 块 `#1` 内的 `if (html.includes('</body>'))` 字符串字面量（行 `5007`），把模块劈成两半并产生行 `6687`/`7164` 附近的孤立 JS 块与字面换行错误。
   - **修复**: 将 `ae-motion-js` 完整移出字符串字面量，恢复原句 `if (html.includes('</body>')) html = html.replace('</body>', fitScript + '</body>');`，将 `ae-motion-js` 归位到真实末尾 `</body>` 之前；同步升级 `20270101-ae16` → `20270101-ae17`（含 `DATA_VER` 与 `SHARD_VER`）。入口 HTML 体积：`299,468` B → `299,467` B。
   - **校验**: 使用 `node --check` 实校验全部 `7` 个内联 `<script>` 与 `type="module"` 块，以及全部 `20` 个外链 JS，**`0` 处 `SyntaxError`**。

2. **补齐 `v410` 与 `v2539` 缺失注册**
   - **`v410`（`ui/dsh-panel-shard-7.js` + `ui/dsh-panel-index.js`）**: 从 `shotScaleMotionPanel` 中无损拆分出独立的 `<details class="panel glass" id="musicBeatAlignmentPanel" ...></details>`，在 `dsh-panel-shard-7.js`（共 `422` 项）中独立注册并通过往返解码校验；在 `dsh-panel-index.js` 中补入 `['musicBeatAlignmentPanel', mba_title, 7]`，索引条目数 **`3,373`**，体积 **`186,508` B（`182.1 KB` `< 204,800` B）**。
   - **`v2539`（`ui/dsh-data-shard-4.js` + `ui/dsh-data-index.js`）**: 将已存在的 3 个真实渲染器 IIFE（`retroUiCollagePanel`、`asciiRenderPanel`、`datamoshGlitchPanel`）在 `dsh-data-shard-4.js` 中包裹为独立 `reg("<pid>", function(){ ... });`（零伪造空函数），并在 `dsh-data-index.js` 中将 3 个 key 映射到 shard `4`（`keys=3286`，`version:'20270101-ae17'`，`moduleCount` +3）。

3. **修正外链静态白名单计数为 `22` 条**
   - `2` CSS（`dsh-styles-core.css`、`dsh-styles-panels.css`）+ `2` 核心/面板 JS（`dsh-core.js`、`dsh-panels.js`）+ `1` 面板索引（`dsh-panel-index.js`）+ `8` 面板分片（`dsh-panel-shard-0..7.js`）+ `1` 数据索引（`dsh-data-index.js`）+ `8` 数据分片（`dsh-data-shard-0..7.js`）= **`22` 条**。

## 2. 入口 HTML（不计入 22 条外链静态白名单）

| 相对路径 | 字节数 | SHA256 | Content-Type |
| --- | ---: | --- | --- |
| `ui/production-dashboard.html` | `299,467` | `7b67cc14bd2afd1e0f9082822dd097af174b87c10fff5d72320fd2dbc9a749aa` | `text/html; charset=utf-8` |

## 3. 完整外链静态白名单（22 条）

| # | 相对路径 | 字节数 | SHA256 | Content-Type | 变更 |
| ---: | --- | ---: | --- | --- | --- |
| 1 | `ui/dsh-styles-core.css` | `49,349` | `f07b7b7d10630949e7d99ecb9d7ff4539172d62213dd2b107e8f8544b1849331` | `text/css; charset=utf-8` | 未变 |
| 2 | `ui/dsh-styles-panels.css` | `4,081,640` | `955d5e0cf8cab65914363818ebc3b6d03fc18c03bcd481114e8aefd2a677af8e` | `text/css; charset=utf-8` | 未变 |
| 3 | `ui/dsh-core.js` | `464,631` | `c3287a1a7f9e28139697bca82adbeb4269e0c749c13c630e96896275337e6f2a` | `application/javascript; charset=utf-8` | 未变 |
| 4 | `ui/dsh-panels.js` | `122,886` | `643566fe6307325a5aa956fb748562efc53cc977f8ef25489abb0cfad0cd8a93` | `application/javascript; charset=utf-8` | 未变 |
| 5 | `ui/dsh-panel-index.js` | `186,508` | `c5024b7cdd8f26ce50d8b1a1e6e4fa38acb0b1608040aec5fa4c470d4d2dd6d9` | `application/javascript; charset=utf-8` | **更新（v410）** |
| 6 | `ui/dsh-panel-shard-0.js` | `118,924` | `832ecea2695381d167b31edc7271f577938fd56cd37e7372d8dcf7b33a4db6c2` | `application/javascript; charset=utf-8` | 未变 |
| 7 | `ui/dsh-panel-shard-1.js` | `84,049` | `cdaddfb5bbf18b8ff1d4d71ddce6fa7fbbdc19abd80a0bb4b5ad8f5ee8accd6a` | `application/javascript; charset=utf-8` | 未变 |
| 8 | `ui/dsh-panel-shard-2.js` | `75,473` | `5d1dbf72662c8dfaccc0f8863ed9af4421c1587f5ba22cfccccf945d4badde38` | `application/javascript; charset=utf-8` | 未变 |
| 9 | `ui/dsh-panel-shard-3.js` | `75,792` | `4b487651af86060c69927e694db9df55216e29661f10fee2bf983dd1efa6dfe6` | `application/javascript; charset=utf-8` | 未变 |
| 10 | `ui/dsh-panel-shard-4.js` | `79,761` | `6887fce1d04ea7879bb48fefeaf64da17c0f11cf55c9fe730beb35631a8f78d8` | `application/javascript; charset=utf-8` | 未变 |
| 11 | `ui/dsh-panel-shard-5.js` | `73,001` | `13d57fa7f3e1fbf4f29bed67ee65e3cc6f253475f0c7756e49011c03011349cd` | `application/javascript; charset=utf-8` | 未变 |
| 12 | `ui/dsh-panel-shard-6.js` | `71,996` | `9775d1538166c236ebe9a03a5a05dc0964bc8a31f2f7476f23fbbb1608132c0d` | `application/javascript; charset=utf-8` | 未变 |
| 13 | `ui/dsh-panel-shard-7.js` | `131,202` | `7f010adb4cf9b4377d4a61e8a1fc3907214831245bc5acc7201c688c6372164a` | `application/javascript; charset=utf-8` | **更新（v410）** |
| 14 | `ui/dsh-data-index.js` | `97,498` | `fc9c4e8c0cd1a75aee6b8ebdac1e43feda8d1ebb1288bed2d84c98481fc0a0b0` | `application/javascript; charset=utf-8` | **更新（v2539）** |
| 15 | `ui/dsh-data-shard-0.js` | `875,861` | `547fc58023c07db2e505b5a1907f3ae1aa9047d5fb1034e265323641e3afc69f` | `application/javascript; charset=utf-8` | 未变 |
| 16 | `ui/dsh-data-shard-1.js` | `914,862` | `b84a3b2293d0d7a5662bf3c396134bfcc5340c49c13c630e96896275337e6f2a` | `application/javascript; charset=utf-8` | 未变 |
| 17 | `ui/dsh-data-shard-2.js` | `909,494` | `bbee4fa19c6cfd14007b90f023c893c328da69bd9f563199eaa64ad259d6cc14` | `application/javascript; charset=utf-8` | 未变 |
| 18 | `ui/dsh-data-shard-3.js` | `930,366` | `884a8ab4df9102e9f45e9d1d42f0d275b40d3088971446b93b0d9ffca5ee3f8f` | `application/javascript; charset=utf-8` | 未变 |
| 19 | `ui/dsh-data-shard-4.js` | `931,994` | `0308caa0eaebd70f79821db729380b673350fd560631a2b6eb880911159d113f` | `application/javascript; charset=utf-8` | **更新（v2539）** |
| 20 | `ui/dsh-data-shard-5.js` | `939,714` | `875e1458fb6f16e61b458852d692bf3101c99f3a0946f9f52721446c36d1c25a` | `application/javascript; charset=utf-8` | 未变 |
| 21 | `ui/dsh-data-shard-6.js` | `927,698` | `6034101c95d970663ff3a5c2571bbcda0ad9304c3a014b2da4916bc77f9f7c15` | `application/javascript; charset=utf-8` | 未变 |
| 22 | `ui/dsh-data-shard-7.js` | `916,926` | `9838c7472c72eeb02267d9cf62ef8b38fc6386b231ab435c4c6d5dec506da32f` | `application/javascript; charset=utf-8` | 未变 |

- `ui/` 全目录 23 个文件未压缩总计：`13,359,092` B。

## 4. 自测结果（`/tmp/verify_ae17.mjs`，`exit 0`）

- `[OK]` `node --check` passed on ALL `7` inline `<script>` & `type="module"` blocks (`0 SyntaxError`)
- `[OK]` Exact external static count = `22` (`2` CSS + `20` JS), all `20` JS passed `node --check`
- `[OK]` `dsh-panel-index.js` = `186,508` B `< 204,800` B, entries=`3373`, `musicBeatAlignmentPanel` indexed in shard `7`
- `[OK]` `v410`: `musicBeatAlignmentPanel` standalone & decodes cleanly in `dsh-panel-shard-7.js`
- `[OK]` `v2539`: `retroUiCollagePanel`, `asciiRenderPanel`, `datamoshGlitchPanel` registered & executable in `data-shard-4`
- `[OK]` 6-layer banner coexistence verified (count=`6`), zero forbidden sinks in guards
- `[OK]` Guardrails, `8/8` views replay, `v784`/bugfix/skills anchors all verified

## 5. 双镜像同步与 SHA256 核验命令

```bash
unzip -o dsh-merge-ui-ae17-20270101.zip -d /tmp/ae17_extract
cp -f /tmp/ae17_extract/dsh-creative-orchestrator/ui/* ~/workspace/dsh-gemini-rewrite/repo/dsh-creative-orchestrator/ui/
cp -f /tmp/ae17_extract/MERGE-UI-AE17-REPORT-20270101.md ~/workspace/dsh-gemini-rewrite/repo/
cd ~/workspace/dsh-gemini-rewrite/repo/dsh-creative-orchestrator && sha256sum ui/production-dashboard.html ui/dsh-styles-*.css ui/*.js
```
