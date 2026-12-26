# DSH-Ultimate 已决策事项与决定不做清单

用于防止跨模型协作或新对话重复提出已被确认或否决的方案。新增/变更时请同步更新日期与依据。

## 已决策（Accepted）

- **3D 视频与远端渲染分工**（2026-12）：
  - 优先采用素材 + 抠图置入真 3D 空间（透视/遮挡/轨道相机）；Canvas 2D 不上 Colab T4，T4 仅留给 Blender Cycles 等真 3D 负载。
  - 严禁跨端（本地/Colab）帧级对半拆分拼帧，采用“整片外包 → 回传单个成品 MP4”。
- **Blender 三档渲染管线与出片规范**（Phase 17–18）：
  - `workbench-previs`（960×540）验证运镜节奏 → `eevee-lookdev` 调光影 → `cycles-1080p-draft`（64 采样 / 自适应 0.01 / 最小 24 / 反弹 8 / AgX / 16-bit Half EXR / Albedo+Normal 降噪通道 / 固定 seed）→ `cycles-4k-final`（128 采样）。
  - 重复物件优先共享网格数据实例化（`buildBlenderInstancedScatterBlock`），排查局部细节优先启用 `renderRegion`（Render Border）。
- **变更审查与 CI 门控**（Phase 18–19）：
  - 遵循 `docs/AGENT-REVIEW-PROTOCOL.md`：只读审查最多 2 轮，必须附带原始代码与日志，禁止只把 AI 摘要交给另一个 AI 复核。
  - CI（`.github/workflows/ci.yml`）强制校验 4 个子包存在性、`verify-release.mjs --check-only`、生成 `bpy` 脚本 `py_compile` 以及分层测试通过。

## 决定不做（Non-Goals / Rejected）

- **不自建独立的飞书“批奏折”审批中台与 Webhook 事件总线**：当前为个人/小规模插件迭代，无需维护重型多端审批与多机常驻集群。
- **不在无外链或本地临时场景中强制 `pack_all()` 失败报错**：`packAssets` 默认保持 `false`，显式开启时用 `try/except` 兜底。
- **不直接覆写用户源 `.blend` 文件**：自动修改一律保留独立快照/预览工程。
- **不在优化分支中移除 `dsh-aipj-preset/` 或既有导出符号**：如 `buildThreeJsCinemaSceneScript()`、`dsh-aipj-preset/package.json`。
