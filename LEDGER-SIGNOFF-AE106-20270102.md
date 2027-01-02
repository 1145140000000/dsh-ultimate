# LEDGER-SIGNOFF-AE106-20270102

> **诚实声明：无实机同源联调截图不算真完成。** 沙箱内 Chromium 156 loopback HTTP 受容器限制，64 张真实 CDP PNG 均诚实标注 `navigationOrigin: "file-fallback-sandbox-http-blocked"`。

## 三档销项汇总（`3.0.0-20270102-ae106`）

- **真完成**：`0`（无实机同源 HTTP 联调截图不得标真完成）
- **部分**：`32`（原 `30` 项 + `HW36_MOTION_RECOGNITION` / `HW36_AUDIO_EMOTION`，`32×2=64` 张有效 CDP PNG 已落盘并通过 `buildEvidenceIndex` 校验，`consoleErrors=0`）
- **未完成**：`2`（`HW4`、`FRP=0`）

## HW36 实测证据

| 检查项 | 结果 |
| --- | --- |
| 视频连续读帧分析（演示 fixture） | `16` 帧 · 切点 `3` · 静止段 `3` · 黑帧段 `1`（`isDemoFixture: true`） |
| 视频空态 / 异常校验 | 空态 `hasVideo: false` / 缺 CSRF `403` / 非法时间范围 `400` / 未知任务 `404` |
| 动态识别导出 JSON / Markdown | JSON `sensitiveStripped: true` / MD `227` B / 非法格式 `400` |
| 音频 RIFF/WAVE 分段分析 | `count === segments.length === 4`（BPM/情绪标签/规则/置信度齐全） |
| 转场建议与切点对齐 `offsetMs` | `4` 条唯一转场（零重复），`offsetMs: [-2000, -500, -500, 0]` |
| 音频空态 / 异常校验 | 空态 `hasAudio: false, count: 0` / 缺 CSRF `403` / 非法 `segmentMs` `400` / 未知视频 `404` |
| 音频导出 JSON / Markdown | JSON `sensitiveStripped: true` / MD `332` B |
| `hw35` 回归 | `18` 原则 / OFF `200 thinking-skipped` / ON 未完成 `409 thinking-required` |
| 64 图证据校验 | 盘上魔数 + `IHDR` + SHA256 `64/64`，`buildEvidenceIndex` `200`（`64` 条） |
| 双场景自检与冒烟 | `noPkgMountSelfCheck: 11/11`、`esmMountSelfCheck: 11/11`、`noPkgSmokeOk: true`、`esmSmokeOk: true` |
