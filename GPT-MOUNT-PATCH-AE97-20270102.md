# GPT-MOUNT-PATCH-AE97-20270102

> 目标版本：`3.0.0-20270102-ae97`（增量自 `3.0.0-20270102-ae96`）  
> 核心变更：已正式产出 **`lib/webui-server.js`**（ESM，通过 `createRequire(import.meta.url)` 单例挂载 `backend/mount-hw-routes.cjs`），同时提供同源 `/index.json` 与 `/screenshots/*.png` 路由（含路径穿越防护与 404 诚实空态）。

## 1. 挂载顺序与共用状态防分裂

严格顺序（单例）：`hw22 → hw15 → hw14 → hw13 → hw12 → hw7 → hw9 → hw10 → hw11`

- **共用状态文件**：`hw13` 与 `hw11` 共用 `hw11-studio-state.json`；`lib/webui-server.js` 仅调用一次 `createHwRoutesMount({ dataDir, csrfToken })`，**严禁双实例导致状态分裂**。
- 其他状态文件：`hw22-providers.json`、`hw15-flags.json`、`hw14-sources.json`、`hw14-colab.json`、`hw10-remote-render.json`、`hw9-anime.json`、`hw7-perf.json`。

## 2. 启动与本地复跑命令

```bash
# 1) 双镜像同步（含 lib/webui-server.js，严禁碰 ui/dsh-data-shard-0.js）
mkdir -p ~/workspace/dsh-gemini-rewrite/repo/lib
cp ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
rm -f ~/workspace/dsh-gemini-rewrite/repo/backend/*.js
cp backend/*.cjs ~/workspace/dsh-gemini-rewrite/repo/backend/
cp lib/webui-server.js ~/workspace/dsh-gemini-rewrite/repo/lib/webui-server.js

# 2) 生成证据（30 张真实 chromium-cdp PNG + index.json）
node backend/hw24-screenshot-harness.cjs \
  --checklist SCREENSHOT-CHECKLIST-AE97.json \
  --out ./hw27-screenshots \
  --timeout-ms 12000

# 3) 启动统一 WebUI 服务（同源可直读 /index.json 与 /screenshots/*.png）
DSH_EVIDENCE_DIR=./hw27-screenshots PORT=8787 node lib/webui-server.js
```

## 3. 若合入仓根既有 `lib/webui-server.js`

仅需将本包 `lib/webui-server.js` 中的 `createHwRoutesMount` 单例调用以及 `/index.json`、`/screenshots/`、`/api/health` 路由段合并至静态路由前即可（303 工具、`ci.yml`/`release.yml` 与既有业务路由保持不变）。
