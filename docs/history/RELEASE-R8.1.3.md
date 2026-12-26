# DSH Ultimate 2.0 — R8.1.3 (Settings & Homepage UI Polish)

- **设置页升级 (`dsh-creative-orchestrator/client.js`, `index.js`)**：
  - 新增 Nachoneko 头像、运行端口徽章、5 套主题预设一键同步（与工作台共用 `dsh.nachoneko.theme.v1` 持久化）以及 5 个核心插件生态状态卡片。
  - 新增 `/api/dsh-creative-orchestrator/plugins` 与 `/api/dsh-creative-orchestrator/portrait` 宿主桥接路由。
- **首页 UI 细节优化 (`ui/production-dashboard.html`)**：
  - 强化液态玻璃顶部内高光、左侧导航激活指示条与顶部「✨ 动效开/关」快捷按钮；放大首页右侧立绘展示区（`16/10`，`clamp(260px, 34%, 400px)`）；为 5 套主题卡增加实时五色色板圆点预览。
