#!/usr/bin/env bash
# dsh-svg-motion 回滚：把 web profile 恢复到安装前的 package.json / pnpm-lock.yaml，并摘掉链接。
# 用法: bash tools/rollback.sh [--dry-run]
set -euo pipefail

PROFILE="${DSH_HOME:-$HOME/.dsh}/profiles/web"
STAMP=20261011-150852
PKG_BAK="$PROFILE/package.json.bak-before-svgmotion-$STAMP"
LOCK_BAK="$PROFILE/pnpm-lock.yaml.bak-before-svgmotion-$STAMP"
LINK="$PROFILE/node_modules/@local/dsh-svg-motion"
DRY=0
[ "${1:-}" = "--dry-run" ] && DRY=1

echo "profile : $PROFILE"
echo "备份    : $PKG_BAK"
echo "          $LOCK_BAK"
echo "模式    : $([ $DRY = 1 ] && echo 'dry-run（不改动）' || echo '执行')"
echo

for f in "$PKG_BAK" "$LOCK_BAK"; do
  [ -f "$f" ] || { echo "❌ 缺少备份文件: $f —— 中止，不做任何改动" >&2; exit 1; }
done

echo "将要执行:"
echo "  1) cp \"$PKG_BAK\" \"$PROFILE/package.json\""
echo "  2) cp \"$LOCK_BAK\" \"$PROFILE/pnpm-lock.yaml\""
echo "  3) rm -f \"$LINK\"（软链）"
echo "  4) dsh --profile web --dump-config | grep svg-motion  → 期望无输出"
echo
[ $DRY = 1 ] && { echo "dry-run 结束，未改动任何文件。"; exit 0; }

cp "$PKG_BAK" "$PROFILE/package.json"
cp "$LOCK_BAK" "$PROFILE/pnpm-lock.yaml"
rm -f "$LINK"
echo "✅ 已恢复 package.json / pnpm-lock.yaml，已摘除软链"

if PATH="/home/jeson/项目/deepseek-harness/node_modules/.bin:$PATH" dsh --profile web --dump-config 2>/dev/null | grep -q "dsh-svg-motion"; then
  echo "⚠ 组合里仍能查到 dsh-svg-motion —— 请检查 bundles 是否残留"
  exit 1
fi
echo "✅ profile 组合已不含 dsh-svg-motion"
echo
echo "下一步：重启 dsh web 后生效（插件进入 profile 与退出 profile 都需要重启）。"
echo "  pkill -f 'dsh web' ; cd ~ && nohup dsh web >/tmp/dsh-web.log 2>&1 &"
