# GPT-MOUNT-PATCH-AE96-20270102

> 目标版本：`3.0.0-20270102-ae96`（增量自 `3.0.0-20270102-ae95`）  
> 核心变更：`backend/hw24-screenshot-harness.cjs` 打通零依赖 CDP `Page.captureScreenshot`（沙箱实跑 **`30/30 PASS`、`validScreenshotsCount: 30`**）；`ui/production-dashboard.html` 修复 `≤480px` `footer.bottom-drawer` 横向溢出（`485.09px` → `480px`）并在 `#hw25EvidenceSection` 启用页面加载自动同源 `GET ./index.json`（404 诚实空态）。

## 1. 模块挂载顺序与共用状态约束

挂载顺序（**严格保持**）：

`hw22 → hw15 → hw14 → hw13 → hw12 → hw7 → hw9 → hw10 → hw11`

- **关键共用状态**：`hw13` 与 `hw11` **共用 `hw11-studio-state.json`**；**严禁双实例挂载导致状态分裂**（同一进程内仅调用一次 `createHwRoutesMount({ dataDir, csrfToken })`）。
- 统一入口：`backend/mount-hw-routes.cjs`（`0` 个纯写死 `501`，`37` 个写接口走 `timingSafeEqual` `x-dsh-csrf-token` 校验）。
- 独立脚本（不参与 HTTP 路由挂载）：`backend/hw16-smoke-check.cjs`、`backend/hw24-screenshot-harness.cjs`。

## 2. 共用状态文件清单（`dataDir` 下，原子写）

- `hw22-providers.json`（用户自备 Provider 配置，GET/export 永不回显明文 key）
- `hw15-flags.json`（5 个功能开关真停用状态）
- `hw14-sources.json` / `hw14-colab.json`（用户自备源与 Colab 配置）
- `hw11-studio-state.json`（**`hw13` 与 `hw11` 共用**）
- `hw10-remote-render.json` / `hw9-anime.json` / `hw7-perf.json`

## 3. ESM 仓根（`{"type":"module"}`）加载示例

```js
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { createHwRoutesMount } = require('./backend/mount-hw-routes.cjs');

// 单例创建，严禁双实例导致 hw11-studio-state.json 分裂
const hwMount = createHwRoutesMount({
  dataDir: process.env.DSH_STATE_DIR || undefined,
  csrfToken: process.env.DSH_CSRF_TOKEN,
});

// HTTP handler 静态路由前优先分发：
if (await hwMount.handleRequest(req, res, pathname)) return;
```

## 4. Muse / 本地复跑命令

```bash
# 1) 双镜像同步（先清理遗留 .js，严禁碰 ui/dsh-data-shard-0.js）
cp ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
rm -f ~/workspace/dsh-gemini-rewrite/repo/backend/*.js
cp backend/*.cjs ~/workspace/dsh-gemini-rewrite/repo/backend/

# 2) 运行零依赖 CDP 真截图 harness（15×2=30，含 480px bottom-drawer 溢出断言）
node backend/hw24-screenshot-harness.cjs \
  --checklist SCREENSHOT-CHECKLIST-AE96.json \
  --out ./hw26-screenshots \
  --timeout-ms 12000
```

## 5. 实测对比：CDP vs CLI `--screenshot`

- 沙箱 Chromium `156.0.8078.114` 下，CLI `--screenshot` 因 DBus/合成器阻塞触发超时。
- **零依赖 RFC 6455 WebSocket CDP `Page.captureScreenshot`（`file://` 导航）**：`< 1s` 启动，实拍 **`30/30`** 张有效 PNG（`1440×900` ~`1.09 MB`、`480×900` ~`289 KB`），`consoleErrors: 0`。
- 保留 `captureWithSystemChromeCli`（含 `--virtual-time-budget=2500`）作为回退与单测导出。
