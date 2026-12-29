# Repository Cleanup & Engineering Hygiene Plan (`v3.0.48`)

> 本方案**不在当前补丁中删除任何既有历史文件**，仅提供在完整本地仓库中按步骤安全执行的瘦身、工程化与补丁规范。

## 1. 根目录历史文档/日志安全归档（回应噪音与体积问题）

在不改动运行时代码与测试的前提下，建议将根目录积累的过程文档归档到 `docs/history/` 或独立分支：

- [ ] 核对当前无脚本引用根目录 `OPTIMIZATION-LOG-R*.md`、`*DIFF*`、`*REMEDIATION*` 临时说明文件：
  ```bash
  git grep -n "OPTIMIZATION-LOG-R" -- scripts/ dsh-creative-orchestrator/
  ```
- [ ] 将已结项的历史优化日志统一移入 `docs/history/logs/`（保留 `git mv` 提交历史）：
  ```bash
  mkdir -p docs/history/logs
  git mv OPTIMIZATION-LOG-R*.md docs/history/logs/
  ```
- [ ] 对已应用完成的 `.patch` / `.diff` 快照不再入库（加入 `.gitignore`：`*.patch`）。
- [ ] `ui/` 镜像目录暂时保留以兼容既有调用，修改始终只改 `dsh-creative-orchestrator/ui/`，随后执行：
  ```bash
  node scripts/sync-ui-mirrors.mjs --write
  node scripts/sync-ui-mirrors.mjs --check
  ```

## 2. Lockfile 与最小 ESLint / CI 落地（回应无锁文件与无静态检查链）

- [ ] 在含网络环境的完整仓库根目录生成 lockfile（不升级主依赖版本）：
  ```bash
  npm install --package-lock-only
  ```
- [ ] 引入最小检查脚本到 `package.json` `scripts`：
  - `"check:ui": "node scripts/sync-ui-mirrors.mjs --check"`
  - `"audit:xss": "node scripts/audit-innerhtml.mjs"`
  - `"check:release": "node scripts/verify-release.mjs --check-only"`
- [ ] 配置 GitHub Actions（`.github/workflows/ci.yml`）在 PR 与 `main` push 时运行：
  1. `node scripts/sync-ui-mirrors.mjs --check`
  2. `node scripts/verify-release.mjs --check-only`
  3. `node --test dsh-creative-orchestrator/tests/*.test.mjs`
  4. `node scripts/audit-innerhtml.mjs`（先作为非阻断告警报告，逐步清零 `needs-review` 行）
- [ ] ESLint 最小规则建议（可选增量引入）：仅启用 `no-undef`、`no-unused-vars`、`eqeqeq` 与安全规则，避免一次性全仓格式化破坏 blame 历史。

## 3. 补丁与发布流规范（回应补丁前缀不统一与回滚成本）

- **强制标准前缀**：所有 `.patch` 必须使用标准 `a/`、`b/` 前缀（禁止出现 `../gh302-fix/...` 或 `gh345-fix/...`），生成后用以下命令自检：
  ```bash
  git apply --check <your.patch>
  ```
- **何从补丁模式切回 PR / Release**：
  - 当前累计补丁已超过 110 个文件，建议将 `dsh-ultimate-3.0.0-fixes-v49.patch` 在完整仓库一次性合入并打标签发版（参照 `docs/RELEASE-CHECKLIST-v3.1.0.md`）。
  - 自 `v3.1.0` 起改用小粒度 **GitHub PR**（每 PR 单一主题、`ci.yml` 全绿合并），避免继续维护跨版本的超大累计补丁。
