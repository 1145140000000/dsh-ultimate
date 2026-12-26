# 安装、配置与回滚

本文档说明如何把 DSH Ultimate 的三个插件包安装进 DeepSeek Harness（DSH）profile，并验证、回滚。

## 1. 前置条件

- Node.js **>= 20**（与 DSH 宿主同一运行时）
- 已初始化可用的 DSH profile（下文以 `web` 为例）
- 可选系统工具：
  - `ffmpeg` / `ffprobe`：媒体预检、分析、合成与响度处理
  - Chromium / Google Chrome：逐帧网页渲染（可用 `DSH_CHROMIUM_PATH` 指定）
  - Blender 5.x：3D 渲染（可选）
  - Python 3：仅用于 CI 校验生成的 `bpy` 脚本语法

## 2. 安装三个插件包

三个包均为 DSH bundle 插件，各自包含 `cordis.patch.yml`：

| 包目录 | 包名 |
| --- | --- |
| `dsh-creative-orchestrator` | `dsh-ultimate-creative-orchestrator` |
| `dsh-svg-motion` | `dsh-ultimate-svg-motion` |
| `dsh-atomstudy` | `dsh-ultimate-atomstudy` |

任选一种方式：

### 方式 A：DSH Web UI 插件管理器

在插件管理界面选择从本地目录/包安装，依次安装上述三个目录（或打包后的 tarball）。

### 方式 B：DSH CLI

```bash
REPO=/abs/path/to/dsh-ultimate
dsh plugin --profile web add "file:$REPO/dsh-creative-orchestrator"
dsh plugin --profile web add "file:$REPO/dsh-svg-motion"
dsh plugin --profile web add "file:$REPO/dsh-atomstudy"
dsh plugin --profile web add "file:$REPO/engine/dsh-audio-engine"   # 可选，音频引擎独立包
```

> `dsh plugin` 会把参数转发给 profile 目录下的 pnpm。若你的环境没有全局 pnpm，可先在 profile 目录用 corepack/npm 安装，或改用方式 A。

### 方式 C：手工链接（开发调试）

```bash
PROFILE_DIR="${DSH_HOME:-$HOME/.dsh}/profiles/web"
ln -s "$REPO/dsh-creative-orchestrator" "$PROFILE_DIR/node_modules/dsh-ultimate-creative-orchestrator"
ln -s "$REPO/dsh-svg-motion"            "$PROFILE_DIR/node_modules/dsh-ultimate-svg-motion"
ln -s "$REPO/dsh-atomstudy"             "$PROFILE_DIR/node_modules/dsh-ultimate-atomstudy"
```

同时把 `dsh-creative-orchestrator/package.json` 的运行时依赖装入 profile（`three`、`gsap`、`animejs`、`matter-js`、`roughjs`、`lottie-web`、`@fontsource/*`）：

```bash
cd "$PROFILE_DIR" && pnpm install
```

## 3. 配置 bundle 装配行

检查 profile 的 `cordis.patch.yml` 是否已由安装器合并三个插件的 `- insert:` 条目。若没有，手动把下面三个文件中 `- insert:` 段复制进去（不要覆盖其它已有配置）：

- `dsh-creative-orchestrator/cordis.patch.yml`
- `dsh-svg-motion/cordis.patch.yml`
- `dsh-atomstudy/cordis.patch.yml`

行 `id` 用于 Loader 寻址，`name` 必须与安装后在 profile 中解析到的包名一致（即上面的 `dsh-ultimate-*`）。`config` 字段须与各包 `index.js` 中的 `Config` schema 一致。

## 4. 依赖：`@deepseek-ai/schemastery`

`dsh-svg-motion` 与 `dsh-atomstudy` 通过 `peerDependencies` 声明宿主的 `@deepseek-ai/schemastery`（`>=3.19.0 <4.0.0`）。如果插件激活报找不到该模块，把宿主自带的包链接到 profile / 插件目录：

```bash
DEEPSEEK_ROOT="$(npm root -g)/@deepseek-ai/dsh"
mkdir -p "$PROFILE_DIR/node_modules/@deepseek-ai"
ln -s "$DEEPSEEK_ROOT/node_modules/@deepseek-ai/schemastery" "$PROFILE_DIR/node_modules/@deepseek-ai/schemastery"
# 若插件目录下也有 node_modules/@deepseek-ai：
# ln -s "$DEEPSEEK_ROOT/node_modules/@deepseek-ai/schemastery" "$REPO/dsh-svg-motion/node_modules/@deepseek-ai/schemastery"
```

实际路径以你安装 DSH 的位置为准。

## 5. 重启与验证

安装/移除 bundle 或修改 `cordis.patch.yml` 后需重启宿主进程：

```bash
# systemd 用户服务（按你的实际服务名）
systemctl --user restart dsh-web
# 或在你的管理方式下停止并重新启动 dsh web
```

验证：

```bash
# profile 配置中能看到三个插件
dsh --profile web --dump-config | grep -n "dsh-ultimate-"

# 仓库级语法 / 清单 / 同步校验
node scripts/verify-release.mjs --check-only
```

在 DSH 会话中可调用 `creative_setup_status` 或 `creative_studio_doctor` 检查工具注册与外部依赖状态。

## 6. 数据目录与权限

- 默认数据目录：`~/.dsh/creative-orchestrator/`（任务、知识、提示词、素材元数据等），目录权限 0700、JSON 文件 0600。
- 可通过插件 config `dataRoot` 覆盖；不要指向共享或不可信目录。
- 媒体工具只能访问 `mediaRoots` 配置中的绝对路径目录；**不要**把 `/` 或家目录整体加入白名单。
- 插件不内置、不读取任何 API Key；模型调用走宿主注入的 `ctx.llm`。

## 7. 卸载与回滚

1. 在 DSH Web UI 插件管理器中停用/移除三个包，或执行 `dsh plugin --profile web remove <包名>`。
2. 从 profile 的 `cordis.patch.yml` 中删除对应 `- insert:` 条目。
3. 重启宿主进程。
4. 卸载代码不会自动删除 `~/.dsh/creative-orchestrator/`、`~/.dsh/atomstudy/` 等用户数据；如需清除请手动备份后删除。

如保留了安装前的 profile 备份（`package.json`、`pnpm-lock.yaml`、`cordis.patch.yml`），可按备份恢复后重启。

## 8. 可选外部能力

- **Three.js 离线库**：发行包默认不内置 UMD 文件；离线环境可将文件放入 `dsh-creative-orchestrator/assets/libs/` 并生成 `manifest.json`，或联网运行 `bootstrapMotionLibraries()`。
- **联网搜索/素材抓取**：需要宿主提供搜索能力或相应配置；未配置时会明确返回不可用/降级状态。
- **远程渲染**：Colab / 远端 worker 为可选能力，需用户自行配置。
