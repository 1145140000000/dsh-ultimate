# MERGE-UI-AE52-REPORT-20270101（材料包 G9：视觉量化 — 快门 / speed ramp / 景深 / 颗粒 / 体积光 / 粒子 / SSS / 毛发 / 天空 / SSR / GI）

## 1. 改动范围与构建信息
- **仅修改 1 个文件**：`ui/production-dashboard.html`（单份沙箱镜像路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`）。
- 大小变化：`447,921` B → `457,764` B（`+9,843` B）。
- SHA256：`d5951fe8622b3538fd1a861619cc87ef4a71150b16eaf1fd8ff6d19509fef5f6`
- 构建标记递增：`3.0.0-20270101-ae51` → `3.0.0-20270101-ae52`（`aeTitle` 与 `#dshMg1Workbench` 标题同步为 `20270101-ae52`）。
- `getMg1PresetConfig()` schema 升至 **`dsh.mg1-g9.ae-distill.v9`**，完整保留 M-G1 + G2–G8 并新增 `g9VisualQuant`。
- 护栏：零新增 `innerHTML`/`outerHTML`/`document.write`，AE JS `will-change=0` / CSS `=1`，`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`；`ae20`–`ae51` 全部机制零回退（含 `pill` 修复）。

## 2. G9 六组视觉量化校验器与验收摘要
新增 5 个 UI 控件（`#mg1G9ShutterAngle`、`#mg1G9Sensor`、`#mg1G9Aperture`、`#mg1G9SourceFps`、`#mg1G9WaterSteepness`）及 `#mg1G9LiveDemoStrip` 量化面板：

1. **快门（`evaluateG9Shutter`）**：`exposure = (angle / 360) / fps`，`180°/24fps → 1/48s`；`300°` 无 `intent` 准确触发 `missingIntentWarning=true` 且升格等效 `>270°` 触发 `equivAngleWarning=true`。
2. **`speed ramp`（`evaluateG9SpeedRamp`）**：`120` 进 `24` 地板 `20%`；入坡 `≥6` 帧、保持 `8–20` 帧、定格禁模糊帧；源消耗 `30 × (1.0 + 0.2)/2 = 18` 帧反解 `trim` 误差 `≤1` 帧。
3. **景深（`evaluateG9DepthOfField`）**：`CoC = 对角线 / 1500`：全画幅 `0.029mm`（`43.27/1500`）、S35 `0.021mm`（`31.11/1500`）、M43 `0.014mm`（`21.63/1500` 精确值），含超焦距/`near`/`far` 与主体覆盖。
4. **胶片与色彩（`evaluateG9FilmAndColor`）**：`filmStock` 四件联动缺项触发 `filmStockComplete=false` 与 `filmStockMissing`；Brown-Conrady 可逆、色散径向 falloff、暗角 flare 保留高光；ACES 三声明门禁（缺母版声明报 `passed=false`、`embeddedLut=false`）。
5. **体积光 / 粒子 / 破碎 / 水体（`evaluateG9FxPhysics`）**：体积雾三件套 + 体素预算 `160x90x64`；粒子 overdraw 预算 + 年龄曲线 + 3 级降级；破碎种子度量与 bond 强度图；水体陡度硬约束 `0.55` 通过、`0.95`（`>0.85`）拒绝。
6. **材质 / 天空 / SSR / GI（`evaluateG9MaterialsAndGI`）**：SSS `DMFP` 三通道与真实尺寸一致、毛发双瓣 shift/α 分离/flow map、植被 3 层风根部位移 `≈0`、天空 Rayleigh/Mie 与太阳色同步、SSR 步进细化与边缘淡出、GI lightmap + 光探针登记。

## 3. 回归与语法检查
- `node --check` 实校验：`7` 个内联脚本块（含 ESM）+ `19` 个外部 JS（排除 `dsh-data-shard-0.js`）+ 动态 `srcdoc` `<script>` 零 `SyntaxError`。
- `ae20`–`ae51` 回归全绿（含 G3–G8、`reduced-motion`、`pill` 修复）。

## 4. 硬基线排除与本地双镜像同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
unzip -o dsh-merge-ui-ae52-20270101.zip -d /tmp/dsh-ae52-unpack
cp /tmp/dsh-ae52-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: d5951fe8622b3538fd1a861619cc87ef4a71150b16eaf1fd8ff6d19509fef5f6
```
