# GPT-MOUNT-PATCH-AE94-20270102

> 目标版本：`3.0.0-20270102-ae94`（基于 `3.0.0-20270102-ae93` 增量）  
> 核心变化：新增 `backend/hw24-screenshot-harness.cjs`（清单驱动 `15×2=30` 校验点双模式截图 harness，共 `12` 个 `.cjs` 模块）、前端报告导出按钮（`#hw24ExportJsonBtn` / `#hw24ExportMdBtn`）、Provider 跳转（`#hw24JumpProviderBtn`）与失败/未配置定位列表（`#hw24IssueLocatorList`）。

## 1. 模块挂载顺序（不变）

`hw22` → `hw15` → `hw14` → `hw13` → `hw12` → `hw7` → `hw9` → `hw10` → `hw11`

- 统一入口：`backend/mount-hw-routes.cjs`（`0` 个纯写死 `501`，`37` 个写接口走 `timingSafeEqual` `x-dsh-csrf-token` 校验）。
- 独立工具脚本（不参与 HTTP 路由挂载）：`backend/hw16-smoke-check.cjs`、`backend/hw24-screenshot-harness.cjs`。

## 2. ESM 仓根（`{"type":"module"}`）挂载示例

```js
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { mountHwRoutes } = require('./backend/mount-hw-routes.cjs');

// 在 lib/webui-server.js 静态路由前调用
const hwMount = mountHwRoutes({
  stateDir: process.env.DSH_STATE_DIR || undefined,
  csrfToken: process.env.DSH_CSRF_TOKEN,
});

// HTTP handler 内优先分发：
if (await hwMount.handleRequest(req, res)) return;
```

## 3. 共享状态文件（均在 `stateDir` 下，原子写）

- `hw22-providers.json`：用户自备 Provider 配置（`apiKey` 仅服务端存盘/环境变量引用，GET/export 永不回显原文，仅返回 `hasKey: boolean`）。
- `hw15-flags.json`：5 个功能开关真停用状态。
- `hw14-sources.json` / `hw14-colab.json`：用户自备源与 Colab 配置。
- `hw13-workflow.json`：思维开关门禁与排队状态。
- `hw11-studio.json` / `hw10-remote-render.json` / `hw9-anime.json` / `hw7-perf.json`。

## 4. 本地 Playwright 实机截图重跑命令（Muse / 本地）

```bash
# 1) 同步双镜像（先清理遗留 .js，严禁碰 ui/dsh-data-shard-0.js）
cp ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
rm -f ~/workspace/dsh-gemini-rewrite/repo/backend/*.js
cp backend/*.cjs ~/workspace/dsh-gemini-rewrite/repo/backend/

# 2) 运行清单驱动逐项截图 harness（安装 playwright 后自动切真实截图模式）
node backend/hw24-screenshot-harness.cjs \
  --checklist SCREENSHOT-CHECKLIST-AE94.json \
  --out ./hw24-screenshots

# 3) 校验产出
ls -la ./hw24-screenshots/
cat ./hw24-screenshots/index.json | head -n 40
```

## 5. 失败退出语义

- 任一清单项缺失 `domId`、缺少 `expectedVisibleText`、视口校验失败或 `consoleErrors > 0` 时，harness 以非零退出码退出（`exit 1`），并在 stdout 与 `index.json` 的 `failedItems` 中精确列出条目 `id` 与 `viewport`。
- 未安装 Playwright 时绝不造假 PNG：`screenshotCaptured: false`，`reason: 'playwright-not-installed'`。
