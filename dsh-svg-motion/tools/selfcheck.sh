#!/usr/bin/env bash
# dsh-svg-motion 自检：语法检查 + 假 ctx 装载测试（不需要重启 dsh web，不碰真实 profile 状态）
set -euo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)"

echo "== 1/3 语法检查 =="
for f in index.js bridge.js client.js styles.js art-direction.js planner.js quality-gate.js reference-card.js transitions.js tools/load-test.mjs tools/gen-styles-md.mjs; do
  node --check "$DIR/$f" && echo "  ✅ $f"
done

echo
echo
echo "== 1.5 风格预设库一致性 =="
node "$DIR/tools/gen-styles-md.mjs" --check

echo
echo "== 2/2 装载自检 =="
node "$DIR/tools/load-test.mjs"

echo
echo "== 3/4 profile 组合检查 =="
PATH="/home/jeson/项目/deepseek-harness/node_modules/.bin:$PATH" dsh --profile web --dump-config 2>/dev/null \
  | grep -n -A2 "@local/dsh-svg-motion" | head -6 || echo "  ⚠ 未在 profile 组合里找到本插件（可能未安装）"

echo
echo "== 3/3 工作流、规划与验收测试 =="
node --test "$DIR"/tests/*.test.mjs

FIX="$DIR/tools/fixtures/ly.json"
OUT_TMP="$(mktemp -d)"
if node "$DIR/tools/plan-shots.mjs" --ly "$FIX" --type T1 --out "$OUT_TMP/shots.json" >/dev/null 2>&1; then
  echo "  ✅ plan-shots.mjs（三红线报表 + 时长自适应）"
else
  echo "  ❌ plan-shots.mjs 未通过红线（fixture 期望应通过）"; exit 1
fi
if node "$DIR/tools/lint-roles.mjs" --shots "$OUT_TMP/shots.json" --strict >/dev/null 2>&1; then
  echo "  ❌ lint-roles.mjs 竟然放过了空 role（应当拒绝）"; exit 1
else
  echo "  ✅ lint-roles.mjs（空 role 被拦下，符合 Y8）"
fi
rm -rf "$OUT_TMP"
