# MERGE-UI-AE48-REPORT-20270101（材料包 G5：`3d-skill-book` 风格层 + 玄白 3D 避坑）

## 1. 改动范围与构建信息
- **仅修改 1 个文件**：`ui/production-dashboard.html`（单份沙箱镜像路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`）。
- 大小变化：`391,357` B → `407,547` B（`+16,190` B）。
- SHA256：`046ed9add3d70ceaf993826847d32e77a5a1d9ec3a0f9a0dd7a137f6382cab50`
- 构建标记递增：`3.0.0-20270101-ae47` → `3.0.0-20270101-ae48`（`aeTitle` 与 `#dshMg1Workbench` 标题同步为 `20270101-ae48`）。
- `getMg1PresetConfig()` schema 升至 **`dsh.mg1-g5.ae-distill.v5`**，完整保留 `mechanisms`（M-G1）+ `p1Mechanisms`（G2）+ `g3Recipes`（G3）+ `g4Systems`（G4）并新增 `g5Style3d`（G5）。
- 护栏：零新增 `innerHTML`/`outerHTML`/`document.write`，AE JS `will-change=0` / CSS `=1`，`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`；`ae20`–`ae47` 全部机制零回退（含 `buildLocalFallbackPreviewHtml()` `pill` 修复）。

## 2. G5 八组机制与量化验收摘要
新增 7 个 UI 控件（`#mg1G5StyleSelect`、`#mg1G5RenderTier`、`#mg1G5NormalFormat`、`#mg1G5AssetLicense`、`#mg1G5ViewportW`、`#mg1G5ViewportH`、`#mg1G5Dpr`）及 `#mg1G5LiveDemoStrip` 原创联动预览条：

1. **风格注册表 schema（`G5_STYLE_FAMILIES` / `G5_STYLE_REGISTRY` / `filterG5Styles`）**：覆盖 `7/7` 流派（写实与光影 / 实物材质 / 绘画渲染 / 卡通渲染 / 几何与图形 / 像素与复古 / 线稿与版画），均含五色板与 `CC BY 4.0` 署名（`netaart/3d-skill-book`），代码机制 MIT 口径独立实现、无品牌标记。
2. **三段式风格 prompt 生成器（`buildG5ThreePartPrompt`）**：输出参考实现指针 + 重建规格 + 验收机位（`390×844` 首帧、`90°` 背面/倒影、先改轮廓后调光色、不保证逐像素复现），保留 `CC BY 4.0` 署名。
3. **像素预算封顶（`evaluateG5PixelBudget`）**：`w=390, h=844, dpr=3` 实测 `pixelRatioCap=1.2569`（≤ `1.257`），`renderedPixels=520,000`（≤ `520,000`）；后处理 cell 按 `w/295=1.322`、`h/390=2.164` 缩放。
4. **程序化风格模块拆分（`createG5SeededRng` / `getG5ModuleSplit`）**：`kit` / `layout` / `lens` 分工 + Mulberry32 种子 RNG 可复现，零外部模型优先。
5. **引擎上限决策表（`selectG5RenderEngine`）**：实时预览 `Three.js`、中档 `Eevee`、`final-product-hero` 强制 `Blender Cycles + studio HDRI + AgX`（`forcedCycles=true`）。
6. **空间纠错与验收门（`evaluateG5SpatialGate`）**：正/侧/斜前/背四视图（无地面、背面必查）、改前快照与红区变大回退（`redZoneAfter > redZoneBefore → rollbackRequired=true`）、物理常识清单（顺柄身木纹/薄表镜/流嘴落差/液柱对管口/2mm 顶缝/沉头螺丝）。
7. **PBR 去塑料与许可门（`evaluateG5PbrAndLicense`）**：4 通道（`baseColor`/`normal`/`roughness`/`ao`）、Blender 仅底色 `sRGB` 其余 `Non-Color`、Three.js r152+ `SRGBColorSpace`、`aoMap` UV2/`channel=0`、DirectX 法线翻绿通道（`normalScaleY=-1`）、`1K`/`2K`/`4K` 分档、实体镂空格栅；许可门允许 `polyhaven-cc0`（`redistribution=true`），对 `megascans-fab`（`redistribution=false`）触发 `fail-closed-user-path-only`。
8. **场景四件套（`evaluateG5SceneFourPack`）**：生活参照物 + 地面材质 + 背景暗到亮渐变 + 相机 `f/5.6` 景深，禁单品孤置灰平板。

## 3. 回归与语法检查
- `node --check` 实校验：`7` 个内联脚本块（含 ESM）+ `19` 个外部 JS（排除 `dsh-data-shard-0.js`）+ 动态 `srcdoc` `<script>` 零 `SyntaxError`。
- `ae20`–`ae47` 回归全绿（含 G3 9 配方、G4 思考 UI/转场/Lottie/kinetic/弹簧物理、`pill` 修复）。

## 4. 硬基线排除与本地双镜像同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
unzip -o dsh-merge-ui-ae48-20270101.zip -d /tmp/dsh-ae48-unpack
cp /tmp/dsh-ae48-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: 046ed9add3d70ceaf993826847d32e77a5a1d9ec3a0f9a0dd7a137f6382cab50
```
