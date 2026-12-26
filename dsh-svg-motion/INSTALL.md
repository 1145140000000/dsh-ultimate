# dsh-svg-motion 安装与验收记录

> 技能源：`/home/jeson/文档/qq/SVG_Motion_AI_Workflow_Master_Skill.zip`（内含 master skill + README）
> 插件位置：`/home/jeson/dsh-plugins/dsh-svg-motion`
> 安装时间：2026-10-11 15:08（web profile）

## 一、安装（已完成）

本机 `pnpm` 不在 PATH 上，`plugin_manager install_bundle` 会以 `spawn pnpm ENOENT` 失败。官方可用路径是 dsh CLI 子命令：

```bash
PATH="/home/jeson/项目/deepseek-harness/node_modules/.bin:$PATH" \
  dsh plugin --profile web add "link:/home/jeson/dsh-plugins/dsh-svg-motion"
```

实测输出：`+ @local/dsh-svg-motion link:…` / `Packages: +22 -64` / `Done in 18.6s`。

安装前备份（回滚用）：

- `/home/jeson/.dsh/profiles/web/package.json.bak-before-svgmotion-20261011-150852`
- `/home/jeson/.dsh/profiles/web/pnpm-lock.yaml.bak-before-svgmotion-20261011-150852`

## 二、验收记录（命令 + 实测结果）

| # | 命令 | 结果 |
| --- | --- | --- |
| 1 | `node --check index.js / bridge.js / client.js` | ✅ 三件全部通过 |
| 2 | `bash tools/selfcheck.sh` | ✅ **40 pass / 0 fail** |
| 3 | `dsh --profile web --dump-config` | exit 0，第 1691–1696 行出现 `# == @local/dsh-svg-motion` + `- id: dsh-svg-motion` + 完整 config |
| 4 | `plugin_status @local/dsh-svg-motion` | ⚠ 报 “is not installed” —— **运行中的进程尚未重载，属预期**（bundle 变更需重启 dsh web） |

`tools/load-test.mjs` 覆盖的 5 组断言：

1. **Config × patch 同形**：`Config.dict` 29 字段 == `cordis.patch.yml` 29 字段；越界值 `aestheticThreshold=200` 被 schemastery 拒绝（`expected number <= 100`）。
2. **全开装载**：注册 7 个工具、注入 1 个技能段（`name=svg-motion:skill`、`order=9500`、正文 11149 字符 == 技能文件字符数，未截断）、挂 2 条设置路由。
3. **工具契约 + 真调**：7 个工具的 `name/description/parameters/execute` 齐备，逐个带样本参数执行均返回有效 JSON。
4. **设置桥**：describe 返回 29 字段；合法写入 revision 7→8；拒未知字段 / 拒 `unset` / 拒多段路径 / 拒陈旧 revision / 拒畸形 body；非 loopback → 403、非 POST → 405、空 body → 400。
5. **全关**：`enableSkill=false` + `enableWorkflowTools=false` → 0 工具、0 技能段，设置桥仍在（关功能不影响配置页）。

## 三、生效条件

bundle 型插件进/出 profile 都要**重启 dsh web**：

```bash
pkill -f 'dsh web' ; cd ~ && nohup dsh web >/tmp/dsh-web.log 2>&1 &
```

重启后可见：设置页新增「SVG 动效工坊」；`svg_motion_*` 七件工具进入工具面；技能正文随系统提示词注入（可关）。

## 四、回滚

```bash
bash /home/jeson/dsh-plugins/dsh-svg-motion/tools/rollback.sh --dry-run   # 先看将做什么
bash /home/jeson/dsh-plugins/dsh-svg-motion/tools/rollback.sh             # 执行
```

回滚 = 恢复 `package.json` / `pnpm-lock.yaml` 备份 + 摘除 `node_modules/@local/dsh-svg-motion` 软链，并断言 profile 组合里不再含 `dsh-svg-motion`。同样需重启 dsh web 才彻底退出。

## 五、已知边界

- 只做宿主侧与客户端 UI，**不联网、不调用外部 API、不产生费用**。
- 技能正文 11149 字符，常年注入系统提示词，可用设置里 `enableSkill` 一键关掉。
- 客户端设置页为硬编码中文，未接 i18n。
