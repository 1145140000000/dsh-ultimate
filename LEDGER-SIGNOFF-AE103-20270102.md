# LEDGER-SIGNOFF-AE103-20270102

> **诚实声明：无实机同源联调截图不算真完成。** 沙箱内 Chromium 156 loopback HTTP 受容器限制，52 张真实 CDP PNG 均诚实标注 `navigationOrigin: "file-fallback-sandbox-http-blocked"`。

## 三档销项汇总（`3.0.0-20270102-ae103`）

- **真完成**：`0`（无实机同源 HTTP 联调截图不得标真完成）
- **部分**：`26`（原 `24` 项 + `HW33_AUX_FLAGS` / `HW33_TOOL_TIERS`，`26×2=52` 张有效 CDP PNG 已落盘并通过 `buildEvidenceIndex` 校验，`consoleErrors=0`）
- **未完成**：`2`（`HW4`、`FRP=0`）

## HW33 实测证据

| 模块 | 检查项 | 结果 |
| --- | --- | --- |
| 辅助页 6 项开关 | 缺 CSRF / 未知开关 / 非法值 | `403` / `404` / `400` |
| 跨模块开关拦截矩阵 | 6 项逐一关闭与恢复 | `6/6`（关 `503 feature-disabled`，开 `200`） |
| 工具三级分类校验 | 非法层级 / 缺 CSRF / 未知工具 | `400` / `403` / `404` |
| 量化 token 差值 | 全开 → 停用高级 → 再停用单工具 | `12/2170` → `8/1140`（省 `1030`）→ `7/1020`（省 `1150`） |
| 52 图证据校验 | 盘上魔数 + `IHDR` + SHA256 | `52/52`，`buildEvidenceIndex` `200` |
