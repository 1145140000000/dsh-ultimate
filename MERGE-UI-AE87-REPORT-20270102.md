# MERGE-UI-AE87-REPORT-20270102（HW17：代码侧补齐 + 统一挂载器 + 冲突自检 + 三档销项表）

- **基准版本**：`3.0.0-20270102-ae86`（`ui/production-dashboard.html` `1,025,375` B，SHA256 `88007e6ba2df19bbd855c4595016c703af75463a858695693f12aa8c43aca3b0`）
- **当前版本**：`3.0.0-20270102-ae87`（`AE87_COUNT=43`，`AE86_LEFT=0`）
- **范围声明**：仅视频制作相关，`FRP=0`，`aipj=0`，未改 `ci.yml`/`release.yml`，未动 303 工具与 `ui/dsh-data-shard-0.js`（打包已严格排除）。

## 1. 本轮新增与改动文件字节及 SHA256

| 文件 | 大小 (Bytes) | SHA256 | 说明 |
| --- | ---: | --- | --- |
| `ui/production-dashboard.html` | `1,025,410` | `2917d356e48b8db9ba3e9e4338ff308a18aab4c736f763697188e2b79809ad8a` | 递增 build 至 `3.0.0-20270102-ae87`，更新 `#hw11SummaryNote` |
| `backend/mount-hw-routes.js` | `5,892` | `3aec50b51db4022134f09542a163b30fbcb1d7ecbc3e2bb6ff462fae30dad07a` | 新增零依赖 8 模块统一挂载器 + 跨模块开关真停用拦截 |
| `backend/hw16-smoke-check.js` | `7,325` | `71591626693efd61159d36fe0fe4bdc8fa7d46f07750dadd9f287367a973822e` | 复跑通过 `PASSED=25/25` |

其余 `backend/hw*.js` 与 `ae86` 完全一致（详见打包目录）。

## 2. 8 模块挂载前冲突自检结果

- 强制挂载顺序：`hw15` → `hw14` → `hw13` → `hw12` → `hw7` → `hw9` → `hw10` → `hw11`
- 路由重叠扫描：仅 **2 处预期覆盖**，无意外冲突：
  - `GET /api/studio/autostudy/motion-analysis`（`hw12` 覆盖 `hw11` `501` 占位）
  - `GET /api/studio/audio/emotion-curve`（`hw12` 覆盖 `hw11` `501` 占位）
- 代码侧补齐的跨模块缺口：在 `backend/mount-hw-routes.js` 中补齐 `hw15` 的 `autoThinkingGate`、`audioEmotionAnalysis`、`remoteRender` 三个开关对 `hw13`、`hw12`、`hw10` 路由的真实 `503 feature-disabled` 拦截。
- 实测结果：`AE87_MOUNT_TEST_OK=true MUTATING_PATHS=30 UNIQUE_HW_IDS=383 CONSOLE_ERRORS: 0`；`HW16_SMOKE_CHECK_OK=true PASSED=25/25`。

## 3. 未完成项与验收提醒

- **无实机截图不算真完成**：实机截图由 Claude 在本地补齐，当前所有销项严格标注为「部分」或「未完成」，详见 `LEDGER-SIGNOFF-AE87-20270102.md`。
- **GPT 合入入口**：按 `GPT-MOUNT-PATCH-AE87-20270102.md` 引入 `backend/mount-hw-routes.js` 即可。
- **双镜像同步命令**：
  - `cp ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html`
  - `cp backend/*.js ~/workspace/dsh-gemini-rewrite/repo/backend/`
