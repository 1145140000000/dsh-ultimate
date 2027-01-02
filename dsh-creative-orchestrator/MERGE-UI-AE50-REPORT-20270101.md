# MERGE-UI-AE50-REPORT-20270101（材料包 G7：国风系列 — 线稿上色 / 分镜四规矩 / 引爆四件套 / 体检量化 / v3 十问题反制）

## 1. 改动范围与构建信息
- **仅修改 1 个文件**：`ui/production-dashboard.html`（单份沙箱镜像路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`）。
- 大小变化：`420,707` B → `433,644` B（`+12,937` B）。
- SHA256：`f01d1fe73fc3890d5e8cea2d9263e5b43566a0d227edd3ffe3a2e2d4314d8da4`
- 构建标记递增：`3.0.0-20270101-ae49` → `3.0.0-20270101-ae50`（`aeTitle` 与 `#dshMg1Workbench` 标题同步为 `20270101-ae50`）。
- `getMg1PresetConfig()` schema 升至 **`dsh.mg1-g7.ae-distill.v7`**，完整保留 `mechanisms`（M-G1）+ `p1Mechanisms`（G2）+ `g3Recipes`（G3）+ `g4Systems`（G4）+ `g5Style3d`（G5）+ `g6ScriptToFilm`（G6）并新增 `g7Guofeng`（G7）。
- 护栏：零新增 `innerHTML`/`outerHTML`/`document.write`，AE JS `will-change=0` / CSS `=1`，`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`；`ae20`–`ae49` 全部机制零回退（含 `pill` 修复）。
- 许可声明：仅学国风同表面染色与分镜体检机制并独立实现，无外部素材或代码复制。

## 2. G7 六组机制与量化验收摘要
新增 8 个 UI 控件（`#mg1G7DyeMode`、`#mg1G7EventCount`、`#mg1G7FirstBurstSec`、`#mg1G7HitFxCount`、`#mg1G7DrumOffsetFrames`、`#mg1G7MeanSat`、`#mg1G7HeroBrushSize`、`#mg1G7Relief`）及 `#mg1G7LiveDemoStrip` 原创国风 Demo（墨起 / 釉裂 / 纸鸢 / 潮生 / 归卷）：

1. **同表面原理（`evaluateG7DyeSurface`）**：铅笔线与厚涂颜料同 3D 表面无滑移，世界空间事件上限 `6`（输入 `7` 事件时 `activeEventsCount=6`、`overwrittenCount=1`），`bleach` 褪回 `pencil-hatch-contour`，常彩主角不受染色（`heroAlwaysColor=true`、`heroAffectedByDye=false`）。
2. **三层细节硬规矩（`getG7ThreeLayerSpec`）**：大形剪影倒角 → 结构线骨/接缝 → 小零件纹样；每零件至少 `3` 档色；真凹凸高度图纹样登记（回纹/云/莲/瓦/木纹）；主角自建改 `3` 轮。
3. **分镜四规矩自动查（`auditG7StoryboardRules` / `G7_ACTION_CAMERA_PAIRS`）**：同物二炸报错（`same-prop-burst-twice`）、首爆 `>4s` 报错（`first-burst-over-4s`）、末帧 `!=` 第 0 帧报错（`loop-last-frame-not-equal-frame0`）、主体三元组重复报错；`9` 项引爆动作×运镜配对表齐备（砸/炸/冲/掀/转/长/碎/倒/穿）。
4. **引爆四件套（`evaluateG7ExplosionKit`）**：默认 `700` 粒碎片+大碎片擦镜边、`dyeBurstSec=0.3`、`58°→90°`（`0.3s`）、`pop` 按距爆点生长、`hitFx ≤ 2`、切景首帧已有颜色在动防闪白。
5. **体检量化（`evaluateG7HealthMetrics`）**：鼓点对齐早 `>1.5f`（`-2.0f`）与晚 `>2.5f`（`+3.0f`）均判 `false`、变化 `<5%` 判未炸、饱和 `>0.65` 标 `borderline`、三元组重复校验、笔触 `size`（主角 `26–34`/配角 `18–24`/地面 `60`）与 `relief 0.06–0.10` 范围校验。
6. **v3 十问题反制（`G7_V3_COUNTERMEASURES`）**：`10/10` 检查项齐备（PPT填色无留白 / 建筑蛋糕条纹 / 六景同构 / 云带香肠 / 地面纸屑 / 山体锯齿 / 锚点失效 / 鸟过细 / 分层zoom非穿越 / 等长无闭环）。

## 3. 回归与语法检查
- `node --check` 实校验：`7` 个内联脚本块（含 ESM）+ `19` 个外部 JS（排除 `dsh-data-shard-0.js`）+ 动态 `srcdoc` `<script>` 零 `SyntaxError`。
- `ae20`–`ae49` 回归全绿（含 G3 9 配方、G4 5 组机制、G5 8 组机制、G6 7 组机制、`reduced-motion`、`pill` 修复）。

## 4. 硬基线排除与本地双镜像同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
unzip -o dsh-merge-ui-ae50-20270101.zip -d /tmp/dsh-ae50-unpack
cp /tmp/dsh-ae50-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: f01d1fe73fc3890d5e8cea2d9263e5b43566a0d227edd3ffe3a2e2d4314d8da4
```
