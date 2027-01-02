# LEDGER-SIGNOFF-AE104-20270102

> **诚实声明：无实机同源联调截图不算真完成。** 沙箱内 Chromium 156 loopback HTTP 受容器限制，56 张真实 CDP PNG 均诚实标注 `navigationOrigin: "file-fallback-sandbox-http-blocked"`。

## 三档销项汇总（`3.0.0-20270102-ae104`）

- **真完成**：`0`（无实机同源 HTTP 联调截图不得标真完成）
- **部分**：`28`（原 `26` 项 + `HW34_ANIM_BROWSE` / `HW34_NAMED_CATALOG`，`28×2=56` 张有效 CDP PNG 已落盘并通过 `buildEvidenceIndex` 校验，`consoleErrors=0`）
- **未完成**：`2`（`HW4`、`FRP=0`）

## HW34 实测证据

| 检查项 | 结果 |
| --- | --- |
| 动画总数 / 唯一编号 / 唯一命名 | `18` / `18` / `18`（零重复） |
| 动效 4 字段（入场 / 缓动 / 时长 / 触发方式） | `18/18` 齐全 |
| 分类计数对账 | `text:3, transition:3, camera:3, particles:3, social:3, scene3d:3, experimental:0` |
| 异常与写护栏校验 | 未知分类 `400` / 未知 ID `404` / 缺 CSRF `403` / 非法参数 `400` |
| 导出 JSON / Markdown | JSON `18` 项（`sensitiveStripped: true`）/ MD `1,661` B / 非法 format `400` |
| 56 图证据校验 | 盘上魔数 + `IHDR` + SHA256 `56/56`，`buildEvidenceIndex` `200` |
