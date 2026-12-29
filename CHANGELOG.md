# 更新日志

本项目的格式遵循 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

## [Unreleased] - 后端三门禁（GPT 后端循环 2026-12-30）

### 工具访问 / 思维审批 / 音乐证据从咨询层升为执行层
- `lib/tool-taxonomy.js`：未匹配工具默认拒绝（disabled/denied，不再伪装 system/catalog）；新增 `compileToolAccessPolicy` + `createToolAccessGate`（激活 TTL、预算原子拒绝、别名规范化防绕过、审计事件不含参数）。compact 网关 `creative_tool_invoke/describe` 在 handler 前授权，lazy 组需显式 `activateGroup`。
- `lib/thinking-flow.js`：新增 `createThinkingGate` 状态机（draft→planning→review_required→approved→rendering→completed，stale/rejected/failed），计划与输入 canonical SHA-256 绑定，输入变更使批准失效；flow 关闭不隐式批准，仅用户显式 waiver（理由+planHash+过期）可越过未完成计划。
- `lib/music-emotion.js`：取消静默 0.5 填充，缺失特征保持 null 并按在场特征重归一；每段输出 featureCoverage/confidence（heuristic-coverage）/provenance/imputedFields，时序错误（负值/零时长/重叠/乱序）拒绝评估，partial arc 明示，转场 cue 带 evidenceRefs 且低置信禁止自动吸附。WebUI 音乐段数上限 1000。
- CI：layered 测试改 TAP 日志 + step summary + artifact 上传（命令与退出码不变，不凑绿），下次推送可直接读失败清单。
- 核查：v80–v82 POST 路由已在全局 CSRF + Host/Origin 检查之后，MUTATING_PATHS 已含 thinking-flow/validate 与 music-emotion。
- 测试：新增 `tests/v385-backend-gates.test.mjs` 7 项；v380–v383+v385 共 17/17 过。
- 执行器授权上下文（GPT 第六轮优先级）：新增 `lib/execution-context.js`（AsyncLocalStorage + `assertRenderSideEffect` + 授权撤销注册表 + 有界审计环）。`renderPrecheck` 签发 authorization（id/policy/project/state/inputsHash/expiresAt）；注册包装层与 compact `creative_tool_invoke`（此前直调 raw execute 绕过渲染预检，已关闭）均在 ALS 内执行 handler；渲染执行器 `run()` 与 `process-supervisor` 渲染命令（ffmpeg/chromium/blender，ffprobe 为 probe 豁免）在副作用边界断言：有效授权放行，缺上下文/legacy 明示 `legacy_unplanned` 审计分类（绝不静默），stale/过期/撤销/项目不符/completed 重放一律拒绝且不降级 legacy。detached 异步工作在执行时重新校验，撤销后拒绝。
- 确定性修复：`github-updater` 支持注入 `now()` 时钟，ETag/TTL 测试改 fake-clock 零 sleep；R20-2 并发测试改 barrier rendezvous + 链式 deferred（peak=3 实证、逆序完成确定、无墙钟耗时断言）。
- task 级激活：网关作用域 `task:<taskId>:project:<projectId>`（最窄优先），激活不跨 task 泄漏，`closeTask` 撤销 task 作用域。
- 测试：新增 `tests/v391-als-authorization.test.mjs`、`tests/v392-side-effect-boundary.test.mjs`（spawn 清单分类完整性：每个 child_process 站点须带理由分类，新增未审计 spawn 即失败）；定向 25/25 过，orchestrator 全套 concurrency=1 共 1241/1241 过。
- WebUI 渲染路由审计（GPT 第七轮 P0）：新增 `lib/webui-route-policy.js`，全部 WebUI 路由字面量分类（read-only/preview-only/render-dry-run/mutating/egress/destructive）+ 副作用能力维度（filesystem.delete/network.egress/update.install/credential.read 等）；`produce-reel`（dryRun/render 强制关）、`segment-rerender`、`scaffold-stage` 三条渲染相关路由统一走 `authorizeWebuiRoute`（renderPrecheck + ALS + 审计），覆盖证明测试扫描 server 源码、未分类路由即失败并钉住强制关标志。
- 持久化授权状态（GPT 第七轮 P0）：新增 `lib/authorization-store.js`，原子 JSON（同目录 tmp+fsync+rename+目录 fsync、0600、写串行化、generation/instanceEpoch/updatedAt）；撤销与完成跨重启保留，损坏/初始化后丢失一律 fail-closed 不静默重置；授权 ID 改随机不可猜并绑定 boot epoch，active 授权重启即失效（边界 `authorization-boot-mismatch`），`resumeAuthorization` 按撤销→完成→manifest→waiver→inputsHash 顺序重校验后以新 ID 重签，completed 不可重放、manifest 缺失不降级 legacy。
- legacy 显式 allowlist（GPT 第七轮 P1）：`legacy_unplanned` 审计分类废止；无 projectId 渲染须命中 allowlist 条目（toolName/route/boundary + reason + owner + expiresAt，可选 projectId 作用域），默认空=拒绝并给可恢复提示；内部副作用边界（render-executor/process:*）与 WebUI 预览路由带内置迁移条目（理由+2027-03-31 过期），过期即拒绝。命名项目 manifest 缺失直接拒绝，不落入 legacy 分支。
- 测试：新增 `tests/v393-webui-authz-persistence.test.mjs`（路由覆盖/能力钉住、WebUI 门 ALS、撤销完成跨重启、损坏与丢失 fail-closed、并发撤销、resume 全拒绝路径、allowlist 校验/过期/作用域）；v388/v391/v392 按新契约更新。

## [3.0.86] - 2026-12-30

### 外部记忆库 · 工程互换（手写稿 v86 前端，Gemini Agent 制作、Muse 核对合并）
- 新增 `lib/external-memory-studio.js`（470 行纯 ESM，零联网/外部进程/真实凭据）：外部记忆同步门禁（仅 project scope+显式 consent+类目/供应商匹配、tombstone 删除传播、过期排除、密钥脱敏后仍检出整条拒绝、检索内容 untrusted 隔离）；CAS 内容寻址计划（hash 格式校验、去重、引用计数、孤儿回收只出计划、坏片只重传）；OTIO 风格时间线互换模型与往返/导出完整性校验（缺素材、时长不一致、轨道重叠逐项命名）；成片日志幂等同步与冲突双版本保留。
- 仪表盘新增折叠面板 `#externalMemoryStudioPanel`（纯 DOM、零 CDN，脚本插最后一个 `</body>` 前独立块），双镜像字节一致；新增 `tests/v386-external-memory-studio.test.mjs`。只学机制自研，声明保留。手写稿排期 v78–v86 前端部分至此全部落地。

## [3.0.85] - 2026-12-30

### 建模资产 · 场景布局 · 联网搜索（手写稿 v85 前端，Gemini Agent 制作、Muse 核对合并）
- 新增 `lib/model-search-studio.js`（368 行纯 ESM，零资产/权重/联网/外部进程）：双源资产索引门禁（许可未知拒绝、CC BY 缺署名拒绝、超体积警告、原始文件分发拦截，只索引不打包）；场景布局双表示校验（pose+关系约束、碰撞/越界断言、mulberry32 子流确定性种子、高度函数地形计划）；3D 一镜到底运镜门禁（切点/角速度/主体占比逐项命名）；联网搜索回退链与健康态（免 key→免费额度→付费兜底、失败分类冷却、静默成功检测、结果溯源字段校验、凭据只存引用/掩码）。
- 仪表盘新增折叠面板 `#modelSearchStudioPanel`（纯 DOM、零 CDN，脚本插最后一个 `</body>` 前独立块），双镜像字节一致；新增 `tests/v385-model-search-studio.test.mjs`。只学机制自研，声明保留。

## [3.0.84] - 2026-12-30

### 音效试听 · 乐器 · 超分补帧计划（手写稿 v84 前端，Gemini Agent 制作、Muse 核对合并）
- 新增 `lib/sound-studio.js`（536 行纯 ESM，零外部音频/权重/进程/网络）：音效库字段定版（syncPoint/duration/useWhen/avoidWhen/seed/recipe）与 WebAudio 程序化合成配方（click/toggle/confirm/whoosh/pop、转场 M1/M2/M3 锚点）、Karplus-Strong 拨弦物理建模（确定性有界）+ 大调/小调/五声小调音阶和弦自研数据、响度门禁（-14 LUFS/-1 dBTP，缺测量标 `not_evaluated`）、超分补帧计划层（引擎许可分级未知即拒绝、帧分片 manifest 上限与坏片只重渲计划、参数清洗防注入）。
- 仪表盘新增折叠面板 `#soundStudioPanel`（音效网格、拨弦滑杆试听、超分计划卡，纯 DOM、零 CDN、增益上限防爆音），双镜像字节一致；新增 `tests/v384-sound-studio.test.mjs`（5 项）。只学机制自研，声明保留。

## [3.0.83] - 2026-12-30

### UI / 平面动效模式库（手写稿 v83，Gemini Agent 制作、Muse 核对合并）
- 新增 `lib/ui-motion-patterns.js`：共享 `MOTION_TOKENS`（时长/缓动/距离/模糊/缩放与 crisp/snappy/gentle/heavy 四套弹簧性格）+ 11 条可调用模式（蒸馏配方 8 条：连闪快切、关键词形变、留白拼贴、落位堆叠、海报网格、视窗滑入、巨字遮罩、单高饱和焦点；通用机制 3 条：逐字流式、轻模糊揭示、性格化弹簧），每条含参数化 `snippet()`、`prefers-reduced-motion` 降级与 `gateMeta`。
- `validatePatternGate()` 拦截关键词 <48px、字幕 <60px、底部安全区 <170px、对比度 <4.5:1、退场超入场一半、终态透明度非 0、落位漂移、无限漂浮、三色占比 <90% 与元素/切点密度越界；`buildPatternCss()` 参数清洗防 CSS 注入。
- 仪表盘新增折叠面板 `#motionPatternsPanel/#motionPatternsGrid`（纯 DOM textContent 渲染、零 CDN），双镜像字节一致；新增 `tests/v383-ui-motion-patterns.test.mjs`（4 项）。只学 transitions.dev 的 tokens+目录结构机制自研，声明保留。

## [3.0.82] - 2026-12-29

### 音乐情绪/结构分析（手写稿 v82）
- 新增 `lib/music-emotion.js` 与 `POST /api/studio/music-emotion`：由段落特征（bpm/energy/density）推导情绪弧线、唤醒度突变转场点与配合建议；明确非音频 ML 识别，特征不足标 `not_evaluated` 不编造。

## [3.0.81] - 2026-12-29

### 思维流程开关 P0（手写稿 v81）
- 新增 `lib/thinking-flow.js` 与 `GET /api/studio/thinking-flow`、`POST /api/studio/thinking-flow/validate`：先思考再制作流程、动画十二原则+剪辑六原则检查表、anti-PPT 上限、优先复用插件预设、主动调用外部工具；缺项逐条命名不静默通过。

## [3.0.80] - 2026-12-29

### 工具三级分类与按需暴露（手写稿 v80）
- 新增 `lib/tool-taxonomy.js` 与 `GET /api/studio/tool-taxonomy`：系统→功能→细节三级分类（音源/动漫/短视频同归解析工具），解析/外部工具按需启停不常驻暴露，暴露计划含 token 预算估算；仪表盘新增分类/思维流程/音乐情绪面板。

## [3.0.79] - 2026-12-29

### 配置引导页骨架（手写稿 v79，五类）

- 新增 `lib/config-guide.js` 与 `GET/POST /api/studio/config-guide`、`/test`、`/import-rules`（POST 需 CSRF），仪表盘新增「配置引导」五卡（通用界面模式，无第三方商标资产）。
- **Colab**：前往配置链接、文字教程、笔记本链接/运行时、测试连接（页面可达性）。
- **音源解析**：网络/链接/本地文件/拖入 JS 四种安装方式框架，用户自备、不内置盗版源，JS 只登记名称与 SHA-256 不执行。
- **动漫源**：Kazumi 官方基址预填 `https://raw.githubusercontent.com/Predidit/KazumiRules/main/`、镜像选择（直连/gh-proxy/ghfast/GitCode/自定义）、`index.json` 清单同步勾选安装框架、本地导入校验；规则只作声明式数据不执行脚本，api 级别门槛，保留 MIT 声明。
- **短视频解析**：解析脚本选择登记（ID/名称/SHA-256）。
- **远程渲染 SSH**：主机/端口/用户/渲染目录/预期 GPU 配置与属性测试（TCP/SSH 横幅探测，不发送凭据不登录）。
- **凭据不落明文**：保存时拒绝 password/token/secret 等明文字段，只存 `credentialRef` 引用与掩码；配置落 `<dataRoot>/config-guide.json`（0600，原子写）。

## [3.0.78] - 2026-12-29

### Web UI 三 bug（手写稿 v78）

- **视频项目清理**：新增 `lib/project-cleanup.js` 与 `POST /api/studio/projects/delete|clear`（CSRF+confirm 双确认）；手动删除单个、清理测试项目、全部清除。删除安全：只删 `<dataRoot>/renders/` 直属子目录，单段名校验、realpath 包含校验、符号链接越界拒绝、防路径穿越。测试项目识别扩展到 `test-*`/`demo-*`/测试等（此前只认 `probe-*`，`test-project-1` 会漏显）。
- **音频项目始终为空/显示 UUID**：根因是音频工程字段为 `name` 而接口读 `title`，且 store 异常被静默吞成空列表。现读 `name`、时长按片段推导、返回 `storeAvailable` 并透传错误、按更新时间排序。
- **视频制作文件夹映射**：新增 `GET /api/studio/folder-mapping`（dataRoot/rendersRoot/mediaRoots/每项目真实 folderPath/文件数/大小/是否测试），总览与仪表盘展示真实文件夹路径；`open-folder` 改严格校验，穿越返回 400（此前静默改写路径）。

## [3.0.8] - 2026-12-26

### 修复与加固

- **僵尸 `running` 任务根治**：`bin/dsh-studio.mjs` 在 `recordCliRun()` 中记录 `pid`、补全 `quick-mv` 审计失败/渲染失败收尾以及 `SIGINT`/`SIGTERM`/`uncaughtException` 安全退出标记；`webui-server.js` 读取 `cli-runs.json` 时通过 `process.kill(pid, 0)` 将已退出的 `running`/`queued` 任务非破坏性地标为 `interrupted`（`stale: true`）。
- **更新器降级态完整性保护**：`github-updater.js` 在 `atom-fallback` / `redirect-fallback`（无 SHA-256 校验信息）下默认阻止自动覆盖安装，并在 `state.lastCheck` 中保留 `sourceKind` / `rateLimitFallback` 供 UI 诚实提示。

## [3.0.1 - 3.0.7] - 2026-12-26

### 汇总变更

- **GitHub 更新器限流兜底**：优先 `/releases/latest`，支持 10 分钟 TTL + `ETag` `304` 有界缓存（`MAX_CACHE_ENTRIES = 64`），`403`/`429` 自动回退 `releases.atom`（含 `CDATA` 解包）与重定向 URL，支持可选环境变量 `GH_TOKEN` / `GITHUB_TOKEN`；Dashboard 明确提示免限流兜底可能缺少 SHA-256 校验信息。
- **Dashboard 黑屏、去重与探针过滤**：首页与任务中心默认过滤测试探针并合并重复 `quick-mv`（`×N` 徽标）；`Look-Dev` 参数（`stiffness`/`damping`/`glowIntensity`/`parallaxDepth`/`foregroundCard`）打通 `/api/studio/segment-rerender` 与本地兜底预览；补全 `copyJsonBtn` / `copyPrompt()` 的 HTTP 局域网剪贴板降级。
- **安全与边界加固**：`buildLocalFallbackPreviewHtml()` 转义防 XSS 与 hex 校验；`/api/studio/segment-rerender` 增加 `engineMode`/`templateId` 白名单与 `try/catch`；`composeHybrid3dPopoutHtml` 2D fallback 完成 VM 实测。
- **可选 `see-through` 分层桥接**：新增 `lib/see-through-bridge.js`（上游 `https://github.com/shitagaki-lab/see-through`，零强制依赖，支持 `SEE_THROUGH_DIR` / `SEE_THROUGH_PYTHON`），含 `realpathSync` 符号链接越界防护、缺失 `partseg` 诚实拦截与 `buildLayeredParallaxManifest()` 数值边界校验。
- **预设展厅与审美配方库**：新增 6 套 `v3.0.3` 独立 `@keyframes` 动态风格及 12 套 `v3.0.4` 参考片审美配方，零外部 CDN，双 HTML 镜像字节同步。

## [3.0.0] - 2026-12-26

首个开源发布版本。

### 新增

- **三插件工作区**：`dsh-ultimate-creative-orchestrator`（265 个工具）、`dsh-ultimate-svg-motion`（技能注入 + 动效工作流工具）、`dsh-ultimate-atomstudy`（参考片风格分析与评审）以及 `engine/dsh-audio-engine` 音频分析引擎。
- **双模式工具面**：`guided`（默认，精简核心入口，关键质量门禁物理阻断）与 `studio`（全量工具）。
- **代码渲染视频管线**：Canvas2D / WebGL / SVG / Three.js / Python 动画 / Blender 渲染适配器，FFmpeg 合成与 EBU R128 响度处理。
- **质量门禁**：源码审计、素材来源核验、3D 标题预检、全时长像素与黑场/冻结帧审计。
- **拟真聊天 UI 与动效预设**：6 大聊天 UI 主题、26 种视觉风格、转场与节奏预设、AE 导演工作流目录。
- **Web UI 工作台**：生产仪表盘与预设展厅，零外部 CDN 依赖。
- **CLI**：`dsh-creative-orchestrator/bin/dsh-studio.mjs`。

### 开源适配

- 包名由 `@local/*` 统一改为 `dsh-ultimate-*`，版本归一为 `3.0.0`。
- 移除内部迭代文档、个人路径与本地配置；新增 MIT 许可证、贡献指南、安全策略与 Issue/PR 模板。

[Unreleased]: https://github.com/1145140000000/dsh-ultimate/compare/v3.0.0...HEAD
[3.0.0]: https://github.com/1145140000000/dsh-ultimate/releases/tag/v3.0.0
