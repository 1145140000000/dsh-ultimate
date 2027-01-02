# GPT-MOUNT-PATCH-AE92-20270102（ESM/CJS 统一挂载补丁 · 纯写死 `501` 清零）

> **版本**：`3.0.0-20270102-ae92`（HW22）。`backend/` 严格包含 **11 个 `.cjs` 文件、0 个 `.js` 重复副本**；`ae91` 已消灭 `8` 个本地可实现 `501`，`ae92` 将剩余 `5` 个全部转为**用户自备 Provider 接入框架**，统一挂载层内纯写死 `501` **清零**。

## 精确挂载顺序（不可颠倒）

```text
hw22 -> hw15 -> hw14 -> hw13 -> hw12 -> hw7 -> hw9 -> hw10 -> hw11
```

## 全量共用状态文件清单（统一位于 `dataDir`）

| 状态文件 | 归属模块 | 说明 |
| --- | --- | --- |
| `hw22-providers.json` | `hw22` | **HW22 新增** 4 个自备 provider 配置（`webSearch`、`enhanceEngine`、`sfxLibrary`、`animeParser`）；`GET /api/studio/providers/config` 绝不回显 key 原文（仅返回 `hasKey` 布尔值） |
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
  // 生产环境保持默认 false（SSRF 防护阻断内网/本机 IP）；仅沙箱 mock 测试显式传 true
  allowLocalProviders: false,
});

const handled = await hwMount.handleRequest(req, res, pathname);
if (handled) return;
```

## 防双实例与双场景校验命令

```bash
rm -f ~/workspace/dsh-gemini-rewrite/repo/backend/*.js
cp backend/*.cjs ~/workspace/dsh-gemini-rewrite/repo/backend/
node backend/hw16-smoke-check.cjs              # PASSED=25/25
node backend/mount-hw-routes.cjs --self-check  # ok=true, passed=11/11（mutatingPaths=35）
```
