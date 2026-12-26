# DSH Ultimate 2.0 — R8.1.2 (NACHONEKO OFFICIAL ASSETS)

- 将用户提供的官方 Nachoneko 原图、视频帧与表情贴纸正式集成至 `assets/themes/nachoneko/`：
  - `characters/hero-welcome.webp/.jpg`（源自 `1000010382.jpg`）用于首页欢迎区右侧立绘。
  - `characters/assistant-portrait.webp` 与 `characters/assistant-sleepy.webp`（源自 `1000010381.mp4` 睁眼/闭眼帧）用于侧边助手与夜间休眠状态。
  - `characters/standee-idle.webp`（源自 `1000010380.mp4` 全身立绘帧）。
  - `stickers/box-neko.webp`（源自 `1000007328.jpg`）用于空状态与任务完成反馈，`stickers/sticker-1000007482.webp` 等 7 张官方贴纸用于错误与状态扩展。
- 更新 `webui-server.js` 安全白名单与 `ui/production-dashboard.html` 构图比例（`16/9`）及多状态原图联动，并完成真实 Chromium 截图与安全/主题测试验证。
