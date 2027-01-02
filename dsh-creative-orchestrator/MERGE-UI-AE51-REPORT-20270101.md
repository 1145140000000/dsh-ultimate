# MERGE-UI-AE51-REPORT-20270101（材料包 G8：钩子 / 节奏 / 字幕 / 竖屏 / 封面 / 转场 / CTA 量化）

## 1. 改动范围与构建信息
- **仅修改 1 个文件**：`ui/production-dashboard.html`（单份沙箱镜像路径：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`）。
- 大小变化：`433,644` B → `447,921` B（`+14,277` B）。
- SHA256：`f10ba10a926c9ad3e122a9417f0d40e939b965a173b4ebba8b18d23c39cf5a56`
- 构建标记递增：`3.0.0-20270101-ae50` → `3.0.0-20270101-ae51`（`aeTitle` 与 `#dshMg1Workbench` 标题同步为 `20270101-ae51`）。
- `getMg1PresetConfig()` schema 升至 **`dsh.mg1-g8.ae-distill.v8`**，完整保留 M-G1 + G2 + G3 + G4 + G5 + G6 + G7 并新增 `g8ShortFormMetrics`。
- 护栏：零新增 `innerHTML`/`outerHTML`/`document.write`，AE JS `will-change=0` / CSS `=1`，`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`；`ae20`–`ae50` 全部机制零回退（含 `pill` 修复）。
- **口径声明**：所有数字均标注证据等级（`craft-heuristic` / `empirical-distribution`），**明确不承诺完播率**（`noCompletionRatePromise=true`）。

## 2. G8 七组机制与量化验收摘要
新增 8 个 UI 控件（`#mg1G8HookFormula`、`#mg1G8PropositionSec`、`#mg1G8QuestionCount`、`#mg1G8TitleLang`、`#mg1G8TransitionSemantic`、`#mg1G8TransitionType`、`#mg1G8EndingMode`、`#mg1G8HasEndCard`）及 `#mg1G8LiveDemoStrip` 联动校验条：

1. **钩子公式（`G8_HOOK_FORMULAS`）**：`6` 类公式齐备（数字+结果 / 否定常识+反转 / 身份代入+痛点 / 悬念半句 / 圈层喊话+利益 / 对比落差），支持封面标题双钩子口径。
2. **3 秒时序门禁（`evaluateG8ThreeSecondGate`）**：超限报实际时点（实测 `propositionSec=3.6s`、`questionCount=2`、`hookLen=8` 准确报出），注明过半划走属常态、不设留存失败线、厂商倍率不进门禁。
3. **节奏指标（`computeG8PacingMetrics`）**：输入 `[1.0, 1.2, 1.3, 1.4, 15.0]` 实测 `ASL=3.98`、`MSL=1.3`（抗离群）、`CV=1.385`、`p10=1.08`、`p90=9.56`。
4. **标题卡三段预算（`evaluateG8TitleCardBudget`）**：中文 `12` 字 `minHoldSec=3.0s`（`1+12/6`）、英文 `10` 词 `minHoldSec=3.0s`（`0.3×10`），校验 `enterMs≤800`、`exitRatio∈[0.6,0.8]`、副标题延迟 `[0.4,0.8]s`。
5. **再钩子三层 + 开环台账（`evaluateG8RehookAndLedger`）**：分层 `2–5s` / `15–40s` / `90–120s` 禁全局单值节拍器；零环裸段 `hasBareGap=true`、超期未兑现检出 `overdueLoops`。
6. **转场语义（`evaluateG8TransitionSemantics`）**：`continuity` 错配 `dissolve` 提示替代 `hard-cut`；`>1s` 黑场缺理由报 `needsReasonForLongBlack=true`；`20s` 内 `7` 转场（`>6`）报 `fragmented=true`。
7. **片尾 `endingMode` 二选一 + CTA（`evaluateG8EndingMode`）**：`loop` 配黑场卡触发 `conflictWarning=true`；`cta` `5.0s` 单动作卡通过（范围 `4–6s`）；含 `seamScore` 组成声明。

## 3. 回归与语法检查
- `node --check` 实校验：`7` 个内联脚本块（含 ESM）+ `19` 个外部 JS（排除 `dsh-data-shard-0.js`）+ 动态 `srcdoc` `<script>` 零 `SyntaxError`。
- `ae20`–`ae50` 回归全绿（含 G3–G7、`reduced-motion`、`pill` 修复）。

## 4. 硬基线排除与本地双镜像同步命令
- **EXCLUDED: `ui/dsh-data-shard-0.js`**（保留本地 `hf*` 三 ID 修复版为唯一权威基线，本包未修改且未打包）。
- 未触碰：`dsh-aipj-preset`、`ci.yml`、`lib/webui-server.js`、`modules/atomstudy/index.js` 及 20 个并行通道文件。

```bash
unzip -o dsh-merge-ui-ae51-20270101.zip -d /tmp/dsh-ae51-unpack
cp /tmp/dsh-ae51-unpack/ui/production-dashboard.html ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期 SHA256: f10ba10a926c9ad3e122a9417f0d40e939b965a173b4ebba8b18d23c39cf5a56
```
