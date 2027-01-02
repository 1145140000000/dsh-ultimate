# DSH Merge UI `20270101-ae72` 交付报告（HW2：视频制作相关配置引导与连接测试）

- **构建标记**：`3.0.0-20270101-ae72`（`20270101-ae71` 残留 `0`，现存 `20270101-ae72` 共 `18` 处）
- **改动文件**：`ui/production-dashboard.html`（只改前端，未改后端 `lib`）
  - 大小：`758,176` B → `784,924` B（`+26,748` B）
  - SHA256：`1ed99a7b98e47fcb0631f4d7e4b5a33afd074ee0d193d04823a2b08f438b9095`
- **硬基线排除**：已严格排除 `ui/dsh-data-shard-0.js`（保留用户本地 `hf*` 三 ID 修复版为唯一权威基线）
- **范围确认**：已按用户要求排除 **FRP 内网穿透**（`frp` 计数为 `0`）。

## 核心变更摘要（并入既有 `#configGuidePanel`）
1. **统一视频制作配置引导区（`#hw2ConfigGuideSection`，#26）**：每类区块均含可折叠白话 `<details class="hw2-tutorial">` 教程、独立「保存」/「测试」按钮与真实结果三态（`成功` / `失败` / `未配置`，外加 `离线` 降级）；全部持久化与测试复用既有 `/api/studio/config-guide` 与 `/api/studio/config-guide/test`（经 `DSHDashboardBridge.post` CSRF 封装）。
2. **#1 Colab 渲染配置引导**：3 步小白教程、保存/测试连接按钮、一键跳转既有 Colab 实时面板（不另起重复轮询）。
3. **#2 音源 / BGM 配置 + 拖拽 JS 音源脚本区**：支持 `network` / `link` / `local-file` / `drag-js` 模式切换；新增拖拽/选择 `.js`/`.mjs` 区域（校验扩展名与 `≤ 2 MB` 上限，计算 SHA-256 元数据回填，**绝不 `eval`/`new Function`/执行用户脚本**）。
4. **#4 短视频解析脚本自选**：内置模板选择下拉（`user-custom-path` / `meta-only-parser` / `ytdlp-wrapper-ref`）、说明文字、可选参数/自定义路径输入、保存与测试解析按钮。
5. **#5 远程渲染 SSH 配置 + 测属性**：显式安全提示（不采集/不保存明文密码，走 SSH 密钥或系统安全凭据通道）；点击「测属性」渲染结构化硬件结果表（`SSH 横幅/TCP`、`GPU`、`CPU`、`内存`、`FFmpeg`），后端未返回字段诚实标注缺口。

## 发现的后端接口缺口清单（未改后端，绝不造假数据）
1. **无独立 `module-config` API**：当前前端仅存在 `/api/studio/config-guide` 与 `/api/studio/config-guide/test`（`module-config` grep 为 `0`）；本包已复用 `/api/studio/config-guide`。
2. **无 JS 音源脚本上传端点**：拖入 `.js`/`.mjs` 仅在前端校验扩展名/大小并计算 SHA-256 元数据回填 `#cgAudioFile` / `#cgAudioSha`，`uploadedToBackend: false`，待后端提供安全上传与登记端点。
3. **短视频解析自定义参数持久化字段缺口**：既有 `collectConfigGuide().shortVideo` 仅持久化 `scriptId` / `scriptName` / `scriptSha256`，不含 `params` 自定义参数字段，需后端 schema 扩展后同步持久化。
4. **SSH 远程硬件属性字段缺口**：既有 `#configGuidePanel` 注释说明 `remote-ssh` 测试仅做 TCP/SSH 横幅探测不登录，未返回 `GPU` / `CPU` / `内存` / `FFmpeg` 真实硬件字段；前端已在缺失时标注「未返回（接口待接通/字段缺口）」。

## 验证与环境说明
- `verify_ae72.mjs`：通过（`HW2_DESIGN_SPEC_ZERO_FRP_AND_GUARDRAILS_OK`、`HW2_IDS_OK: 31 unique IDs, 0 collisions, 0 nested cards`、`SYNTAX_OK: 9 inline blocks + 19 external JS`、`HW2_JS_DROPZONE_SAFETY_OK`、`HW2_SHORT_VIDEO_PRESET_OK`、`HW2_THREE_STATES_DEGRADE_AND_SSH_GAP_OK`、`CONSOLE_ERRORS: 0`、`ALL_AE72_CHECKS_PASSED`）。
- `verify_ae71_for_ae72.mjs` 回归：通过（`ALL_AE71_CHECKS_PASSED`、`CONSOLE_ERRORS: 0`）。
- 护栏计数：`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、`var G5_STYLE_REGISTRY =` 为 `1`、`FRP=0`。
- **截图环境说明**：沙箱内无 `playwright` 包且 `/usr/bin/chromium --headless=new` 此前在容器内超时退出，本回合未重试阻塞截图，待用户本地 Playwright/Chromium 真机环境补充截图与联调。

## 沙箱镜像与本地同步命令
- 沙箱单份镜像：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`
- 本地双镜像同步：
```bash
cp ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
```
