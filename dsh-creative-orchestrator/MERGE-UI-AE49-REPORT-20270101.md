# MERGE-UI-AE49-REPORT-20270101（材料包 G6：`script-to-film` 文案成片 + `distilled-videos` 流水线）

## 1. 改动范围与构建信息
- **仅修改 1 个文件**：`ui/production-dashboard.html`（单份沙箱镜像路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`）。
- 大小变化：`407,547` B → `420,707` B（`+13,160` B）。
- SHA256：`f715c6a5b71c0537ed9fd4a31d17ba13765ff22dc78bde25d62fddf4a6208088`
- 构建标记递增：`3.0.0-20270101-ae48` → `3.0.0-20270101-ae49`（`aeTitle` 与 `#dshMg1Workbench` 标题同步为 `20270101-ae49`）。
- `getMg1PresetConfig()` schema 升至 **`dsh.mg1-g6.ae-distill.v6`**，完整保留 `mechanisms`（M-G1）+ `p1Mechanisms`（G2）+ `g3Recipes`（G3）+ `g4Systems`（G4）+ `g5Style3d`（G5）并新增 `g6ScriptToFilm`（G6）。
- 护栏：零新增 `innerHTML`/`outerHTML`/`document.write`，AE JS `will-change=0` / CSS `=1`，`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`；`ae20`–`ae48` 全部机制零回退（含 `pill` 修复）。
- 许可声明：`script-to-film` MIT 口径 / 字体 OFL 1.1 口径；仅学机制独立实现，无他人范例文案或素材。

## 2. G6 七组机制与量化验收摘要
新增 4 个 UI 控件（`#mg1G6RenderRoute`、`#mg1G6KeyFrameApproved`、`#mg1G6SeekSec`、`#mg1G6BlindThreshold`）及 `#mg1G6LiveDemoStrip` 原创文案 Demo（《光影折痕》）：

1. **验收门（无字幕盲测 `evaluateG6BlindTestGate`）**：核心问句“盖住字幕观众还想不想看”；确定性打乱顺序 `['s04','s01','s05','s02','s03']`，阈值 `0.65` 下准确打回低辨识度镜头 `redrawIds=['s03']`（`passed=false`）。
2. **画风三选一防同质化（`proposeG6StyleOptions`）**：联动 `G5_STYLE_REGISTRY`，避开最近 3 条历史画风/主色，输出 3 套不同流派：`stepped-cel-ink` / `iso-bauhaus-blocks` / `dither-voxel-retro`（`allDistinct=true`）。
3. **按物体代码/生图分工（`classifyG6RenderSplit`）**：字墙/波形/路径/光束/海面 → `code`；人物特写/厚重道具/手工材质 → `imageGen`；强制 `forbidWholeImageZoom=true` 并列明抠图/切零件/景深拆层补洞重打光。
4. **生图提示词规格与定调图流程（`buildG6ImageGenSpec`）**：均匀漫射光无侧光、材质写死防塑料、纯绿幕 `#00C838` 无影；仅第 1 张定调图通过后解锁其余镜（`false → canGenerateRemainingShots=false`，`true → true`）。
5. **节奏与确定性规格（`evaluateG6PacingAndExport`）**：每 `5` 镜抽帧交卷并强制返工最弱镜（`weakestShotId='s03'`）、先出关键三镜（`opening`/`climax`/`ending`）、BPM/重音/高潮波形同步、确定性 `seek(t)` 无随机无 CSS 动画、导出规格登记 `1920x1080` `30fps` `MP4` + `3:4`/`4:3` 双封面（不导出大文件）。
6. **分镜规格表（`buildG6Storyboard`）**：精确到 `0.1s`；三条线索贯穿（`scaleContrast`/`humanSilhouetteVoid`/`earlyAccentColorReveal`）；`5` 镜求和一致（代码 `2` + 生图 `1` + 混合 `2` = `5`），生图资产 `4` 张。
7. **`distilled-videos` 流水线（`getG6DistilledPipeline`）**：分工、4 种渲染路线选择、PPT 感五招反制（大字/留白/层级/动效/节奏）全部落成检查项。

## 3. 回归与语法检查
- `node --check` 实校验：`7` 个内联脚本块（含 ESM）+ `19` 个外部 JS（排除 `dsh-data-shard-0.js`）+ 动态 `srcdoc` `<script>` 零 `SyntaxError`。
- `ae20`–`ae48` 回归全绿（含 G3 9 配方、G4 5 组机制、G5 8 组机制、`reduced-motion`、`pill` 修复）。

## 4. 硬基线排除与本地双镜像同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
unzip -o dsh-merge-ui-ae49-20270101.zip -d /tmp/dsh-ae49-unpack
cp /tmp/dsh-ae49-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: f715c6a5b71c0537ed9fd4a31d17ba13765ff22dc78bde25d62fddf4a6208088
```
