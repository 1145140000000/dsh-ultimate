/**
 * S3 · 内网穿透封装（M6）
 * 契约：~/项目/atomstudy/docs/10-模块契约.md —「S3 · src/tunnel.js」
 *
 * 只读为主：status/productMapping 不改变任何隧道状态；action 仅在显式调用时执行。
 * 绝不改隧道配置（本地端口由 mefrp 网站侧配置决定，本模块改不了，只能如实说明）。
 */
import { execFile, spawn } from 'node:child_process'
import { promisify } from 'node:util'
import fs from 'node:fs/promises'
import path from 'node:path'
import os from 'node:os'

const execFileAsync = promisify(execFile)

export const SERVICE = 'mefrp-dsh-tunnel.service'
export const TUNNEL_LOG = path.join(os.homedir(), 'mefrp', 'logs', 'mefrp-tunnel.log')
export const ACTIONS = ['start', 'stop', 'restart', 'login']
export const TUNNEL_STATE_DIR = path.join(os.homedir(), '.dsh', 'atomstudy', 'tunnels')

const MAX_TAIL_LINES = 8
const MAX_TAIL_CHARS = 200
const MAX_SAMPLE_FILES = 5
const MAX_MOVE_CMDS = 10
const MAX_WALK_FILES = 200000
const MAX_WALK_DEPTH = 12
const EXPORT_DIR = path.join(os.homedir(), '.dsh', 'atomstudy', 'exports')

/* ─────────────── 通用工具 ─────────────── */

/** systemd 用户总线必须先具备这两个环境变量，否则 systemctl --user 会报 "Failed to connect to bus" */
function systemdEnv() {
  const uid = typeof process.getuid === 'function' ? process.getuid() : 1000
  return {
    ...process.env,
    XDG_RUNTIME_DIR: process.env.XDG_RUNTIME_DIR || `/run/user/${uid}`,
    DBUS_SESSION_BUS_ADDRESS:
      process.env.DBUS_SESSION_BUS_ADDRESS || `unix:path=/run/user/${uid}/bus`,
  }
}

async function systemctlUser(args, timeout = 10000) {
  try {
    const { stdout, stderr } = await execFileAsync('systemctl', ['--user', ...args], {
      env: systemdEnv(),
      timeout,
      maxBuffer: 4 << 20,
      encoding: 'utf8',
    })
    return { ok: true, code: 0, stdout: String(stdout || '').trim(), stderr: String(stderr || '').trim() }
  } catch (err) {
    // systemctl is-active 在 inactive/failed 时退出码非 0 —— 这是有效信息，不是异常
    return {
      ok: false,
      code: typeof err.code === 'number' ? err.code : null,
      stdout: String(err.stdout || '').trim(),
      stderr: String(err.stderr || err.message || '').trim(),
    }
  }
}

/** 脱敏：隧道 token / runId 这类长十六进制串不得出现在返回值里 */
function maskSecrets(text) {
  return String(text)
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, '$1<masked-token>')
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+)\b/g, '<masked-token>')
    .replace(/([?&](?:access_token|token)=)[^&#\s]+/gi, '$1<masked-token>')
    .replace(/[a-f0-9]{24,}/gi, '<masked-id>')
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '<masked-id>')
}

function clip(text, max) {
  const s = String(text)
  return s.length > max ? `${s.slice(0, max)}…` : s
}

/* ─────────────── 日志解析 ─────────────── */

const SUCCESS_RE =
  /^(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?).*?启动 \[([a-z]+)\] 隧道 \[[^\]]+\] 成功.*?\[(\d{1,3}(?:\.\d{1,3}){3}):(\d{1,5})\]/
const FAILURE_RE =
  /^(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?).*?(连接节点失败|启动隧道失败|与节点断开连接)/
const START_RE = /^(\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}:\d{2}(?:\.\d+)?).*?开始启动 ME Frp 客户端/

/**
 * 从隧道日志解析「最后一次成功连接的 Host/端口」。
 * 解析不到返回 null —— 不编造、不用上一次的服务地址兜底。
 */
export function parseTunnelLog(logText) {
  const text = String(logText || '')
  const lines = text.split(/\r?\n/)
  let last = null
  let lastFail = null
  let lastStart = null

  for (const line of lines) {
    const s = SUCCESS_RE.exec(line)
    if (s) {
      last = { at: s[1], proto: s[2], host: s[3], port: Number(s[4]) }
      continue
    }
    const f = FAILURE_RE.exec(line)
    if (f) lastFail = { at: f[1], reason: f[2] }
    const st = START_RE.exec(line)
    if (st) lastStart = { at: st[1] }
  }

  if (!last) {
    return { publicUrl: null, publicHost: null, publicPort: null, publicProto: null, publicSince: null, lastFailure: lastFail, lastStart, note: '日志中未找到任何「启动 [xxx] 隧道 ... 成功, 您可以使用 [host:port] 访问」记录，publicUrl 如实为 null。' }
  }

  // 最后一次成功之后是否又出现了失败/重启 —— 决定「当前公网入口是否仍然在生效」
  const laterFail = lastFail && lastFail.at > last.at ? lastFail : null
  const laterStart = lastStart && lastStart.at > last.at ? lastStart : null

  return {
    publicUrl: `${last.proto}://${last.host}:${last.port}`,
    publicHost: last.host,
    publicPort: last.port,
    publicProto: last.proto,
    publicSince: last.at,
    // tcp 隧道是裸转发：若本地服务本身是 HTTP，则 http://host:port 亦可用
    httpUrl: last.proto === 'tcp' ? `http://${last.host}:${last.port}` : `${last.proto}://${last.host}:${last.port}`,
    lastFailure: lastFail,
    lastStart,
    stillLive: !laterFail && !laterStart,
    note: laterFail
      ? `最后一次成功连接在 ${last.at}，但之后（${laterFail.at}）出现「${laterFail.reason}」，公网入口当前可能已不通；publicUrl 仍是日志中的真实值，不代表此刻可访问。`
      : 'publicUrl 取自日志中最后一次「隧道启动成功」的 Host:端口。',
  }
}

async function readLogTail(file, maxLines = MAX_TAIL_LINES) {
  try {
    const stat = await fs.stat(file)
    const size = stat.size
    const window = Math.min(size, 64 * 1024)
    const fh = await fs.open(file, 'r')
    try {
      const buf = Buffer.alloc(window)
      await fh.read(buf, 0, window, size - window)
      const lines = buf.toString('utf8').split(/\r?\n/).filter((l) => l.trim().length > 0)
      return lines.slice(-maxLines).map((l) => clip(maskSecrets(l), MAX_TAIL_CHARS))
    } finally {
      await fh.close()
    }
  } catch (err) {
    return [`<读取日志失败: ${err.message}>`]
  }
}

/* ─────────────── tunnelStatus ─────────────── */

/**
 * @param {{provider?: string}} opts
 * @returns {Promise<{provider, service, active, publicUrl, localPort, since, logTail}>}
 */
export async function tunnelStatus(opts = {}) {
  const provider = opts.provider || 'mefrp'
  if (provider === 'cloudflare') return managedProcessStatus('cloudflare', opts)
  if (provider === 'frpc') return managedProcessStatus('frpc', opts)
  if (provider !== 'mefrp') return cloudflarePlan(provider)

  const [activeRes, showRes] = await Promise.all([
    systemctlUser(['is-active', SERVICE]),
    systemctlUser(['show', SERVICE, '-p', 'ActiveState', '-p', 'SubState', '-p', 'ActiveEnterTimestamp']),
  ])

  const active = activeRes.stdout === 'active' || /^active$/m.test(activeRes.stdout)
  const props = {}
  for (const line of showRes.stdout.split(/\r?\n/)) {
    const i = line.indexOf('=')
    if (i > 0) props[line.slice(0, i)] = line.slice(i + 1)
  }

  const sinceRaw = props.ActiveEnterTimestamp || null
  const since = normalizeTimestamp(sinceRaw)

  let logText = ''
  try {
    logText = await fs.readFile(TUNNEL_LOG, 'utf8')
  } catch {
    logText = ''
  }
  const parsed = parseTunnelLog(logText)
  const logTail = await readLogTail(TUNNEL_LOG)

  return {
    provider,
    service: SERVICE,
    active,
    state: props.ActiveState || (active ? 'active' : 'unknown'),
    subState: props.SubState || null,
    publicUrl: parsed.publicUrl,
    publicHost: parsed.publicHost,
    publicPort: parsed.publicPort,
    publicProto: parsed.publicProto,
    publicSince: parsed.publicSince,
    httpUrl: parsed.httpUrl || null,
    stillLive: parsed.stillLive === undefined ? null : parsed.stillLive,
    localPort: null,
    localPortNote:
      'localPort 不在本机：mefrp 隧道把公网端口转发到哪一个本地端口，由 mefrp 网站侧「隧道配置」里的本地地址决定（本机只有 token + 隧道 id，日志也不打印本地端口）。本模块无法读取也无法修改它，改端口必须去 mefrp 控制台。',
    since,
    sinceRaw,
    logTail,
    logPath: TUNNEL_LOG,
    note: parsed.note,
    checkedAt: new Date().toISOString(),
  }
}

function normalizeTimestamp(raw) {
  if (!raw || raw === 'n/a') return null
  const m = /(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})/.exec(raw)
  if (!m) return raw
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4]}:${m[5]}:${m[6]}+08:00`)
  return Number.isNaN(d.getTime()) ? raw : d.toISOString()
}

/* ─────────────── tunnelAction ─────────────── */

/**
 * 'start' | 'stop' | 'restart' -> {ok, activeAfter, detail}
 * 契约签名之上追加一道确认闸：stop/restart 会切断本机正在使用的公网入口，
 * 调用方必须显式传 opts.confirm==='I-UNDERSTAND-TUNNEL-ACTION'，否则不执行。
 */
export async function tunnelAction(action, opts = {}) {
  const provider = opts.provider || 'mefrp'
  if (!ACTIONS.includes(action)) {
    return { ok: false, code: 'bad-action', allowed: ACTIONS, activeAfter: null, detail: `未知动作: ${action}` }
  }

  if (action === 'login') {
    if (provider === 'cloudflare') return cloudflareLogin(opts)
    return {
      ok: true,
      provider,
      action: 'login',
      consoleUrl: provider === 'mefrp' ? 'https://www.mefrp.com/' : null,
      note: provider === 'mefrp'
        ? 'ME Frp 使用网页控制台生成 token 与隧道配置（~/mefrp/），本机可通过浏览器打开 https://www.mefrp.com/ 登录后复制启动参数，再用 atomstudy_tunnel(action="start") 启动。'
        : 'frpc 请在 ~/.dsh/atomstudy/frpc.toml 中配置 serverAddr 与 auth.token 后执行 start。',
    }
  }

  if ((action === 'stop' || action === 'restart') && opts.confirm !== 'I-UNDERSTAND-TUNNEL-ACTION') {
    return {
      ok: false,
      code: 'confirm-required',
      need: 'I-UNDERSTAND-TUNNEL-ACTION',
      activeAfter: null,
      detail: `${action} 会切断本机正在使用的公网入口（当前会话可能就靠它），已拒绝执行。`,
    }
  }

  if (provider === 'cloudflare' || provider === 'frpc') {
    return managedProcessAction(provider, action, opts)
  }

  const res = await systemctlUser([action, SERVICE], 30000)
  const after = await systemctlUser(['is-active', SERVICE])
  const activeAfter = after.stdout === 'active'

  return {
    ok: res.ok,
    activeAfter,
    detail: maskSecrets(
      [`systemctl --user ${action} ${SERVICE}`, `exit=${res.code}`, res.stdout, res.stderr]
        .filter(Boolean)
        .join(' | '),
    ),
    code: res.ok ? 'done' : 'systemctl-failed',
    action,
    service: SERVICE,
  }
}

/* ─────────────── productMapping ─────────────── */

const EXT_GROUPS = [
  ['video', ['mp4', 'mkv', 'mov', 'webm', 'avi', 'flv', 'm4v', 'wmv', 'mpeg', 'mpg', 'ts']],
  ['image', ['png', 'jpg', 'jpeg', 'webp', 'gif', 'bmp', 'svg', 'heic', 'avif', 'tif', 'tiff', 'ico']],
  ['doc', ['md', 'txt', 'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'epub', 'csv', 'rtf', 'odt', 'ods']],
  ['archive', ['zip', 'rar', '7z', 'tar', 'gz', 'tgz', 'xz', 'zst', 'bz2', 'deb', 'rpm', 'iso', 'appimage']],
  [
    'code',
    [
      'js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx', 'py', 'sh', 'bash', 'zsh', 'html', 'htm', 'css', 'scss',
      'json', 'yml', 'yaml', 'toml', 'ini', 'conf', 'rs', 'go', 'c', 'h', 'cpp', 'hpp', 'java', 'kt',
      'php', 'rb', 'lua', 'sql', 'xml', 'mftheme',
    ],
  ],
]

const EXT_TO_GROUP = new Map()
for (const [name, exts] of EXT_GROUPS) for (const e of exts) EXT_TO_GROUP.set(e, name)
const GROUP_NAMES = [...EXT_GROUPS.map(([n]) => n), 'other']

function groupOf(fileName) {
  const base = fileName.toLowerCase()
  const dot = base.lastIndexOf('.')
  if (dot <= 0 || dot === base.length - 1) return 'other'
  const ext = base.slice(dot + 1)
  return EXT_TO_GROUP.get(ext) || 'other'
}

function shellQuote(s) {
  return `'${String(s).replace(/'/g, `'\\''`)}'`
}

async function walk(root, budget) {
  const out = []
  let visitedDirs = 0

  async function visit(dir, depth) {
    if (depth > MAX_WALK_DEPTH || out.length >= budget.maxFiles) return
    let entries
    try {
      entries = await fs.readdir(dir, { withFileTypes: true })
    } catch {
      return
    }
    visitedDirs += 1
    entries.sort((a, b) => a.name.localeCompare(b.name))
    for (const ent of entries) {
      if (out.length >= budget.maxFiles) return
      const full = path.join(dir, ent.name)
      if (ent.isSymbolicLink()) continue // 不跟随软链，避免环与越界
      if (ent.isDirectory()) {
        await visit(full, depth + 1)
      } else if (ent.isFile()) {
        let st
        try {
          st = await fs.stat(full)
        } catch {
          continue
        }
        out.push({ path: full, name: ent.name, bytes: st.size, ext: path.extname(ent.name).slice(1).toLowerCase() })
      }
    }
  }

  await visit(root, 0)
  return { files: out, visitedDirs, truncated: out.length >= budget.maxFiles }
}

/**
 * 产物分类映射：只出清单 + 人可执行的命令，绝不改隧道配置。
 * @param {{root: string, publicUrl?: string, port?: number}} opts
 */
export async function productMapping(opts = {}) {
  const rootInput = String(opts.root || path.join(os.homedir(), '下载'))
  if (rootInput.includes('\0')) {
    return { ok: false, code: 'invalid-root', root: null, groups: [], note: '路径包含非法空字节。' }
  }
  const root = path.resolve(rootInput)

  let stat = null
  try {
    stat = await fs.stat(root)
  } catch {
    return { ok: false, code: 'root-missing', root, groups: [], note: `目录不存在或不可读: ${root}` }
  }
  if (!stat.isDirectory()) {
    return { ok: false, code: 'root-not-directory', root, groups: [], note: `不是目录: ${root}` }
  }

  const { files, truncated } = await walk(root, { maxFiles: MAX_WALK_FILES })

  const buckets = new Map(GROUP_NAMES.map((n) => [n, { count: 0, bytes: 0, files: [] }]))
  for (const f of files) {
    const g = groupOf(f.name)
    const b = buckets.get(g)
    b.count += 1
    b.bytes += f.bytes
    if (b.files.length < MAX_SAMPLE_FILES) b.files.push(f)
  }

  let publicUrl = opts.publicUrl || null
  let publicNote = 'publicUrl 由调用方传入或从隧道日志解析；本函数不改变隧道状态。'
  if (!publicUrl) {
    try {
      const parsed = parseTunnelLog(await fs.readFile(TUNNEL_LOG, 'utf8'))
      publicUrl = parsed.publicUrl
      if (!publicUrl) publicNote = parsed.note
    } catch {
      publicUrl = null
      publicNote = '未读到隧道日志，publicUrl 为 null。'
    }
  }

  const httpBase = publicUrl ? publicUrl.replace(/^tcp:\/\//, 'http://') : null
  const listenPort = Number.isInteger(opts.port) ? opts.port : 8000

  const groups = []
  const commands = []
  for (const name of GROUP_NAMES) {
    const b = buckets.get(name)
    if (b.count === 0) continue
    const dir = path.join(root, name)
    const group = {
      name,
      dir,
      count: b.count,
      bytes: b.bytes,
      urlSuffix: `/files/${name}/`,
      exts: extsOfGroup(name),
      sampleFiles: b.files.map((f) => ({ name: f.name, bytes: f.bytes, rel: path.relative(root, f.path) })),
      command: `mkdir -p ${shellQuote(dir)}`,
    }
    groups.push(group)

    // 人可执行的组织命令（只打印，不执行）
    commands.push(`mkdir -p ${shellQuote(dir)}`)
    for (const f of b.files.slice(0, MAX_MOVE_CMDS)) {
      commands.push(`mv -n ${shellQuote(f.path)} ${shellQuote(path.join(dir, f.name))}/`)
    }
    if (b.count > MAX_MOVE_CMDS) {
      commands.push(`# ${name}: 还有 ${b.count - MAX_MOVE_CMDS} 个文件未列出（样例上限 ${MAX_MOVE_CMDS}）`)
    }
  }

  return {
    ok: true,
    root,
    publicUrl,
    httpBase,
    totalFiles: files.length,
    totalBytes: files.reduce((s, f) => s + f.bytes, 0),
    truncated,
    groups,
    commands,
    serveCommand: `python3 -m http.server ${listenPort} --directory ${shellQuote(root)}`,
    // 这条是本模块唯一无法代劳的一步，必须写清
    tunnelPortNote:
      '不真的改隧道配置：mefrp 隧道的「本地端口」由 mefrp 网站上的隧道配置决定，本机改不了。' +
      `要按上面的 /files/<分类>/ 暴露产物，需要 (1) 在 mefrp 控制台把隧道本地端口指向 ${listenPort}（或反之把下面的 --directory 服务端口改成控制台里已配置的端口）；` +
      '(2) 在本地按分类建目录并把文件归位；(3) 由人手动执行上面的命令。本模块只出清单与命令，不执行、不改配置。',
    cloudflare: opts.provider === 'cloudflare' ? cloudflareBranch() : undefined,
    note: publicNote,
    generatedAt: new Date().toISOString(),
  }
}

function extsOfGroup(name) {
  const hit = EXT_GROUPS.find(([n]) => n === name)
  return hit ? hit[1] : []
}

/* ─────────────── cloudflare 分支 ─────────────── */

function cloudflareBranch() {
  return {
    provider: 'cloudflare',
    ok: false,
    active: false,
    publicUrl: null,
    needs: ['CLOUDFLARE_API_TOKEN', '(可选) CLOUDFLARE_ACCOUNT_ID / CLOUDFLARE_TUNNEL_ID / CLOUDFLARE_ZONE'],
    note:
      'cloudflare 分支只输出「需要哪些凭据 + 命令模板」，本模块绝不代发任何网络请求、不创建隧道、不写配置。' +
      '确认 API token 具备 Account:Tunnel 与 DNS:Edit 权限后再手动执行下列命令。',
    commands: [
      'export CLOUDFLARE_API_TOKEN=<your-token>   # 不要写进仓库或日志',
      'cloudflared tunnel login',
      'cloudflared tunnel create atomstudy',
      'cloudflared tunnel route dns atomstudy files.example.com',
      'cloudflared tunnel run --url http://127.0.0.1:8000 atomstudy',
    ],
    warning: '公开暴露产物目录前先确认目录内没有口令/凭据文件；本模块的 credentialExport 输出在 ~/.dsh/atomstudy/exports/，不要放进被隧道暴露的 root 下。',
    exportDir: EXPORT_DIR,
  }
}

function cloudflarePlan(provider) {
  const branch = cloudflareBranch()
  return {
    provider,
    service: null,
    active: false,
    state: 'n/a',
    subState: null,
    publicUrl: null,
    publicHost: null,
    publicPort: null,
    publicProto: null,
    publicSince: null,
    httpUrl: null,
    stillLive: null,
    localPort: null,
    localPortNote: 'cloudflare 分支不读取本机 systemd 服务，也不探测网络。',
    since: null,
    sinceRaw: null,
    logTail: [],
    logPath: TUNNEL_LOG,
    note: branch.note,
    cloudflare: branch,
    checkedAt: new Date().toISOString(),
  }
}


/* ─────────────── cloudflared / frpc 进程管理 ─────────────── */

export function parseCloudflareLog(logText) {
  const text = String(logText || '')
  const m = text.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/gi)
  const publicUrl = m && m.length ? m[m.length - 1] : null
  return {
    publicUrl,
    httpUrl: publicUrl,
    stillLive: Boolean(publicUrl),
    note: publicUrl ? '已从 cloudflared 日志解析出临时公网地址。' : '尚未在 cloudflared 日志中检测到 trycloudflare.com 地址。',
  }
}

function pidAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false
  try {
    process.kill(pid, 0)
    return true
  } catch {
    return false
  }
}

async function readPid(pidFile) {
  try {
    const raw = await fs.readFile(pidFile, 'utf8')
    const pid = Number.parseInt(raw.trim(), 10)
    return pidAlive(pid) ? pid : null
  } catch {
    return null
  }
}

async function managedProcessStatus(provider, opts = {}) {
  const pidFile = path.join(TUNNEL_STATE_DIR, `${provider}.pid`)
  const logFile = path.join(TUNNEL_STATE_DIR, `${provider}.log`)
  const pid = await readPid(pidFile)
  const active = Boolean(pid)
  let logText = ''
  try { logText = await fs.readFile(logFile, 'utf8') } catch { logText = '' }
  const parsed = provider === 'cloudflare' ? parseCloudflareLog(logText) : parseTunnelLog(logText)
  const logTail = logText ? logText.split(/\r?\n/).filter(Boolean).slice(-MAX_TAIL_LINES).map((l) => clip(maskSecrets(l), MAX_TAIL_CHARS)) : []
  return {
    provider,
    service: `${provider}-managed-pid`,
    pid,
    active,
    state: active ? 'active' : 'inactive',
    publicUrl: parsed.publicUrl || null,
    httpUrl: parsed.httpUrl || parsed.publicUrl || null,
    stillLive: active && Boolean(parsed.publicUrl),
    localPort: Number.isInteger(Number(opts.localPort)) ? Number(opts.localPort) : 8000,
    logPath: logFile,
    logTail,
    note: parsed.note,
    checkedAt: new Date().toISOString(),
  }
}

async function cloudflareLogin() {
  try {
    const res = await execFileAsync('cloudflared', ['tunnel', 'login'], { timeout: 25000, encoding: 'utf8' })
    return { ok: true, provider: 'cloudflare', action: 'login', stdout: maskSecrets(res.stdout), stderr: maskSecrets(res.stderr) }
  } catch (err) {
    return {
      ok: false,
      provider: 'cloudflare',
      action: 'login',
      code: err.code === 'ENOENT' ? 'binary-missing' : 'login-failed',
      detail: err.code === 'ENOENT' ? '未检测到 cloudflared 可执行文件，请先安装 cloudflared（无需账号即可用 Quick Tunnel）。' : maskSecrets(err.stderr || err.message),
    }
  }
}

async function managedProcessAction(provider, action, opts = {}) {
  await fs.mkdir(TUNNEL_STATE_DIR, { recursive: true })
  const pidFile = path.join(TUNNEL_STATE_DIR, `${provider}.pid`)
  const logFile = path.join(TUNNEL_STATE_DIR, `${provider}.log`)

  if (action === 'stop' || action === 'restart') {
    const oldPid = await readPid(pidFile)
    if (oldPid) {
      try { process.kill(oldPid, 'SIGTERM') } catch {}
    }
    await fs.rm(pidFile, { force: true }).catch(() => {})
    if (action === 'stop') {
      return { ok: true, provider, action, activeAfter: false, detail: `stopped ${provider} pid=${oldPid || 'none'}` }
    }
  }

  const existingPid = await readPid(pidFile)
  if (existingPid) {
    const st = await managedProcessStatus(provider, opts)
    return { ok: true, provider, action, activeAfter: true, pid: existingPid, publicUrl: st.publicUrl, detail: 'already running' }
  }

  const localPort = Math.max(1, Math.min(65535, Number(opts.localPort) || 8000))
  let bin = 'cloudflared'
  let args = ['tunnel', '--no-autoupdate', '--url', `http://127.0.0.1:${localPort}`]
  if (provider === 'cloudflare' && opts.token) {
    args = ['tunnel', '--no-autoupdate', 'run', '--token', String(opts.token)]
  } else if (provider === 'frpc') {
    bin = 'frpc'
    const cfg = opts.configPath ? String(opts.configPath) : path.join(os.homedir(), '.dsh', 'atomstudy', 'frpc.toml')
    if (cfg.includes('\0') || cfg.startsWith('-')) {
      return { ok: false, provider, action, activeAfter: false, code: 'invalid-config-path', detail: 'frpc 配置文件路径非法' }
    }
    args = ['-c', cfg]
  }

  const outFd = await fs.open(logFile, 'a')
  try {
    const child = spawn(bin, args, { detached: true, stdio: ['ignore', outFd.fd, outFd.fd] })
    await new Promise((resolveSpawn, rejectSpawn) => {
      child.once('error', rejectSpawn)
      child.once('spawn', resolveSpawn)
    })
    child.unref()
    await fs.writeFile(pidFile, String(child.pid), 'utf8')
    if (provider === 'cloudflare') {
      for (let i = 0; i < 8; i++) {
        await new Promise((r) => setTimeout(r, 400))
        const st = await managedProcessStatus('cloudflare', opts)
        if (st.publicUrl) return { ok: true, provider, action, activeAfter: true, pid: child.pid, publicUrl: st.publicUrl, detail: 'cloudflared quick tunnel started' }
      }
    }
    return { ok: true, provider, action, activeAfter: true, pid: child.pid, detail: `${bin} started` }
  } catch (err) {
    return {
      ok: false,
      provider,
      action,
      activeAfter: false,
      code: err.code === 'ENOENT' ? 'binary-missing' : 'spawn-failed',
      detail: err.code === 'ENOENT' ? `未找到 ${bin} 可执行文件，请先安装 ${bin}` : maskSecrets(err.message),
    }
  } finally {
    await outFd.close().catch(() => {})
  }
}
