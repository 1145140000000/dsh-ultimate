# 部署与回滚（历史参考）

> 本文档对应早期 2.0 阶段的部署笔记，当前推荐流程已整理在 [INSTALL.md](./INSTALL.md)。下文保留一些排查要点供参考。

## 部署前

1. 备份活动 profile 的 `package.json`、`pnpm-lock.yaml` 与 `cordis.patch.yml`。
2. 保留 `~/.dsh/creative-orchestrator/`、`~/.dsh/atomstudy/` 等用户数据，不要用发行包覆盖。
3. 使用 DSH 原有插件管理流程只安装或刷新单包 `dsh-ultimate-creative-orchestrator`（atomstudy/svg-motion 为内置模块；旧独立包须先卸载并删 profile 对应行，见 INSTALL.md 第 7 节），然后重启宿主。

## 验证

- 默认 `guided` 模式注册 24 个工具（8 + 1 + 15）；`studio` 模式注册全部 304 个工具（279 + 10 + 15）。
- `creative_task_create` → `creative_task_claim` → `creative_task_step_update(running)` → `creative_task_checkpoint` → `creative_task_heartbeat` → `creative_task_release`：检查租约与检查点持久化。
- 通过显式注入 `executeStep` 的 `createWorker()` 跑通无副作用测试任务；有 checkpoint 的任务必须提供 `resumeStep` 才能恢复。
- 使用显式配置的 provider/model 调用 `creative_director_decide`；不可用时应返回 `degraded`。
- 将 `mediaRoots` 设为明确允许的本地目录后调用 `creative_media_inspect`，再把真实 evidence 交给 `creative_visual_qa`；缺失字段保持 incomplete。
- 用 `creative_timeline_validate` 检查轨道区间，用 `creative_prompt_version` 保存提示词版本。
- 注册表 `/api/dsh-creative-orchestrator/plugins` 返回 200 且含 `webUi` 字段；`/api/dsh-creative-orchestrator/diagnostics` 可达；`creative_setup_diagnose` 的 `toolRegistration.registrationComplete === true`。

## 数据目录

默认 `~/.dsh/creative-orchestrator/`，包含 `jobs/`、`knowledge/`、`prompts/`、`assets/` 等。目录权限 0700、JSON 文件 0600。可通过插件 `dataRoot` 覆盖；媒体访问需另行设置 `mediaRoots: ["/absolute/path/to/media"]`。

## 回滚

1. 停用并移除本插件的 bundle 行（`id: dsh-creative-orchestrator`）。
2. 恢复部署前备份的 profile 配置与锁文件。
3. 不自动删除用户数据目录。
4. 重启宿主后，确认 `dsh --profile web --dump-config` 中不再包含 `dsh-ultimate-`。

## 排查要点

- `cordis.patch.yml` 的 `- insert:` 条目应与插件 `Config` 字段一致；不一致会导致插件激活失败且工具不注册。
- 若宿主日志出现 `"did not activate"`，检查 `name` 是否与 package.json 包名一致、依赖是否安装完整。
- 插件包内 `cordis.patch.yml` 与 index.js 的 `Config` 同步变化，不要只手改其中一侧。
