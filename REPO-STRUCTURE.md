# DSH Ultimate 3.0 仓库结构导览（开源分层）

新用户或贡献者建议按以下三层阅读，不必一上来翻完所有历史测试：

## 1. 核心主干（制作 × 分析 × 搜索）
- **`dsh-creative-orchestrator/`**（唯一安装包，单包 304 个工具 = 主包 279 + 内置模块 25；默认 `guided` 注册 24 个，`studio` 全量 304）
  - `index.js` — 插件入口、工具注册与全局日志插桩
  - `lib/rules-and-prompts.js` — 21 个可开关规则、3 档一键预设与动态精简提示词
  - `lib/studio-config-store.js` — 输出目录分类映射、Colab 配置、规则与日志持久化
  - `lib/webui-server.js` & `ui/production-dashboard.html` — 工作台后端与单源前端
  - `references/director-decision-guide.md` — 按需读取的轻量导演决策前置指南
  - `bin/dsh-studio.mjs` — 本地独立批处理 CLI（支持 `--parallel=4`）
  - **`modules/svg-motion/`**（内置模块，15 个工具）— 22 套动效工作流、20 种视觉风格、聊天 UI 模板与质量门禁
  - **`modules/atomstudy/`**（内置模块，10 个工具）— 视频蒸馏、鼓点/静音/动作分析与隧道管理

## 2. 预设、主题与文档（可选，按需使用）
- **`assets/themes/nachoneko/`**、`dsh-creative-orchestrator/assets/themes/nachoneko/` — 内置演示主题资源（开源使用时可替换为自定义主题）
- **`dsh-creative-orchestrator/assets/props/`** — 示例道具贴图
- **`OPEN-SOURCE-QUICKSTART.md`** — 小白零外部账号快速上手
- **`docs/OPEN-SOURCE-RULES-AND-PROMPTS.md`** — 动态规则开关与一段式子代理复审说明
- **`docs/DECISIONS-AND-NON-GOALS.md`** — 已确认决策与决定不做清单

## 3. 校验门禁与历史回归
- **`scripts/verify-release.mjs`** — 语法检查、单包 304 工具清单（279 + atomstudy 10 + svg-motion 15）、实时注册、UI 单源一致性门禁
- **`tests/simulated-host-plugins.test.mjs`** — 宿主热更新与生命周期模拟测试
- **`dsh-creative-orchestrator/tests/`**、`dsh-creative-orchestrator/modules/{atomstudy,svg-motion}/tests/` — 核心契约测试与按版本沉淀的回归用例（`v22–v35`、`phase1–23`）；日常改动优先运行 `verify-release.mjs --check-only` 与对应模块测试，发版前运行 `npm test`
