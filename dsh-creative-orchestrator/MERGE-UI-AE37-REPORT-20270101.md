# MERGE-UI-AE37-REPORT-20270101

## 1. 选型依据（基于 `20270101-ae36` 全量扫描）
在 `ae36` 收口 `_opsPollTimer` 后，`ui/production-dashboard.html` 仍残留 **3 处裸 `setInterval` 轮询**（全部无 `visibilitychange` 暂停与 `pagehide` 清理）：
- `refresh()`（5s 间隔，原行 4916）
- `refreshSlow()`（60s 间隔，原行 4918）
- `refreshLiveRendersAndRoots()`（3s 间隔，原行 4987）

后台标签页或页面进入 bfcache/销毁时，上述 3 个定时器仍持续以 **33 次/分钟**（`20 + 12 + 1`）的频率空转触发。

## 2. 本轮改动（`3.0.0-20270101-ae37`）
- **仅修改 1 个文件**：`ui/production-dashboard.html`（零 CSS 变动、零新增 `innerHTML`/`outerHTML`/`document.write`、零行为破坏）。
- 新增轻量生命周期管理函数 `__dshRegisterBridgePoll(fn, intervalMs)` 与全局 `visibilitychange` / `pagehide` 监听：
  - 页面可见时：保持原有 `5000ms` / `60000ms` / `3000ms` 频率与 `if (window.DSHDashboardBridge)` 守卫；
  - `document.hidden === true`：立即 `clearInterval` 暂停全部 3 个桥接轮询；
  - 切回可见时：对存在 `window.DSHDashboardBridge` 的轮询立即执行 1 次刷新并去重重启定时器；
  - `pagehide`：清空全部 3 个桥接定时器。
- 构建标记递增：`3.0.0-20270101-ae36` → `3.0.0-20270101-ae37`，`aeTitle` 同步更新为 `20270101-ae37`。

## 3. 量化前后对比
| 指标 | `ae36`（前） | `ae37`（后） | 变化 |
| --- | ---: | ---: | --- |
| `production-dashboard.html` 裸未管理 `setInterval` | `3` | `0` | **`-3`（清零）** |
| 后台标签页空转轮询次数/分钟（3 个桥接定时器） | `33` | `0` | **`-100%`** |
| 切回前台立即刷新 / 重复计时器防护 | 无 | 3/3 立即刷新，无重复 | 新增 |
| `pagehide` 清理覆盖率（`production-dashboard.html`） | `1/4`（仅 `_opsPollTimer`） | **`4/4`** | `+3` |
| `node --check`（7 内联 + 20 外部 JS） | 0 SyntaxError | 0 SyntaxError | 保持 |
| `ui/production-dashboard.html` 大小 | `312,337` B | `313,324` B | `+987` B |

## 4. 修改文件与 SHA256
- `ui/production-dashboard.html`：`313,324` B，SHA256 `1285fcfb5a73cb13ba3851abbbfce3ac50b72cb4d13fbacb9cb6d35479078902`

## 5. 硬基线排除与本地同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包该文件）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
# 解压 ae37 到临时目录并同步（严禁覆盖 ui/dsh-data-shard-0.js）
unzip -o dsh-merge-ui-ae37-20270101.zip -d /tmp/dsh-ae37-unpack
cp /tmp/dsh-ae37-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: 1285fcfb5a73cb13ba3851abbbfce3ac50b72cb4d13fbacb9cb6d35479078902
```

## 6. 截图验收清单
- [ ] 页面正常加载，顶部构建标记为 `3.0.0-20270101-ae37`，AE 预览标题显示 `20270101-ae37`。
- [ ] 前台标签页下仪表盘、慢刷新与实时渲染/mediaRoots 数据刷新正常。
- [ ] 切换至其他标签页后静置数秒再切回，无报错提示、数据立即刷新一次且无重复请求暴增。
- [ ] 本地 `ui/dsh-data-shard-0.js` 的 SHA256 保持不变。
