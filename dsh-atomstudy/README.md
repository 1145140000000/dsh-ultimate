# dsh-ultimate-atomstudy

参考视频风格学习与评审插件：把参考片拆成可复用的节奏、色彩、镜头与转场规则，并输出可复核的证据。

## 工具

- `atomstudy_probe`：检查 ffprobe/ffmpeg 与运行环境
- `atomstudy_learn_video`：抽帧（初/中/末）、切点、运动与色彩序列，生成风格卡（`schemaVersion: 1`）
- `atomstudy_skill_pack`：把风格卡固化为 Markdown 技能文档
- `atomstudy_todo`：待办队列（未测维度自动登记）
- `atomstudy_review`：14 维自动评审
- `atomstudy_tunnel`：本地面板隧道的只读状态与启停（默认 ME Frp）
- `atomstudy_credentials`：凭据位置盘点（默认只读，不输出明文）
- `atomstudy_open`：获取本地面板地址
- `atomstudy_moodreel_distill` / `atomstudy_moodreel_compare`：参考片风格蒸馏与成片对照

## 数据与输出

- 默认输出根目录：`~/.dsh/atomstudy/out/`（可通过 `outRoot` 配置）
- 待办队列：`~/.dsh/atomstudy/todo.json`
- 分析维度实测不到时输出 `null` 并登记待办，不编造数值

## 安装与测试

见仓库根 [docs/INSTALL.md](../docs/INSTALL.md)。

```bash
npm test
bash tools/selfcheck-s1.sh /path/to/video.mp4
```

## 许可证

MIT
