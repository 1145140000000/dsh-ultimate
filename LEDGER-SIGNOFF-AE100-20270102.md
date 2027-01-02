# LEDGER-SIGNOFF-AE100-20270102

> **诚实声明：无实机同源联调截图不算真完成。** 沙箱内 Chromium 156 loopback HTTP 受容器限制，40 张真实 CDP PNG 均诚实标注 `navigationOrigin: "file-fallback-sandbox-http-blocked"`。

## 三档销项汇总（`3.0.0-20270102-ae100`）

- **真完成**：`0`（无实机同源 HTTP 联调截图不得标真完成）
- **部分**：`20`（原 `18` 项 + `HW30_KAZUMI_RULES` / `HW30_ANIME_TEST`，`20×2=40` 张有效 CDP PNG 已落盘并通过 `buildEvidenceIndex` 校验，`consoleErrors=0`）
- **未完成**：`2`（`HW4`、以及按范围排除的 `FRP=0`）

## HW30 实测证据

| 检查项 | 结果 |
| --- | --- |
| 零内置来源（`builtInSourcesCount`） | `0` |
| 缺 CSRF（`import` / `PATCH` / `DELETE` / `test-parse`） | `4/4` 返回 `403` |
| 非法规则 JSON 校验 | `400` + `fieldErrors` |
| 敏感头（Authorization/Cookie）脱敏与导出剔除 | 响应、导出与落盘文件均零原文回显 |
| 停用规则调用解析 | `409`（`rule-disabled`） |
| 本地 mock 三段提取链（搜索→详情→剧集） | `200`（search `1` / episodes `2` / `7ms`） |
| 未匹配 / 缺剧集 | `422 no-search-match`（`1ms`）/ `422 missing-episodes`（`3ms`） |
| 超时 / 不可达 | `504 request-timeout-120ms`（`122ms`）/ `502 network-error:ECONNREFUSED`（`2ms`） |
| 40 张 PNG 证据校验 | `40/40` 魔数+`IHDR`+SHA256 一致，`buildEvidenceIndex` `200` |
