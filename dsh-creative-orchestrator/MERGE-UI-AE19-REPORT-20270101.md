# MERGE-UI-AE19-REPORT-20270101

- **构建标记**: `20270101-ae19`（基于 `20270101-ae18` 现役 UI 文件）
- **硬基线排除**: **`EXCLUDED: ui/dsh-data-shard-0.js`**（严禁修改、回滚或打包用户本地 `hf*` 三 ID 修复版，已通过 `zipfile` 回读确认不含该文件）
- **包内容**: `22` 个 UI 文件（剔除 `ui/dsh-data-shard-0.js`）+ 本报告 = **`23` 个文件**

## 1. 本轮实测优化与真实问题修复

1. **`ui/dsh-panel-index.js` 单遍正则解压优化（`17.95x` 提速，`-94.4%` CPU）**
   - **原实现**: `for(var i=V.length-1;i>=0;i--)S=S.split(K[i]).join(V[i]);` — 对 ~180 KB 字符串执行 320+ 次全串扫描与分配。
   - **优化**: 仅在极短词典表 `V` 上前向预展开一次，再对主串 `S` 执行 **单遍正则查表替换** `S.replace(KR, ...)`。
   - **实测对比（Node.js `performance.now()`，各跑 20 次）**:
     | 指标 | `ae18`（`split/join`） | `ae19`（单遍正则） | 变化 |
     | --- | ---: | ---: | --- |
     | 平均解压耗时 | `119.74 ms` | `6.67 ms` | **`-94.4%`（`17.95x` 加速）** |
     | 中位解压耗时 | `99.49 ms` | `5.43 ms` | **`-94.5%`** |
     | 文件字节数 | `186,508` B | `186,705` B | `+197` B（仍 `< 204,800` B） |
     | 无损校验 | `3,373` 项 | `3,373` 项 | `JSON.stringify` 100% 字节一致 |

2. **`animateAeNumberRoll` 按元素取消旧 `rAF` + 降动效中途瞬跳**
   - 新增 `WeakMap` 按元素追踪（降级 `el._dshAeRollRaf`）与 `cancelAeNumberRoll(el)`；同一 KPI 元素连续触发（如快速切视图或连点 `#reDiagnoseBtn`）时先取消旧帧再启动新帧，杜绝多帧叠跑相互覆写。
   - 在 `step(ts)` 内实时复查 `isAeReducedMotion()`：滚动中途开启降动效时立即取消 `rAF` 并写入终值 `fmt(num)`。

3. **8 视图快速连切与聊天 6 变体竞态防护**
   - 抽取统一 `resetChatSwitchState()`（同步导出 `window.resetAeChatSwitchState`），在 `activateViewAeMotion(viewKey)` 切换视图与降动效触发时立即清理 `_chatSwitchTimer` 与 `.is-switching`。
   - 新增 `_lastAeTitleEl` 跟踪，快速连切视图时主动移除上一个视图的 `dsh-ae-view-title-active` 残留类。

4. **`triggerAeThemeTransition` 降动效中途清理**
   - 开启 `isAeReducedMotion()` 时不仅返回 `false`，还主动 `clearTimeout(themeTransitionTimer)` 并从 `documentElement` / `body` / `#view-theme` 移除残留 `dsh-ae-theme-transition`。

## 2. 本轮改动文件清单（仅 2 个文件）

| 相对路径 | 字节数 | SHA256 | 变更说明 |
| --- | ---: | --- | --- |
| `ui/production-dashboard.html` | `302,098` | `258fa0db8cdde8405ddd9308ad4665de5e5d3503e45d3bc0c33b0dc55f453fed` | 构建标记 `20270101-ae19`、`dsh-panel-index.js?v=20270101-ae19`、修复 #2–#4 |
| `ui/dsh-panel-index.js` | `186,705` | `9d0e2dac93b408bac7955e0ffb43ad58910c0db708ae717b2a76d59804aae6e7` | 单遍正则解压优化（`17.95x` 提速，`3,373/3,373` 无损），`version:'20270101-ae19'` |

- **其余 20 个随包 UI 文件**: 与 `ae18` 完全一致，未改动。
- **`EXCLUDED: ui/dsh-data-shard-0.js`**: 已严格排除。

## 3. 自测结果（`/tmp/verify_ae19.mjs`，`exit 0`）

- `[OK]` `node --check` passed on ALL `7` inline blocks + `20` external JS (`0 SyntaxError`)
- `[OK]` CSS braces balanced, FOUC dark fallback, `6`-layer banners, `will-change=1` (AE JS=`0`), anchors verified
- `[OK]` `dsh-panel-index.js=186705 B < 204800 B` (`3373` entries, `ae19`), `v410` & `v2539` verified
- `[OK]` Rapid 10-step 8-view switching passed (`0` stale title classes, `0` errors)
- `[OK]` `animateAeNumberRoll` per-element rAF cancellation (`4/5` cancelled) & mid-flight reduced-motion snap verified
- `[OK]` Chat `6` variants `12+` rapid clicks + view-switch race verified (`0` stuck `.is-switching`)
- `[OK]` Long list stagger cap verified: `12/38` animated, remaining `26` instant
- `[OK]` `isAeReducedMotion()` 3-source instant final value & mid-flight theme-transition cleanup verified

## 4. 双镜像同步与核验命令（严格排除 `ui/dsh-data-shard-0.js`）

```bash
rm -rf /tmp/ae19_extract && unzip -o dsh-merge-ui-ae19-20270101.zip -d /tmp/ae19_extract
test ! -e /tmp/ae19_extract/dsh-creative-orchestrator/ui/dsh-data-shard-0.js && echo "OK: shard-0 excluded"
cp -f /tmp/ae19_extract/dsh-creative-orchestrator/ui/* ~/workspace/dsh-gemini-rewrite/repo/dsh-creative-orchestrator/ui/
cp -f /tmp/ae19_extract/MERGE-UI-AE19-REPORT-20270101.md ~/workspace/dsh-gemini-rewrite/repo/
cd ~/workspace/dsh-gemini-rewrite/repo/dsh-creative-orchestrator && sha256sum ui/production-dashboard.html ui/dsh-panel-index.js
```

## 5. Claude 截图验收清单

1. **首屏健康与加载速度**: 控制台 `0 SyntaxError`、`0` 错误横幅、暗色无闪烁、`dsh-panel-index.js` 秒级解析、`0` 分片请求、`0` 挂载 `<details>`。
2. **8 视图快速连切**: 按 `dashboard → workflows → monitor → presets → theme → dashboard` 连切，标题无残留旧动画类、无元素卡在 `opacity: 0`、监控 KPI 无数字跳变叠影。
3. **聊天 6 变体 10+ 连点**: 快速连点 6 个变体并切换视图，停手后气泡完整可见、无 `.is-switching` 透明残影。
4. **降动效三源**: 在 KPI 滚动或主题切换中途开启 `#optReduced` / `data-reduced-motion="true"` / 系统 `prefers-reduced-motion: reduce`，立即落定终值无闪烁。
5. **基线保护确认**: 本地 `ui/dsh-data-shard-0.js`（`hf*` 三 ID 修复版）未被覆盖。
