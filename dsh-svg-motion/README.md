# dsh-ultimate-svg-motion · SVG 动效工坊

把「SVG / HTML 动效设计与科普叙事工作流」做成宿主级 DSH bundle 插件：技能正文注入系统提示词，并配一组确定性工具与可开关的设置页。

## 组成

| 文件 | 职责 |
| --- | --- |
| `index.js` | 宿主半边：Config schema、技能段注入、工作流工具、设置桥 |
| `distill.js` | 参考片采样计划 / 需求提取 / 三件套生成 |
| `styles.js` + `presets/` | 风格（26 套）与节奏（4 套）预设库 |
| `art-direction.js` | 任务驱动的艺术指导决策 |
| `aesthetic-director.js` / `design-system.js` | 审美导演与设计系统 |
| `transitions.js` | 转场预设 A–M |
| `bridge.js` | `/api/dsh-svg-motion-settings` 设置路由 |
| `client.js` | 设置页与状态胶囊 |
| `chat-ui-presets.js` / `ae-workflow-catalog.js` | 聊天 UI 主题与 AE 导演工作流目录 |
| `skill/` | 注入的技能正文（order 9500 / 9600） |
| `locale/` | 插件卡片中英文文案 |

## 工具

- `svg_motion_style`：列出/匹配/应用风格与节奏预设
- `svg_motion_brief`：生成设计简报与参数预设
- `svg_motion_art_direction`：生成可审查的艺术指导
- `svg_motion_storyboard`：生成分镜表并检查连续性
- `svg_motion_transition`：查询转场预设
- `svg_motion_plan`：结构化执行计划（可用时调用宿主模型，否则确定性降级）
- `svg_motion_reference_catalog`：查询参考片档案与审美预设
- `svg_motion_chat_ui`：编译聊天 UI 主题为可渲染 HTML（支持 Gemini / 微信 / QQ / ChatGPT / Discord / iMessage）
- `svg_motion_score`：14 维审美与制作验收
- `svg_motion_task` / `svg_motion_prompts` / `svg_motion_profile` 等辅助工具

## 安装与配置

见 [INSTALL.md](./INSTALL.md) 与仓库根 [docs/INSTALL.md](../docs/INSTALL.md)。主要开关包括 `masterEnabled`、`enableSkill`、`enableWorkflowTools`、`enableDistill`、`enableAestheticGate` 等，可在设置页实时调整。

## 测试

```bash
npm test
bash tools/selfcheck.sh
```

## 已知边界

- 不联网、不调用外部 API；如工具需要模型规划，由宿主 `ctx.llm` 提供，缺失时返回明确降级结果。
- 客户端设置页文案当前以中文为主。

## 许可证

MIT
