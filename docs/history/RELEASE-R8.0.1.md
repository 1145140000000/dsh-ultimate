# DSH Ultimate 2.0 — R8.0.1

## Web UI 启动端口终端显示与设置页入口

- **本地 Web UI 服务器 (`dsh-creative-orchestrator/lib/webui-server.js`)**：
  - 在 `apply(ctx, config)` 启动时自动监听 `127.0.0.1`（可通过 `webUiHost` / `webUiPort` 配置，默认 `0` 自动分配空闲端口，`enableWebUI` 默认 `true`）。
  - 启动成功后同时通过 `ctx.logger.info` 与 `console.info` 在终端打印明确端口与入口提示：
    `[creative-orchestrator] Web UI listening on http://127.0.0.1:<port>/ (port=<port>; Settings -> Creative Studio)`
  - 提供 `/api/studio/board`、`/api/studio/projects`、`/api/studio/jobs`、`/api/studio/events`、`/api/studio/plugins`、`/api/studio/health` 实时接口，直接驱动 `ui/production-dashboard.html`。
- **宿主设置页入口 (`dsh-creative-orchestrator/client.js`, `index.js`, `package.json`, `cordis.patch.yml`)**：
  - 在 DSH「设置 → Creative Studio」注册深色液态玻璃面板，展示实时监听端口与 URL，支持一键**打开 Web UI 工作台**、**在设置页内嵌打开**及**复制地址**。
  - 注册工具 `creative_webui_status` 与宿主路由 `/api/dsh-creative-orchestrator/webui`、`/api/dsh-creative-orchestrator/studio`。
- **验证**：`tests/webui-server.test.mjs`、`tests/workflow-tool-bindings.test.mjs`、`tests/plugin-registry.test.mjs`、`tests/core.test.mjs` 共 21 项测试全部通过。
