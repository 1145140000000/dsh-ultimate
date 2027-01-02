# 贡献指南

感谢你愿意改进 DSH Ultimate！提交 Issue 或 Pull Request 前请先读本文件。

## 开发环境

- Node.js **>= 20**（ESM，无需构建步骤）
- Python **>= 3.10**（仅用于校验 Blender `bpy` 脚本语法）
- 可选：FFmpeg / FFprobe、Chromium / Chrome、Blender 5.x（用于真实媒体与渲染能力）

```bash
git clone https://github.com/1145140000000/dsh-filmworks.git
cd dsh-filmworks
node scripts/verify-release.mjs --check-only   # 语法、清单、UI 同步、跨包引用
npm test                                        # 全量分层测试
```

## 改动约定

1. **保持零强制构建**：插件源码是原生 ESM；不要引入需要编译步骤的运行时依赖。
2. **诚实降级**：外部能力（FFmpeg、Chromium、Blender、联网搜索、模型路由）缺失时必须返回明确的错误/降级状态，禁止伪造数据或静默占位。
3. **安全边界**：媒体文件访问必须受 `mediaRoots` 白名单约束；使用 `spawn` 参数数组，不拼接 shell 字符串；不读取或记录宿主凭据。
4. **同步副本**：部分 UI/主题文件在多个目录间保持一致（如 `ui/` 与 `dsh-creative-orchestrator/ui/`）。修改后运行 `node scripts/verify-release.mjs --check-only`，它会检查 parity。
5. **测试**：新增行为请补测试；不要为了让测试通过而删除断言。CI 会以 Node 20 运行全量测试。
6. **提交信息**：使用简洁的祈使句，例如 `fix(render): guard missing ffmpeg binary`。

## 提交 Pull Request

- 从 `main` 拉分支，PR 保持聚焦、单一主题。
- 说明动机、改动内容、验证命令与结果；涉及界面变化时附截图或录屏。
- 确认 `node scripts/verify-release.mjs --check-only` 与相关测试通过。
- 新依赖或新素材须注明许可证，并在 `ATTRIBUTIONS.md` 中登记。

## 行为准则

参与本项目即表示你同意遵守 [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md)。
