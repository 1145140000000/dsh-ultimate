# MERGE-UI-AE44-REPORT-20270101（材料包 M-G1：AE 蒸馏 P0 落地生成侧）

## 1. 改动范围与构建信息
- **仅修改 1 个文件**：`ui/production-dashboard.html`（单份沙箱镜像路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`）。
- 构建标记递增：`3.0.0-20270101-ae43` → `3.0.0-20270101-ae44`（`aeTitle` 同步为 `20270101-ae44`）。
- 在 `#dshAePresetGrid` 下方挂载 **M-G1 生成工作台 `#dshMg1Workbench`** 与纯 SVG **原创文字 PV Demo 舞台 `#dshMg1DemoStage`**（`破帧 / 回响 / 重塑 / 定格 / 终章`，零版权字符/角色/品牌），并暴露全局可调用 API `window.DSH_MG1_ENGINE` 与 `window.getMg1PresetConfig()`。
- 安全与护栏：纯 `createElement` / `createElementNS` / `textContent`（零新增 `innerHTML`/`outerHTML`/`document.write`），零 `will-change`（AE JS=`0` / CSS=`1`），保持 `runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4` 及 `ae20`–`ae43` 全部机制零回退。

## 2. 8 项 AE 蒸馏机制落地清单与量化验收表
| # | 机制 | 入口控件 / API | 默认值 | 可调范围 / 枚举 | 动态验证结果 |
| --- | --- | --- | --- | --- | --- |
| 1 | 遮罩先行（五形 + 反转） | `#mg1MaskShape` / `#mg1InvertSegment` / `maskTransition()` | `barWipe` 4 条、错峰 2 帧 | `barWipe`/`diamondMask`/`circleMask`/`starHeartMask`/`waveBand` + `invertSegment` | 5/5 形通，`diamondMask` scale `0.2 → 1.4` |
| 2 | 逐字 stagger 原子 | `#mg1GlyphAtom` / `#mg1StaggerFrames` / `evaluateGlyphAtom()` | `maskBarReveal`、`2` 帧 | `maskBarReveal`/`glyphScatterIn`/`elasticGlyph(12fps)`、`1–4` 帧 | `elasticGlyph` `12fps` 关键帧 `[1,1.25,0.92,1.05,1]` 实测通过 |
| 3 | 缓动两极（无匀速入场） | `#mg1EasingMode` / `easeValue()` | `smash` (`easeOutExpo`) | `smash` / `settle` (`1.06–1.10`) / `drift` (`linear`) | `smash(0.3)>0.85`、`settle(0.7)>1.0`、`drift(0.5)=0.5` |
| 4 | 三色锁定 | `#mg1AccentColor` / `#mg1AccentRatio` / `getTriadPalette()` | `#FF3B30`、`8%` | 黑/白 + 4 强调色、`1–10%` | 传入 `50%` 时强制钳制为 `10%` |
| 5 | `beatGrid` 切点量化 | `#mg1BeatMode` / `quantizeBeatGrid()` | `fastCut` | `fastCut` (`0.4–0.67s`) / `lyricPhrase` (`2–4s`) / `slowDrift` | `fastCut` `0.464s/镜`、`slowDrift` `hasCut=false` |
| 6 | `wordSmashIn` & `wordSlam` | `#mg1WordImpact` / `evaluateWordImpact()` | `wordSmashIn` `0.16s` | `wordSmashIn` (`blur 12px`) / `wordSlam` (`1.3→1` + 震屏 `2px`) | `reduced-motion` 下 `blurPx=0`、`shakeX=0`、`scaleX=1` |
| 7 | 文字即图形 | `#mg1GraphicMode` | `ghostOutline` | `ghostOutline`/`repeatChorus`/`bleedCrop`/`giantGlyph`/`diagonal` | `ghostOutline` scale `1.6` / opacity `0.25` / offset `[12,-8]` |
| 8 | `motifLoop` 与终章去色 | `#mg1RefPreset` / `#mg1DesaturateFinale` / `getMotifLoopState()` | `7.375s / 129.2BPM` | `ref129` / `ref117`、`2–3` 轮 + `desaturateFinale` | `ref129` `Δ=55ms`、`ref117` `Δ=79ms`、终章触发去色 |

- **PV Demo 与参数导出**：`#mg1TimelineScrub` 步进、播放/暂停（`rAF` + `pagehide` 清理）、上一章/下一章、复制 JSON 参数（`#dshMg1ConfigJson` / `getMg1PresetConfig()`）。
- **语法与回归**：`node --check` 实校验 `7` 个内联块 + `20` 个外部 JS 零 `SyntaxError`；`ae20`–`ae43` 回归全绿。
- **`ui/production-dashboard.html` 大小变化**：`314,528` B → `345,876` B（`+31,348` B）。

## 3. 修改文件与 SHA256
- `ui/production-dashboard.html`：`345,876` B，SHA256 `48fb97a7320602fa5c7185797968952940f8aa43c7dcfe3a22f47c2f2b277c5f`

## 4. 硬基线排除与双镜像同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包该文件）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
# 解压 ae44 到临时目录并同步（严禁覆盖 ui/dsh-data-shard-0.js）
unzip -o dsh-merge-ui-ae44-20270101.zip -d /tmp/dsh-ae44-unpack
cp /tmp/dsh-ae44-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: 48fb97a7320602fa5c7185797968952940f8aa43c7dcfe3a22f47c2f2b277c5f
```

## 5. 截图验收清单
- [ ] 构建标记为 `3.0.0-20270101-ae44`，AE 预览面板内可见 `#dshMg1Workbench` 与原创文字 PV Demo 舞台。
- [ ] 切换五形遮罩、逐字原子、强调色与参考预设（`7.375s / 129.2BPM`、`8.091s / 117.5BPM`）时，SVG 预览帧与下方 JSON 参数实时变化。
- [ ] 开启降动效开关后，震屏/偏移/模糊消失，仅保留清晰静态文字帧与章回切换。
- [ ] 本地 `ui/dsh-data-shard-0.js` 的 SHA256 保持不变。
