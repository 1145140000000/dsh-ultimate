# 安装、配置与回滚

本文档说明如何把 DSH Ultimate 的**单个插件包** `dsh-ultimate-creative-orchestrator` 安装进 DeepSeek Harness（DSH）profile，并验证、升级、回滚。atomstudy（参考视频蒸馏）与 svg-motion（动效技能/预设）是该包的内置模块（`modules/{atomstudy,svg-motion}`），随主包一起装配，**不要单独安装**；旧独立包 `dsh-ultimate-atomstudy` / `dsh-ultimate-svg-motion` 已删除。

## 1. 前置条件

- Node.js **>= 20**（与 DSH 宿主同一运行时）
- 已初始化可用的 DSH profile（下文以 `web` 为例）
- 可选系统工具：
  - `ffmpeg` / `ffprobe`：媒体预检、分析、合成与响度处理
  - Chromium / Google Chrome：逐帧网页渲染（可用 `DSH_CHROMIUM_PATH` 指定）
  - Blender 5.x：3D 渲染（可选）
  - Python 3：仅用于 CI 校验生成的 `bpy` 脚本语法

## 2. 安装单个插件包

只有一个 DSH bundle 插件包，包含 `cordis.patch.yml` 与内置模块：

| 包目录 | 包名 | 内置模块 |
| --- | --- | --- |
| `dsh-creative-orchestrator` | `dsh-ultimate-creative-orchestrator` | `modules/atomstudy`（10 工具）、`modules/svg-motion`（15 工具） |

任选一种方式：

### 方式 A：DSH Web UI 插件管理器

在插件管理界面选择从本地目录/包安装，只安装 `dsh-creative-orchestrator` 这一个目录（或打包后的 tarball）。

### 方式 B：DSH CLI

```bash
REPO=/abs/path/to/dsh-ultimate
dsh plugin --profile web add "file:$REPO/dsh-creative-orchestrator"
dsh plugin --profile web add "file:$REPO/engine/dsh-audio-engine"   # 可选，音频引擎独立包
```

> `dsh plugin` 会把参数转发给 profile 目录下的 pnpm。若你的环境没有全局 pnpm，可先在 profile 目录用 corepack/npm 安装，或改用方式 A。

### 方式 C：手工链接（开发调试）

```bash
PROFILE_DIR="${DSH_HOME:-$HOME/.dsh}/profiles/web"
ln -s "$REPO/dsh-creative-orchestrator" "$PROFILE_DIR/node_modules/dsh-ultimate-creative-orchestrator"
```

同时把 `dsh-creative-orchestrator/package.json` 的运行时依赖装入 profile（`three`、`gsap`、`animejs`、`matter-js`、`roughjs`、`lottie-web`、`@fontsource/*`）：

```bash
cd "$PROFILE_DIR" && pnpm install
```

## 3. 配置 bundle 装配行

检查 profile 的 `cordis.patch.yml` 是否已由安装器合并本插件的一条 `- insert:` 条目。若没有，手动把 `dsh-creative-orchestrator/cordis.patch.yml` 中 `- insert:` 段复制进去（不要覆盖其它已有配置）。

profile 里只应有这一条（`id: dsh-creative-orchestrator`，`name: 'dsh-ultimate-creative-orchestrator'`）；不要再加 `dsh-atomstudy` / `dsh-svg-motion` 行——内置模块由主包 `apply` 统一装配，设置页已并入 Creative Studio。行 `id` 用于 Loader 寻址，`name` 必须与安装后在 profile 中解析到的包名一致。`config` 字段须与包 `index.js` 中的 `Config` schema 一致（内置模块子配置在 `config.atomstudy` / `config.svgMotion` 下）。

## 4. 依赖：`@deepseek-ai/schemastery`

本包（含内置模块）通过 `peerDependencies` 声明宿主的 `@deepseek-ai/schemastery`（`>=3.19.0 <4.0.0`）。如果插件激活报找不到该模块，把宿主自带的包链接到 profile / 插件目录：

```bash
DEEPSEEK_ROOT="$(npm root -g)/@deepseek-ai/dsh"
mkdir -p "$PROFILE_DIR/node_modules/@deepseek-ai"
ln -s "$DEEPSEEK_ROOT/node_modules/@deepseek-ai/schemastery" "$PROFILE_DIR/node_modules/@deepseek-ai/schemastery"
# 若插件目录下也有 node_modules/@deepseek-ai：
# ln -s "$DEEPSEEK_ROOT/node_modules/@deepseek-ai/schemastery" "$REPO/dsh-creative-orchestrator/node_modules/@deepseek-ai/schemastery"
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
# profile 配置中只能看到一个插件行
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

## 7. 从旧三包布局升级（实机）

旧版本装过独立包 `dsh-ultimate-atomstudy` / `dsh-ultimate-svg-motion` 的机器，按顺序处理（不要只覆盖主包就重启，旧行残留会导致重复注册/激活失败）：

1. 卸载旧独立包：`dsh plugin --profile web remove dsh-ultimate-atomstudy` 与 `dsh plugin --profile web remove dsh-ultimate-svg-motion`（或在 Web UI 插件管理器中移除这两个包）。
2. 编辑 profile 的 `cordis.patch.yml`，删掉 `id: dsh-atomstudy` 与 `id: dsh-svg-motion` 两条 `- insert:` 条目，只保留 `id: dsh-creative-orchestrator` 一条。
3. 安装/刷新单包：`dsh plugin --profile web add "file:$REPO/dsh-creative-orchestrator"`。
4. 重启宿主，按第 5 节验证：`--dump-config` 只剩一行 `dsh-ultimate-creative-orchestrator`；studio/full 工具面 304 个（主包 279 + atomstudy 10 + svg-motion 15），guided 24 个（8 + 1 + 15）。
5. 用户数据不用动：`~/.dsh/creative-orchestrator/`、`~/.dsh/atomstudy/` 等目录原样保留。

## 8. 卸载与回滚

1. 在 DSH Web UI 插件管理器中停用/移除本包，或执行 `dsh plugin --profile web remove dsh-ultimate-creative-orchestrator`。
2. 从 profile 的 `cordis.patch.yml` 中删除 `id: dsh-creative-orchestrator` 的 `- insert:` 条目。
3. 重启宿主进程。
4. 卸载代码不会自动删除 `~/.dsh/creative-orchestrator/`、`~/.dsh/atomstudy/` 等用户数据；如需清除请手动备份后删除。

如保留了安装前的 profile 备份（`package.json`、`pnpm-lock.yaml`、`cordis.patch.yml`），可按备份恢复后重启。

## 9. 可选外部能力

- **Three.js 离线库**：发行包默认不内置 UMD 文件；离线环境可将文件放入 `dsh-creative-orchestrator/assets/libs/` 并生成 `manifest.json`，或联网运行 `bootstrapMotionLibraries()`。
- **联网搜索/素材抓取**：需要宿主提供搜索能力或相应配置；未配置时会明确返回不可用/降级状态。
- **远程渲染**：Colab / 远端 worker 为可选能力，需用户自行配置。
