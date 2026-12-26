# DSH Ultimate 3.0 快速上手（开源 / 小白友好）

## 1. 最简运行（无需 GPT / Google / Colab）
DSH Ultimate 3.0 已支持大众化开关配置。没有外部大模型账号或 Colab GPU 时，只需在 Web UI「开源引导中心」中：
1. 关闭 **多 AI 协同通道**（避免 AI 浪费 Token 去考虑外部模型）。
2. 保持 **Colab 远端渲染** 为未配置/关闭（自动走本机渲染，且不影响本机 AE / Blender）。
3. 确认 **渲染输出目录**（默认本机工作区 `dsh-outputs/`，自动分为 `renders / audio / cutouts / analysis / logs`）。

## 2. 按需开关规则与个性化建议
- **基础提示**（默认开）：运镜流畅、动画丝滑、自然衔接、音画协同。
- **增强硬规则**（默认开）：可一键关闭，切换为自由创作。
- **个性化引导**（仅建议，非硬性约束）：自动配乐、自动搜索、自动解析、自动艺术字、多字体搭配。
- **一段式子代理复审**（默认开）：写完一段代码客观锐评 1 次，反馈优先级高于插件规则，修改后直接渲染。

## 3. 三大工具生态
- **制作**：`creative_studio_scene_compose` / `creative_render_execute` / `dsh-studio` CLI
- **分析**：`atomstudy_moodreel_distill`（鼓点与音频静止点）/ `atomstudy_moodreel_compare`
- **搜索**：`creative_deepseek_web_search` / `creative_asset_fetch_to_media`

## 4. 校验与测试
```bash
node scripts/verify-release.mjs --check-only
npm test
```
