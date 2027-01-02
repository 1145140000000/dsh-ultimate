# MERGE-UI-AE41-REPORT-20270101

## 1. 选型依据（基于 `20270101-ae40` 扫描）
在 `production-dashboard.html` 的 `setInterval`（`6/6`）、`MutationObserver`（`3/3`）与裸 `fetch(`（`0`）全部收口后，扫描 `ui/dsh-core.js` 与 `ui/dsh-panels.js`：
- 发现 `ui/dsh-core.js` 第 147 行存在现役 UI 唯一 **1 处长连接 SSE 流** `new EventSource('/api/studio/logs-stream')`，无 `visibilitychange` 暂停/重连、无 `pagehide` 关闭，且 `onerror` 关闭后未清空句柄。后台隐藏或页面离开时持续占用 HTTP 长连接槽位。
- 另记录 `dsh-core.js` 存在 `57` 处 `fetch(`（`AbortController=0`），`dsh-panels.js` `fetch(` 为 `0`、`EventSource` 为 `0`，后续轮次可继续分批收口。

## 2. 本轮改动（`3.0.0-20270101-ae41`）
- **`ui/dsh-core.js`**：为 `EventSource('/api/studio/logs-stream')` 引入 `_logEs` 句柄、幂等 `_closeLogStream()` 与去重 `_openLogStream()`：
  - `document.hidden === true`：立即关闭 SSE 流释放连接槽位；
  - 切回可见时：若句柄为空则重新建立连接，防重复建流；
  - `onerror` / `catch`：调用 `_closeLogStream()` 清空句柄以便后续切回恢复；
  - `pagehide`：幂等关闭流，兼容 bfcache。
- **`ui/production-dashboard.html`**：构建标记递增 `3.0.0-20270101-ae40` → `3.0.0-20270101-ae41`（`aeTitle` 同步为 `20270101-ae41`），4 处 `dsh-core.js?v=20270101-ae38` 同步更新为 `?v=20270101-ae41`（含 `<head>` `preload` 与 `defer` 标签）。
- 单份沙箱镜像路径：`/tmp/work/dsh-creative-orchestrator/ui/`；零新增 `innerHTML`/`outerHTML`/`document.write`、零 CSS 变动，保持 `runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、`will-change=1`（AE JS `0`）。

## 3. 量化前后对比
| 指标 | `ae40`（前） | `ae41`（后） | 变化 |
| --- | ---: | ---: | --- |
| `EventSource` 隐藏标签页/离开清理覆盖 | `0/1` | **`1/1`** | `+1`（100%） |
| `EventSource` `onerror` 后切回重连能力 | 无（句柄未清空） | **支持（去重重连）** | 新增 |
| `dsh-core.js` `visibilitychange` + `pagehide` 覆盖 | `2/2`（仅定时器） | **`3/3`**（2 定时器 + 1 SSE） | `+1` |
| `runtime-jobs-ring` / `logTail` / `credentialRef` | `0 / 0 / 4` | `0 / 0 / 4` | 不变 |
| `node --check`（7 内联 + 20 外部 JS） | 0 SyntaxError | 0 SyntaxError | 保持 |
| `ui/dsh-core.js` 大小 | `466,543` B | `467,074` B | `+531` B |
| `ui/production-dashboard.html` 大小 | `313,955` B | `313,955` B | `+0` B |

## 4. 修改文件与 SHA256
- `ui/dsh-core.js`：`467,074` B，SHA256 `515ab7099aaaed321bd68d4791cb2cc5993283e9d44e0fce5a6a49067d06d00a`
- `ui/production-dashboard.html`：`313,955` B，SHA256 `a5186fb491f0b166c155a1c36f30f00bd10fe004f012389c3df55d595c1a5d8e`

## 5. 硬基线排除与双镜像同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包该文件）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
# 解压 ae41 到临时目录并同步（严禁覆盖 ui/dsh-data-shard-0.js）
unzip -o dsh-merge-ui-ae41-20270101.zip -d /tmp/dsh-ae41-unpack
cp /tmp/dsh-ae41-unpack/ui/dsh-core.js ~/workspace/dsh-gemini-rewrite/repo/ui/dsh-core.js
cp /tmp/dsh-ae41-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/dsh-core.js ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 dsh-core.js: 515ab7099aaaed321bd68d4791cb2cc5993283e9d44e0fce5a6a49067d06d00a
# 预期 production-dashboard.html: a5186fb491f0b166c155a1c36f30f00bd10fe004f012389c3df55d595c1a5d8e
```

## 6. 截图验收清单
- [ ] 页面正常加载，顶部构建标记为 `3.0.0-20270101-ae41`，AE 预览标题显示 `20270101-ae41`。
- [ ] Network 面板确认加载 `./dsh-core.js?v=20270101-ae41`（无旧 `ae38` 缓存命中）。
- [ ] 无桥接模式下切至后台标签页后 `logs-stream` SSE 连接关闭；切回前台后正常恢复单连接。
- [ ] 本地 `ui/dsh-data-shard-0.js` 的 SHA256 保持不变。
