# GPT-MOUNT-PATCH-AE95-20270102

> 目标版本：`3.0.0-20270102-ae95`（增量自 `3.0.0-20270102-ae94`）  
> 核心变更：`backend/hw24-screenshot-harness.cjs` 升级为多引擎自动探测 + PNG 魔数/尺寸/SHA256 严格校验版（`20,453` B）；前端新增扁平 **截图证据视图 `#hw25EvidenceSection`** 并升级 `#hw24ExportJsonBtn`/`#hw24ExportMdBtn` 导出携带截图证据字段（零密钥）。

## 1. 模块挂载顺序（不变）

`hw22` → `hw15` → `hw14` → `hw13` → `hw12` → `hw7` → `hw9` → `hw10` → `hw11`

- 统一入口：`backend/mount-hw-routes.cjs`（`0` 个纯写死 `501`，`37` 个写接口走 `timingSafeEqual` `x-dsh-csrf-token` 校验）。
- 独立脚本（不参与路由挂载）：`backend/hw16-smoke-check.cjs`、`backend/hw24-screenshot-harness.cjs`。

## 2. 共用状态文件清单（`stateDir` 下，原子写）

- `hw22-providers.json`（Provider 配置，GET/export 永不回显明文 key）
- `hw15-flags.json`（5 个功能开关真停用状态）
- `hw14-sources.json` / `hw14-colab.json`（用户自备源与 Colab 配置）
- `hw13-workflow.json`（思维开关门禁与排队状态）
- `hw11-studio.json` / `hw10-remote-render.json` / `hw9-anime.json` / `hw7-perf.json`

## 3. ESM 仓根（`{"type":"module"}`）挂载示例

```js
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { createHwRoutesMount } = require('./backend/mount-hw-routes.cjs');

const mount = createHwRoutesMount({
  dataDir: process.env.DSH_STATE_DIR || undefined,
  csrfToken: process.env.DSH_CSRF_TOKEN,
});

// HTTP handler 内优先分发：
if (await mount.handleRequest(req, res, pathname)) return;
```

## 4. 本地多引擎真截图复跑命令（Muse / 本地）

```bash
# 1) 双镜像同步（先清理遗留 .js，严禁碰 ui/dsh-data-shard-0.js）
cp ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
rm -f ~/workspace/dsh-gemini-rewrite/repo/backend/*.js
cp backend/*.cjs ~/workspace/dsh-gemini-rewrite/repo/backend/

# 2) 运行多引擎截图 harness（自动探测 playwright -> puppeteer -> chromium/google-chrome -> unavailable）
node backend/hw24-screenshot-harness.cjs \
  --checklist SCREENSHOT-CHECKLIST-AE95.json \
  --out ./hw25-screenshots

# 3) 可选：显式指定超时（默认 7000ms）与模式（demo / real）
node backend/hw24-screenshot-harness.cjs \
  --checklist SCREENSHOT-CHECKLIST-AE95.json \
  --out ./hw25-screenshots \
  --timeout-ms 8000 \
  --mode demo

# 4) 在浏览器打开页面 -> 滚动到 #hw25EvidenceSection -> 点击“载入本地 index.json”查看两档截图证据
```

## 5. 诚实回退与 PNG 校验语义

- 严格检查 PNG 魔数 `89 50 4E 47 0D 0A 1A 0A`、`bytes > 0`、`IHDR` 宽高 `> 0` 与 SHA-256。
- 沙箱实跑探测到系统 `/usr/bin/chromium`，但 headless `--screenshot` 超时（`chromium-timeout-7000ms`），已快速诚实回退为 `engine: "unavailable"`、`validScreenshotsCount: 0`、`screenshotCapturedAny: false`（绝不造假 PNG、绝不卡死）。
