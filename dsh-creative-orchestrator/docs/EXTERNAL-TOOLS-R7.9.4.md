# R7.9.4 外部工具与可选依赖目录

本目录将“工具已实现”“运行时已安装”“外部服务已连接”分开报告。列入目录不等于已经安装、授权或可调用。

## 已实现的本机媒体工具（FFmpeg / FFprobe）

| DSH 工具 | 能力 | 主要依赖 |
|---|---|---|
| `creative_video_trim` | 指定起点/时长裁切并验证输出 | FFmpeg、FFprobe |
| `creative_video_rotate` | 90/180/270 度旋转 | FFmpeg、FFprobe |
| `creative_video_crop` | 像素坐标裁剪，检查源画面边界 | FFmpeg、FFprobe |
| `creative_video_gif_create` | palettegen/paletteuse GIF 生成 | FFmpeg |
| `creative_image_convert` | PNG/JPG/WebP 转换 | FFmpeg |
| `creative_audio_fade` | 音频淡入/淡出 | FFmpeg、FFprobe |

所有输入和输出必须位于 `mediaRoots`。写操作默认不覆盖，先写同目录临时文件，验证后原子发布；禁止覆盖源文件。

## 新增可选本机运行时探测

- 语音：Whisper、WhisperX、eSpeak NG
- 音频：Demucs、SoX、Rubber Band
- 视频分析/增强：PySceneDetect、RIFE、Real-ESRGAN
- 图像/矢量/合成：ImageMagick、Inkscape、Krita、Natron
- 3D/浏览器：Blender、Chromium
- 时间线/部署/工程：OpenTimelineIO、Docker、Git
- 下载/基础运行：yt-dlp、Python、Node.js

通过 `creative_external_runtime_catalog` 查看命令、用途和依赖阶段；通过 `creative_external_runtime_probe` 仅运行版本/帮助探测。探测不安装软件、不联网、不读取密钥。

## 新增外部服务目录

DeepSeek、OpenRouter、Gemini、Anthropic、Replicate、fal.ai、ElevenLabs、Stability AI 被列入可选服务目录。DeepSeek / OpenRouter 可使用现有 OpenAI-compatible chat 适配器（需显式 endpoint、`allowRemote=true` 和宿主 secret provider）。Gemini、Anthropic、Replicate、fal.ai、ElevenLabs、Stability AI 目前仅登记服务元数据，仍需各自 provider adapter；不能因为列入目录就宣称已连通。

## ComfyUI 已实现服务操作

- `creative_comfyui_submit`：提交用户提供的 API workflow。
- `creative_comfyui_history`：读取指定 prompt 历史。
- `creative_comfyui_queue`：读取当前运行/等待队列。
- `creative_comfyui_node_catalog`：读取服务端实际安装节点类型。
- `creative_comfyui_interrupt`：请求中断当前执行任务。

默认只允许 localhost；访问远程 endpoint 必须显式设置 `allowRemote=true`。中断会影响正在运行的生成任务，应仅在用户明确要求停止时调用。

## AE 真实桥接状态（Phase 20 补齐）

- 主插件现已注册 `creative_ae_extendscript_build`（生成含 `saveProjectPath` 保存 `.aep`、`outputModuleTemplate` / H.264 模板兜底与安全 `timeRemap` 清理的 `.jsx` 及 `aerender` 命令）与 `creative_ae_worker_dispatch`（HMAC-SHA256 派发至 `scripts/ae-worker-server.mjs` 的 `POST /ae-render`）。
- MCP 服务器 `dsh-mcp-server.mjs` 同步提供 `ae_dispatch_remote_render`。
- `creative_ae_fx_catalog` / `creative_ae_slice_compose` / `creative_ae_apple_compose` 仍为纯 HTML/SVG 模拟动效，与真实 Adobe After Effects 操控分开命名。
- 闭环已通过 mock `AfterFX`/`aerender` 集成测试；仍需在装有真实 Adobe AE 的 Windows/macOS 主机完成一次实机回归。

## Linux 开源 AE 平替适配器（Phase 20 补齐）

- `creative_linux_rife_interpolate`：调用 `rife-ncnn-vulkan` + FFmpeg 实现光流级 2x–8x 补帧。
- `creative_linux_esrgan_upscale`：调用 `realesrgan-ncnn-vulkan` + FFmpeg 实现 2x–4x AI 超分辨率。
- `creative_linux_natron_compose`：生成并可选无头执行 `NatronRenderer -t` 节点合成脚本（Read → Grade → Saturation → Glow → Write）。
- `creative_linux_otio_export`：导出标准 OpenTimelineIO (`Timeline.1`) JSON，并可选调用 `otioconvert` 转换为 `.fcpxml` / `.edl` / `.xml`。
- `lib/webgl-post-shader.js`：提供 WebGL2 GLSL 300 es 运动模糊、Halation 泛光与色散/颗粒/暗角着色器包，作为 SVG `<filter>` 的高性能 GPU 平替。

## 尚未声称完成的适配

Resolve / Audacity 自动化、云端生成（Replicate/fal.ai）、Gemini/Anthropic 多模态、ElevenLabs TTS、字幕词级强制对齐，仍需要对应 API schema、运行时/模型权重、授权凭据和显式适配器。目录仅作为能力发现入口。
