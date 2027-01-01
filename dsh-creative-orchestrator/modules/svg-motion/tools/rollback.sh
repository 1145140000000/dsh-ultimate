#!/usr/bin/env bash
# dsh-svg-motion 回滚：把 profile 恢复到安装前的 package.json / pnpm-lock.yaml，并摘掉链接。
# 用法: DSH_HOME=~/.dsh DSH_PROFILE=web bash tools/rollback.sh [--dry-run]
#       PKG_BAK=/path/package.json.bak LOCK_BAK=/path/pnpm-lock.yaml.bak bash tools/rollback.sh
set -euo pipefail

PROFILE="${DSH_HOME:-$HOME/.dsh}/profiles/${DSH_PROFILE:-web}"
if [ -n "${PKG_BAK:-}" ]; then
  PKG_BAK="$PKG_BAK"
else
  PKG_BAK="$(ls -t "$PROFILE"/package.json.bak* 2>/dev/null | head -1 || true)"
fi
if [ -n "${LOCK_BAK:-}" ]; then
  LOCK_BAK="$LOCK_BAK"
else
  LOCK_BAK="$(ls -t "$PROFILE"/pnpm-lock.yaml.bak* 2>/dev/null | head -1 || true)"
fi
LINK="$PROFILE/node_modules/dsh-ultimate-svg-motion"
DRY=0
[ "${1:-}" = "--dry-run" ] && DRY=1

echo "profile : $PROFILE"
echo "备份    : ${PKG_BAK:-<未找到>}"
echo "          ${LOCK_BAK:-<未找到>}"
echo "模式    : $([ $DRY = 1 ] && echo 'dry-run（不改动）' || echo '执行')"
echo

for f in "${PKG_BAK:-}" "${LOCK_BAK:-}"; do
  [ -n "$f" ] && [ -f "$f" ] || { echo "❌ 缺少备份文件（可用 PKG_BAK / LOCK_BAK 指定）—— 中止，不做任何改动" >&2; exit 1; }
done

echo "将要执行:"
echo "  1) cp \"$PKG_BAK\" \"$PROFILE/package.json\""
echo "  2) cp \"$LOCK_BAK\" \"$PROFILE/pnpm-lock.yaml\""
echo "  3) rm -f \"$LINK\"（软链，如存在）"
echo "  4) dsh --profile web --dump-config | grep svg-motion  → 期望无输出"
echo
[ $DRY = 1 ] && { echo "dry-run 结束，未改动任何文件。"; exit 0; }

cp "$PKG_BAK" "$PROFILE/package.json"
cp "$LOCK_BAK" "$PROFILE/pnpm-lock.yaml"
rm -f "$LINK"
echo "✅ 已恢复 package.json / pnpm-lock.yaml，已摘除软链"

DSH_BIN="${DSH_BIN:-dsh}"
if "$DSH_BIN" --profile "${DSH_PROFILE:-web}" --dump-config 2>/dev/null | grep -q "dsh-svg-motion"; then
  echo "⚠ 组合里仍能查到 dsh-svg-motion —— 请检查 bundles 是否残留"
  exit 1
fi
echo "✅ profile 组合已不含 dsh-svg-motion"
echo
echo "下一步：重启 DSH 宿主后生效（例如 systemctl --user restart dsh-web）。"
