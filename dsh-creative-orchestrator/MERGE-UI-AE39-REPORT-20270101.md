# MERGE-UI-AE39-REPORT-20270101

## 1. 选型依据（基于 `20270101-ae38` 扫描）
在 `ae38` 实现全局 `setInterval` `6/6` 受管清零后，通扫现役 UI 文件发现 `ui/production-dashboard.html` 存在 **3 处 `new MutationObserver(...)` 注册点且全局 `.disconnect()` 调用为 `0`**（`dsh-core.js`、`dsh-panels.js` 均为 `0`）：
- `projGrid` / `taskList`（原行 11037）
- `wfListEl`（原行 11334，未保存 observer 句柄）
- `ae5ListIds`（原行 11507，未保存 observer 句柄）

页面进入 bfcache 或卸载时，上述观察器从未执行 `disconnect()`，且后 2 处丢弃了引用句柄导致无法按需回收。

## 2. 本轮改动（`3.0.0-20270101-ae39`）
- **仅修改 1 个文件**：`ui/production-dashboard.html`（零 CSS 变动、零新增 `innerHTML`/`outerHTML`/`document.write`、零行为破坏）。
- 新增统一管理函数 `observeAeStagger(target, opts)` 与 `disconnectAeObservers()`，注册 `window.addEventListener('pagehide', disconnectAeObservers)`：
  - 页面活跃期间：完全保持 3 处列表的 `childList: true` 错峰动画监听；
  - `pagehide` 触发时：幂等断开 `_aeObservers` 内全部已追踪观察器并清空数组。
- 构建标记递增：`3.0.0-20270101-ae38` → `3.0.0-20270101-ae39`（`aeTitle` 同步为 `20270101-ae39`）。

## 3. 量化前后对比
| 指标 | `ae38`（前） | `ae39`（后） | 变化 |
| --- | ---: | ---: | --- |
| `new MutationObserver(` 散落注册点 | `3` | `1`（统一工厂） | `-2` |
| 丢弃句柄的 `MutationObserver` 注册点 | `2/3` | `0/3` | `-2`（清零） |
| `pagehide` `.disconnect()` 清理覆盖率 | `0/3` | **`3/3`** | `+3`（100%） |
| `node --check`（7 内联 + 20 外部 JS） | 0 SyntaxError | 0 SyntaxError | 保持 |
| `ui/production-dashboard.html` 大小 | `313,324` B | `313,619` B | `+295` B |

## 4. 修改文件与 SHA256
- `ui/production-dashboard.html`：`313,619` B，SHA256 `d6f63ec17ab51021ce4a257a2eacd31b8548be8b9d432c33f524d8a95888cfe8`

## 5. 硬基线排除与本地同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包该文件）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
# 解压 ae39 到临时目录并同步（严禁覆盖 ui/dsh-data-shard-0.js）
unzip -o dsh-merge-ui-ae39-20270101.zip -d /tmp/dsh-ae39-unpack
cp /tmp/dsh-ae39-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: d6f63ec17ab51021ce4a257a2eacd31b8548be8b9d432c33f524d8a95888cfe8
```

## 6. 截图验收清单
- [ ] 页面正常加载，顶部构建标记为 `3.0.0-20270101-ae39`，AE 预览标题显示 `20270101-ae39`。
- [ ] 项目网格、任务列表、工作流与音频列表动态刷新时错峰入场正常，无控制台报错。
- [ ] 触发页面跳转/离开后再返回无重复观察器报错；`ui/dsh-data-shard-0.js` SHA256 保持不变。
