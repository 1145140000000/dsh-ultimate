# GPT-MOUNT-PATCH-AE98-20270102

> 目标版本：`3.0.0-20270102-ae98`（增量自 `3.0.0-20270102-ae97`）  
> 核心变更：`lib/webui-server.js` 升级为 **动态扫描/自动生成并逐张校验 `index.json`**（缺失 `404`、损坏 `500`、仅 PNG 时动态 `disk-scan`）；`backend/hw24-screenshot-harness.cjs` 优先尝试**同源 HTTP URL**，若沙箱网络策略拦截 loopback 则诚实记录 `navigationOrigin: "file-fallback-sandbox-http-blocked"`。

## 1. 挂载顺序与共用状态防分裂

严格单例顺序：`hw22 → hw15 → hw14 → hw13 → hw12 → hw7 → hw9 → hw10 → hw11`

- **`hw13` 与 `hw11` 共用 `hw11-studio-state.json`**；严禁双实例挂载。
- `lib/webui-server.js` 通过 `createRequire(import.meta.url)` 加载 `backend/mount-hw-routes.cjs`。

## 2. Providers 诚实态契约（已实测）

| 请求 | 状态码 | 关键响应 |
| --- | --- | --- |
| `GET /api/studio/providers/config` | `200` | `hasKey: false`, `configured: false`（零密钥/token/CSRF 回显） |
| `POST /api/studio/providers/test`（缺 CSRF） | `403` | `{"ok":false,"error":"csrf-invalid"}` |
| `POST /api/studio/providers/test`（有效 CSRF，未配置 `id`） | `503` | `{"ok":false,"code":"feature-disabled","reason":"provider-unconfigured"}` |

## 3. 双镜像同步与本地同源联调复跑命令

```bash
mkdir -p ~/workspace/dsh-gemini-rewrite/repo/lib
cp ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
rm -f ~/workspace/dsh-gemini-rewrite/repo/backend/*.js
cp backend/*.cjs ~/workspace/dsh-gemini-rewrite/repo/backend/
cp lib/webui-server.js ~/workspace/dsh-gemini-rewrite/repo/lib/webui-server.js

# 本地无 loopback 拦截环境下将自动命中 navigationOrigin="same-origin-http"
node backend/hw24-screenshot-harness.cjs \
  --checklist SCREENSHOT-CHECKLIST-AE98.json \
  --out ./hw28-screenshots \
  --timeout-ms 12000

DSH_EVIDENCE_DIR=./hw28-screenshots PORT=8787 node lib/webui-server.js
```
