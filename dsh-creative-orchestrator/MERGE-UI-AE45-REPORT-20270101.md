# MERGE-UI-AE45-REPORT-20270101（材料包 G2：P1 `v3592`–`v3599` + `srcdoc` `pill` 报错修复）

## 1. 改动范围与构建信息
- **仅修改 1 个文件**：`ui/production-dashboard.html`（单份沙箱镜像路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`）。
- 构建标记递增：`3.0.0-20270101-ae44` → `3.0.0-20270101-ae45`（`aeTitle` 与 `#dshMg1Workbench` 标题同步为 `20270101-ae45`）。
- 安全与护栏：纯 `createElement`/`createElementNS`/`textContent`（零新增 `innerHTML`/`outerHTML`/`document.write`），AE JS `will-change=0` / CSS `=1`，保持 `runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4` 及 `ae20`–`ae44` 全部机制零回退。

## 2. `srcdoc SyntaxError: Unexpected identifier 'pill'` 排查与真修复
- **检索范围**：`production-dashboard.html`、`dsh-core.js`、`dsh-panels.js`、`dsh-panel-shard-*.js`、`dsh-data-shard-*.js`（只读检索，未修改/未打包 `dsh-data-shard-0.js`）。
- **定位结果**：在 `ui/production-dashboard.html` 的 **`buildLocalFallbackPreviewHtml()` 第 5128–5132 行** 定位到真实语法错误！
  - 修复前：单引号 JS 字符串内使用单反斜杠 `\"`，导致运行期生成 `const pill="<div class="pill">"+...`（同函数共 `5` 行存在同类未二次转义引号），iframe 解析 `srcdoc` `<script>` 时直接抛 `SyntaxError: Unexpected identifier 'pill'`。
  - 修复后：将第 5128–5132 行共 **5 处** 行内的 `\"` 统一改为 `\\"`；验证脚本实际调用 `buildLocalFallbackPreviewHtml()` 并对生成的 `srcdoc` `<script>` 执行 `node --check`，结果 **0 SyntaxError**。
- **排除核验**：`dsh-data-shard-0.js`–`7.js` 中 `pill` 命中均为 `0`；`dsh-core.js` 中 `pill` 仅为安全 DOM 变量名。

## 3. G2（`v3592`–`v3599`）8 组 P1 机制落地与量化验收
在既有 `#dshMg1Workbench` 与 `window.DSH_MG1_ENGINE` 上扩展 **8 组 P1 函数 + 8 个新增 UI 控件**（导出 schema 升至 `dsh.mg1-g2.ae-distill.v2` 并附带 `p1Mechanisms`）：

| 编号 | 机制组 | UI 入口 / API | 动态验证结果 |
| --- | --- | --- | --- |
| `v3592` | 图形装饰五件套 + HUD/标签 | `#mg1G2DecorSeed` / `getDecorKit()` | 同种子完全可复现、异种子不同，共 7 类元素 |
| `v3593` | `lineWeave` / `dotGridWave` / `hudRings` | `#mg1G2LineWeaveCount` / `evaluateLineWeave()` 等 | 线花数 `24–72`（实测 `48`）、`hudRings` 逐圈显形 `4/4` |
| `v3594` | `iconSentence` / `digitFlip` / `repeaterBlinds` | `#mg1G2BlindsCount` / `evaluateDigitFlip()` 等 | `15f` 后填充、`rotateX 90°→0°`、`reduced-motion=0°`、竖条 `36` |
| `v3595` | `chatStack` / `emotionScale` | `#mg1G2EmotionScale` / `evaluateEmotionScale()` 等 | `stagger=20f`、`speed×3`、`reduced-motion` 下 `blurPx=0` / `scale=1` |
| `v3596` | `paperFlip3D` / `frameTunnel` | `#mg1G2PaperFlip` / `evaluatePaperFlip3D()` 等 | `16f` 第 8 帧中点换内容、`reduced-motion` 下 `rotateY=0°` |
| `v3597` | `logoAssemble` / `petalFan` / `ringPulse` / `liquidWaveWipe` | `#mg1G2LogoAssemble` / `evaluateLogoAssemble()` 等 | `5` 碎片、`40ms` 扇形、`0.12s` 环脉、`waveHeightPct=50%` |
| `v3598` | `slowIntro` / `microSubject` / `foregroundOccluder` | `#mg1G2SlowIntroSec` / `evaluateSlowIntro()` 等 | `≤4.25s` 慢引→爆发、`scale 1.0→1.08 / 2s` |
| `v3599` | `rgbGlitch` / `stopMotion` / `edgeGlow` / `motionBlur` | `#mg1G2RgbGlitchPx` / `evaluateRgbGlitch()` 等 | 重拍 `4–8px`、辉光 `6.5px`（`6.5%`）、`reduced-motion` 全清零 |

- **SVG Demo 联动**：`renderMg1Demo()` 同步叠加 `lineWeave` 生长线、`logoAssemble` 5 碎片及重拍 `rgbGlitch` 红/青偏移层；降动效开启时全部关闭。
- **`ui/production-dashboard.html` 大小变化**：`345,876` B → `359,556` B（`+13,680` B）。
- **语法与回归**：`node --check` 实校验 `7` 个内联块 + `20` 个外部 JS + 动态生成的 `srcdoc` `<script>` 全部零 `SyntaxError`；`ae20`–`ae44` 回归全绿。

## 4. 修改文件与 SHA256
- `ui/production-dashboard.html`：`359,556` B，SHA256 `16f084b58e52934f5f3c7267604a6d8810fee6327b01b512e3ba644445c3c9de`

## 5. 硬基线排除与双镜像同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包该文件）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
# 解压 ae45 到临时目录并同步（严禁覆盖 ui/dsh-data-shard-0.js）
unzip -o dsh-merge-ui-ae45-20270101.zip -d /tmp/dsh-ae45-unpack
cp /tmp/dsh-ae45-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: 16f084b58e52934f5f3c7267604a6d8810fee6327b01b512e3ba644445c3c9de
```

## 6. 截图验收清单
- [ ] 构建标记为 `3.0.0-20270101-ae45`，`#dshMg1Workbench` 显示 P0/P1（`v3592`–`v3599`）全部 22 个控件。
- [ ] 预览窗回退渲染时控制台不再出现 `SyntaxError: Unexpected identifier 'pill'`。
- [ ] 调节装饰种子、线花数、RGB 偏移时，SVG 舞台与下方 `p1Mechanisms` JSON 实时变化；开启降动效后偏移/翻牌/辉光全部归零。
- [ ] 本地 `ui/dsh-data-shard-0.js` 的 SHA256 保持不变。
