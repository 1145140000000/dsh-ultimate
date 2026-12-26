# DSH Ultimate 2.0 — R8.1.1 (NACHONEKO CHARACTER INTEGRATION)

## 1. R8.1.0 源码审计结论（实查文件与位置）
- `R8.1.0` 中 `project/assets/` 目录不存在，图片资源仅存在于 `dsh-atomstudy/assets/` 与 `dsh-svg-motion/icon.svg`。
- `ui/production-dashboard.html` 首页无独立角色立绘展示区，仅右侧边栏 `#nekoAvatar` 使用 `ui/theme/theme-assets.js` 的 88×88 内联 SVG。

## 2. R8.1.1 实际落地优化
1. **完整角色资源体系 (`assets/themes/nachoneko/`)**：
   - `characters/hero-welcome.webp`（760×1018，144KB）+ `characters/hero-welcome.jpg`（回退图）
   - `characters/assistant-portrait.webp`（320×320，24KB）+ `characters/assistant-portrait.jpg`（回退图）
   - `decorations/empty-state-neko.svg`、`icons/neko-paw.svg`、`manifest.json`、`previews/*.png`
   - **版权与替换声明**：内置角色立绘与头像为原创生成主题插画（非从 `amashiro.com` 官方画廊抓取或分发），并在「主题与无障碍」中保留 `dsh.nachoneko.customCharacterUrl` 自定义授权图片替换接口。
2. **首页欢迎区与全工作站集成 (`ui/production-dashboard.html`, `dsh-creative-orchestrator/lib/webui-server.js`)**：
   - 首页 `#view-dashboard` 顶部新增左文右立绘欢迎区（桌面端占约 30% 宽度，移动端自适应置顶且不遮挡操作按钮）。
   - 右侧猫猫助手支持一键折叠/展开、真实头像加载与断图 SVG 自动回退。
   - `webui-server.js` 新增 `/assets/themes/nachoneko/...` 白名单静态资源路由并阻断目录穿越。

## 3. 回滚方案
- 保留 `DSH-Ultimate-2.0-R8.1.0-nachoneko-studio.zip` 与 `DSH-Ultimate-2.0-R8.0.1-webui-settings.zip` 作为独立历史基线，覆盖对应目录即可回滚。
