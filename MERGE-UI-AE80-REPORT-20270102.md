# DSH-Ultimate 合并 UI 报告 — `20270102-ae80`（HW10：SSH 远程渲染配置 + 测属性 + 任务状态机）

- **构建标记**：`3.0.0-20270102-ae80`（`20270102-ae80` 共 `34` 处，`20270102-ae79` 残留 `0` 处）
- **增量基线**：`20270102-ae79`（HW9）
  - `ae79` Drive 归档包：[dsh-merge-ui-ae79-20270102.zip](https://drive.google.com/file/d/1bkQiWF1gSgjWt7fCCPc5WlQUxSJ9CAgi/view?usp=drivesdk)（File ID: `1bkQiWF1gSgjWt7fCCPc5WlQUxSJ9CAgi`，`1,057,526` B）
  - `ae79` `ui/production-dashboard.html`：`927,236` B，SHA256 `d6a9954d4db1061c5a8d5b56eeff3973262c9bb77e6ddd576a4dc5de61223922`
- **本轮改动 / 随包文件明细**：
  1. `ui/production-dashboard.html`（修改）：`945,792` B（增量 `+18,556` B），SHA256 `39c9db61576f2376c29aaee0b87fb791dac3bd5d818b286771443b34f5567a2b`
  2. `backend/hw10-remote-render-routes.js`（新增独立真后端路由模块）：`11,819` B，SHA256 `8123f43b81ad18c142cc60fd651edc91eb23da86d72bb7e2fdf9e6f2b3173657`
  3. `backend/hw9-routes.js`（随包延续）：`10,832` B，SHA256 `eaa52f0d41b086a40ab30300547cdc40a2ce39512ca4b7671be10761a2644103`
  4. `backend/hw7-perf-routes.js`（随包延续）：`7,008` B，SHA256 `9f2431ed44257a680cb83494e21c31393e7f0c613e459716e73329e9b1d160c4`
- **严格排除**：`ui/dsh-data-shard-0.js`（保留用户本地 `hf*` 三 ID 修复版，不修改、不回滚、不打包）

> **验收重要说明**：当前沙箱容器未安装 `playwright` 且无头 Chromium 截图命令此前超时，本包仅通过静态检查、Node VM DOM 仿真及本地 `node:http` 后端实测，未附实机渲染截图。**无实机截图不算真完成**，请本地合入后打开仪表盘实机核对布局、交互与状态展示。

## 1. 逐项销项表

| 序号 | 需求项 | 落地位置 / 接口 | 状态 | 说明 |
| --- | --- | --- | --- | --- |
| 1 | SSH 配置（主机/端口/用户名/引用） | `#hw10BlockSsh`、`GET`/`POST /api/studio/remote-render/config` | 沙箱实测通过（待 GPT 挂载） | 仅保存 `host`/`port`(1-65535)/`user`/`keyPath`/`authRef`；拒绝明文 `password`/`privateKey`（`400`），原子持久化，零回显 |
| 2 | 连接测试与测属性（CPU/GPU/ffmpeg/blender） | `#hw10ProbeBtn`、`POST /api/studio/remote-render/probe` | 沙箱实测通过（待 GPT 挂载） | 真实 `net.createConnection` TCP 探测；不可达/未接 SSH 执行时诚实返回 `cpu/gpu/ffmpeg/blender: null`（前端显示 `—`），绝不编造硬件 |
| 3 | 远程渲染任务状态机与产物回传 | `#hw10BlockJobs`、`POST`/`GET /api/studio/remote-render/jobs`、`GET /api/studio/remote-render/jobs/:id` | 沙箱实测通过（待 GPT 挂载） | 覆盖 `queued`/`uploading`/`rendering`/`fetching`/`done`/`failed`/`offline`、日志与 `artifactStatus`；离线返回 `503` 且 `progress: null`，绝不伪造进度百分比 |
| 4 | CSRF 保护与安全护栏 | `backend/hw10-remote-render-routes.js` | 已销项 | `timingSafeEqual` 校验 `x-dsh-csrf-token`（缺/错 `403`）；严格保持 UI `credentialRef=4`、`runtime-jobs-ring=0`、`logTail=0`、`FRP=0`、`aipj=0` |
| 5 | 单一扁平入口与 `design-spec` | `#hw10RemoteRenderSection`（并入 `#taxonomyFlowPanel`，紧随 `#hw9StudioSuiteSection`） | 已销项 | 零嵌套 `.card`、零渐变、90/10 深色中性、4px 栅格、Geist / Geist Mono、`:focus-visible`、`aria-live="polite"`、`≤480px`、`prefers-reduced-motion: reduce` |

## 2. 自动化验证与后端实测结果

- `node /tmp/verify_ae80.mjs`：`ALL_AE80_CHECKS_PASSED`
  - `HW10_IDS_OK: 28 unique IDs, 0 collisions, 0 nested cards`
  - `SYNTAX_OK: 17 inline blocks + 19 external JS + 3 backend modules`
  - `HW10_SSH_CONFIG_SECURITY_OK`（CSRF `403`、拒绝明文 `password`/`privateKey` `400`、非法端口 `400`、非敏感配置原子落盘零泄露）
  - `HW10_PROBE_HONEST_NULL_OK`（真实 TCP 探测不可达端口返回 `reachable: false` 与全 `null` 硬件字段）
  - `HW10_JOBS_STATE_MACHINE_OK`（离线提交返回 `503 offline`、`progress: null`、`artifactStatus: 'none'` 并持久化可查）
  - `HW10_LIVE_E2E_OK`、`CONSOLE_ERRORS: 0`
- `node /tmp/verify_ae79_reg.mjs`（HW9 回归）：`ALL_AE79_CHECKS_PASSED`（`32` 个唯一 ID、`CONSOLE_ERRORS: 0`）
- 护栏计数：`AE79_LEFT=0`、`AE80_COUNT=34`、`G5_DEFS=1`、`RING=0`、`LOGTAIL=0`、`CRED=4`、`FRP=0`、`AIPJ=0`、零新增 `innerHTML`/`outerHTML`/`document.write`、零裸 `setInterval`、零 AE JS `will-change`。

## 3. 本地双镜像同步命令

```bash
cp ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期均为: 39c9db61576f2376c29aaee0b87fb791dac3bd5d818b286771443b34f5567a2b

mkdir -p ~/workspace/dsh-gemini-rewrite/repo/backend
cp backend/hw7-perf-routes.js backend/hw9-routes.js backend/hw10-remote-render-routes.js ~/workspace/dsh-gemini-rewrite/repo/backend/
sha256sum backend/hw7-perf-routes.js backend/hw9-routes.js backend/hw10-remote-render-routes.js
# hw7  预期: 9f2431ed44257a680cb83494e21c31393e7f0c613e459716e73329e9b1d160c4
# hw9  预期: eaa52f0d41b086a40ab30300547cdc40a2ce39512ca4b7671be10761a2644103
# hw10 预期: 8123f43b81ad18c142cc60fd651edc91eb23da86d72bb7e2fdf9e6f2b3173657
```
