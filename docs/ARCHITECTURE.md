# DSH Ultimate 2.0 架构说明

## 1. 宿主集成（DeepSeek Harness）
- **工具与提示词注入**：`dsh-creative-orchestrator/index.js` 导出 `inject = { required: ['tools'], optional: ['systemPrompt', 'connection'] }`，通过 `ctx.systemPrompt.section` 与 `ctx.systemPrompt.context` 向 DeepSeek 模型暴露插件目录、组合链路与实时渲染器状态。
- **Web UI 与设置桥接**：启动本地环回 HTTP 服务（默认 `127.0.0.1:0`），并通过 `ctx.connection.fetch.register` 注册 `requestBody: 'buffered'` 精确路由，在 `设置 → Creative Studio`（`client.js`）提供交互界面。

## 2. 纯代码视频与音频生产管线
- **确定性运行时** (`lib/motion-engine-common.js`)：提供 `mulberry32` 种子随机、`valueNoise2D` / `fbm2D`、缓动函数与 120 BPM 卡点冲击包络。
- **多风格场景编译器** (`lib/style-showcase-composer.js`)：输出暴露 `window.DURATION` 与 `window.renderFrame(t)` 的无依赖 Canvas2D 场景。
- **程序化音频合成** (`lib/procedural-beat-synth.js`)：纯 Node.js 合成 120 BPM 鼓组、FM 钟声、拨弦、侧链压缩与 `-0.6 dBFS` 归一化 WAV。
- **Chromium CDP 渲染器** (`lib/chromium-webgl-renderer.js`)：自动探测 `DSH_CHROMIUM_PATH` / 系统 Chrome/Chromium，等待 `document.fonts.ready` 后逐帧捕获并交由 FFmpeg 合成。
