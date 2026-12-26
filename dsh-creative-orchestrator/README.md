# DSH Creative Orchestrator 2.0

新增的独立 Cordis 插件，作为 atomstudy / SVG Motion / AI-PJ 上方的任务与资产协调层。采用 Node.js 内置模块，无运行时第三方依赖；不读取宿主凭据，不改宿主源码。

## 一键配置与自由度

首次使用可调用 `creative_setup_profiles` 查看 Quick / Balanced / Studio 三种档案，使用 `creative_setup_apply` 一次应用，并通过 `overrides` 调整细项；`creative_setup_status` 查看当前档案和真实能力边界，`creative_setup_diagnose` 实测 FFmpeg/FFprobe、宿主 LLM stream 与媒体目录；`creative_setup_history` / `creative_setup_rollback` 提供配置版本历史和回滚。配置保存在数据目录 `settings.json`，采用原子写入与 0600 权限，不保存模型密钥或宿主凭据。档案提供默认值，不锁定用户选择。Worker 会自动读取持久化的 `pollIntervalMs` / `leaseMs`，并在空闲时自适应退避；`maxConcurrentTasks` 与 `retryPolicy` 当前作为策略元数据保存，尚未由进程监督器强制执行。三种驾驶模式已进入 Worker 执行策略：manual 不领取任务，copilot 对副作用/中风险/所需能力步骤审批，autopilot 必须逐项满足显式授权。详细产品目标见 `docs/ULTIMATE-2.0-DIRECTION-AND-UX.md`。

## 已实现工具
- `creative_setup_*`：配置档案查询、一键应用、状态诊断、配置版本历史与回滚；保存字段变更摘要但不展示配置值，并拒绝凭据类字段。环境诊断真实探测 ffmpeg/ffprobe、宿主 LLM stream 和媒体目录；不会读取凭据，也不会把二进制存在误报为渲染器已集成。
- `creative_task_*`：持久任务、有限状态机、revision、步骤级状态、检查点、幂等键、Worker claim/heartbeat/release 与租约过期接管；`creative_task_page` 从持久化摘要索引读取预排序分页，`creative_task_events` 按绝对序号增量返回事件；步骤可声明 `sideEffect` / `riskLevel` / `approvalPolicy` / `requiredCapabilities`。`creative_task_approval_list` / `creative_task_approval_page` / `creative_task_approval_decide` 提供持久审批闭环与待办分页；批准绑定步骤定义指纹且仅消费一次。
- `createWorker()`（`@local/dsh-creative-orchestrator/worker`）：可选 Worker 运行时，支持轮询、租约心跳、执行步骤、优雅停止和显式恢复适配器；实时读取驾驶模式。manual 不领取任务；copilot 对外部副作用/中高风险/声明能力需求的步骤等待审批；autopilot 仅在授权的副作用、风险等级和能力范围内运行。必须注入 `executeStep`，插件不会自动启动 Worker。
- `inspectMedia()`（`@local/dsh-creative-orchestrator/media-inspector`）：受 `mediaRoots` 限制的真实 ffprobe/ffmpeg 检测适配器。
- `createMediaToolkit()`（`@local/dsh-creative-orchestrator/media-toolkit`）：无 shell 的媒体预检、场景分析、缩略帧、转码、响度母带、字幕/音轨提取和素材库扫描工具集。
- `creative_route_resolve`：按角色解析配置路由；若宿主提供已声明 route 列表则强制核对，不猜测 provider/model 能力。
- `creative_director_plan`：帧级镜头边界、约 20 秒工作分段、长镜 checkpoint、音乐章节证据状态、声音前置决策、首镜打样和 P0–P7 生产门禁；工作分段不自动形成剪辑切点。
- `creative_review_validate`：校验三轮审查范围、逐镜覆盖、最新渲染版本、证据状态、问题关闭、回归证据和用户批准绑定；只检查记录一致性，不声称实际观看或视觉质量通过。
- `creative_director_decide`：复用 SVG Motion planner 的 JSON 校验/超时/安全降级逻辑，实际调用宿主 `ctx.llm.stream`；仅在用户配置 provider/model 时请求，不触碰凭据。
- `creative_timeline_validate`：多轨时间线基础校验。
- `creative_visual_qa`：基于真实检测证据的黑帧、冻结帧、字幕碰撞等规则 QA。
- `creative_media_inspect`：通过真实 `ffprobe`/`ffmpeg` 读取媒体元数据并检测黑帧/冻结帧；只允许访问插件配置 `mediaRoots` 内的文件，且通过无 shell 子进程调用。
- `creative_media_*` / `creative_video_*` / `creative_audio_*` 媒体工具箱：支持素材目录扫描与可选哈希去重、FFprobe 媒体预检、场景切点候选、采样亮度/饱和度分析、联系表、精确抽帧、静音区间检测、两遍 EBU R128 响度标准化、H.264/H.265/VP9 转码、音轨提取和内嵌字幕转 SRT；R7.9.4 扩展视频裁切/旋转/裁剪、GIF 生成、图片格式转换和音频淡入淡出；所有输出经过路径白名单、临时文件验证与原子发布。全部输入/输出路径限制在 `mediaRoots`，写入操作默认不覆盖，命令通过 `spawn` 参数数组执行，不使用 shell。
- `video-preflight` / `audio-mastering-chain` / `media-proxy-transcode` / `color-match-grade`：可编译的专业制作流程；调色流程明确保留预览、人工审查和正式渲染门禁。工具输出可通过安全 `$ref` 绑定到后续步骤；写入文件的步骤在持久任务中标记为 filesystem 副作用并要求审批。
- `creative_prompt_*`：内容哈希版本与可比性提示。
- `creative_knowledge_save` / `creative_asset_register`：结构化知识与素材元数据登记。
- `creative_workflow_market`：内置工作流目录与本地 manifest 静态校验；暂不执行第三方工作流。

## 安装
将目录放入 DSH 插件目录，按现有 bundle 管理流程添加 `@local/dsh-creative-orchestrator`。插件数据默认写入 `~/.dsh/creative-orchestrator`，可通过插件 config `dataRoot` 指定。真实媒体检测还需在插件 config 中显式设置 `mediaRoots`（允许访问的绝对目录数组）；可按环境设置 `ffprobePath` / `ffmpegPath`。首次部署前备份现有目录。

## 配置版本与回滚

每次设置发生变化时会写入版本快照，保留最近 40 个版本；历史只显示版本、原因和字段路径摘要，不显示配置值。`creative_setup_rollback` 会把目标快照恢复为当前配置，并在内容确实变化时生成新的版本。设置存储拒绝 token、secret、password、API key、cookie、session、credential、auth 等凭据类字段。

## 驾驶模式与审批

Quick / Balanced / Studio 默认 `execution.mode=copilot`，且 `execution.autopilot.enabled=false`。Autopilot 必须显式授予 `allowedSideEffects`、`maxRiskLevel` 和 `allowedCapabilities`。审批记录和事件持久化；批准后重新入队，执行开始即消费。`reviewer` 是调用方提供的审计标签，当前不是宿主认证身份。完整边界见 `docs/EXECUTION-POLICY-AND-APPROVALS.md`。

## 状态机
`queued -> running -> paused -> running -> completed`，并支持有限取消/失败重试迁移。检查点仅允许在 running 状态、且步骤已进入 running/checkpointed 状态时写入。检查点保存恢复数据，但插件不会自动重放有外部副作用的操作；恢复后由执行 Agent 根据 `idempotencyKey` 判断是否可安全重试。

## 当前可靠性增强
- 多个 Node 进程共享同一 dataRoot 时，所有任务/知识/提示词/素材写操作通过 `.write.lock` 目录锁串行化；锁等待有超时，超过陈旧阈值的锁先原子改名隔离再清理。
- 步骤状态独立于任务状态，执行开始才增加 attempts；checkpoint 不再错误地增加执行次数。
- 完成任务前强制确认所有步骤均为 completed 或 skipped。
- Worker 可原子领取 queued 任务、续租、主动释放；租约过期的 running 任务可被其他 Worker 接管。租约存在时，步骤更新、检查点和任务状态迁移必须由持有者执行。
- 可选 Worker 运行时只执行调用方显式注入的 `executeStep`；遇到 checkpoint 必须有 `resumeStep`，否则暂停等待人工/执行器决策。
- 测试覆盖两个独立 Node 子进程并发写入，以及并发领取、续租、释放和所有权校验。

## 第四轮 R4.1 / R4.2：长任务存储可靠性与索引分片

- 每个任务最多保留 500 条事件，且保留事件 JSON 总量不超过 256 KiB；超出时从最旧端裁剪，并通过 `eventOffset` 记录首条保留事件的绝对序号。
- `creative_task_events` 的 `after` / `nextCursor` 使用绝对序号。响应包含 `eventOffset`、`eventCount`、`retainedEventCount`、`requestedCursor` 与 `truncated`；旧任务缺少 `eventOffset` 时按 0 兼容。客户端遇到 `truncated: true` 应提示历史已被裁剪，并从返回的 `cursor` 继续读取。
- R4.2 将 R4.1 的单体 `tasks-index.json` 升级为 `task-index-v2/manifest.json` 与 128 个确定性分片 `task-index-v2/shards/NNN.json`。每片维护全量摘要、按状态桶、Worker claim 候选和审批待办；任务更新只重写所属分片与小型 manifest。
- manifest 保存每个分片的 SHA-256 摘要、总数和各状态/claimable/审批待办计数。分页通过 128 个有序分片的 k-way merge 合并结果，不再加载单个超大的全局索引文件；审批有独立索引桶，并新增 `creative_task_approval_page`。
- 每次任务更新前创建 `.task-index-v2.dirty`；任务记录、所属分片和 manifest 写入完成后才清除。中断、分片缺失/损坏或摘要不匹配时，下一次索引读取会在写锁内从任务 JSON 重建全部分片。R4.1 的旧索引/dirty marker 在成功重建后清理。
- 单步执行输出与 checkpoint payload 各自最多 256 KiB；同时限制带输出的任务记录在 pretty JSON 序列化后不超过 900 KiB，为后续状态事件与文件元数据保留余量。超限在持久化前拒绝。Worker 会将超大输出作为普通步骤失败处理，不会把无效输出写入任务记录。
- **性能边界**：常规任务更新只写一个分片；列表/分页仍要读取 128 个摘要分片并做有序合并，复杂度随摘要条目总量增长，但不再反复解析每个任务 JSON，也不再重写单体索引。首次迁移/重建仍扫描任务 JSON。当前实现不是数据库/B-tree，尚未宣称严格 O(log N) 查询。
- 事件日志仍内嵌于任务 JSON，而非独立 append-only 文件；本轮以数量和字节双上限控制增长。后续若需要海量事件吞吐，应再评估分段日志/快照架构。

## 媒体检测证据范围
当前自动采集：视频/音频流信息、编码、分辨率、帧率、帧数、时长、黑帧时长占比、冻结帧时长占比。当前不自动采集：字幕 OCR/碰撞、平均亮度、场景数和语义审美分数；这些字段保持缺失，QA 应返回 incomplete，而不是填入猜测值。

## 边界
不假定宿主支持子 Agent、模型列表发现、Chromium/FFmpeg 调度或第三方工作流签名。路由解析不是模型调用；视觉 QA 是规则评估，不是图像理解。真实模型请求、真实渲染检测器、自动执行器和市场签名/沙箱需在宿主接口确认后接入。

## 外部参考吸收（2026-11-14）

参考 [DrawAI](https://github.com/fourzkw/dsh-drawai) 的制作门禁、真实成片检查和性能基准，以及 [llc-pv-skill](https://github.com/Youtich-A/llc-pv-skill) 的自然分段、音乐章节、逐镜记录与三轮证据闭环。已转化为 Orchestrator 的导演计划字段和审查记录校验器；未引入 Remotion/React/Three.js 等第三方运行时。详细映射、测试边界和未完成项见 `../docs/REFERENCE-ADOPTION-ANALYSIS.md`。

## R4 渲染后端：Chromium WebGL / Three.js

默认注册三个渲染器：`svg-native`、`chromium-webgl`、`threejs-webgl`。Chromium 后端通过 Node 内置 CDP/WebSocket 驱动系统 Chromium，不引入 Playwright/Puppeteer；使用 `window.renderAt(t)` 逐帧捕获 PNG，再用 FFmpeg 编码 H.264 分段 MP4。Three.js 后端接收用户明确提供的自包含浏览器 bundle 与场景脚本，不向 Core 添加 Three.js 依赖。两者均可复用既有 manifest、哈希续跑和 FFmpeg finalizer。环境变量/插件配置可通过 `chromiumPath` 指定 Chromium 可执行文件，通过 `ffmpegPath` 指定 FFmpeg。

渲染 HTML 需自包含，CSP 禁止网络请求，外部素材必须嵌入为 data/blob。Three.js 后端要求 bundle 暴露全局 `THREE`，场景脚本使用 `scene` / `camera` / `renderer`，并可定义纯时间驱动的 `window.update(t, frameIndex)` / `window.dispose()`。适配器限制 bundle 与场景脚本大小，可选锁定 `THREE.REVISION`，渲染结束时释放场景资源与 WebGL context。当前环境已实际验证原生 WebGL shader 到 MP4 的端到端流程，并通过真实 Chromium 执行 Three-compatible 测试 harness；该 harness 不是上游 Three.js，因缺少上游 bundle，未声称真实 Three.js 生产场景验收。详细契约、示例与限制见 `../docs/ROUND6-R4-RENDER-BACKENDS.md`。

## Audio workstation processing (R6.0 consolidation)

The unified audio project track model now stores an ordered non-destructive effect rack and dB volume automation points. Supported effects are high-pass, low-pass, parametric equalizer, compressor, limiter, reverb, chorus and delay. Effect parameters are bounded and validated before rendering; arbitrary filter strings or shell commands are never accepted. Automation points are sorted, unique by time, capped at 2,000 per track and linearly interpolated in dB.

DSH tools `creative_audio_project_edit` operations `track-effects` and `track-automation` persist these changes in the same versioned project and undo/redo history. `creative_audio_preview_range` renders a bounded selection (maximum 300 seconds) into a file inside configured `mediaRoots`. `creative_audio_stems_export` batch-renders up to 64 selected tracks with per-stem success/failure reporting. Project edits now use the store's cross-process locked `updateRecord` transaction, so concurrent edits cannot silently overwrite each other; the same transaction encloses undo/redo and bounded history updates. This is an offline preview render, not a live low-latency playback engine. Stem and master export share the same validated renderer and atomic output publication.

The current host integration exposes these capabilities through Cordis tools. A full interactive browser DAW surface and real-time audio device transport require a host-supported client/media bridge; this package does not pretend that a rendered preview file is real-time playback.

## Portable audio project documents (R6.2)

`creative_audio_project_document_export` returns a bounded JSON project document with a SHA-256 integrity digest. `creative_audio_project_document_import` verifies format, document version, size, digest and project invariants before creating a fresh project ID; it never overwrites an existing project and resets edit history for the imported identity. Documents contain timeline metadata and local media path references only: audio files are not embedded or copied, so referenced source paths must exist on the destination machine. The document size limit is 8 MiB.


## Master bus & clip automation (R6.3)

Projects support an optional ordered `masterEffects` rack, applied after track summing. Use `creative_audio_project_edit` with `operation: master-effects` and `effects: [...]`; the same eight validated effect types and 16-effect cap apply. Master edits are persisted as normal revisions and included in undo/redo.

Audio clips may also store up to 2,000 clip-local dB automation points. Their time origin is the clip's trimmed start. Split/trim operations interpolate and rebase envelope boundaries so automation remains continuous after edits. Older schema-v1 projects without these optional fields remain compatible. See `../docs/ROUND6-R6.3-MASTER-BUS-CLIP-AUTOMATION.md`.


## Audio safety inspection (R6.5)

`creative_audio_safety_inspect` measures overall peak/RMS, DC offset and flat factor with FFmpeg `astats`, and reports silence intervals from `silencedetect`; FFprobe supplies duration for trailing-silence boundaries. Defaults are -60 dBFS / 0.25 s silence, -1 dBFS peak-headroom warning and 0.01 absolute DC offset. All paths are restricted to `mediaRoots`; source files are never modified. A near-full-scale peak is a headroom warning, not proof of clipping. LUFS/true-peak remains a separate measurement via `creative_audio_quality_measure`.

## Bus / Aux Send & Return (R6.6)

The project model supports optional schema-v1 `buses`, track `outputBusId`, and up to eight post-fader/post-effects `sends` per track. `creative_audio_project_edit` operations `add-bus`, `update-bus`, `remove-bus`, and `track-routing` persist bus/routing changes as immutable revisions. Each bus applies gain, pan, mute and an ordered effect rack before summing into the master path. Removing a bus clears its output and send references atomically. Bus-to-bus routing and pre-fader sends are not supported in this release. This remains offline FFmpeg rendering, not real-time playback.

## Audio Transport R6.7

- `creative_audio_transport_create` / `creative_audio_transport_command` / `creative_audio_transport_get` provide persistent playhead state, play/pause/stop, seek, loop-range, and monotonic-clock advancement. Positions are quantized to the project sample rate.
- The host must supply `nowMs` from a monotonic clock and implement the actual media/audio bridge. These tools do not produce real-time audio or access hardware devices; offline preview/export remains FFmpeg-based.
- Detailed contract and validation boundary: `../RELEASE-R6.7.md`.

## Multi-resolution waveform data (R6.8)

- `creative_audio_waveform_generate` decodes media-root-confined mono/stereo audio to 11.025 kHz PCM and builds a fourfold multi-resolution peak pyramid. Each channel bucket stores min, max, RMS and sample count; the cache is versioned, SHA-256 keyed by canonical source identity, atomically written under the private DSH data root, and invalidated when source metadata changes.
- `creative_audio_waveform_read` reads a selected level in pages of at most 4096 buckets. Level 0 is the highest detail. Source files are never modified; inputs must remain inside configured `mediaRoots`.
- Current bounds: 30 minutes, mono/stereo only, 24 MiB per cache entry. This is waveform data for a future client timeline, not a waveform UI or real-time playback implementation.
- Detailed contract: `../RELEASE-R6.8.md`.

## Video-first render pipeline (R6.9)

Use `creative_video_render_pipeline` for the normal video delivery path. It joins the existing deterministic `window.renderAt(t)` Chromium/Three.js renderer adapters with the resumable segment executor and FFmpeg finalizer: render → verify each segment hash → concatenate in frame order → probe final frame count/duration → persist the final output receipt. Supply `rendererId`, `outputName`, `outputPath`, `durationSec`, `fps` and a self-contained `project`; optionally provide `audioPath` to mux an already-rendered mix, or `audioProjectId` to render a saved audio edit project into a temporary mix and mux it automatically. The final MP4 must be inside configured `mediaRoots`; temporary segments and the resume manifest live under the plugin data root. Existing output is never replaced unless `overwrite=true` is explicit. `svg-native` is rejected because its output is SVG, not video/mp4. This is an execution pipeline, not yet a browser timeline editor surface.


## Video workflow & preset tools (R7.0)

- `creative_video_toolbox_catalog`: categorized video production tools (audio is a post-production subsystem).
- `creative_video_presets_catalog`: eight workflows, seven visual styles, and fourteen animation presets.
- `creative_video_style_preset_resolve` / `creative_animation_preset_resolve`: bounded, deterministic preset resolution.
- `creative_director_plan_with_presets`: director plan with renderer-consumable style and animation metadata.
- `creative_workflow_catalog` / `creative_workflow_compile`: list and compile built-in or saved workflows.
- `creative_workflow_save`: validate and persist user-authored manifests in `workflows/`.
- `creative_workflow_task_create`: compile and queue a durable task; no implicit worker start or tool execution.

Custom workflow manifests are data, not executable code. Actual tool dispatch requires an explicitly configured Worker adapter; manual and filesystem-affecting steps retain approval requirements.


## Companion integrations (R7.1)

- `creative_companion_integrations_catalog`: contracts and install references for DrawAI and llc-pv-skill.
- `creative_companion_integrations_check`: checks names explicitly observed by the caller; no guessed installation status.
- Built-in workflows: `drawai-motion-production`, `llc-pv-high-fidelity`, `hybrid-pv-drawai`.
- DrawAI tools remain external host tools; the workflow stores their exact tool IDs and input bindings.
- llc-pv-skill remains a skill, not an invented DSH tool. Its local video-watch scripts and optional AE MCP/L2D dependencies require separate setup and verification.
- External task execution requires an explicit Worker adapter. The orchestrator does not infer a Cordis tool invocation API or auto-install companion projects.


## R7.3 production operations

See the root `docs/ROUND7.3-PRODUCTION-OPERATIONS.md` for Worker controls, provider validation/health hooks, workflow dependencies, production board and expanded workflow templates.


## Project registry, asset lineage and render jobs (R7.4)

- `creative_project_create/list/get/update/restore_version` manages video projects with content hashes, bounded immutable snapshots and optimistic concurrency.
- `creative_project_asset_link/assets/asset_audit` records metadata-only asset provenance and project lineage. It does not copy media bytes; duplicate hashes are audit findings, not auto-merges.
- `creative_project_task_link` links durable tasks to projects.
- `creative_render_job_create/update/list` stores render lifecycle, fixed project revision, monotonic frame progress, checkpoints and output receipts. Job creation does not launch a renderer. `creative_video_render_pipeline` accepts optional `renderJobId` and reports segment lifecycle/progress/checkpoints/final output into the bound job; it verifies the project revision and renderer identity before starting.
- Workers can declare a `capabilities` array to claim only compatible tasks from the shared durable queue. This routes tasks by capability; one Worker still needs all capabilities used by that task.
- `creative_task_replay` reads durable task events with cursors and retention metadata.

The read-only dashboard is in `../ui/production-dashboard.html`; its explicit host bridge is documented in `../ui/README.md`. It does not assume host APIs or mutate production state.


## R7.7 Media Toolkit

The optional native media toolkit adds bounded FFprobe/FFmpeg operations for media inventory, signal and black/freeze analysis, scene candidates, contact sheets, frame extraction, silence detection, two-pass loudness normalization, transcode, audio extraction and embedded subtitle extraction. It adds no Node runtime dependencies and confines all I/O to configured `mediaRoots`. See the root `docs/MEDIA-TOOLKIT-R7.7.md`.


## R7.8.2 — 非破坏性调色与镜头匹配

- `creative_video_clip_color_grade`：把调色参数写入指定时间线片段；设置和清除都通过项目 revision 保护、编辑快照和 undo/redo，源媒体不被修改。`creative_video_timeline_compile` 将 grade 元数据带入帧级 EDL。
- `creative_video_color_grade_validate`：规范化参数并编译安全的 FFmpeg filter graph。支持 exposureEV [-3,3]、contrast [0.5,2]、saturation [0,2.5]、gamma [0.5,2]、temperature/tint [-100,100]，以及 master/red/green/blue 单调 X 曲线（每通道 2–17 点）。不接受任意 filter 字符串。
- `creative_video_lut_inspect`：只读取 `mediaRoots` 内的普通 `.cube` 3D LUT，验证 2–65 立方尺寸、精确 RGB 行数、domain 范围和 SHA-256；拒绝符号链接与超过 32 MiB 的文件。1D LUT / 混合 1D+3D LUT 暂不支持。
- `creative_video_color_grade_preview` / `creative_video_color_grade_render`：预览帧和 MP4 正式渲染复用同一规范化滤镜模板；LUT 按 SHA-256 核验后复制到权限受限的临时目录，避免 FFmpeg filtergraph 路径转义歧义。输出先写临时文件，验证后原子发布；同一目标有独占锁，默认不覆盖，显式 `overwrite=true` 才允许替换。中断遗留锁会 fail-closed，确认记录中的 PID 已退出后再人工清理。视频输出为 H.264/yuv420p，存在音轨时转为 AAC；不承诺保留字幕流或 HDR/10-bit 母版。
- `creative_video_color_match_suggest`：对参考镜头和目标镜头做真实 FFmpeg signalstats 采样，按中位亮度与平均饱和度给出 bounded 初始 grade；它不识别肤色/白平衡/色域，不自动套用，必须人工预览确认。
- `color-match-grade` 工作流保持 plan-only；preview 与 render 是需要审批的文件写入步骤，并在中间保留人工审查门。

**边界**：单镜头预览/调色渲染已真实执行 FFmpeg 并由 FFprobe/SHA-256 验证；时间线 clip grade 目前作为非破坏性元数据进入 EDL，但现有多轨合成器尚未自动把每个 clip 的 grade 消费进最终整片渲染。浏览器调色面板、示波器、HDR/ACES 色彩管理和专业镜头匹配算法仍未实现。无新增模型 Provider、无第三方 npm 依赖。

## R7.9.3 代理预览与生产闭环增量

- `creative_video_proxy_set`：生成 360p/540p/720p/1080p 代理集；每个代理独立 FFprobe/SHA-256 核验，转码临时文件原子发布，失败时回滚本轮已生成文件。
- `creative_video_timeline_preview`：新增 `proxyAssetPaths`，使用与时间线相同 assetId 的代理素材进行低分辨率预览。仍会渲染完整时间线后裁切，不应当描述为交互式实时预览。
- `creative_media_quality_report` / `creative_quality_repair_plan`：合并视频完整性、亮度/饱和度、场景候选、音频响度与安全证据；可选接收显式归一化字幕框几何以检测时间重叠的框体碰撞；未执行的 OCR、语义视觉和音画同步检查仍列为 coverage gaps。
- `creative_quality_repair_tasks_create`：将可行动问题转换为持久化审批任务；创建任务不执行修复。
- `creative_director_asset_match` / `creative_director_production_packet` / `creative_project_director_packet`：按项目已登记素材元数据提供可解释候选，逐镜素材选择与许可审批仍为人工门禁。
- `creative_ecosystem_contracts` / `creative_ecosystem_handoff_validate`：跨插件素材、分镜、渲染任务和 QA 报告的版本化数据契约。

### R7.9.4 工具扩展与外部依赖

R7.9.4 新增 9 个 DSH 工具：视频裁切、旋转、裁剪、GIF 生成、图片转换、音频淡变，以及 ComfyUI 队列、节点目录和中断。媒体写入统一经过 `mediaRoots` 校验、临时文件与原子发布。工具箱当前注册 178 个工具。外部依赖/服务的能力边界见 `docs/EXTERNAL-TOOLS-R7.9.4.md`：WhisperX、Demucs、RIFE、Real-ESRGAN 等作为可选运行时探测；DeepSeek/OpenRouter 可复用 OpenAI-compatible 适配器；其他云端服务仍需 provider adapter，不会仅凭目录条目假装已连接。


### Director context in browser renderers

Chromium and Three.js rendering expose the current per-frame director decision as `window.__DSH_DIRECTOR_CONTEXT__`. The browser adapter updates it before each `renderAt(t, frameIndex)` call and invokes optional `window.onDirectorContext(context)`. Three.js scene scripts receive the same object as the fourth argument to `window.update(t, frameIndex, audioControls, directorContext)`. Existing three-argument update callbacks remain compatible. Context is limited to 256 KiB before injection. This is a data contract: scene scripts must use the supplied context to change composition, subject treatment, or motion; the adapter does not invent assets or rewrite arbitrary scenes.

### Director transition execution (R7.10.6)

The FFmpeg timeline renderer accepts per-shot transition cues on the clip whose ID is `shot-<shotId>`:

```js
{
  id: 'SC01', startFrame: 0, endFrameExclusive: 90,
  render: {
    transitionIn: { type: 'fade', durationSec: 0.45 },
    transitionOut: { type: 'wipe-left', durationSec: 0.35 }
  }
}
```

`render.transition.in` / `.out` are also accepted. Supported types are `cut`, `fade`, `dissolve`, `wipe-left`, and `wipe-right`. Non-cut durations must be greater than zero and no more than five seconds; `cut` uses zero. Explicit director edges override the corresponding clip edge only; unspecified edges preserve the timeline's existing transition. Free-form filter expressions are never accepted.

## 已知限制与安全边界 (phase31)

1. **证据信任威胁模型**：`lib/evidence-trust.js` 仅暴露只读与降级接口，`_sealRuntimeEvidence` / `_recordAudioAnalyzerEvidence` / `_signAudioTokenInternal` 隔离在 `lib/internal/evidence-seal.js`（已在 `package.json` `exports` 中通过 `"./internal/*": null` 与 `"./lib/internal/*": null` 封死）。该边界防的是外部调用方/MCP JSON 载荷伪造与落盘台账篡改，**不防**同一 Node.js 进程（同一 V8 isolate）内拥有文件系统权限的任意代码；如需同进程隔离，必须部署独立 OS 进程/Worker 并隔离密钥。
2. **跨进程音频台账前提**：默认 `ledgerScope='same-process'`。若启用 `DSH_AUDIO_EVIDENCE_LEDGER` 做跨进程共享，写读进程**必须**设置相同的 `DSH_AUDIO_EVIDENCE_SECRET`；未设置时验证将返回 `reason: 'secret-not-configured'`（`ledgerIntegrity: 'secret-not-configured'`），不会误报 `ledger-integrity-tampered`。
3. **`creative_setup_diagnose` 宿主依赖项**：`ffmpeg` / `ffprobe` / `chromium` 可在宿主机自动探测，但 `host-llm-stream` 需宿主注入 `ctx.llm.stream`、`media-roots` 需显式授权目录、`renderer-adapter-config` 需显式注册渲染适配器。在无宿主注入的纯沙箱环境里，`diagnoseEnvironment` 的 5 项基线检查诚实报告 `ready: 2/5`，剩余项通过 `diagnosticsSummary.howToFix` 给出修复指令。
4. **测试入口区分**：`node scripts/run-tests.mjs core` 运行固定核心回归集合（21 文件）；`node scripts/run-tests.mjs all`（或 `npm test`）运行 `tests/*.test.mjs` 全量文件。
5. **HTML 与 MP4 绑定校验**：`auditHtmlSceneLayout` 支持传入 `expectedHtmlHash`（目标 HTML 的 SHA-256）；匹配时标注 `evidence.htmlVideoBinding.status='verified'`，不匹配时判 `passed=false` 并报 `HTML_VIDEO_BINDING_MISMATCH`。


## 宿主一键验收与 `ctx.llm.stream` 注入契约 (phase36)

在真实 DSH 宿主或 CI 环境中运行：

```bash
npm run host:check
# 传入真实媒体目录与可选 smoke 实跑：
node scripts/host-acceptance-check.mjs --media-root /abs/path/to/media --smoke
# 如需跳过默认 CDP 握手档：
node scripts/host-acceptance-check.mjs --no-handshake
```

- 未传 `--media-root` 时，`media-roots` 项标记为 `SKIP`（临时探测目录不计 `PASS`）。
- 未注入 `ctx.llm.stream` 时，系统自动标记 `hostLlm.mode = "degraded-deterministic"`；宿主注入示例见 `lib/host-llm-contract.js`（`HOST_LLM_CONTRACT` / `inspectHostLlm` / `createMockHostLlm`）。
