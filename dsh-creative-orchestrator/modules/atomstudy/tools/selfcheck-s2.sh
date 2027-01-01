#!/usr/bin/env bash
# atomstudy · S2 自检（webui.js 路由 + webui/index.html 面板）
#
# 一次跑完验收 1–5：
#   1  node --check src/webui.js
#   2  最小 http.createServer 冒烟（ui / panel/state / panel/todo / 缺依赖降级 / SSE 首帧）
#   3  index.html 零外链（http:// | https://）
#   4  四个关键字存在
#   5  六个 tab 标题是无 JS 也可见的静态节点
#
# 不联网、不装依赖、不碰 ~/.dsh 与 dsh web；临时冒烟脚本写到 mktemp 目录，跑完即删。
set -uo pipefail
DIR="$(cd "$(dirname "$0")/.." && pwd)"
HTML="$DIR/webui/index.html"
WEBUI="$DIR/src/webui.js"

PASS=0
FAIL=0

pass() { PASS=$((PASS + 1)); printf 'PASS  %s\n' "$1"; }
fail() { FAIL=$((FAIL + 1)); printf 'FAIL  %s%s\n' "$1" "${2:+ — $2}"; }

echo "== S2 selfcheck · $(basename "$DIR") =="
echo

# ── 1  语法 ────────────────────────────────────────────────────────────
echo "-- 1/5 语法 --"
if node --check "$WEBUI" 2>/tmp/atomstudy-s2-check.err; then
  pass "node --check src/webui.js"
else
  fail "node --check src/webui.js" "$(tail -3 /tmp/atomstudy-s2-check.err | tr '\n' ' ')"
fi
echo

# ── 2  冒烟 ────────────────────────────────────────────────────────────
echo "-- 2/5 冒烟（真实 http.createServer + stub deps） --"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
cat > "$TMP/smoke.mjs" <<'SMOKE'
import { createServer } from 'node:http'

const webuiUrl = process.env.ATOMSTUDY_WEBUI
const { createAtomstudyRoutes, WEBUI_PREFIX } = await import(webuiUrl)

const results = []
const record = (ok, name, detail) => {
  results.push({ ok, name })
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail === undefined ? '' : ` — ${detail}`}`)
}

/** 把 fetch 路由数组挂到一个最小 http 服务器上（不模拟 connection 的任何鉴权层）。 */
function serve(routes) {
  const byPath = new Map(routes.map((r) => [r.path, r]))
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url ?? '/', 'http://127.0.0.1')
      const route = byPath.get(url.pathname)
      if (route === undefined) { res.writeHead(404).end(); return }
      if (!route.methods.includes(req.method ?? 'GET')) { res.writeHead(405).end(); return }
      const chunks = []
      for await (const chunk of req) chunks.push(chunk)
      const request = new Request(url, {
        method: req.method,
        headers: req.headers,
        ...(chunks.length > 0 ? { body: Buffer.concat(chunks) } : {}),
      })
      const response = await route.fetch(request)
      const headers = Object.fromEntries(response.headers.entries())
      if (String(headers['content-type'] ?? '').startsWith('text/event-stream')) {
        res.writeHead(response.status, headers)
        res.end()
        return
      }
      const buffer = Buffer.from(await response.arrayBuffer())
      res.writeHead(response.status, headers)
      res.end(buffer)
    } catch (error) {
      res.writeHead(500, { 'content-type': 'text/plain' })
      res.end(String(error && error.stack ? error.stack : error))
    }
  })
  return new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server)))
}

const originOf = (server) => `http://127.0.0.1:${server.address().port}`

// ── stub deps：形状故意与真实 src 模块不同，验证适配层 ──
const todoStore = []
const stubDeps = {
  config: { masterEnabled: true, enableTodo: true, enableTunnel: true, enableCredential: false, allowWrite: false },
  todo: {
    list: () => ({ ok: true, items: todoStore.map((item, index) => ({ id: String(index + 1), title: item.title, done: false })) }),
    add: (payload) => { todoStore.push({ title: String(payload.title) }); return { ok: true, count: todoStore.length } },
    done: (payload) => { return { ok: true, id: payload.id } },
    remove: (payload) => { return { ok: true, id: payload.id } },
  },
  tunnel: { status: async () => ({ provider: 'mefrp', service: 'mefrp-dsh-tunnel.service', active: false, publicUrl: null, localPort: 8080, logTail: [] }) },
  credential: { inventory: async () => ({ browsers: [{ label: 'chrome', note: 'stub', profiles: 1 }], agents: [], mcp: [], note: 'stub' }) },
  analyze: {},
}

const serverA = await serve(createAtomstudyRoutes(stubDeps))
const serverB = await serve(createAtomstudyRoutes({}))  // deps 全缺：必须降级不 500
const baseA = originOf(serverA)
const baseB = originOf(serverB)

try {
  // ① /ui → 200 text/html，body > 5000
  {
    const response = await fetch(`${baseA}${WEBUI_PREFIX}/ui`)
    const body = await response.text()
    const type = response.headers.get('content-type') ?? ''
    const ok = response.status === 200 && type.includes('text/html') && body.length > 5000
    record(ok, 'GET /ui → 200 text/html 且 body > 5000',
      `status=${response.status} content-type=${type} bytes=${body.length}`)
  }

  // ② /panel/state → 200 且含 modules/todo/tunnel/credential
  {
    const response = await fetch(`${baseA}${WEBUI_PREFIX}/panel/state`)
    const data = await response.json()
    const need = ['modules', 'todo', 'tunnel', 'credential']
    const missing = need.filter((key) => !(key in data))
    const ok = response.status === 200 && missing.length === 0
    record(ok, 'GET /panel/state → 200 且四键齐全',
      `status=${response.status} keys=[${Object.keys(data).join(',')}] todoOpen=${data.todo?.open} tunnelActive=${data.tunnel?.active}`)
  }

  // ③ /panel/todo POST {action:'add'} → 200
  {
    const response = await fetch(`${baseA}${WEBUI_PREFIX}/panel/todo`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'add', title: 'x' }),
    })
    const data = await response.json()
    const ok = response.status === 200 && data.ok === true
    record(ok, 'POST /panel/todo {action:add,title:x} → 200',
      `status=${response.status} body=${JSON.stringify(data)}`)
  }

  // ③b 列表回读，确认 stub 真的被调用
  {
    const response = await fetch(`${baseA}${WEBUI_PREFIX}/panel/todo`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'list' }),
    })
    const data = await response.json()
    const ok = response.status === 200 && Array.isArray(data.items) && data.items.length === 1
    record(ok, 'POST /panel/todo {action:list} → 读回 1 条', `items=${JSON.stringify(data.items)}`)
  }

  // ④ deps 缺项 → /panel/state 仍 200 且 code=module-off
  {
    const response = await fetch(`${baseB}${WEBUI_PREFIX}/panel/state`)
    const data = await response.json()
    const ok = response.status === 200
      && data.todo?.code === 'module-off'
      && data.tunnel?.code === 'module-off'
      && data.credential?.code === 'module-off'
    record(ok, 'deps 全缺 → /panel/state 仍 200 且三处 module-off',
      `status=${response.status} todo=${data.todo?.code} tunnel=${data.tunnel?.code} credential=${data.credential?.code}`)
  }

  // ④b deps 缺项时动作路由也不抛
  {
    const response = await fetch(`${baseB}${WEBUI_PREFIX}/panel/tunnel`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'status' }),
    })
    const data = await response.json()
    record(response.status === 200 && data.code === 'module-off',
      'deps 缺项 → POST /panel/tunnel 仍 200 {code:module-off}', `status=${response.status} code=${data.code}`)
  }

  // ⑤ SSE 首帧：真流式，含 event: hello
  {
    const routes = createAtomstudyRoutes(stubDeps)
    const route = routes.find((item) => item.path === `${WEBUI_PREFIX}/events`)
    const response = await route.fetch(new Request(`http://127.0.0.1${WEBUI_PREFIX}/events`))
    const type = response.headers.get('content-type') ?? ''
    const reader = response.body.getReader()
    const chunk = await reader.read()
    await reader.cancel().catch(() => {})
    const text = new TextDecoder().decode(chunk.value ?? new Uint8Array())
    record(type.startsWith('text/event-stream') && text.includes('event: hello'),
      'GET /events → text/event-stream 且首帧 event: hello',
      `content-type=${type} firstFrame=${JSON.stringify(text.slice(0, 60))}`)
  }

  // ⑥ 未知动作 → 明确错误码而不是 500
  {
    const response = await fetch(`${baseB}${WEBUI_PREFIX}/panel/todo`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action: 'nope' }),
    })
    const data = await response.json()
    record(response.status === 200 && data.ok === false && data.code === 'bad-action',
      '未知 action → 200 {ok:false,code:bad-action}', `status=${response.status} code=${data.code}`)
  }
} finally {
  await new Promise((resolve) => serverA.close(resolve))
  await new Promise((resolve) => serverB.close(resolve))
}

const failed = results.filter((item) => !item.ok).length
process.exit(failed === 0 ? 0 : 1)
SMOKE

SMOKE_OUT="$(ATOMSTUDY_WEBUI="$WEBUI" node "$TMP/smoke.mjs" 2>&1)"
SMOKE_RC=$?
SMOKE_CHECKS="$(printf '%s\n' "$SMOKE_OUT" | grep -c -E '^(PASS|FAIL) ' || true)"
if [ "$SMOKE_CHECKS" -eq 0 ]; then
  # 冒烟脚本自身崩了：原样贴出报错，别只留一个空结果
  printf '%s\n' "$SMOKE_OUT"
fi
while IFS= read -r line; do
  case "$line" in
    PASS\ *) pass "${line#PASS  }" ;;
    FAIL\ *) fail "${line#FAIL  }" ;;
  esac
done <<< "$SMOKE_OUT"
if [ "$SMOKE_RC" -ne 0 ]; then
  echo "  (冒烟脚本退出码 $SMOKE_RC)"
fi
echo

# ── 3  零外链 ──────────────────────────────────────────────────────────
echo "-- 3/5 零外链 --"
EXT_HITS="$(grep -c -E 'https?://' "$HTML" || true)"
echo "  grep -c -E 'https?://' webui/index.html = $EXT_HITS"
if [ "$EXT_HITS" -eq 0 ]; then
  pass "index.html 无 http:// 或 https:// 外链（含注释；xmlns 未使用，内联 SVG 在 HTML5 下无需命名空间）"
else
  fail "index.html 存在 $EXT_HITS 处外链" "$(grep -n -E 'https?://' "$HTML" | head -3 | tr '\n' ' ')"
fi
# 额外：不得出现「根路径绝对文件系统路径」引用（/home/ 之类）
ABS_HITS="$(grep -c -E '"/(home|root|mnt|opt|var|usr|etc)/' "$HTML" || true)"
echo "  grep -c 绝对文件系统路径 = $ABS_HITS"
if [ "$ABS_HITS" -eq 0 ]; then
  pass "index.html 未出现白名单外的绝对路径"
else
  fail "index.html 出现绝对文件系统路径 $ABS_HITS 处"
fi
echo

# ── 4  关键字 ──────────────────────────────────────────────────────────
echo "-- 4/5 关键实现标记 --"
check_kw() { # $1=固定串 $2=人话
  local n
  n="$(grep -c -F -- "$1" "$HTML" || true)"
  echo "  grep -c -F '$1' = $n"
  if [ "$n" -ge 1 ]; then pass "index.html 含 $2（$1）"; else fail "index.html 缺 $2（$1）"; fi
}
check_kw 'backdrop-filter' '液态玻璃'
check_kw '-webkit-backdrop-filter' '液态玻璃 -webkit 前缀'
check_kw '@supports not (backdrop-filter: blur(1px))' '无 backdrop-filter 时不透明降级'
check_kw '@media (max-width: 420px)' '移动端断点'
check_kw 'EventSource' 'SSE 订阅'
check_kw 'stub' '未实现模块徽标'
echo

# ── 5  静态 tab ────────────────────────────────────────────────────────
echo "-- 5/5 无 JS 首屏 tab --"
TAB_MISS=0
for tab in 概览 分析 待办 隧道 凭据 设置; do
  # 只认 tabbar 里 <span>标签</span> 这种静态节点
  n="$(grep -c -F "<span>$tab</span>" "$HTML" || true)"
  if [ "$n" -ge 1 ]; then
    echo "  tab '$tab' 静态节点 ×$n"
  else
    echo "  tab '$tab' 缺失"
    TAB_MISS=$((TAB_MISS + 1))
  fi
done
if [ "$TAB_MISS" -eq 0 ]; then
  pass "六个 tab 标题均为静态 <span> 节点（无 JS 可见）"
else
  fail "有 $TAB_MISS 个 tab 标题不是静态节点"
fi
echo

# ── 汇总 ───────────────────────────────────────────────────────────────
if [ "$FAIL" -eq 0 ]; then
  printf 'S2 selfcheck: %d pass / 0 fail\n' "$PASS"
  exit 0
fi
printf 'S2 selfcheck: %d pass / %d fail\n' "$PASS" "$FAIL"
exit 1
