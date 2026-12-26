# DSH Ultimate 快速上手（Quickstart）

本指南帮助你用最短路径完成环境自检、理解 4 步质量门控与 `guided` / `studio` 模式，并跑通最小可运行示例。

## 1. 运行环境自检与最小示例

在归档根目录执行：

```bash
# 完整发布一致性检查（语法、工具注册、UI 镜像、跨包导入）
node scripts/verify-release.mjs --check-only

# 最小可运行示例（探测 Linux AE 替代工具 + 鼓点卡点 + 质量门禁交叉核验）
node examples/quickstart-check.mjs

# 查看本机渲染/字体/Chromium/Blender 环境报告
node dsh-creative-orchestrator/bin/dsh-studio.mjs doctor
```

## 2. `guided` 与 `studio` 两种运行模式

| 模式 | 定位 | 门禁行为 |
| --- | --- | --- |
| `guided`（默认） | 面向日常稳定成片 | 高危问题 fail-closed（直接阻断），防止假 3D、假抠像、黑帧/空输入静默过关 |
| `studio` | 面向高级调试与预览 | 将预检问题降级为 `warnings`，便于快速迭代原型 |

通过环境变量 `DSH_PIPELINE_MODE=guided|studio` 或调用参数 `pipelineMode` 切换。

## 3. 四步质量门控（建议标准流程）

1. **源头与素材预检**（`runPreflightQualityPipeline()`）：
   - 核验真实 HTML/JS 源码（含同目录本地 `<script src="./...">`，自动剥离注释防欺骗，拦截符号链接/路径越界）。
   - 对抠像主体 PNG 执行真实像素级 Alpha 通道检查（`auditCutoutPngAlpha()`）：拦截全不透明假抠像、全透明空图、主体过小、四边裁切与边缘光晕风险。
2. **鼓点与时间轴编排**（`snapTimelineToBeats()` / `compileSequenceTimeline({ beatSync })`）：
   - 消费真实音频分析结果（`beatTimesSec`、`beats`、`downbeats`、`bpm`），在 `toleranceSec` 内吸附切点并保证 `minShotDurationSec` 与总时长严格守恒。
3. **并发可恢复渲染**（`createRenderExecutor({ concurrency: 'auto', resume: true })`）：
   - 按 `1..8`（默认 `'auto'` 取 `min(4, segments)`）并行执行分段渲染，保持输出顺序严格一致；
   - 以 SHA-256 `cacheKey` 写入原子 `.checkpoint.json` sidecar，未变段落跳过重渲并标 `{ resumed: true }`。
4. **成片像素级审计**（`auditVideoFileFrames()`）：
   - 均匀覆盖全时长检测黑屏段、冻结段、近静止低运动长段与单帧对比度/遮罩问题。

## 4. Linux 环境变量覆盖

常用环境变量：

- `CHROMIUM_PATH` / `CHROME_BIN` / `CHROME_PATH`：指定 Chromium/Chrome 可执行路径；
- `PLAYWRIGHT_BROWSERS_PATH`：指定 Playwright 浏览器缓存目录（支持 `chrome-linux64/chrome` 与 `chrome-linux/chrome`）；
- `DSH_BLENDER_PATH`：指定 Blender 5.x 可执行路径；
- `DSH_PIPELINE_MODE`：`guided` 或 `studio`。
