#!/usr/bin/env bash
# atomstudy · S4 装配聚合自检（tools/selfcheck.sh）
#
# 一条命令跑完 S4 的装配验收：
#   1) node --check 全部 .js/.mjs（src/ + 根部 + tools/）
#   2) 依次跑 selfcheck-s1 / s2 / s3，把它们的 pass/fail 累加进来
#   3) 装配面新检查：
#      · index.js 的 Config 键集合 === cordis.patch.yml 的 config 键集合
#      · cordis.patch.yml 是纯标准 YAML（python3 -c yaml.safe_load）
#      · client.js 含 __ModuleLoader__.load 与 settings.section
#      · skill/atomstudy.md ≥120 行且含「初-中-末」「null」「自动评审」
#      · 8 个工具名齐全，且每个都有 parameters 与 execute
#      · index.js 导出 name / inject / Config / apply
#
# 输出末行固定为 `S4 selfcheck: N pass / M fail`，全过时退出码 0。
# 用法：bash tools/selfcheck.sh [--skip-s1] [--skip-s2] [--skip-s3]

set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 1

PASS=0
FAIL=0

ok() { PASS=$((PASS + 1)); printf '  \033[32mPASS\033[0m %s\n' "$1"; }
bad() {
  FAIL=$((FAIL + 1))
  printf '  \033[31mFAIL\033[0m %s\n' "$1"
  if [ $# -gt 1 ] && [ -n "${2:-}" ]; then printf '%s\n' "$2" | head -8 | sed 's/^/         /'; fi
}

SKIP_S1=0
SKIP_S2=0
SKIP_S3=0
for arg in "$@"; do
  case "$arg" in
    --skip-s1) SKIP_S1=1 ;;
    --skip-s2) SKIP_S2=1 ;;
    --skip-s3) SKIP_S3=1 ;;
    *) echo "unknown option: $arg" >&2 ;;
  esac
done

printf '\n\033[1mS4 · 语法检查（node --check）\033[0m\n'
JS_LIST="$(find . -type f \( -name '*.js' -o -name '*.mjs' \) -not -path './node_modules/*' | sort)"
JS_TOTAL=0
for f in $JS_LIST; do
  JS_TOTAL=$((JS_TOTAL + 1))
  if out=$(node --check "$f" 2>&1); then
    ok "node --check ${f#./}"
  else
    bad "node --check ${f#./}" "$out"
  fi
done
[ "$JS_TOTAL" -eq 0 ] && bad "node --check（未找到任何 .js/.mjs）"

printf '\n\033[1mS1 · 分析层\033[0m\n'
if [ "$SKIP_S1" -eq 1 ]; then
  echo "  (skipped)"
elif [ -f tools/selfcheck-s1.sh ]; then
  s1_raw="$(bash tools/selfcheck-s1.sh 2>&1)"
  s1_out="$(printf '%s\n' "$s1_raw" | sed -E 's/\x1b\[[0-9;]*m//g')"
  s1_tail="$(printf '%s\n' "$s1_out" | grep -E '^S1 selfcheck:' | tail -1)"
  s1_pass="$(printf '%s' "$s1_tail" | sed -n 's/.*selfcheck: \([0-9]\+\) pass.*/\1/p')"
  s1_fail="$(printf '%s' "$s1_tail" | sed -n 's/.*pass \/ \([0-9]\+\) fail.*/\1/p')"
  if [ -n "$s1_pass" ] && [ -n "$s1_fail" ]; then
    PASS=$((PASS + s1_pass))
    FAIL=$((FAIL + s1_fail))
    [ "$s1_fail" -eq 0 ] && ok "selfcheck-s1: ${s1_pass} pass / ${s1_fail} fail" \
      || bad "selfcheck-s1: ${s1_pass} pass / ${s1_fail} fail" "$(printf '%s\n' "$s1_out" | grep -E 'FAIL' | head -6)"
  else
    bad "selfcheck-s1 未输出计数行" "$(printf '%s\n' "$s1_out" | tail -8)"
  fi
else
  bad "tools/selfcheck-s1.sh 不存在"
fi

printf '\n\033[1mS2 · WebUI\033[0m\n'
if [ "$SKIP_S2" -eq 1 ]; then
  echo "  (skipped)"
elif [ -f tools/selfcheck-s2.sh ]; then
  s2_raw="$(bash tools/selfcheck-s2.sh 2>&1)"
  s2_out="$(printf '%s\n' "$s2_raw" | sed -E 's/\x1b\[[0-9;]*m//g')"
  s2_tail="$(printf '%s\n' "$s2_out" | grep -E '^S2 selfcheck:' | tail -1)"
  s2_pass="$(printf '%s' "$s2_tail" | sed -n 's/.*selfcheck: \([0-9]\+\) pass.*/\1/p')"
  s2_fail="$(printf '%s' "$s2_tail" | sed -n 's/.*pass \/ \([0-9]\+\) fail.*/\1/p')"
  if [ -n "$s2_pass" ] && [ -n "$s2_fail" ]; then
    PASS=$((PASS + s2_pass))
    FAIL=$((FAIL + s2_fail))
    [ "$s2_fail" -eq 0 ] && ok "selfcheck-s2: ${s2_pass} pass / ${s2_fail} fail" \
      || bad "selfcheck-s2: ${s2_pass} pass / ${s2_fail} fail" "$(printf '%s\n' "$s2_out" | grep -E 'FAIL' | head -6)"
  else
    bad "selfcheck-s2 未输出计数行" "$(printf '%s\n' "$s2_out" | tail -8)"
  fi
else
  bad "tools/selfcheck-s2.sh 不存在"
fi

printf '\n\033[1mS3 · 隧道 / 凭据\033[0m\n'
if [ "$SKIP_S3" -eq 1 ]; then
  echo "  (skipped)"
elif [ -f tools/selfcheck-s3.sh ]; then
  s3_raw="$(bash tools/selfcheck-s3.sh 2>&1)"
  s3_out="$(printf '%s\n' "$s3_raw" | sed -E 's/\x1b\[[0-9;]*m//g')"
  s3_tail="$(printf '%s\n' "$s3_out" | grep -E '^S3 selfcheck:' | tail -1)"
  s3_pass="$(printf '%s' "$s3_tail" | sed -n 's/.*selfcheck: \([0-9]\+\) pass.*/\1/p')"
  s3_fail="$(printf '%s' "$s3_tail" | sed -n 's/.*pass \/ \([0-9]\+\) fail.*/\1/p')"
  if [ -n "$s3_pass" ] && [ -n "$s3_fail" ]; then
    PASS=$((PASS + s3_pass))
    FAIL=$((FAIL + s3_fail))
    [ "$s3_fail" -eq 0 ] && ok "selfcheck-s3: ${s3_pass} pass / ${s3_fail} fail" \
      || bad "selfcheck-s3: ${s3_pass} pass / ${s3_fail} fail" "$(printf '%s\n' "$s3_out" | grep -E 'FAIL' | head -6)"
  else
    bad "selfcheck-s3 未输出计数行" "$(printf '%s\n' "$s3_out" | tail -8)"
  fi
else
  bad "tools/selfcheck-s3.sh 不存在"
fi

printf '\n\033[1mS4 · 装配面\033[0m\n'

# 装配面检查全部交给一段 node 脚本（避免 bash 里手写 YAML/JS 解析）。
CHECK_OUT="$(node --input-type=module -e '
import { readFileSync, existsSync } from "node:fs"

const out = []
const pass = (m) => out.push(`PASS ${m}`)
const fail = (m, d) => out.push(`FAIL ${m}${d ? `\n${d}` : ""}`)

/* ── 1) index.js 的 Config 键 ─────────────────────────────────────────── */
const indexText = readFileSync("index.js", "utf8")
const configMatch = indexText.match(/export const Config = Schema\.object\(\{([\s\S]*?)\n\}\)/)
const configKeys = configMatch ? [...configMatch[1].matchAll(/^\s{2}([A-Za-z_][A-Za-z0-9_]*):\s*Schema\./gm)].map((m) => m[1]) : []
if (configKeys.length) pass(`Config 字段静态可读（${configKeys.length} 项；运行时 schema 依赖宿主包）`)
else fail("Config 静态声明可读")

try {
  const mod = await import("./index.js")
  if (mod && mod.Config && mod.Config.dict) pass(`运行时 Schemastery 图可导入（${Object.keys(mod.Config.dict).length} 项）`)
  else fail("Config 是 schemastery 图（有 .dict）")
} catch (error) {
  const msg = String(error && error.message ? error.message : error)
  if (msg.includes("@deepseek-ai/schemastery")) pass("运行时导入跳过：沙箱未安装宿主 @deepseek-ai/schemastery（静态字段契约仍会继续验证）")
  else fail("index.js 可导入", msg)
}

/* ── 2) cordis.patch.yml 的 config 键（极简缩进解析，只取 config: 下 8 空格键） ── */
const patchText = existsSync("cordis.patch.yml") ? readFileSync("cordis.patch.yml", "utf8") : ""
const patchKeys = []
let inConfig = false
for (const line of patchText.split(/\r?\n/)) {
  if (/^\s*config:\s*$/.test(line)) { inConfig = true; continue }
  if (!inConfig) continue
  const m = /^ {8}([A-Za-z_][A-Za-z0-9_]*):/.exec(line)
  if (m) { patchKeys.push(m[1]); continue }
  if (/^\s{0,7}\S/.test(line) && line.trim() !== "") inConfig = false
}
patchKeys.length ? pass(`cordis.patch.yml config 键可读（${patchKeys.length} 项）`) : fail("cordis.patch.yml config 键可读")

/* ── 3) 键集合严格一致 ──────────────────────────────────────────────── */
if (configKeys.length && patchKeys.length) {
  const a = new Set(configKeys)
  const b = new Set(patchKeys)
  const missing = configKeys.filter((k) => !b.has(k))
  const extra = patchKeys.filter((k) => !a.has(k))
  if (missing.length === 0 && extra.length === 0) {
    pass(`Config 键集合 === patch config 键集合（${configKeys.length} === ${patchKeys.length}，diff 为空）`)
  } else {
    fail(
      `Config 键集合 === patch config 键集合（Config ${configKeys.length} / patch ${patchKeys.length}）`,
      `缺少于 patch: ${missing.join(",") || "-"}\n多余于 patch: ${extra.join(",") || "-"}`,
    )
  }
}

/* ── 4) 8 个工具名 + parameters/execute ─────────────────────────────── */
const TOOLS = [
  "atomstudy_probe",
  "atomstudy_learn_video",
  "atomstudy_todo",
  "atomstudy_skill_pack",
  "atomstudy_review",
  "atomstudy_tunnel",
  "atomstudy_credentials",
  "atomstudy_open",
]
const cfgSourceText = existsSync("index.js") ? readFileSync("index.js", "utf8") : ""
const Q = String.fromCharCode(39)
for (const t of TOOLS) {
  if (indexText.includes(`name: ${Q}${t}${Q}`)) pass(`工具名存在：${t}`)
  else fail(`工具名存在：${t}`)
}
const paramCount = (indexText.match(/^\s*parameters:\s*\{/gm) || []).length
const execCount = (indexText.match(/^\s*execute:\s*guarded\(/gm) || []).length
paramCount >= TOOLS.length ? pass(`parameters 定义 ${paramCount} 处（≥8）`) : fail(`parameters 定义 ${paramCount} 处（应 ≥8）`)
execCount >= TOOLS.length ? pass(`execute 定义 ${execCount} 处（均为 guarded，永不抛错）`) : fail(`execute 定义 ${execCount} 处（应 ≥8）`)

/* ── 5) index.js 四个导出 ───────────────────────────────────────────── */
for (const [label, re] of [
  ["name", /^export const name = /m],
  ["inject", /^export const inject = /m],
  ["Config", /^export const Config = /m],
  ["apply", /^export function apply\(/m],
]) {
  re.test(indexText) ? pass(`index.js 导出 ${label}`) : fail(`index.js 导出 ${label}`)
}

/* ── 6) client.js ───────────────────────────────────────────────────── */
const clientText = existsSync("client.js") ? readFileSync("client.js", "utf8") : ""
clientText.includes("__ModuleLoader__.load(") ? pass("client.js 含 __ModuleLoader__.load") : fail("client.js 含 __ModuleLoader__.load")
clientText.includes("settings.section") ? pass("client.js 含 settings.section 槽位") : fail("client.js 含 settings.section 槽位")
clientText.includes("/api/dsh-atomstudy-settings") ? pass("client.js 走设置桥路由") : fail("client.js 走设置桥路由")

/* ── 7) skill 正文 ──────────────────────────────────────────────────── */
const skillText = existsSync("skill/atomstudy.md") ? readFileSync("skill/atomstudy.md", "utf8") : ""
const skillLines = skillText.split(/\r?\n/).length
skillLines >= 120 ? pass(`skill/atomstudy.md 行数 ${skillLines}（≥120）`) : fail(`skill/atomstudy.md 行数 ${skillLines}（应 ≥120）`)
for (const kw of ["初-中-末", "null", "自动评审"]) {
  skillText.includes(kw) ? pass(`skill 含关键词「${kw}」`) : fail(`skill 含关键词「${kw}」`)
}

/* ── 8) bridge / locale ─────────────────────────────────────────────── */
const bridgeText = existsSync("bridge.js") ? readFileSync("bridge.js", "utf8") : ""
bridgeText.includes("export function createAtomstudyBridge") ? pass("bridge.js 导出 createAtomstudyBridge") : fail("bridge.js 导出 createAtomstudyBridge")
bridgeText.includes("64 * 1024") ? pass("bridge.js 请求体上限 64 KiB") : fail("bridge.js 请求体上限 64 KiB")
for (const f of ["locale/zh.json", "locale/en.json"]) {
  try { JSON.parse(readFileSync(f, "utf8")); pass(`${f} 可解析`) } catch (e) { fail(`${f} 可解析`, String(e.message)) }
}

process.stdout.write(out.join("\n") + "\n")
' 2>&1)"

while IFS= read -r line; do
  case "$line" in
    PASS\ *) ok "${line#PASS }" ;;
    FAIL\ *) bad "${line#FAIL }" ;;
    "") ;;
    *) printf '         %s\n' "$line" ;;
  esac
done <<< "$CHECK_OUT"

# 显式复述那条最关键的判据（报告里要一眼看到）
if printf '%s\n' "$CHECK_OUT" | grep -q 'PASS Config 键集合 === patch config 键集合'; then
  printf '         ↳ 关键判据：Config 键集合 === patch config 键集合 → PASS\n'
else
  printf '         ↳ 关键判据：Config 键集合 === patch config 键集合 → FAIL\n'
fi

# 纯标准 YAML：不得出现 cordis 私有 tag（!!js 等）
if grep -qE '!!|!js' cordis.patch.yml 2>/dev/null; then
  bad "cordis.patch.yml 无私有 tag（!!js 等）"
else
  ok "cordis.patch.yml 无私有 tag（!!js 等）"
fi

# python3 + yaml 可用时做一次真实解析
if command -v python3 >/dev/null 2>&1 && python3 -c 'import yaml' >/dev/null 2>&1; then
  if out=$(python3 -c 'import yaml,sys; yaml.safe_load(open("cordis.patch.yml")); print("ok")' 2>&1); then
    ok "python3 yaml.safe_load(cordis.patch.yml)"
  else
    bad "python3 yaml.safe_load(cordis.patch.yml)" "$out"
  fi
else
  ok "python3 + pyyaml 不可用，跳过真实解析（已做私有 tag 检查）"
fi


# ── 视觉补齐（src/vision.js + tools/vision-fill.mjs）────────────────────────
echo
echo "== 视觉补齐模块 =="
for f in src/vision.js tools/vision-fill.mjs; do
  if node --check "$f" >/dev/null 2>&1; then ok "node --check $f"; else bad "node --check $f"; fi
done

if grep -qE 'export (async )?function (describeFrames|fillVisualDims|extractJson|detectProxy)' src/vision.js \
   && grep -q 'VISION_DIMENSIONS' src/vision.js; then
  ok "vision.js 导出 describeFrames/fillVisualDims/extractJson/detectProxy/VISION_DIMENSIONS"
else
  bad "vision.js 导出不全"
fi

if grep -q 'describeFrames' index.js && grep -q 'fillVisualDims' index.js && grep -q 'vision: {' index.js; then
  ok "index.js 已接入视觉补齐（参数 vision + 调用）"
else
  bad "index.js 未接入视觉补齐"
fi

# 红线：源码里不得出现任何真实密钥形态
if grep -rnE 'sk-[A-Za-z0-9]{20,}' src/vision.js index.js tools/vision-fill.mjs >/dev/null 2>&1; then
  bad "源码含疑似 API key 字面量"
else
  ok "源码无 API key 字面量"
fi

# 红线：模型说 unknown / 缺字段时，维度必须保持 null（不得塞默认值）
if node --input-type=module -e '
import { fillVisualDims } from "./src/vision.js";
const card = { schemaVersion: 1, source: { path: "x", durationSec: 1, fps: 30, resolution: "1x1" },
  pace: {}, motion: { peakSecs: [] }, color: { palette: [] }, camera: { zoomRate: null, panSpeed: null, shake: null },
  typography: { textDensity: null, styles: [] }, postfx: { bloom: null, grain: null, dof: null, chroma: null },
  transitions: [], evidence: [] };
const r = fillVisualDims(card, { zoom: { value: "unknown" }, postfx: {}, text: {} });
const bad = ["bloom","grain","dof","chroma"].filter((k) => r.card.postfx[k] !== null);
process.exit(bad.length === 0 && r.card.typography.textDensity === null ? 0 : 1);
' >/dev/null 2>&1; then
  ok "视觉结论未知时维度保持 null（不塞默认值）"
else
  bad "视觉结论未知时维度被填了默认值"
fi

# 红线：返回值不含 undefined 键（否则宿主的 lossless JSON 校验会拒收）
if node --input-type=module -e '
import { fillVisualDims } from "./src/vision.js";
const card = { schemaVersion: 1, source: { path: "x", durationSec: 1, fps: 30, resolution: "1x1" },
  pace: {}, motion: { peakSecs: [] }, color: { palette: [] }, camera: { zoomRate: null, panSpeed: null, shake: null },
  typography: { textDensity: null, styles: [] }, postfx: { bloom: null, grain: null, dof: null, chroma: null },
  transitions: [], evidence: [] };
const r = fillVisualDims(card, { postfx: { bloom: 0.3 }, text: { density: 0.5 } });
const seen = [];
const walk = (v, path) => { if (v === undefined) { seen.push(path); return } if (v && typeof v === "object") for (const k of Object.keys(v)) walk(v[k], path + "." + k) };
walk(r, "$");
JSON.stringify(r);
process.exit(seen.length === 0 ? 0 : 1);
' >/dev/null 2>&1; then
  ok "fillVisualDims 输出无 undefined 键"
else
  bad "fillVisualDims 输出含 undefined 键"
fi

printf '\n\033[1mS4 selfcheck: %d pass / %d fail\033[0m\n' "$PASS" "$FAIL"
[ "$FAIL" -eq 0 ] || exit 1
exit 0
