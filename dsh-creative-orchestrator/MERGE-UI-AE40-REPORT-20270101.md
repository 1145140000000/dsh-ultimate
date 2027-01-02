# MERGE-UI-AE40-REPORT-20270101

## 1. 选型依据（基于 `20270101-ae39` 扫描）
全局 `setInterval`（`6/6`）与 `MutationObserver`（`3/3`）已完成受管收口。进一步扫描现役 UI 文件发现 `ui/production-dashboard.html` 内仍残留最后 **2 处裸 `fetch('/api/studio/setup-wizard', { cache: 'no-store' })` 调用**：
- `syncColabBtn`（原行 10330）：无超时/`AbortController`，无乱序竞态守卫；
- `previewBtn`（原行 10490）：无超时/`AbortController`，无乱序竞态守卫。

后端卡顿或连续快速点击按钮时，请求可永久挂起，或旧响应晚到覆盖新状态。

## 2. 本轮改动（`3.0.0-20270101-ae40`）
- **仅修改 1 个文件**：`ui/production-dashboard.html`（单份沙箱镜像路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`）。
- 两处 `/api/studio/setup-wizard` 全部收口至同作用域既有 `fetchWithTimeout('/api/studio/setup-wizard', { cache: 'no-store' }, 6000)`，并分别增加递增序号守卫 `_colabSyncSeq` 与 `_wizPreviewSeq`（`then` / `catch` 双路径丢弃过期响应）。
- 构建标记递增：`3.0.0-20270101-ae39` → `3.0.0-20270101-ae40`（`aeTitle` 同步为 `20270101-ae40`）。
- 零新增 `innerHTML`/`outerHTML`/`document.write`，零 CSS 变动，保持 `runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、`will-change=1`（AE JS `0`）。

## 3. 量化前后对比
| 指标 | `ae39`（前） | `ae40`（后） | 变化 |
| --- | ---: | ---: | --- |
| `production-dashboard.html` 裸 `fetch(` 调用数 | `2` | **`0`**（仅保留封装函数体 1 处） | `-2`（清零） |
| `setup-wizard` 端点 `6000ms` 超时覆盖率 | `0/2` | **`2/2`** | `+2`（100%） |
| `setup-wizard` 乱序竞态守卫覆盖率 | `0/2` | **`2/2`** | `+2`（100%） |
| `runtime-jobs-ring` / `logTail` / `credentialRef` | `0 / 0 / 4` | `0 / 0 / 4` | 不变 |
| `node --check`（7 内联 + 20 外部 JS） | 0 SyntaxError | 0 SyntaxError | 保持 |
| `ui/production-dashboard.html` 大小 | `313,619` B | `313,955` B | `+336` B |

## 4. 修改文件与 SHA256
- `ui/production-dashboard.html`：`313,955` B，SHA256 `07bdc22d19458d256676979ef275cac917639986aeee19abb87be56bc9cc41e3`

## 5. 硬基线排除与双镜像同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包该文件）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
# 解压 ae40 到临时目录并同步（严禁覆盖 ui/dsh-data-shard-0.js）
unzip -o dsh-merge-ui-ae40-20270101.zip -d /tmp/dsh-ae40-unpack
cp /tmp/dsh-ae40-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: 07bdc22d19458d256676979ef275cac917639986aeee19abb87be56bc9cc41e3
```

## 6. 截图验收清单
- [ ] 页面正常加载，顶部构建标记为 `3.0.0-20270101-ae40`，AE 预览标题显示 `20270101-ae40`。
- [ ] 点击“同步 Colab 状态”与“预览待应用项”正常返回内容，连续快速点击无闪跳错位。
- [ ] 本地 `ui/dsh-data-shard-0.js` 的 SHA256 保持不变。
