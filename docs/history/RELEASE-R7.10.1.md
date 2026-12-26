# DSH Ultimate 2.0 — R7.10.1 Visual Director 增量版

## 基线与范围

- 基线：用户本轮提供的 `DSH-Ultimate-2.0-R7.10-unified-dynamic-lifecycle.zip`。
- 本版本只修改自动导演的镜头视觉语法与生产卡约束；不扩展模型 Provider，不新增第三方 npm 依赖。
- 原始 R7.10 ZIP 未覆盖，R7.10.1 为独立增量归档。

## 新增能力

1. `buildDirectorPlan` 为每个镜头生成确定性的视觉语法：视觉模式、构图、背景家族、主体处理、色彩角色与景别。
2. 每镜生成视觉任务和镜内视觉变化节点，给后续制作环节提供可执行导演指令。
3. 新增 `auditDirectorVisualDiversity`，检查视觉模式多样性、连续模式重复、连续背景家族复用、构图重复、视觉任务缺失，以及长镜头内部变化不足。
4. `buildDirectorProductionPacket` 升级为 schemaVersion 2，携带视觉多样性审计与渲染指令，并在生产卡中暴露门禁结果。
5. 审计声明严格限定为 storyboard metadata；不声称已检查渲染像素、素材画面或人工审美。

## 变更文件

- `dsh-creative-orchestrator/lib/director.js`
- `dsh-creative-orchestrator/tests/director-production-packet.test.mjs`
- `RELEASE-R7.10.1.md`
- `VALIDATION-R7.10.1.txt`
- `USER-VIDEO-REVIEW-R7.10.1.md`

## 当前边界

视觉语法已进入导演计划和逐镜生产卡，但尚未证明 SVG/HTML/FFmpeg 的全部渲染后端都消费这些字段。视频像素级的主体识别、字幕 OCR/碰撞、镜头语义与美学评分仍需要独立的真实素材分析和人工复核。生产卡仍要求人工绑定素材与授权核对，且首镜审批门禁不变。
