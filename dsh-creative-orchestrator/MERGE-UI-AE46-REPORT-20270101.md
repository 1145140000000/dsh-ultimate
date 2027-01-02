# MERGE-UI-AE46-REPORT-20270101（材料包 G3：9 片优秀动画蒸馏配方落地生成侧）

## 1. 改动范围与构建信息
- **仅修改 1 个文件**：`ui/production-dashboard.html`（单份沙箱镜像路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`）。
- 构建标记递增：`3.0.0-20270101-ae45` → `3.0.0-20270101-ae46`（`aeTitle` 与 `#dshMg1Workbench` 标题同步为 `20270101-ae46`）。
- `getMg1PresetConfig()` 导出 schema 升至 **`dsh.mg1-g3.ae-distill.v3`**，完整包含 `mechanisms`（M-G1）+ `p1Mechanisms`（G2）+ `g3Recipes`（G3）。
- 安全与护栏：纯 `createElement`/`createElementNS`/`textContent`（零新增 `innerHTML`/`outerHTML`/`document.write`），AE JS `will-change=0` / CSS `=1`，保持 `runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4` 及 `ae20`–`ae45` 全部机制零回退（含 `buildLocalFallbackPreviewHtml()` `pill` 修复）。

## 2. G3 9 组配方预设落地清单与量化验收
新增 4 个 UI 控件：`#mg1G3RecipeSelect`（9 选 1 切换配方并自动带入基准参数）、`#mg1G3CutDensity`、`#mg1G3ColorCount`（`2–4` 色校验）、`#mg1G3DurationSec`（`2–12s`），并暴露 `G3_RECIPES`、`findG3Recipe()`、`validateG3Recipe()`、`evaluateG3Motion()`、`getG3PresetSection()`。

| # | 配方 ID / 名称 | 核心机制 | `cutDensity` | `colorCount / max` | `durationSec` | 动态校验结论 |
| --- | --- | --- | ---: | ---: | ---: | --- |
| 1 | `fashion-fastcut` / FASHION 快切 | `flash-cut-burst`、`keyword-morph`、`object-card` | `8.5` | `3 / 3` | `6.0s` | `0–35%` 爆发期 `flashActive=true` |
| 2 | `white-void-collage` / TAIDADA 拼贴 | `white-void-collage`、`float-stack` | `2.2` | `3 / 3` | `6.0s` | `elementCount=5 > 4` 准确触发违规 |
| 3 | `blue-white-symmetry` / 蓝白对称 | `symmetry-bloom`、`keyword-split`、`pixel-dissolve` | `1.8` | `2 / 2` | `6.0s` | `mosaicPx: 32 → 2` |
| 4 | `red-black-gothic` / 红黑哥特 | `cluster-cut`、`chaos-to-clean` | `6.0` | `3 / 3` | `6.0s` | 爆发窗口 `glitchActive=true` |
| 5 | `flat-motif-morph` / 扁平形变 | `motif-morph`（固定锚点） | `1.5` | `2 / 2` | `6.0s` | `colorCount=3 > 2` 触发 `colorViolation=true` |
| 6 | `lyrical-film-frame` / 抒情实物 | `film-frame-shell` | `2.0` | `3 / 3` | `6.0s` | 齿孔框与 `sparse-to-dense` 元数据齐备 |
| 7 | `poster-grid` / 海报版式 | `poster-grid`、`window-slide` | `1.6` | `3 / 3` | `6.0s` | `parallaxX > 0` 反向视差生效 |
| 8 | `giant-type-mask` / 巨字遮罩 | `giant-type-mask`、`single-accent` | `1.4` | `3 / 3` | `6.0s` | `subjectRatioPct=25%` 留白呼吸 |
| 9 | `continuous-dolly` / 一镜运镜 | `continuous-dolly` | `0.2` | `3 / 3` | `6.0s` | `requiresMultiFrameEvidence=true`、`singleFrame=false`、`<5s` 报违规 |

- **降动效（`reduced-motion`）**：三源开启时 `flashActive=false`、`glitchActive=false`、`stretchY=1`、`parallaxX=0`、`dollyZ=0`、`staticKeyFrame=true`。
- **语法与回归**：`node --check` 实校验 `7` 个内联块 + `20` 个外部 JS + 动态 `srcdoc` `<script>` 零 `SyntaxError`；`ae20`–`ae45` 回归全绿。
- **`ui/production-dashboard.html` 大小变化**：`359,556` B → `367,565` B（`+8,009` B）。

## 3. 修改文件与 SHA256
- `ui/production-dashboard.html`：`367,565` B，SHA256 `b9c6b6af16c6782126470f97972d2c27f79c95d467b8bd3a489cf8ec93a6385f`

## 4. 硬基线排除与双镜像同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包该文件）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
# 解压 ae46 到临时目录并同步（严禁覆盖 ui/dsh-data-shard-0.js）
unzip -o dsh-merge-ui-ae46-20270101.zip -d /tmp/dsh-ae46-unpack
cp /tmp/dsh-ae46-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: b9c6b6af16c6782126470f97972d2c27f79c95d467b8bd3a489cf8ec93a6385f
```

## 5. 截图验收清单
- [ ] 构建标记为 `3.0.0-20270101-ae46`，`#dshMg1Workbench` 新增 `G3 9片配方预设` 及密度/色数/时长 4 个控件。
- [ ] 切换“扁平形变”并将色数调至 `3` 时，顶部状态徽章显示 `[违规:1]` 且 JSON `colorViolation: true`。
- [ ] 切换“一镜运镜”并将时长调至 `3.5s` 时，徽章提示违规，且 JSON 中 `requiresMultiFrameEvidence: true`。
- [ ] 本地 `ui/dsh-data-shard-0.js` 的 SHA256 保持不变。
