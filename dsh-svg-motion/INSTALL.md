# dsh-ultimate-svg-motion 安装说明

本包是 DSH bundle 插件。推荐的整体安装流程（含依赖、配置合并与重启验证）见仓库根目录的 [docs/INSTALL.md](../docs/INSTALL.md)。

简要步骤：

```bash
# 在仓库根目录执行
dsh plugin --profile web add "file:$(pwd)/dsh-svg-motion"
# 如安装器未自动合并，将本目录 cordis.patch.yml 的 insert 条目合并到 profile 配置
# 重启 DSH 宿主后生效
```

本机自检（不需要重启宿主）：

```bash
bash tools/selfcheck.sh
```

自检脚本使用环境变量 `DSH_BIN`（默认 `dsh`）检查 profile 配置；`tools/rollback.sh` 用于从备份恢复 profile 的 `package.json` / `pnpm-lock.yaml`，默认查找 `*.bak-before-*` 备份文件，也可通过环境变量指定。

## 已知边界

- 只做宿主侧与客户端 UI，**不联网、不调用外部 API、不产生费用**。
- 技能正文会注入系统提示词，可用设置里的 `enableSkill` 一键关闭。
