# DSH Ultimate 3.0.0

## 核心修复与新增能力
- **P0 修复（Cordis 严格 Getter 兜底）**：`dsh-creative-orchestrator/modules/svg-motion/planner.js` 与 `dsh-creative-orchestrator/lib/llm-planner.js` 读取 `ctx.llm` 时增加 `try/catch` 保护；宿主未声明 `inject: ['llm']` 时不再抛 `cannot get property "llm" without inject`，而是稳定降级为确定性保守计划。
- **P0/P1/P2 渲染与音视频链修复**：
  - `creative_sequence_compose` 标题字号按画布宽度响应式缩放（`width * 0.075`），并支持 `engine: 'external'` + `externalHtml` 自定义 `window.renderFrame(t)` 入口。
  - `post-editor.js` 支持 `transitionSec: 0` 硬切 `concat` 拼接并输出 `estimatedFrames`，支持非匀速 `setpts` 与节拍 `rgbashift`。
  - `procedural-beat-synth.js` 内置 `-1.2 dBFS` 归一化与 `±0.891` 硬限幅（真峰 `≤ -1.0 dBTP`）；`media-toolkit.js` 归一化保留源采样率/声道，暗场慢镜默认 `freezeNoiseDb` 放宽至 `-40`（`darkSceneMode: -36`）。
  - `ae-lyric-mv` 预设补齐 `final-qa` 验收步骤；`lyricCues` 未知字段显式返回 `warnings[]`。
- **AE 导演工作流与拟真聊天 UI 引擎（内置 svg-motion 模块）**：
  - `ae-workflow-catalog.js` 统一归档 **6 大类 · 22 套 AE 导演工作流**。
  - 新增 `chat-ui-presets.js` 与 `svg_motion_chat_ui` 工具，支持 **Gemini / 微信 / QQ / ChatGPT / Discord / iMessage** 6 大软件 UI 主题与消息收发时间轴编译。
- **版本号对齐**：顶层 `package.json` 与 `dsh-creative-orchestrator/package.json` 统一为 `3.0.0`。

---

# DSH Ultimate 2.0 — R8.5.2 Release Notes

- **Baseline**: `DSH-Ultimate-2.0-R8.5.1-host-patch-aligned.zip`
- **P0 (Tool Injection & Diagnostics)**: Fixed Cordis `ctx.llm` uninjected getter throw in `creative_setup_diagnose`; wrapped `creative_catalog_search` return value as `{ ok, query, totalMatched, count, tools }` object for strict host output validation; 4-layer diagnostics & 196-tool identity table verified.
- **P1 (Atomic Segment Commit & Resume)**: `.partial.mp4` temp files + immediate `ffprobe` validation before atomic rename & manifest `doneMarker`; startup reconciliation & real `SIGKILL` child-process recovery verified.
- **P2 (Character Rig, AE FX/Slices, PiP, Asset Collection)**: 18-joint `data-joint` rig with hierarchical kinematics, 9 motion recipes, 7 AE-grade effects & motion slices/transitions, 6 PiP presets, and authorized `mediaRoots` asset collector.
- **P3 (MV Vocal Workflow)**: `trackType` (`music|vocal|dialogue|ambience|foley|sfx`), WAV/FLAC + SRT/ASS/VTT import, TTS vs singing-synthesis strict isolation, 3-way independent LUFS/True Peak, and explicit `无人声器乐版` declaration.
- **P4 (Self-Contained WebUI & Diagnostics)**: Bundled `ui/` and `assets/` with legacy sibling fallback, structured 503 on missing assets, `webUi` discovery fields in `/api/dsh-creative-orchestrator/plugins` & `creative_setup_status`, and unified `/api/dsh-creative-orchestrator/diagnostics`.
- **Deployment & Known Issues**: See `docs/DEPLOY-AND-ROLLBACK.md` for the Section 1.2 real-host deployment recipe. Real vocal E2E awaits user-supplied vocal WAV assets.
- **Multi-Plane AE & Graphic Design Engineer (`design-engineer.js` + `svg-renderer.js`)**: Added `creative_design_engineer_spec` & `creative_ae_apple_compose` (total 198 tools), spring-physics presets (`appleKeynote`, `microsoftFluent`, `kineticPop`), 2.5D Anti-AI-Camera rig (zoom + pan + tilt + residual drift), background DOF blur/recession with independent foreground pop-out layers, and upgraded SVG primitives (`arcRing`, `bezierPath`, `floatingCard`, `<defs>` gradients/glow/shadow).
- **6-Point Studio Upgrade (`pre-render-audit.js`, `ae-post-fx.js`, 3-Band Audio, Sidechain Ducking, 5 Super-Tools, Look-Dev Workbench)**: Added `creative_pre_render_audit` (bounding-box collision & WCAG contrast gate), 3-band frequency motion envelopes (`bassEnvelope`, `midVocalEnvelope`, `highTransientEnvelope`), AE velocity motion blur + film halation + CJK/Latin font pairings, `creative_audio_auto_duck` FFmpeg sidechain filter, 5 unified `creative_studio_*` Super-Tools (total 205 tools), and interactive `/api/studio/segment-rerender` Look-Dev panel in Nacho Studio WebUI.
- **Multi-Library Motion Ecosystem (`threejs-bundle.js`, `motion-libs.js`, `scripts/bootstrap-motion-libs.mjs`)**: Added zero-npm-dependency static asset loader for Three.js `0.147.0` (core + postprocessing), Anime.js `3.2.2`, Lottie-web `5.12.2`, Matter.js `0.20.0`, Rough.js `4.6.6`, and GSAP `3.12.5`, plus `creative_motion_libs_status` & `creative_motion_libs_bootstrap` (total 207 tools) and deterministic `examples/threejs-demo/`.
- **Kinetic Primitives, Micro-Shot Director & Hybrid 3D+Pop-Out Compositor (`kinetic-primitives.js`, `micro-shot-director.js`, `hybrid-3d-compositor.js`)**: Added `creative_micro_shot_plan` (0.6–1.8s fast-cut beat-locked shotlist + host image-gen/web-search handoff), `creative_kinetic_primitive_compose` (4 GLSL shaders, OS window 3D tunnel, 2x2 split-grid, 2.5D manga parallax card), and `creative_hybrid_3d_popout_compose` (Three.js 3D background + spring foreground pop-out with DOF blur), bringing total registered tools to 210.
- **Sequence Composer, Library Templates, Motion Entropy & Progressive Compact Surface (`sequence-composer.js`, `library-templates.js`)**: Added `creative_sequence_compose` (multi-shot overlapping transitions), `creative_library_template_compose` (Matter.js drop, Rough.js sketch, Anime.js morph), `static-dead-frame` motion entropy gate in `pre-render-audit.js`, multi-archetype Look-Dev selector in Nacho Studio WebUI, and progressive `compact` surface centered on the 5 Super-Tools + AE/Sequence entrypoints (total 212 tools).
- **DSH Ultimate 3.0 Unbound Architecture (`package.json` `3.0.0`, `local-asset-server.js`, `sequential-renderer.js`)**: Unlocked standard npm `dependencies` (`three@^0.170.0`, `gsap`, `animejs`, `matter-js`, `roughjs`, `lottie-web`, `@fontsource/inter`, `@fontsource/noto-sans-sc`), added `local-asset-server.js` for native `127.0.0.1` serving of fonts/textures/videos/ESM without 8 MiB Base64 overhead, and added `window.stepFrame(dt)` sequential physics/particle-trail accumulation (`creative_sequential_physics_compose`, `creative_local_asset_server_info`, total 214 tools).
- **Independent `dsh-studio` CLI (`bin/dsh-studio.mjs`)**: Added standalone CLI (`capabilities`, `plan`, `compose`, `audit`, `render --parallel N`) for direct AI bash execution, hardware-encoder probing (`nvenc`/`vaapi`/`videotoolbox`), external CLI detection (`demucs`, `rife-ncnn-vulkan`), and multi-process parallel segment rendering.
- **Rhythmic Post-Editor & FFmpeg AE Filtergraph (`post-editor.js`)**: Added `creative_post_edit_plan`, `creative_post_edit_execute`, and `dsh-studio edit` supporting beat-cut trimming, `ae-whip`/`slow-mo-drop` speed ramping, FFmpeg `xfade` transitions, and `cyber-rgb`/`film-grain`/`high-contrast-mono` post-FX chains (total 216 tools).
