# MERGE-UI-AE62-REPORT-20270101（Colab 面板与 GPT 后端 r141 真联调）

- **构建号**：`3.0.0-20270101-ae62`（基于 `ae61` `561,086` B）
- **基线排除**：`EXCLUDED: ui/dsh-data-shard-0.js`（用户本地 `hf*` 三 ID 修复版为唯一权威基线）
- **改动文件**：`ui/production-dashboard.html`（`561,086` B → `571,572` B，`+10,486` B）
- **改动文件 SHA256**：`6679ec4cd873c77ddef5ad0364e48393f142e8ff61b013eef40f48fb0309eaf9`

## 1. 对齐 GPT 后端 `r141` 真实接口与字段映射
- **真实端点**：
  - `GET /api/studio/colab/status`（保留 `LEGACY_ENDPOINT = '/api/studio/colab-status'` 常量定义）
  - `GET /api/studio/colab/launch-script`（`#colabLaunchScriptBtn` 只读获取并纯文本渲染至 `#colabLaunchScriptOut`）
  - `POST /api/studio/colab/config`（`sessionName` / `tunnelUrl`：提交前严格校验合法非脱敏 `https://` 或空值，失败自动回滚并明示原因）
  - `POST /api/studio/colab/stop`（保留 `LEGACY_STOP_ENDPOINT` 常量定义，二次确认后调用）
- **嵌套优先 + 扁平向后兼容**：
  - `sessionName ← session.name`（兼容 `sessionName`）
  - `gpuModel ← session.gpu`（兼容 `gpuModel`）
  - `uptimeSec ← session.runtimeSeconds`（兼容 `uptimeSec` / `runtimeDuration`）
  - `jobStatus ← job.status`（兼容字符串 `job` / `jobStatus`）
  - `recentLogs ← logs`（支持字符串或数组，兼容 `recentLogs`）
  - 缺字段 / 类型错 / 空值逐项写入 `fieldIssues`，零抛错、零假数据。

## 2. 五态真实渲染与 `iframe` 安全门禁
- 五态：`connected` / `tunnel_stale` / `no_session`（`colab_new` 提示，`ensure_session` 存在误报 bug）/ `mcp_unavailable`（`mcp.available === false`）/ `auth_expired`（`mcp.authorized === false` 或 `401`/`403`）；另有 `404`/断连 `unavailable` 降级态。
- **真内嵌门禁**：仅当 `connected` + 合法未脱敏 `https://` + `tunnel.stale !== true` 时挂载 `iframe`（`sandbox="allow-scripts allow-same-origin allow-forms"` + `referrerpolicy="no-referrer"`）；`tunnel.stale === true` 或已脱敏 URL（`***`/`[已脱敏]`）立即清空/拒绝挂载旧 `iframe`，零 `console` 明文日志。

## 3. 定向自测与回归摘要
- 语法校验：`node --check` 通过 `7` 个内联块（含 ESM）+ `19` 个外部 JS（不含 `dsh-data-shard-0.js`）+ 动态 `srcdoc` `<script>`（`SRCDOC_SYNTAX_OK`）。
- 共存隔离：`11` 个 `aeBackend` ID vs `26` 个 `colab` ID 零冲突，并行 `loadStatus()` 无干扰。
- `r141` 嵌套结构 + 扁平兼容 + 五态全覆盖 + `tunnel.stale=true` 清空 `iframe` + 已脱敏 URL 拦截 + `launch-script` 纯文本获取 + 配置 `POST` 校验与回滚 + `404`/`401`/`403` 降级全通过。
- 护栏与回归：`runtime-jobs-ring=0`、`logTail=0`、`credentialRef=4`、AE JS 与 M-COLAB-G `will-change=0`、M-COLAB-G 零 `innerHTML`/`outerHTML`/`document.write`、零裸 `setInterval`、零明文日志；`ae20`–`ae61` 全绿（`10/10 (100%)`、`reduced-motion` 不回退），`CONSOLE_ERRORS: 0`。

## 4. 双镜像路径与本地同步
- **单份沙箱镜像路径**：`/tmp/work/dsh-creative-orchestrator/ui/production-dashboard.html`
- **本地仓库同步命令**（排除 `ui/dsh-data-shard-0.js`）：
```bash
unzip -o dsh-merge-ui-ae62-20270101.zip -x "ui/dsh-data-shard-0.js" -d ~/workspace/dsh-gemini-rewrite/repo/
sha256sum ~/workspace/dsh-gemini-rewrite/repo/ui/production-dashboard.html
# 预期: 6679ec4cd873c77ddef5ad0364e48393f142e8ff61b013eef40f48fb0309eaf9
```
