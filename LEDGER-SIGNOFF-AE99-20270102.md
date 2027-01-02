# LEDGER-SIGNOFF-AE99-20270102

> **诚实声明：无实机同源联调截图不算真完成。** 本次沙箱内 Chromium 156 loopback HTTP（`http://127.0.0.1:<port>`）受容器限制返回 `chrome-error://chromewebdata/`，因此 36 张真实 CDP PNG 均诚实标注 `navigationOrigin: "file-fallback-sandbox-http-blocked"`。

## 三档销项汇总（`3.0.0-20270102-ae99`）

- **真完成**：`0`（无实机同源 HTTP 联调截图不得标真完成）
- **部分**：`18`（原 `15` 项 + `HW29_COLAB` / `HW29_SSH` / `HW29_AUDIO`，`18×2=36` 张有效 CDP PNG 已落盘并通过 `buildEvidenceIndex` 校验，`consoleErrors=0`）
- **未完成**：`2`（`HW4`、以及按范围排除的 `FRP` 仍保持 `FRP=0`）

## HW29 实测证据

| 项 | 路由 / 检查 | 结果 |
| --- | --- | --- |
| `HW29_COLAB` / `HW29_SSH` / `HW29_AUDIO` 未配置测连 | `POST /api/studio/guided/:kind/test` | `3/3` 返回 `503 feature-disabled` |
| 缺失 CSRF 写接口 | `POST /config` & `POST /test` | `2/2` 返回 `403` |
| 非法入参校验 | bad URL / port `99999` / `..` 路径 | `3/3` 返回 `400` + `fieldErrors` |
| 凭证零回显与持久化 | 保存后 `GET /config` 及重启实例读回 | `hasSecret: true`，零原文回显 |
| 不可达端口真探测 | `127.0.0.1:1` | `colab: 502 (2ms)` / `ssh: 502 (1ms)` / `audio: 502 (1ms)` |
| 证据截图 | `SCREENSHOT-CHECKLIST-AE99.json` | `36/36` PNG 有效，`docOverflow=false`，`footOverflow=false` |
