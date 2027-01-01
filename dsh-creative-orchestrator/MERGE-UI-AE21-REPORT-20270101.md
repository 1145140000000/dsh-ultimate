# MERGE-UI-AE21-REPORT-20270101

- **构建标记**: `20270101-ae21`（基于 `20270101-ae20` 现役 UI 文件）
- **硬基线排除**: **`EXCLUDED: ui/dsh-data-shard-0.js`**（严格保留用户本地 `hf*` 三 ID 修复版，已通过 `zipfile` 回读确认包内不含该文件）
- **包内容**: `22` 个 UI 文件（剔除 `ui/dsh-data-shard-0.js`）+ 本报告 = **`23` 个文件**

## 1. 方向选型与理由

本轮选中 **方向 ①：首屏关键资源再优化（聚焦 `ui/dsh-data-index.js`）**。

- 扫描发现 `ui/dsh-data-index.js`（`97,498` B raw / `26,229` B gzip）是一个扁平 JSON 对象，`3,286 / 3,286`（100%）的 key 以 `Panel` 结尾，其中 **`2,620`** 个以 `PlanPanel` 结尾、其余 **`666`** 个以 `Panel` 结尾，且每个条目都在重复付出引号、`Panel` 与 `:shardIdx,` 的冗余字节。
- 该文件是 100% 纯静态数据映射，零 DOM/逻辑耦合，零锚点风险；而 `dsh-core.js` 虽有缩进空白，但在无 AST minifier 下手改易碰触受保护锚点，收益风险比远不如 `dsh-data-index.js` 双后缀分组紧凑编码。

## 2. 本轮实测前后对比（`ui/dsh-data-index.js`）

| 指标 | `ae20`（扁平 JSON 对象） | `ae21`（双后缀分片分组紧凑编码） | 变化 |
| --- | ---: | ---: | --- |
| Raw 未压缩字节 | `97,498` B | **`57,714` B** | **`-40.8%`（省 `39,784` B）** |
| Gzip-9 传输字节 | `26,229` B | **`23,670` B** | **`-9.8%`（省 `2,559` B）** |
| Node V8 `vm.runInNewContext` 平均耗时（30 次） | `1.28 ms` | `2.04 ms` | `+0.76 ms` |
| 无损校验（全量 key → shardIdx） | `3,286 / 3,286` | **`3,286 / 3,286`** | **100% 精确一致** |

- 编码方案：按分片 `0..7` 分为 8 组（`|` 分隔），每组分为 `[PlanPanel 前缀];[其他 Panel 前缀]`（`,` 分隔），无分隔符冲突，解码零每键分支。

## 3. 本轮改动文件清单（仅 2 个文件）

| 相对路径 | 字节数 | SHA256 | 变更说明 |
| --- | ---: | --- | --- |
| `ui/production-dashboard.html` | `303,181` | `f9dcee93c73e8ce8087677200e0d2edf7b41f7206dd85a82cf775441a30c64c4` | 构建标记 `20270101-ae21`、`dsh-data-index.js?v=20270101-ae21` |
| `ui/dsh-data-index.js` | `57,714` | `6d41da5972fc648ae7c99f88dbe8c22cb9e51774b45569c5aae2c915ebcd1cdc` | 双后缀分片分组紧凑编码（`-40.8%` raw / `-9.8%` gzip，`3,286/3,286` 无损），`version:'20270101-ae21'` |

- **其余 20 个随包 UI 文件**: 与 `ae20` 完全一致，未改动。
- **`EXCLUDED: ui/dsh-data-shard-0.js`**: 已严格排除。

## 4. 自测结果（`/tmp/verify_ae21.mjs`，`exit 0`）

- `[OK]` `node --check` passed on ALL `7` inline blocks + `20` external JS (`0 SyntaxError`)
- `[OK]` `dsh-data-index.js=57714 B raw / 23670 B gzip (-40.8% raw vs 97498 B)`, `3286/3286` keys & `v2539` verified
- `[OK]` `dsh-panel-index.js=186705 B < 204800 B` (`3373` entries), `v410` verified
- `[OK]` `content-visibility:auto`, `DocumentFragment`, `120ms` debounce, FOUC, `6`-layer banners, `will-change=1` (AE JS=`0`), anchors verified
- `[OK]` Regressions passed: `8/8` views, chat `6` variants, stagger `12/38`, `isAeReducedMotion()` 3-source

## 5. 双镜像同步与核验命令（明确排除 `ui/dsh-data-shard-0.js`）

```bash
rm -rf /tmp/ae21_extract && unzip -o dsh-merge-ui-ae21-20270101.zip -d /tmp/ae21_extract
test ! -e /tmp/ae21_extract/dsh-creative-orchestrator/ui/dsh-data-shard-0.js && echo "OK: shard-0 excluded"
cp -f /tmp/ae21_extract/dsh-creative-orchestrator/ui/* ~/workspace/dsh-gemini-rewrite/repo/dsh-creative-orchestrator/ui/
cp -f /tmp/ae21_extract/MERGE-UI-AE21-REPORT-20270101.md ~/workspace/dsh-gemini-rewrite/repo/
cd ~/workspace/dsh-gemini-rewrite/repo/dsh-creative-orchestrator && sha256sum ui/production-dashboard.html ui/dsh-data-index.js
```

## 6. 实机验收点

1. 首屏：控制台 `0 SyntaxError`、`0` 错误横幅、暗色无闪烁、`dsh-data-index.js` 返回 `200`（`57,714` B raw）。
2. 数据分片懒加载：展开 `v2539`（`retroUiCollagePanel` / `asciiRenderPanel` / `datamoshGlitchPanel`）仍正确触发 `dsh-data-shard-4.js`。
3. 回归：`8/8` 视图、聊天 `6` 变体、降动效三源、长列表滚动 `content-visibility: auto` 与搜索 `120ms` 防抖正常。
4. 基线保护确认：本地 `ui/dsh-data-shard-0.js`（`hf*` 三 ID 修复版）未改动。
