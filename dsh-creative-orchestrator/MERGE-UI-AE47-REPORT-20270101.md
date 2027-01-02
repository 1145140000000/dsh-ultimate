# MERGE-UI-AE47-REPORT-20270101（材料包 G4：AI 思考流式 UI / `gl-transitions` 规格 / Lottie 机制 / kinetic typography / 弹簧物理）

## 1. 改动范围与构建信息
- **仅修改 1 个文件**：`ui/production-dashboard.html`（单份沙箱镜像路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`）。
- 大小变化：`367,565` B → `391,357` B（`+23,792` B）。
- SHA256：`02ab4673713c8cc8de933aaeea720ed8410c07e30380200a609b4c6b1205858a`
- 构建标记递增：`3.0.0-20270101-ae46` → `3.0.0-20270101-ae47`（`aeTitle` 与 `#dshMg1Workbench` 标题同步为 `20270101-ae47`）。
- `getMg1PresetConfig()` schema 升至 **`dsh.mg1-g4.ae-distill.v4`**，完整保留 `mechanisms`（M-G1）+ `p1Mechanisms`（G2）+ `g3Recipes`（G3）并新增 `g4Systems`（G4）。
- 护栏：零新增 `innerHTML`/`outerHTML`/`document.write`，AE JS `will-change=0` / CSS `=1`，`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`；`ae20`–`ae46` 全部机制零回退（含 `buildLocalFallbackPreviewHtml()` `pill` 修复）。

## 2. G4 五组可调用预设与量化验收摘要
新增 9 个 UI 控件与 `#mg1G4LiveDemoStrip` 原创联动预览条，暴露于 `window.DSH_MG1_ENGINE`：

1. **AI 思考 UI（`evaluateAiThinkingUi`）**
   - 入口：`#mg1G4ThinkingStage`（`thinking`/`retrieving`/`writing`/`done`）、`#mg1G4ThinkingExpanded`
   - 验证：状态机流转、shimmer 文案轮换、工具调用堆叠卡（折叠 `1` 条 / 展开 `4` 条全轨迹）、数字滚轮计数、完成态 `"Thought for 5s"`；`reduced-motion` 直跳 `done` 且 `shimmerActive=false`、`staticKeyFrame=true`。
2. **`gl-transitions` 规格（`registerGlTransition` / `evaluateGlTransition`）**
   - 入口：`#mg1G4TransitionId`（4 组原创纯函数转场）
   - 验证：默认 `Preview progress=0.3`，元数据含 `Author` / `License` / `Description` / `Tags` / `Preview` / `paramsSchema` / `compatMatrix`；重复注册同一 ID 返回 `immutableIdViolation=true`。
3. **Lottie 机制（`evaluateLottieMechanism`）**
   - 入口：`#mg1G4LottieLicense`（`self-authored` / `platform-unverified`）
   - 验证：7 类 `slots`（`color`/`scalar`/`vector`/`text`/`gradient`/`image`/`path`）运行时覆盖、状态机 `states`/`transitions`/`guards`/`actions`；平台未审素材 `licenseGate.blockedByDefault=true`。
4. **kinetic typography（`evaluateKineticTypography`）**
   - 入口：`#mg1G4KineticGranularity`、`#mg1G4KineticTextLen`
   - 验证：逐字 `20–40ms` / 逐词 `40–70ms` / 逐行 `60–100ms`、单段 `400–600ms`、整段 `≤800ms`（`textLen=24` 时自动压缩降粒度至 `word`/`line`）；阅读 `14–17` 字/秒、停留 `≥1s`、漂移 `<2px`；中文真字重与 `scaleX` 限幅 `[0.85, 1.25]`；标点挤压探测与回退 `tracking-em-fallback`。
5. **弹簧物理（`evaluateSpringPhysics` / `evaluateExpSmoothing`）**
   - 入口：`#mg1G4SpringChannel`（`spatial`/`effects`）、`#mg1G4SpringZeta`、`#mg1G4SpringResponse`
   - 验证：命名缓动 `standard`/`emphasized(0.2,0,0,1)`、时长令牌 `short`/`medium`/`long`/`extra` 越界警告；`mass` 锁 `1`；过冲实测 `ζ=0.8 → 1.52%`（无警）、`ζ=0.65 → 6.81%`（正文 `>5%` 警告）、`ζ=0.46 → 19.64%`（正文 `>10%` 报错）；`effects` 通道强制 `ζ≥1`（`enforcedCritical=true`、`overshootPct=0`）；解析解任意 `seek` 确定性一致；指数平滑 `e^(-rate·dt)`。

## 3. 回归与语法检查
- `node --check` 实校验：`7` 个内联脚本块（含 ESM）+ `19` 个外部 JS（排除 `dsh-data-shard-0.js`）+ 动态 `srcdoc` `<script>` 零 `SyntaxError`。
- `ae20`–`ae46` 回归全绿（含 G3 9 配方、`flat-motif-morph` 双色违规、`white-void-collage` 4 元素上限、`continuous-dolly` 多帧证据标志、`pill` 修复）。

## 4. 硬基线排除与本地双镜像同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
unzip -o dsh-merge-ui-ae47-20270101.zip -d /tmp/dsh-ae47-unpack
cp /tmp/dsh-ae47-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: 02ab4673713c8cc8de933aaeea720ed8410c07e30380200a609b4c6b1205858a
```
