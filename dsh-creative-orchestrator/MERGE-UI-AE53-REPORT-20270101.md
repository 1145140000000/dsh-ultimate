# MERGE-UI-AE53-REPORT-20270101（材料包 G10：抖音/X/B站条目 + `cinetic` / `openfilm` 前端提示）

## 1. 改动范围与构建信息
- **仅修改 1 个文件**：`ui/production-dashboard.html`（单份沙箱镜像路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`）。
- 大小变化：`457,764` B → `466,006` B（`+8,242` B）。
- SHA256：`092e81c74d7fe75b033e719c66a4e7767b78270e70094d7c23fffd032023a53f`
- 构建标记递增：`3.0.0-20270101-ae52` → `3.0.0-20270101-ae53`（`aeTitle` 与 `#dshMg1Workbench` 标题同步为 `20270101-ae53`）。
- `getMg1PresetConfig()` schema 升至 **`dsh.mg1-g10.ae-distill.v10`**，完整保留 M-G1 + G2–G9 并新增 `g10CreatorPipeline`。
- 护栏：零新增 `innerHTML`/`outerHTML`/`document.write`，AE JS `will-change=0` / CSS `=1`，`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`；`ae20`–`ae52` 全部机制零回退（含 `pill` 修复）。

## 2. G10 六组机制与量化验收摘要
新增 5 个 UI 控件（`#mg1G10BeatMode`、`#mg1G10ClipSec`、`#mg1G10VisualMode`、`#mg1G10FrameT`、`#mg1G10EpisodeCount`）及 `#mg1G10LiveDemoStrip` 联动演示条：

1. **脑/手/眼/腿四区流水线（`getG10FourZonePipeline`）**：四区职责、三原则（原话对原文 / 人眼扫不到交机器 / 发完回读）与 `4` 项回读清单齐备。
2. **卡点三模式优先级（`evaluateG10BeatSyncMode`）**：`reference-cut > manual-marker > drum-detect`（纯鼓点标 `recommended=false` 与警告）；`0.4s` 片段自动加 `autoFadeOutSec=0.1`、抠像不透明度 `0.5`、吸入转场 `0.5s`。
3. **文字分屏 / 3D 轮播 / 太极阵（`evaluateG10VisualModes`）**：5 段竖屏文字分屏、Y 轴 `0°→-360°` 环形轮播、SVG stroke 生长发光太极阵。
4. **透明人 5 步工具链依赖检查（`validateG10InvisibleChain`）**：`Roto粗抠 → 跟踪反转蒙版 → 内容识别填充 → 置换图折射 → 透明度关键帧`；缺步报错（实测 `missingSteps=3`），乱序报错（`outOfOrder=true`）。
5. **`cinetic` / `openfilm`（`evaluateG10CineticOpenfilm`）**：`pace review`（`2.38` 词/s）+ 逐词对齐（`t=1.0s → "节奏"`）+ `frame(t)` 确定性一致 + `reduced-motion` 静态帧。
6. **分布式命令法（`evaluateG10DistributedScript`）**：`synopsis → outline → episode-shot-script`，`5` 集估算 `6,800` tokens（预算 `32,000`）。

## 3. 回归与语法检查
- `node --check` 实校验：`7` 个内联脚本块（含 ESM）+ `19` 个外部 JS（排除 `dsh-data-shard-0.js`）+ 动态 `srcdoc` `<script>` 零 `SyntaxError`。
- `ae20`–`ae52` 回归全绿（含 G3–G9、`reduced-motion`、`pill` 修复）。

## 4. 硬基线排除与本地双镜像同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
unzip -o dsh-merge-ui-ae53-20270101.zip -d /tmp/dsh-ae53-unpack
cp /tmp/dsh-ae53-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: 092e81c74d7fe75b033e719c66a4e7767b78270e70094d7c23fffd032023a53f
```
