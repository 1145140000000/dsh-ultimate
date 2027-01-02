# MERGE-UI-AE42-REPORT-20270101

## 1. 选型依据（基于 `20270101-ae41` 扫描）
在 `production-dashboard.html` 的 `setInterval`（`6/6`）、`MutationObserver`（`3/3`）、裸 `fetch(`（`0`）与 `dsh-core.js` 的 `EventSource`（`1/1`）全部收口后，核查 `ui/dsh-core.js` 仍存在 **57 处裸 `fetch(` 调用（`AbortController=0`）**：
- `apiFetch`（原行 36）及全部 56 处 `/api/studio/render-jobs*` 请求均无超时中断保护；
- 经正则核对，57 处均为独立函数调用（属性访问/后缀碰撞为 `0`），全部位于顶层 IIFE 作用域内。

## 2. 本轮改动（`3.0.0-20270101-ae42`）
- **`ui/dsh-core.js`**：在顶层 IIFE 抽离统一超时封装 `__dshCoreFetchWithTimeout(url, init, timeoutMs)`（默认 `10000ms`、`AbortController`、同步抛错 `clearTimeout` + rejected Promise、调用方自带 `init.signal` 透传不覆盖），并将全部 **57/57** 处裸 `fetch(` 一次性收口至 `__dshCoreFetchWithTimeout(`，保持原有 URL/method/headers/body/错误处理零破坏。
- **`ui/production-dashboard.html`**：构建标记递增 `3.0.0-20270101-ae41` → `3.0.0-20270101-ae42`（`aeTitle` 同步为 `20270101-ae42`），4 处 `dsh-core.js?v=20270101-ae41` 同步更新为 `?v=20270101-ae42`（含 `<head>` `preload` 与 `defer` 标签）。
- 单份沙箱镜像路径：`/tmp/work/dsh-creative-orchestrator/ui/`；零新增 `innerHTML`/`outerHTML`/`document.write`、零 CSS 变动，保持 `runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、`will-change=1`（AE JS `0`）。

## 3. 量化前后对比
| 指标 | `ae41`（前） | `ae42`（后） | 变化 |
| --- | ---: | ---: | --- |
| `dsh-core.js` 裸无超时 `fetch(` 调用数 | `57` | **`0`**（仅封装体内部调用） | **`-57`（清零）** |
| 现役 UI 全局 `fetch` 超时保护覆盖率 | `3/60` | **`60/60`** | **`+57`（100%）** |
| `dsh-core.js` `AbortController` 数量 | `0` | `1`（统一封装复用） | `+1` |
| `runtime-jobs-ring` / `logTail` / `credentialRef` | `0 / 0 / 4` | `0 / 0 / 4` | 不变 |
| `node --check`（7 内联 + 20 外部 JS） | 0 SyntaxError | 0 SyntaxError | 保持 |
| `ui/dsh-core.js` 大小 | `467,074` B | `469,054` B | `+1,980` B |
| `ui/production-dashboard.html` 大小 | `313,955` B | `313,955` B | `+0` B |

## 4. 修改文件与 SHA256
- `ui/dsh-core.js`：`469,054` B，SHA256 `8f8921a90db9531ae6188e35ce755e22737ad014d6598e724bff6064fbc8d1bf`
- `ui/production-dashboard.html`：`313,955` B，SHA256 `86181323d2411e8ba50e669934b6956c6c53eb19d22dc1d0014451b20a619633`

## 5. 硬基线排除与双镜像同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包该文件）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
# 解压 ae42 到临时目录并同步（严禁覆盖 ui/dsh-data-shard-0.js）
unzip -o dsh-merge-ui-ae42-20270101.zip -d /tmp/dsh-ae42-unpack
cp /tmp/dsh-ae42-unpack/ui/dsh-core.js ~/workspace/dsh-gemini-rewrite/repo/ui/dsh-core.js
cp /tmp/dsh-ae42-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/dsh-core.js ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 dsh-core.js: 8f8921a90db9531ae6188e35ce755e22737ad014d6598e724bff6064fbc8d1bf
# 预期 production-dashboard.html: 86181323d2411e8ba50e669934b6956c6c53eb19d22dc1d0014451b20a619633
```

## 6. 截图验收清单
- [ ] 页面正常加载，顶部构建标记为 `3.0.0-20270101-ae42`，AE 预览标题显示 `20270101-ae42`。
- [ ] Network 面板确认加载 `./dsh-core.js?v=20270101-ae42`（无旧 `ae41` 缓存命中）。
- [ ] 控制台无报错；渲染任务/配额告警/配置中心请求正常，模拟接口挂死时约 10s 自动中止不卡死按钮。
- [ ] 本地 `ui/dsh-data-shard-0.js` 的 SHA256 保持不变。
