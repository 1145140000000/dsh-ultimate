# GPT-MOUNT-PATCH-AE93-20270102（ESM/CJS 统一挂载补丁 · HW23）

> **版本**：`3.0.0-20270102-ae93`（HW23）。`backend/` 严格包含 **11 个 `.cjs` 文件、0 个 `.js` 重复副本**；`hw22-provider-routes.cjs` 已补齐测连（`POST /api/studio/providers/test`）、脱敏导出（`GET /api/studio/providers/export`）与校验导入（`POST /api/studio/providers/import`）。

## 精确挂载顺序（不可颠倒）

```text
hw22 -> hw15 -> hw14 -> hw13 -> hw12 -> hw7 -> hw9 -> hw10 -> hw11
```

## 全量共用状态文件清单（统一位于 `dataDir`）

| 状态文件 | 归属模块 | 说明 |
| --- | --- | --- |
| `hw22-providers.json` | `hw22` | 4 个自备 provider 配置；`GET /config` 与 `GET /export` **零回显 key 原文**（`secretsExcluded: true`） |
| `hw11-studio-state.json` | `hw11` + `hw13` **共用** | thinkingFlow、review、memoryToken、clayGate、astraReviewLoop、astraDualAgent(`video_only`)、astraPasses |
| `hw11-external-memory.json` | `hw11` | 本地外部记忆库 JSON 文件（`mode: 'local-file'`） |
| `hw15-parsers-flags.json` | `hw15` 写，统一挂载器读 | 5 开关状态 + 用户歌单 + 短视频分析历史 |
| `hw14-sources-colab.json` | `hw14` | `builtInSourcesCount=0`、Colab 脱敏配置、短视频 `parse-test` 元数据历史 |
| `hw13-workflow-gate.json` | `hw13` | 门禁与 AE/Blender 调度队列 |
| `hw12-motion-emotion.json` | `hw12` | 帧动态识别与音频情绪分析缓存 |
| `hw10-remote-render.json` | `hw10` | SSH 脱敏配置与任务状态机 |
| `hw9-state.json` | `hw9` | 动漫规则/海报/仿真状态 |
| `hw7-perf.json` | `hw7` | 架构/性能记录 |

## ESM 仓根（`"type": "module"`）加载示例

```js
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { createHwRoutesMount } = require('./backend/mount-hw-routes.cjs');

const hwMount = createHwRoutesMount({
  dataDir: path.join(process.cwd(), 'data'),
  csrfToken: SERVER_CSRF_TOKEN, // 或传入 verifyCsrf(req)
  allowLocalProviders: false,   // 生产保持 false（SSRF 防护）
});

const handled = await hwMount.handleRequest(req, res, pathname);
if (handled) return;
```

## 防双实例与双场景校验命令

```bash
rm -f ~/workspace/dsh-gemini-rewrite/repo/backend/*.js
cp backend/*.cjs ~/workspace/dsh-gemini-rewrite/repo/backend/
node backend/hw16-smoke-check.cjs              # PASSED=25/25
node backend/mount-hw-routes.cjs --self-check  # ok=true, passed=11/11（mutatingPaths=37）
```
