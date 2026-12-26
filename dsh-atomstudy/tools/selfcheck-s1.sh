#!/usr/bin/env bash
# atomstudy · S1 自检（tools/selfcheck-s1.sh）
#
# 一条命令跑完 S1 验收 1–5：
#   1) node --check 对 4 个 .js/.mjs 全部通过
#   2) 契约导出齐全（analyze 7 个 / params 4 个 / todo 5 个）
#   3) 对测试视频跑 analyzeVideo，检查 video/shots/sampling/motion/styleCard
#   4) pace.cutsPerMin、motion.motionMean、color.lumaMean 实测非 null；
#      camera/postfx/typography 的 null 维度必须出现在 todo
#   5) cardToSkillMarkdown 七节齐全且 ≥ 800 字符
# 另外跑一次 todo 队列的落盘往返（用临时 HOME，不污染真实 ~/.dsh）。
#
# 用法：bash tools/selfcheck-s1.sh [视频路径]
# 环境变量：ATOMSTUDY_VIDEO 覆盖测试视频路径
#
# 输出末行固定为 `S1 selfcheck: N pass / M fail`，全过时退出码 0。

set -uo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT" || exit 1

PASS=0
FAIL=0

ok() { PASS=$((PASS + 1)); printf '  \033[32mPASS\033[0m %s\n' "$1"; }
bad() {
  FAIL=$((FAIL + 1))
  printf '  \033[31mFAIL\033[0m %s\n' "$1"
  if [ $# -gt 1 ] && [ -n "${2:-}" ]; then printf '         %s\n' "$2" | head -6; fi
}

# 把 node 脚本吐的 "PASS x" / "FAIL x" 行收进计数器
check_stream() {
  while IFS= read -r line; do
    case "$line" in
      PASS\ *) ok "${line#PASS }" ;;
      FAIL\ *) bad "${line#FAIL }" ;;
      *) [ -n "$line" ] && printf '         %s\n' "$line" ;;
    esac
  done
}

VIDEO="${1:-${ATOMSTUDY_VIDEO:-/home/jeson/下载/路辰_概念片_v1.mp4}}"
TMP="$(mktemp -d)"
cleanup() { rm -rf "$TMP"; }
trap cleanup EXIT

printf '\033[1matomstudy S1 selfcheck\033[0m\n'
printf 'root : %s\n' "$ROOT"
printf 'video: %s\n\n' "$VIDEO"

# ---------------------------------------------------------------------------
# 1/5 语法
# ---------------------------------------------------------------------------
echo "== [1/5] node --check =="
for f in src/analyze.js src/params.js src/todo.js tools/analyze-cli.mjs; do
  if [ ! -f "$f" ]; then
    bad "node --check $f" "文件不存在"
    continue
  fi
  if out="$(node --check "$f" 2>&1)"; then
    ok "node --check $f"
  else
    bad "node --check $f" "$out"
  fi
done

# ---------------------------------------------------------------------------
# 2/5 契约导出
# ---------------------------------------------------------------------------
echo "== [2/5] 契约导出 =="
EXPORTS_JS=$(cat <<'NODE'
const want = {
  'src/analyze.js': ['probeEnv', 'probeVideo', 'detectCuts', 'samplePlan', 'extractFrames', 'motionSeries', 'analyzeVideo'],
  'src/params.js': ['buildStyleCard', 'validateCard', 'cardToSkillMarkdown'],
  'src/todo.js': ['listTodos', 'addTodo', 'doneTodo', 'removeTodo', 'clearTodos'],
}
const root = process.env.ATOMU_ROOT
for (const [file, names] of Object.entries(want)) {
  let mod
  try {
    mod = await import(new URL('file://' + root + '/' + file).href)
  } catch (err) {
    console.log(`FAIL ${file} 无法 import: ${err.message}`)
    continue
  }
  const missing = names.filter((n) => typeof mod[n] !== 'function')
  if (missing.length) console.log(`FAIL ${file} 缺导出函数: ${missing.join(',')}`)
  else console.log(`PASS ${file} 导出齐全（${names.length} 个函数）`)
  if (file === 'src/params.js') {
    if (mod.STYLE_CARD_SCHEMA === 1) console.log('PASS src/params.js STYLE_CARD_SCHEMA === 1')
    else console.log(`FAIL src/params.js STYLE_CARD_SCHEMA 应为 1，实际 ${mod.STYLE_CARD_SCHEMA}`)
  }
}
NODE
)
ATOMU_ROOT="$ROOT" node --input-type=module -e "$EXPORTS_JS" >"$TMP/exports.txt" 2>&1
check_stream <"$TMP/exports.txt"

# ---------------------------------------------------------------------------
# 3/5 真实视频跑一遍 analyzeVideo
# ---------------------------------------------------------------------------
echo "== [3/5] analyzeVideo（真实视频） =="
if [ ! -f "$VIDEO" ]; then
  # 没有测试素材就自己造一个，避免自检整体失效
  VIDEO="$TMP/testsrc2.mp4"
  if ffmpeg -v error -f lavfi -i "testsrc2=size=640x360:rate=30:duration=3 [a]; smptebars=size=640x360:rate=30,trim=duration=3,setpts=PTS-STARTPTS [b]; [a][b] concat=n=2:v=1:a=0" -pix_fmt yuv420p -y "$VIDEO" 2>"$TMP/mk.log"; then
    printf '  \033[33m注意\033[0m 原素材不存在，已用 testsrc2 自造：%s\n' "$VIDEO"
  else
    bad "生成测试视频" "$(head -3 "$TMP/mk.log")"
    VIDEO=""
  fi
fi

REPORT="$TMP/report.json"
if [ -n "$VIDEO" ]; then
  if node tools/analyze-cli.mjs "$VIDEO" --json >"$REPORT" 2>"$TMP/cli.log"; then
    ok "tools/analyze-cli.mjs --json 运行成功"
  else
    bad "tools/analyze-cli.mjs --json 运行失败" "$(head -6 "$TMP/cli.log")"
  fi
else
  bad "analyzeVideo 跳过（无可用测试视频）"
fi

ASSERT_JS=$(cat <<'NODE'
import fs from 'node:fs'

const root = process.env.ATOMU_ROOT
const reportPath = process.env.ATOMU_REPORT
let report
try {
  report = JSON.parse(fs.readFileSync(reportPath, 'utf8'))
} catch (err) {
  console.log(`FAIL 读取分析报告: ${err.message}`)
  process.exit(0)
}
const ok = (msg) => console.log(`PASS ${msg}`)
const no = (msg) => console.log(`FAIL ${msg}`)

// —— 3) video / shots / sampling / motion / styleCard ——
if (report.ok === true) ok('analyzeVideo 返回 ok=true')
else no(`analyzeVideo 返回 ok=${report.ok}（${report.video && report.video.error}）`)

const v = report.video || {}
if (typeof v.fps === 'number' && v.fps > 0 && typeof v.durationSec === 'number' && v.durationSec > 0) {
  ok(`video 元数据实测：${v.width}x${v.height} ${v.fps}fps ${v.durationSec}s ${v.codec}`)
} else {
  no(`video 元数据不完整：fps=${v.fps} duration=${v.durationSec}`)
}

const shots = Array.isArray(report.shots) ? report.shots : []
if (shots.length >= 2) ok(`shots = ${shots.length}（≥2）`)
else no(`shots = ${shots.length}（要求 ≥2）`)

const stamps = (report.sampling && report.sampling.timestamps) || []
const byShot = new Map()
for (const t of stamps) {
  if (!byShot.has(t.shotIndex)) byShot.set(t.shotIndex, [])
  byShot.get(t.shotIndex).push(t)
}
const badShot = []
for (const [idx, list] of byShot) {
  const roles = list.map((t) => t.role).sort().join(',')
  if (list.length !== 3 || roles !== 'first,last,mid') badShot.push(`shot${idx}:${list.length}点[${roles}]`)
}
if (!badShot.length && byShot.size > 0) ok(`sampling 每镜头 3 点且含 first/mid/last（${byShot.size} 个镜头，共 ${stamps.length} 点）`)
else no(`sampling 不符合初—中—末：${badShot.join(' ') || '无用样本'}`)

const series = (report.motion && report.motion.series) || []
const nonzero = series.filter((s) => typeof s.motion === 'number' && s.motion > 0).length
if (series.length >= 20 && nonzero > 0) ok(`motion.series = ${series.length} 帧，非 0 帧 ${nonzero} 个`)
else no(`motion.series = ${series.length}，非 0 帧 ${nonzero} 个（要求 ≥20 且非全 0）`)

// —— 4) 三个必测数字 + todo 覆盖 null 维度 ——
const card = report.styleCard || {}
const pace = card.pace || {}
const motion = card.motion || {}
const color = card.color || {}
const measured =
  typeof pace.cutsPerMin === 'number' &&
  typeof motion.motionMean === 'number' &&
  typeof color.lumaMean === 'number'
if (measured) {
  ok(`实测非 null：cutsPerMin=${pace.cutsPerMin} motionMean=${motion.motionMean} lumaMean=${color.lumaMean}`)
} else {
  no(`必测项为 null：cutsPerMin=${pace.cutsPerMin} motionMean=${motion.motionMean} lumaMean=${color.lumaMean}`)
}

const todoText = (Array.isArray(report.todo) ? report.todo : []).join('\n')
const needDims = ['camera', 'postfx', 'typography']
const missingDims = needDims.filter((d) => !todoText.includes(d))
if (!missingDims.length) ok(`todo 覆盖 camera/postfx/typography（共 ${report.todo.length} 项）`)
else no(`todo 缺少维度：${missingDims.join(',')}`)

const { validateCard, cardToSkillMarkdown } = await import('file://' + root + '/src/params.js')
const va = validateCard(card)
if (va.ok) ok('validateCard(styleCard) 通过')
else no(`validateCard 失败：${va.errors.slice(0, 3).join('; ')}`)

// 单维度造假兜底：null 维度必须登记进 todo 或 evidence
const nullDims = []
for (const [dim, obj] of Object.entries({ pace, motion, color, camera: card.camera || {}, typography: card.typography || {}, postfx: card.postfx || {} })) {
  for (const [k, val] of Object.entries(obj)) {
    const empty = val === null || (Array.isArray(val) && val.length === 0)
    if (empty && !todoText.includes(`${dim}.${k}`)) nullDims.push(`${dim}.${k}`)
  }
}
if (!nullDims.length) ok('所有 null 维度均已登记到 todo')
else no(`存在未登记的 null 维度：${nullDims.join(', ')}`)

// —— 5) 技能 markdown ——
const md = cardToSkillMarkdown(card, { title: '视频风格卡', styleId: 'atomstudy-style' })
const sections = ['适用场景', '节奏', '运动', '色彩', '转场', '后处理', '禁忌']
const missSec = sections.filter((s) => !md.includes(`## ${s}`))
if (!missSec.length) ok('cardToSkillMarkdown 七节齐全')
else no(`markdown 缺节：${missSec.join(',')}`)
if (md.length >= 800) ok(`cardToSkillMarkdown 长度 ${md.length} 字符（≥800）`)
else no(`cardToSkillMarkdown 长度 ${md.length} 字符（要求 ≥800）`)
NODE
)
if [ -s "$REPORT" ]; then
  ATOMU_ROOT="$ROOT" ATOMU_REPORT="$REPORT" node --input-type=module -e "$ASSERT_JS" >"$TMP/assert.txt" 2>&1
  check_stream <"$TMP/assert.txt"
else
  bad "跳过 3–5 断言（没有分析报告）"
fi

# ---------------------------------------------------------------------------
# 5/5 todo 队列落盘往返（临时 HOME，不碰真实 ~/.dsh）
# ---------------------------------------------------------------------------
echo "== [5/5] todo 队列落盘往返 =="
TODO_JS=$(cat <<'NODE'
const root = process.env.ATOMU_ROOT
const { listTodos, addTodo, doneTodo, removeTodo, clearTodos } = await import('file://' + root + '/src/todo.js')
const ok = (m) => console.log(`PASS ${m}`)
const no = (m) => console.log(`FAIL ${m}`)

clearTodos()
if (listTodos().items.length === 0) ok('clearTodos 后队列为空')
else no('clearTodos 未清空')

const added = addTodo({ text: '需要视觉模型补 camera.zoomRate', dim: 'camera', source: 'selfcheck' })
if (added.ok && added.item && added.item.id) ok(`addTodo 落盘成功（id=${added.item.id}）`)
else no(`addTodo 失败：${added.error}`)

const dup = addTodo({ text: '需要视觉模型补 camera.zoomRate' })
if (dup.ok && dup.duplicate) ok('addTodo 对同名未完成条目去重')
else no('addTodo 未去重')

if (listTodos().items.length === 1) ok('listTodos 读到 1 条')
else no(`listTodos 读到 ${listTodos().items.length} 条`)

const d = doneTodo(added.item.id)
if (d.ok && d.item.done === true) ok('doneTodo 标记完成')
else no(`doneTodo 失败：${d.error}`)

const rm = removeTodo(added.item.id)
if (rm.ok) ok('removeTodo 删除成功')
else no(`removeTodo 失败：${rm.error}`)

if (listTodos().items.length === 0) ok('删除后队列为空（JSON 往返一致）')
else no('删除后队列非空')
NODE
)
TODO_HOME="$TMP/home"
mkdir -p "$TODO_HOME"
HOME="$TODO_HOME" ATOMU_ROOT="$ROOT" node --input-type=module -e "$TODO_JS" >"$TMP/todo.txt" 2>&1
check_stream <"$TMP/todo.txt"
if [ -f "$TODO_HOME/.dsh/atomstudy/todo.json" ]; then
  ok "待办落盘路径 ~/.dsh/atomstudy/todo.json（临时 HOME 验证）"
else
  bad "待办文件未生成"
fi

# ---------------------------------------------------------------------------
# 汇总
# ---------------------------------------------------------------------------
echo
if [ "$FAIL" -eq 0 ]; then
  printf '\033[32mS1 selfcheck: %d pass / %d fail\033[0m\n' "$PASS" "$FAIL"
  exit 0
fi
printf '\033[31mS1 selfcheck: %d pass / %d fail\033[0m\n' "$PASS" "$FAIL"
exit 1
