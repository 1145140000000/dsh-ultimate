# DSH Ultimate 2.0 — 第四轮增量交付记录

日期：2026-11-14  
版本阶段：R4.2（分片任务索引与审批待办索引）

## 本轮修改

1. `dsh-creative-orchestrator/lib/store.js`
   - 事件日志双重限额：最多 500 条，保留事件 JSON 总量不超过 256 KiB。
   - `eventOffset` 绝对序号；旧任务缺失字段时按 0 兼容。
   - `readTaskEvents` 明确返回 `truncated`、`eventOffset`、`requestedCursor`、绝对 `nextCursor` 等字段。
   - 将 R4.1 单体索引迁移为 `task-index-v2/manifest.json` + 128 个确定性摘要分片。分片分别保存全量/状态桶/claim 候选/审批待办。
   - manifest 记录 SHA-256 分片摘要与计数；任务更新只重写所属分片和 manifest。`.task-index-v2.dirty` 中断标记使索引可从任务记录自动重建。
   - 新增 `creative_task_approval_page`，审批待办分页不再逐条读取全部任务记录。
   - 单步 output 和 checkpoint 各自 256 KiB 上限；有 output/checkpoint 的任务记录还须在 900 KiB 安全线内，底层文件 1 MiB 硬上限不变。
2. 新增 `dsh-creative-orchestrator/tests/store-retention.test.mjs`，覆盖事件裁剪、字节压缩、旧任务兼容、绝对游标、结果大小保护、索引损坏恢复。
3. 扩展 `tests/worker.test.mjs`，覆盖 Worker 执行器返回超大输出后的干净失败路径。
4. 更新 Orchestrator README、项目 README、审批说明和 R4.2 分片索引文档。

## 测试结果

- Creative Orchestrator：**60 passed / 0 failed**（含 6,000 条任务索引重建/分页压力测试、分片摘要损坏恢复、审批待办索引分页、单任务更新只改所属分片；同时覆盖跨进程并发、策略审批、Worker、索引恢复和尺寸限制）。
- SVG Motion：**4 test suites passed / 0 failed**；selfcheck 的风格预设一致性、load test、plan-shots、lint-roles 均通过。
- Atomstudy：**106 passed / 0 failed**。
- AI-PJ：**37 passed / 0 failed**。
- 全项目 JavaScript / MJS：`node --check` **66 files passed**。

## 环境限制 / 未验证项目

- 当前隔离环境没有真实 DSH web profile；SVG Motion 的 profile 组合检查提示插件未安装，Atomstudy / AI-PJ 的宿主依赖 `@deepseek-ai/schemastery`、目标 profile 安装副本与 DSH web 运行状态检查按脚本规则跳过。
- 未进行真实浏览器 UI、真实宿主模型请求和整条 AI 视频生产链端到端验收。
- 分片索引不是数据库/B-tree；分页/claim 会读取 128 个摘要分片并执行有序合并，成本仍随索引摘要总量增长。首次迁移/重建会扫描任务文件。
- 事件仍内嵌于 task JSON，但已数量/字节双限额。
- Chromium 渲染器、自动执行监督器、真正的多 Worker 并发限额仍未在本轮实现。

## 交付结论

R4.2 源码改造、Orchestrator 回归及 SVG Motion / Atomstudy / AI-PJ 的隔离环境验证均已通过，可以作为第四轮增量源码包交付；**不能据此宣称真实 DSH 宿主安装或浏览器端到端验收通过**。
