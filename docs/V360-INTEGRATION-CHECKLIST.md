# V3.0.60 本地合入与回归清单（P0 / P1 / P2）

基线：`v3.0.0` → 目标补丁：`dsh-ultimate-3.0.0-fixes-v61.patch`（`package.json` 维持 `3.0.0` 基线）。

## P0 · 必做验证与发版阻断项

- **补丁预检与应用**（在含完整 `assets/` 的本地仓根目录）：
  ```bash
  git apply --check dsh-ultimate-3.0.0-fixes-v61.patch
  git apply dsh-ultimate-3.0.0-fixes-v61.patch
  ```
- **镜像与契约回归**：
  - `node scripts/sync-ui-mirrors.mjs --check`（校验 `dsh-creative-orchestrator/ui/` 与根 `ui/` 9 个文件字节一致）
  - `node scripts/verify-release.mjs --check-only`（校验语法、单包 `1 plugin`（含内置 atomstudy/svg-motion 模块）、`304` 清单工具 / `304` 实注册、`threeBundled=false`、5 主题与 4 份 `dynamic-config`）
- **占位拦截闸门核验**：
  - `dsh-creative-orchestrator/lib/anti-ppt-gate.js`（`detectPlaceholderMarkers` / `evaluateAntiPptGate`）
  - `dsh-creative-orchestrator/lib/stage-motion-telemetry.js`（扫描真实 HTML 可见文案与元数据，拦截 `VIDEO PLACEHOLDER` / `PLACEHOLDER` / `TBD` / `TODO` / `待替换素材`）
- **安全与密钥**：
  - 吊销此前在对话或临时配置中粘贴过的旧 Token / 密钥，确保工作区与 Git 历史无明文凭据。

## P1 · 核心动效与真实出片回归

- **3D 运镜预设与配方**：
  - `dsh-creative-orchestrator/lib/camera-3d-rig.js`（`CAMERA_3D_PRESETS`: `dolly-orbit-3d`、`ref-3d-camera-move` 基于 `3d摄像机运镜.mp4` 实测光流）
  - `dsh-creative-orchestrator/ui/preset-showcase.html`（保留原有 21 套配方，新增 `pastel-scrapbook-amv`、`noir-magenta-lyric`、`canvas-meta-editor`、`cinema-trailer-95`）
- **零依赖 CDP + 声画混流出片回归**（用真实透明抠图 PNG 替换示例占位图）：
  ```bash
  node dsh-creative-orchestrator/bin/dsh-studio.mjs scaffold-stage \
    --preset ref-clock-matchcut --motion-profile zoom-through-hero \
    --duration 4 --layers '{"bg":"./assets/bg.png","hero":"./assets/hero.png"}' \
    --out ./out/stage.html --auto-audit
  node scripts/capture-stage-frames.mjs --engine auto --with-audio \
    --stage ./out/stage.html --out-dir ./out/frames --mp4 ./out/render.mp4 \
    --duration 4 --fps 24
  ffprobe -v error -show_entries stream=codec_type,codec_name,width,height,duration,nb_frames ./out/render.mp4
  ```
- **单元与集成测试**：
  - `node --test dsh-creative-orchestrator/tests/v360-camera-presets-and-placeholder-gate.test.mjs`
  - `node --test dsh-creative-orchestrator/tests/v35*.test.mjs`

## P2 · 仓库整洁度与发版准备

- **锁文件与 CI**：在本地仓执行 `npm install --package-lock-only` 生成 `package-lock.json` 并提交，固定依赖树。
- **历史归档瘦身**：参考 `docs/REPO-CLEANUP-PLAN.md`，评估将根目录旧 `OPTIMIZATION-LOG-R*.md` 与历史补丁归档到 `docs/history/` 或 Git Release 附件。
- **`v3.1.0` Release 准备**：参考 `docs/RELEASE-CHECKLIST-v3.1.0.md`，确认真实端到端样片验收后再打 Tag 发布。
