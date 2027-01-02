# MERGE-UI-AE23-REPORT-20270101

- **构建标记**: `20270101-ae23`（基于 `20270101-ae22` 现役 UI 文件）
- **硬基线排除**: **`EXCLUDED: ui/dsh-data-shard-0.js`**（严格保留用户本地 `hf*` 三 ID 修复版，已通过 `zipfile` 回读确认包内不含该文件）
- **包内容**: `22` 个 UI 文件（剔除 `ui/dsh-data-shard-0.js`）+ 本报告 = **`23` 个文件**

## 1. 方向选型与理由

本轮选中 **方向 ①：切页动效一致性 + 方向感知（8 视图 `forward` / `backward`）**。

- 前 3 轮已先后落地长列表与搜索性能（`ae20`）、`dsh-data-index.js` 双后缀紧凑压缩（`ae21`）、聊天 6 变体差异化与 `capability` 接线（`ae22`）；**8 个 `#view-*` 切页方向感知与 `animationend` 自动清理**是 4 个方向中唯一尚未专项打磨的一块。
- 仅使用 GPU 合成属性 `transform` + `opacity`（零常驻 `will-change`），统一复用 `--dsh-ease-enter`（`260ms`），风险极低且切页体感差异立竿见影。

## 2. 本轮前后量化对比

| 指标 | `ae22`（改动前） | `ae23`（改动后） |
| --- | --- | --- |
| 8 视图方向感知覆盖（`forward`/`backward`） | `0 / 8` | **`8 / 8`**（`AE_VIEW_ORDER` 索引比对，写入 `data-ae-view-dir`） |
| `animationend` 与跨页残留类清理 | 无视图容器清理 | **`animationend` 一次即删** + 连切立即清理旧视图双类（`0` 残留） |
| 缓动与合成属性 | 仅标题逐字重播 | 统一 `260ms var(--dsh-ease-enter) both`（仅 `transform` + `opacity`） |
| `isAeReducedMotion()` 三源表现 | 标题跳过强排 | 容器同步写 `data-ae-view-dir="none"`、**`0` 位移类、`0` `offsetWidth` 强排** |
| `will-change` 计数 | `1`（既有 `.view` 规则，AE JS=`0`） | **`1`（无新增，AE JS=`0`）** |

## 3. 本轮改动文件清单（仅 2 个文件）

| 相对路径 | 字节数 | SHA256 | 变更说明 |
| --- | ---: | --- | --- |
| `ui/production-dashboard.html` | `305,681` | `888518e9ea3bcbd244302130cd2e84dca56fc927f4a5999af97d51babd73e40f` | 构建标记 `20270101-ae23`、`dsh-styles-core.css?v=20270101-ae23`、`AE_VIEW_ORDER` 方向计算、`clearAeViewDirClasses`、`animationend` 清理与三源 `0` reflow |
| `ui/dsh-styles-core.css` | `54,802` | `6ce43f21c4b23e1a06d98f0e479418de97d95638abdb90c294a19b0244a0b669` | 新增 `dshAeViewEnterForward` / `dshAeViewEnterBackward` 关键帧与三源降动效覆盖 |

- **其余 20 个随包 UI 文件**: 与 `ae22` 完全一致，未改动。
- **`EXCLUDED: ui/dsh-data-shard-0.js`**: 已严格排除。

## 4. 自测结果（`/tmp/verify_ae23.mjs`，`exit 0`）

- `[OK]` `node --check` passed on ALL `7` inline blocks + `20` external JS (`0 SyntaxError`)
- `[OK]` Directional CSS (GPU `transform+opacity`, 3-source reduced-motion), chat `6/6`, `content-visibility`, `will-change=1` (AE JS=`0`) verified
- `[OK]` `dsh-data-index` (`3286`), `dsh-panel-index` (`3373`, `<204800` B), `v410`, `v2539`, `capability`, `6`-layer banners, anchors verified
- `[OK]` `8/8` directional switch (`forward`/`backward`), `animationend` cleanup, `0` stale classes, 3-source reduced-motion (`0` reflow), stagger `12/38`, chat `6/6` verified

## 5. 双镜像同步与核验命令（明确排除 `ui/dsh-data-shard-0.js`）

```bash
rm -rf /tmp/ae23_extract && unzip -o dsh-merge-ui-ae23-20270101.zip -d /tmp/ae23_extract
test ! -e /tmp/ae23_extract/dsh-creative-orchestrator/ui/dsh-data-shard-0.js && echo "OK: shard-0 excluded"
cp -f /tmp/ae23_extract/dsh-creative-orchestrator/ui/* ~/workspace/dsh-gemini-rewrite/repo/dsh-creative-orchestrator/ui/
cp -f /tmp/ae23_extract/MERGE-UI-AE23-REPORT-20270101.md ~/workspace/dsh-gemini-rewrite/repo/
cd ~/workspace/dsh-gemini-rewrite/repo/dsh-creative-orchestrator && sha256sum ui/production-dashboard.html ui/dsh-styles-core.css
```

## 6. 实机验收点

1. **正向/反向切页**: 从 `dashboard` 向右切 `workflows` / `theme` 呈现轻微右→左滑入（`data-ae-view-dir="forward"`）；反向切回 `monitor` / `dashboard` 呈现左→右滑入（`data-ae-view-dir="backward"`），动画结束即清理类，无闪烁或卡死。
2. **三源降动效**: 开启 `#optReduced` / `data-reduced-motion="true"` / 系统 `prefers-reduced-motion: reduce`，切页零位移、`data-ae-view-dir="none"`。
3. **回归**: 控制台 `0 SyntaxError`、`0` 错误横幅、聊天 `6/6`、`capability` 未确认禁用、长列表滚动与搜索防抖正常，本地 `ui/dsh-data-shard-0.js` 未改动。
