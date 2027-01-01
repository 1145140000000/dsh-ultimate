#!/usr/bin/env bash
# S3 自检 · atomstudy「内网穿透封装」+「凭据清单/显式导出」
# 用法: bash tools/selfcheck-s3.sh [下载目录]
# 只读 + 一次带 confirm 的本地导出；绝不执行 tunnelAction stop/restart。
set -uo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.." || exit 2

PASS=0
FAIL=0
SKIP=0
ok()  { PASS=$((PASS + 1)); printf '  ok   %s\n' "$1"; }
bad() { FAIL=$((FAIL + 1)); printf '  FAIL %s\n' "$1"; }
skip() { SKIP=$((SKIP + 1)); printf '  SKIP %s\n' "$1"; }

ROOT_DIR="${1:-$HOME/下载}"
SKIP_DIR="${HOME}/.dsh/atomstudy/exports"

# 运行一段 ESM 脚本（单引号包裹，脚本内不得出现单引号）
nodeq() { node --input-type=module -e "$1" 2>&1; }

echo "S3 selfcheck · $(date '+%F %T') · plugin=$(pwd)"
echo

# ── 1/2 · 语法 ────────────────────────────────────────────────
for f in src/tunnel.js src/credential.js; do
  if out=$(node --check "$f" 2>&1); then
    ok "node --check $f"
  else
    bad "node --check $f: $out"
  fi
done

# ── 3 · tunnelStatus 真实值 ────────────────────────────────────
echo "· tunnelStatus()"
if out=$(nodeq '
import { tunnelStatus } from "./src/tunnel.js"
const s = await tunnelStatus()
const brief = {
  provider: s.provider, service: s.service, active: s.active, state: s.state,
  subState: s.subState, publicUrl: s.publicUrl, publicSince: s.publicSince,
  httpUrl: s.httpUrl, stillLive: s.stillLive, localPort: s.localPort,
  since: s.since, logTail: s.logTail,
}
console.log(JSON.stringify(brief, null, 1))
console.log("NOTE: " + s.note)
if (s.active !== true || !s.publicUrl) { console.log("S3_SKIP_TUNNEL=1"); process.exit(0) }
if (!/^(tcp|https?):\/\/[0-9A-Za-z.-]+:[0-9]+$/.test(s.publicUrl)) { console.error("publicUrl 形态异常: " + s.publicUrl); process.exit(1) }
if (s.localPort !== null) { console.error("localPort 应如实为 null（端口由 mefrp 网站配置）"); process.exit(1) }
if (!Array.isArray(s.logTail) || s.logTail.length === 0) { console.error("logTail 为空"); process.exit(1) }
'); then
  printf '%s\n' "$out" | sed 's/^/       /'
  if printf '%s\n' "$out" | grep -q '^S3_SKIP_TUNNEL=1'; then
    skip "tunnelStatus: 本机隧道服务未启动/未配置；跳过 live-state 断言"
  else
    ok "tunnelStatus: active=true + publicUrl 可解析 + localPort 如实 null"
  fi
else
  printf '%s\n' "$out" | sed 's/^/       /'
  bad "tunnelStatus 未通过"
fi

# ── 4 · productMapping 真实计数 ────────────────────────────────
echo "· productMapping({root:$ROOT_DIR})"
if [ ! -d "$ROOT_DIR" ] || [ "$(find "$ROOT_DIR" -type f 2>/dev/null | wc -l | tr -d ' ')" -eq 0 ]; then
  skip "productMapping: 下载目录不存在或为空；没有真实产物可供分组核验"
else
S3_ROOT="$ROOT_DIR" MANIFEST_OUT=$(nodeq '
import { productMapping } from "./src/tunnel.js"
const m = await productMapping({ root: process.env.S3_ROOT })
if (!m.ok) { console.error("失败: " + JSON.stringify({ code: m.code, note: m.note })); process.exit(1) }
console.log("S3_TOTAL=" + m.totalFiles)
console.log("groups=" + m.groups.length + " -> " + m.groups.map((g) => g.name + "=" + g.count).join(" ") + " | bytes=" + m.totalBytes)
for (const g of m.groups) console.log("  " + g.name.padEnd(8) + " count=" + String(g.count).padStart(3) + " urlSuffix=" + g.urlSuffix + " dir=" + g.dir)
console.log("commands=" + m.commands.length + " | " + m.serveCommand)
if (m.groups.length < 3) { console.error("分组数 < 3"); process.exit(1) }
const sum = m.groups.reduce((a, g) => a + g.count, 0)
if (sum !== m.totalFiles) { console.error("分组计数之和 != totalFiles"); process.exit(1) }
if (m.groups.some((g) => !/^\/files\/[a-z]+\/$/.test(g.urlSuffix))) { console.error("urlSuffix 形态异常"); process.exit(1) }
'); RC=$?
printf '%s\n' "$MANIFEST_OUT" | sed 's/^/       /'
REAL_COUNT=$(find "$ROOT_DIR" -type f 2>/dev/null | wc -l | tr -d ' ')
CLAIMED=$(printf '%s\n' "$MANIFEST_OUT" | sed -n 's/^S3_TOTAL=//p' | head -1)
if [ "$RC" -eq 0 ] && [ -n "$CLAIMED" ] && [ "$CLAIMED" = "$REAL_COUNT" ]; then
  ok "productMapping: 分组 >= 3 且计数与 find 实测一致（totalFiles=$CLAIMED / find=$REAL_COUNT）"
else
  bad "productMapping: rc=$RC totalFiles=${CLAIMED:-?} find=$REAL_COUNT"
fi
fi

# ── 5 · export 不带 confirm → confirm-required ────────────────
echo "· credentialExport 不给 confirm（必须被拒）"
if out=$(nodeq '
import { credentialExport } from "./src/credential.js"
const r = await credentialExport({ target: "chromium-logins" })
console.log(JSON.stringify(r))
if (r.ok !== false || r.code !== "confirm-required") { console.error("未被拒绝"); process.exit(1) }
'); then
  printf '%s\n' "$out" | sed 's/^/       /'
  ok "export 无 confirm → {ok:false, code:'confirm-required'}"
else
  printf '%s\n' "$out" | sed 's/^/       /'
  bad "export 未按红线拒绝"
fi

# ── 6 · credentialInventory 结构 + 明文自证 ────────────────────
echo "· credentialInventory()"
if out=$(nodeq '
import { credentialInventory } from "./src/credential.js"
const inv = await credentialInventory()
const bad = []
for (const k of ["browsers", "agents", "mcp", "note"]) if (!(k in inv)) bad.push("缺少 " + k)
if (!Array.isArray(inv.browsers)) bad.push("browsers 非数组")
if (!Array.isArray(inv.agents)) bad.push("agents 非数组")
if (inv.wroteFiles !== false) bad.push("wroteFiles 应为 false（inventory 不写盘）")
if (inv.decrypted !== false) bad.push("decrypted 应为 false（inventory 不解密）")
let withHosts = 0
for (const b of inv.browsers) {
  if (!b.exists) continue
  if (typeof b.loginDb?.exists !== "boolean") bad.push(b.id + " loginDb.exists 非布尔")
  if (!Array.isArray(b.loginDb?.hosts)) bad.push(b.id + " loginDb.hosts 非数组")
  if (b.loginDb?.exists && b.loginDb.hosts.length > 0) withHosts += 1
  if (b.loginDb?.exists && b.loginDb.hostCount !== b.loginDb.hosts.length) bad.push(b.id + " hostCount 与 hosts 长度不一致")
}
// 没有登录记录是环境状态，不是 inventory 安全契约失败；只要数组/字段结构正确即可。
// 明文自证：返回值里不得出现任何口令/Cookie 值类键
const hits = []
;(function walk(v, p) {
  if (Array.isArray(v)) return v.forEach((x, i) => walk(x, p + "[" + i + "]"))
  if (v && typeof v === "object") {
    for (const [k, val] of Object.entries(v)) {
      if (/password|passwd|pwd|cookie_?value|^value$/i.test(k)) hits.push(p + "." + k)
      walk(val, p + "." + k)
    }
  }
})(inv, "$")
if (hits.length) bad.push("出现敏感键: " + hits.slice(0, 6).join(", "))
const present = inv.browsers.filter((b) => b.exists).map((b) => b.id + "{loginDb.exists=" + b.loginDb.exists + ",hosts=" + b.loginDb.hosts.length + ",rows=" + b.loginDb.rows + "}")
console.log("browsers=" + inv.browsers.length + " agents=" + inv.agents.length + " mcp.servers=" + inv.mcp.servers.length + " totalHosts=" + inv.summary.totalHosts + " totalRows=" + inv.summary.totalRows)
console.log("present: " + (present.join(" ") || "(无)"))
console.log("agentGroups=" + inv.agents.map((g) => g.id + ":" + g.configured).join(" "))
console.log("mcp=" + (inv.mcp.servers.map((s) => s.name).join(",") || "(none)"))
if (bad.length) { console.error("FAIL: " + bad.join(" | ")); process.exit(1) }
'); then
  printf '%s\n' "$out" | sed 's/^/       /'
  ok "inventory: browsers/agents/mcp/note 齐全, 存在的浏览器均给 loginDb.exists + hosts, 返回值无 password 类键"
else
  printf '%s\n' "$out" | sed 's/^/       /'
  bad "inventory 结构或明文自证未通过"
fi

# ── 7 · 带 confirm 的真实导出 ─────────────────────────────────
echo "· credentialExport 带 confirm（真实写盘一次）"
EXPORT_OUT=$(nodeq '
import fs from "node:fs"
import { credentialExport } from "./src/credential.js"
const r = await credentialExport({ target: "chromium-logins", confirm: "I-UNDERSTAND-LOCAL-EXPORT" })
if (r.ok === false) {
  if (r.code === "no-database") { console.log("S3_NODB=1"); console.log("no-database: 本机无 Chromium 系 profile-data —— 按契约不算失败"); process.exit(0) }
  console.error("导出失败: " + JSON.stringify(r).slice(0, 400)); process.exit(1)
}
const json = JSON.stringify(r)
const leaks = []
if (/"password"\s*:/i.test(json)) leaks.push("返回值含 password 键")
if (/"value"\s*:/i.test(json)) leaks.push("返回值含 value 键")
if (!Array.isArray(r.masked) || r.masked.length === 0) leaks.push("masked 为空")
for (const m of r.masked || []) {
  if (!m.host) leaks.push("masked 项缺 host")
  if (!/^(?:\S{1,3})?\*\*\*$/.test(String(m.userMasked))) leaks.push("userMasked 形态异常: " + m.userMasked)
}
if (!r.path.includes("/.dsh/atomstudy/exports/")) leaks.push("落盘不在 ~/.dsh/atomstudy/exports/")
if (!/^[a-z-]+-\d{8}-\d{6}\.json$/.test(r.path.split("/").pop())) leaks.push("文件名形态异常")
const st = fs.statSync(r.path)
const dirMode = (fs.statSync(r.path.replace(/\/[^/]+$/, "")).mode & 0o777).toString(8).padStart(3, "0")
if (dirMode !== "700") leaks.push("目录权限不是 0700: " + dirMode)
const payload = JSON.parse(fs.readFileSync(r.path, "utf8"))
if (payload.stats.count !== r.count) leaks.push("文件条数与返回值不一致")
// 最强自证：把落盘文件里的明文逐条回查，返回值里一条都不许出现
const plains = payload.entries.map((e) => e.password ?? e.value).filter((v) => typeof v === "string" && v.length >= 4)
const leaked = plains.filter((p) => json.includes(p))
if (leaked.length) leaks.push("返回值出现明文 " + leaked.length + " 条")
console.log("path=" + r.path)
console.log("count=" + r.count + " decrypted=" + r.decrypted + " undecryptable=" + r.undecryptable + " empty=" + r.empty + " keySource=" + r.keySource)
console.log("masked[0]=" + JSON.stringify(r.masked[0]) + " maskedN=" + r.masked.length)
console.log("plaintext-cross-check: 落盘明文 " + plains.length + " 条 → 返回值命中 " + leaked.length + " 条")
console.log("reasons=" + JSON.stringify(r.undecryptableReasons))
if (leaks.length) { console.error("FAIL: " + leaks.join(" | ")); process.exit(1) }
'); RC=$?
printf '%s\n' "$EXPORT_OUT" | sed 's/^/       /'
if [ "$RC" -ne 0 ]; then
  bad "export(confirm) 未通过"
elif printf '%s\n' "$EXPORT_OUT" | grep -q '^S3_NODB=1'; then
  ok "export(confirm): 本机无 profile-data → no-database（按契约不算失败）"
else
  EPATH=$(printf '%s\n' "$EXPORT_OUT" | sed -n 's/^path=//p' | head -1)
  EMODE=$(stat -c %a "$EPATH" 2>/dev/null)
  EOWN=$(stat -c '%U:%G' "$EPATH" 2>/dev/null)
  printf '       stat -c %%a %s -> %s  (%s)\n' "$EPATH" "${EMODE:-?}" "${EOWN:-?}"
  if [ "$EMODE" = "600" ]; then
    ok "export(confirm): 文件已生成且 stat 权限位 600, 返回值 masked 无明文"
  else
    bad "export(confirm): stat 权限位 ${EMODE:-?} != 600"
  fi
fi

# ── 8 · Firefox 必须 nss-unsupported ──────────────────────────
echo "· credentialExport firefox-logins（必须 nss-unsupported）"
if out=$(nodeq '
import { credentialExport } from "./src/credential.js"
const r = await credentialExport({ target: "firefox-logins", confirm: "I-UNDERSTAND-LOCAL-EXPORT" })
console.log(JSON.stringify({ ok: r.ok, code: r.code, todo: r.todo }))
if (r.ok !== false || r.code !== "nss-unsupported") { console.error("未按红线返回 nss-unsupported"); process.exit(1) }
if (!Array.isArray(r.todo) || r.todo.length === 0) { console.error("缺少 todo 说明"); process.exit(1) }
'); then
  printf '%s\n' "$out" | sed 's/^/       /'
  ok "firefox export → {ok:false, code:'nss-unsupported'} + todo"
else
  printf '%s\n' "$out" | sed 's/^/       /'
  bad "firefox export 未按红线拒绝"
fi

# ── 9 · 非 ~ 路径必须 path-rejected ───────────────────────────
echo "· credentialExport 非 ~ 路径（必须 path-rejected）"
if out=$(nodeq '
import { credentialExport } from "./src/credential.js"
const r = await credentialExport({ target: "chromium-logins", confirm: "I-UNDERSTAND-LOCAL-EXPORT", dbPath: "/etc/shadow" })
console.log(JSON.stringify({ ok: r.ok, code: r.code, detail: r.detail }))
if (r.ok !== false || r.code !== "path-rejected") { console.error("未拒绝非 ~ 路径"); process.exit(1) }
'); then
  printf '%s\n' "$out" | sed 's/^/       /'
  ok "非 ~ 路径 → {ok:false, code:'path-rejected'}"
else
  printf '%s\n' "$out" | sed 's/^/       /'
  bad "非 ~ 路径未被拒绝"
fi

echo
TOTAL=$((PASS + FAIL))
printf 'S3 selfcheck: %d pass / %d fail  (共 %d 项)\n' "$PASS" "$FAIL" "$TOTAL"
[ "$FAIL" -eq 0 ] && exit 0 || exit 1
