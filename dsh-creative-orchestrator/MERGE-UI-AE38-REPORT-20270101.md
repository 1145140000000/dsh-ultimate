# MERGE-UI-AE38-REPORT-20270101

## 1. 选型依据（基于 `20270101-ae37` 扫描）
在 `ae37` 清零 `ui/production-dashboard.html` 的裸 `setInterval` 后，继续通扫 `ui/dsh-core.js` 与 `ui/dsh-panels.js`，发现 `dsh-core.js` 内存在 **2 处无 `visibilitychange` 暂停且无 `pagehide` 清理的后台轮询定时器**（`dsh-panels.js` 为 `0`）：
- `window.__dshLogPollTimer`（`3000ms`，原行 126）：拉取 `/api/studio/tool-logs?limit=30`，仅绑定 `beforeunload`（遗漏 bfcache `pagehide`），后台标签页仍以 **20 次/分钟** 空转。
- `window.__dshQuotaAlertPoll`（`60000ms`，原行 9327）：请求 `POST /api/studio/render-jobs`（`history-backup-quota-view`），**完全无任何清理监听器**，后台标签页仍以 **1 次/分钟** 空转。

## 2. 本轮改动（`3.0.0-20270101-ae38`）
- **`ui/dsh-core.js`**：为 `__dshLogPollTimer` 与 `__dshQuotaAlertPoll` 补齐 `visibilitychange` 暂停/恢复（切回前台立即刷新 1 次且去重防双定时器）与 `pagehide` 清理（替换原 `beforeunload`，兼容 bfcache）。保留原有 `window.__dshLogPollTimer` / `window.__dshQuotaAlertPoll` 全局句柄与 `3000ms` / `60000ms` 间隔，零行为破坏。
- **`ui/production-dashboard.html`**：构建标记递增 `3.0.0-20270101-ae37` → `3.0.0-20270101-ae38`（`aeTitle` 同步为 `20270101-ae38`），并将 4 处 `dsh-core.js?v=20270101-ae22` 引用同步更新为 `dsh-core.js?v=20270101-ae38`（含 `<head>` `preload` 与 `defer` 脚本标签），避免浏览器命中旧缓存。
- 零新增 `innerHTML`/`outerHTML`/`document.write`，零 CSS 变动。

## 3. 量化前后对比
| 指标 | `ae37`（前） | `ae38`（后） | 变化 |
| --- | ---: | ---: | --- |
| `dsh-core.js` 后台空转轮询次数/分钟（隐藏标签页） | `21`（`20 + 1`） | `0` | **`-100%`** |
| `dsh-core.js` `visibilitychange` 暂停/恢复覆盖 | `0/2` | **`2/2`** | `+2` |
| `dsh-core.js` `pagehide` 清理覆盖 | `0/2`（1 仅 `beforeunload`） | **`2/2`** | `+2` |
| 现役 UI 全局受管定时器覆盖（HTML + `dsh-core.js`） | `4/6` | **`6/6`** | **清零未受管轮询** |
| `node --check`（7 内联 + 20 外部 JS） | 0 SyntaxError | 0 SyntaxError | 保持 |
| `ui/dsh-core.js` 大小 | `465,739` B | `466,543` B | `+804` B |
| `ui/production-dashboard.html` 大小 | `313,324` B | `313,324` B | `+0` B |

## 4. 修改文件与 SHA256
- `ui/dsh-core.js`：`466,543` B，SHA256 `f5c33b2592b391b1977fb07a60d53e3ee3aa170ad27d67a58da7a82b48cf9419`
- `ui/production-dashboard.html`：`313,324` B，SHA256 `d926519b885b1e0507ecda051082b6b2342006c15d123ecdaffa7243ba123047`

## 5. 硬基线排除与本地同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包该文件）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
# 解压 ae38 到临时目录并同步（严禁覆盖 ui/dsh-data-shard-0.js）
unzip -o dsh-merge-ui-ae38-20270101.zip -d /tmp/dsh-ae38-unpack
cp /tmp/dsh-ae38-unpack/ui/dsh-core.js ~/workspace/dsh-gemini-rewrite/repo/ui/dsh-core.js
cp /tmp/dsh-ae38-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/dsh-core.js ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 dsh-core.js: f5c33b2592b391b1977fb07a60d53e3ee3aa170ad27d67a58da7a82b48cf9419
# 预期 production-dashboard.html: d926519b885b1e0507ecda051082b6b2342006c15d123ecdaffa7243ba123047
```

## 6. 截图验收清单
- [ ] 页面正常加载，顶部构建标记为 `3.0.0-20270101-ae38`，AE 预览标题显示 `20270101-ae38`。
- [ ] Network 面板确认加载 `./dsh-core.js?v=20270101-ae38`（无旧 `ae22` 缓存命中）。
- [ ] 切换至后台标签页后，`tool-logs`（3s）与 `history-backup-quota-view`（60s）停止发送；切回前台后立即触发一次且恢复单定时器轮询。
- [ ] 本地 `ui/dsh-data-shard-0.js` 的 SHA256 保持不变。
