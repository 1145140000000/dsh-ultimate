import { existsSync, lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, resolve, relative, extname } from 'node:path'

const DEFAULT_SUBFOLDERS = ['renders', 'audio', 'cutouts', 'analysis', 'logs']
const MAX_TOOL_LOGS = 200
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype'])
const SAFE_SUBFOLDER_RE = /^[a-zA-Z0-9._-]+$/

function isPlainObject(v) {
  return Boolean(v) && typeof v === 'object' && !Array.isArray(v)
}

function sanitizeRulesObject(raw) {
  const out = {}
  if (!isPlainObject(raw)) return out
  for (const [k, v] of Object.entries(raw)) {
    if (FORBIDDEN_KEYS.has(k) || k.includes('\0')) continue
    if (typeof v === 'boolean') out[k] = v
  }
  return out
}

function sanitizeSubfolders(raw) {
  if (!Array.isArray(raw)) return [...DEFAULT_SUBFOLDERS]
  const clean = []
  for (const item of raw) {
    if (typeof item !== 'string') continue
    const trimmed = item.trim()
    if (!trimmed || trimmed === '.' || trimmed === '..' || trimmed.includes('..') || trimmed.includes('\0') || !SAFE_SUBFOLDER_RE.test(trimmed)) continue
    if (!clean.includes(trimmed)) clean.push(trimmed)
  }
  return clean.length > 0 ? clean : [...DEFAULT_SUBFOLDERS]
}

function validateColabEndpoint(raw) {
  const nextEndpoint = String(raw || '').trim()
  if (!nextEndpoint) return ''
  if (nextEndpoint.includes('\0') || /[\r\n]/.test(nextEndpoint)) {
    throw new Error('Colab endpoint contains invalid control characters')
  }
  let parsed
  try {
    parsed = new URL(nextEndpoint)
  } catch {
    throw new Error('Colab endpoint must be a valid http:// or https:// URL')
  }
  if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || !parsed.hostname) {
    throw new Error('Colab endpoint must start with http:// or https://')
  }
  return nextEndpoint
}
let _toolLogs = []
let _boundDataRoot = null
let _explicitOutputDir = false
let _lastStoreError = null

function recordStoreError(op, err) {
  _lastStoreError = { op, message: err?.message || String(err), code: err?.code || null, at: new Date().toISOString() }
  if (process.env.DSH_DEBUG_CONFIG === '1') console.warn(`[studio-config-store] ${op} failed:`, _lastStoreError.message)
}

function atomicWriteJson(targetPath, data) {
  if (String(targetPath || '').includes('\0')) {
    throw new Error('Refusing path with null byte')
  }
  const tmpPath = `${targetPath}.${process.pid}.${Date.now()}.tmp`
  try {
    mkdirSync(resolve(targetPath, '..'), { recursive: true })
    try {
      if (lstatSync(targetPath).isSymbolicLink()) {
        throw new Error('Refusing to overwrite symlinked config file')
      }
    } catch (statErr) {
      if (statErr?.code !== 'ENOENT') throw statErr
    }
    writeFileSync(tmpPath, JSON.stringify(data, null, 2) + '\n', { encoding: 'utf8', mode: 0o600 })
    renameSync(tmpPath, targetPath)
  } catch (err) {
    try { rmSync(tmpPath, { force: true }) } catch {}
    throw err
  }
}

export function getStudioStoreDiagnostics() {
  return { lastError: _lastStoreError ? { ..._lastStoreError } : null }
}

let _configState = {
  outputDir: resolve(process.cwd(), 'dsh-outputs'),
  subfolders: [...DEFAULT_SUBFOLDERS],
  colab: {
    enabled: false,
    defaultFor3d: true,
    preferLocalAe: true,
    endpoint: '',
    tokenSet: false,
    notebookHint: 'scripts/setup-remote-render.sh',
  },
  rules: {},
  updatedAt: new Date().toISOString(),
}

export function getStudioConfigPath(dataRoot) {
  const base = dataRoot ? resolve(dataRoot) : (_boundDataRoot || resolve(process.cwd(), '.dsh-studio'))
  return join(base, 'studio-config.json')
}

export function getToolLogsPath(dataRoot) {
  const base = dataRoot ? resolve(dataRoot) : (_boundDataRoot || resolve(process.cwd(), '.dsh-studio'))
  return join(base, 'logs', 'tool-logs.json')
}

function saveConfigToDisk(dataRoot) {
  try {
    const p = getStudioConfigPath(dataRoot)
    atomicWriteJson(p, _configState)
  } catch (err) {
    recordStoreError('saveConfigToDisk', err)
  }
}

let _logFlushTimer = null
let _pendingLogRoot = null
export function flushToolLogsNow(dataRoot) {
  if (_logFlushTimer) { clearTimeout(_logFlushTimer); _logFlushTimer = null }
  const targetRoot = dataRoot || _pendingLogRoot
  _pendingLogRoot = null
  try {
    const p = getToolLogsPath(targetRoot)
    atomicWriteJson(p, _toolLogs)
  } catch (err) {
    recordStoreError('flushToolLogsNow', err)
  }
}
function saveToolLogsToDisk(dataRoot) {
  if (dataRoot) _pendingLogRoot = resolve(dataRoot)
  if (_logFlushTimer) return
  _logFlushTimer = setTimeout(() => flushToolLogsNow(), 250)
  if (typeof _logFlushTimer.unref === 'function') _logFlushTimer.unref()
}

export function loadStudioConfig(dataRoot, ruleTogglesRef = null) {
  if (dataRoot) _boundDataRoot = resolve(dataRoot)
  try {
    const p = getStudioConfigPath(dataRoot)
    if (existsSync(p)) {
      const parsed = JSON.parse(readFileSync(p, 'utf8'))
      if (isPlainObject(parsed)) {
        const nextOutputDir = (typeof parsed.outputDir === 'string' && parsed.outputDir.trim() && !parsed.outputDir.includes('\0'))
          ? resolve(parsed.outputDir.trim())
          : _configState.outputDir
        if (typeof parsed.outputDir === 'string' && parsed.outputDir.trim() && !parsed.outputDir.includes('\0')) {
          _explicitOutputDir = true
        }
        const parsedColab = isPlainObject(parsed.colab) ? parsed.colab : {}
        let safeEndpoint = _configState.colab.endpoint
        if (typeof parsedColab.endpoint === 'string') {
          try { safeEndpoint = validateColabEndpoint(parsedColab.endpoint) } catch {}
        }
        _configState = {
          ..._configState,
          outputDir: nextOutputDir,
          colab: {
            ..._configState.colab,
            enabled: parsedColab.enabled !== undefined ? Boolean(parsedColab.enabled) : _configState.colab.enabled,
            defaultFor3d: parsedColab.defaultFor3d !== undefined ? Boolean(parsedColab.defaultFor3d) : _configState.colab.defaultFor3d,
            preferLocalAe: parsedColab.preferLocalAe !== undefined ? Boolean(parsedColab.preferLocalAe) : _configState.colab.preferLocalAe,
            endpoint: safeEndpoint,
            tokenSet: parsedColab.tokenSet !== undefined ? Boolean(parsedColab.tokenSet) : _configState.colab.tokenSet,
            notebookHint: typeof parsedColab.notebookHint === 'string' ? parsedColab.notebookHint : _configState.colab.notebookHint,
          },
          rules: { ...(_configState.rules || {}), ...sanitizeRulesObject(parsed.rules) },
          subfolders: sanitizeSubfolders(parsed.subfolders),
          updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : _configState.updatedAt,
        }
        if (ruleTogglesRef && _configState.rules) {
          for (const [k, v] of Object.entries(_configState.rules)) {
            if (ruleTogglesRef[k] && typeof v === 'boolean') {
              ruleTogglesRef[k].enabled = v
            }
          }
        }
      }
    }
  } catch (err) {
    recordStoreError('loadStudioConfig:config', err)
  }
  try {
    const lp = getToolLogsPath(dataRoot)
    if (existsSync(lp)) {
      const parsedLogs = JSON.parse(readFileSync(lp, 'utf8'))
      if (Array.isArray(parsedLogs)) {
        _toolLogs = parsedLogs.slice(0, MAX_TOOL_LOGS)
      }
    }
  } catch (err) {
    recordStoreError('loadStudioConfig:toolLogs', err)
  }
  return getStudioConfig()
}

export function getStudioConfig() {
  return {
    outputDir: _configState.outputDir,
    explicitOutputDir: _explicitOutputDir,
    subfolders: [..._configState.subfolders],
    colab: { ..._configState.colab },
    rules: { ...(_configState.rules || {}) },
    updatedAt: _configState.updatedAt,
  }
}

export function resolveConfiguredRenderRoot(fallbackDataRoot) {
  if (_explicitOutputDir && _configState.outputDir) {
    return resolve(_configState.outputDir)
  }
  return resolve(fallbackDataRoot || _configState.outputDir)
}

export function persistRuleToggle(ruleId, enabled, dataRoot) {
  if (!ruleId || typeof ruleId !== 'string' || FORBIDDEN_KEYS.has(ruleId) || ruleId.includes('\0')) return
  _configState.rules = { ...(_configState.rules || {}), [ruleId]: Boolean(enabled) }
  _configState.updatedAt = new Date().toISOString()
  saveConfigToDisk(dataRoot)
}

export function updateStudioConfig(patch = {}, dataRoot) {
  if (!isPlainObject(patch)) {
    throw new TypeError('Studio config patch must be a plain object')
  }
  if (dataRoot) _boundDataRoot = resolve(dataRoot)
  if (patch.outputDir && typeof patch.outputDir === 'string') {
    const rawDir = patch.outputDir.trim()
    if (rawDir.includes('\0')) {
      throw new Error('Refusing outputDir with null byte')
    }
    const nextDir = resolve(rawDir)
    const blocked = new Set(['/', '/etc', '/usr', '/bin', '/sbin', '/lib', '/lib64', '/proc', '/sys', '/dev', '/boot', '/root'])
    let canonDir = nextDir
    try { canonDir = realpathSync(nextDir) } catch {}
    if (blocked.has(nextDir) || blocked.has(canonDir) || /^[a-zA-Z]:\\(?:Windows|Program Files|System32)?$/i.test(nextDir)) {
      throw new Error(`Refusing unsafe system outputDir: ${nextDir}`)
    }
    _configState.outputDir = nextDir
    _explicitOutputDir = true
    ensureOutputSubfolders(nextDir, _configState.subfolders)
  }
  if (patch.colab !== undefined && isPlainObject(patch.colab)) {
    const c = patch.colab
    const nextEndpoint = c.endpoint !== undefined ? validateColabEndpoint(c.endpoint) : _configState.colab.endpoint
    _configState.colab = {
      ..._configState.colab,
      enabled: c.enabled !== undefined ? Boolean(c.enabled) : _configState.colab.enabled,
      defaultFor3d: c.defaultFor3d !== undefined ? Boolean(c.defaultFor3d) : _configState.colab.defaultFor3d,
      preferLocalAe: c.preferLocalAe !== undefined ? Boolean(c.preferLocalAe) : _configState.colab.preferLocalAe,
      endpoint: nextEndpoint,
      tokenSet: c.tokenSet !== undefined ? Boolean(c.tokenSet) : _configState.colab.tokenSet,
    }
  }
  if (patch.rules !== undefined && isPlainObject(patch.rules)) {
    _configState.rules = { ...(_configState.rules || {}), ...sanitizeRulesObject(patch.rules) }
  }
  _configState.updatedAt = new Date().toISOString()
  saveConfigToDisk(dataRoot)
  return getStudioConfig()
}

export function ensureOutputSubfolders(rootDir = _configState.outputDir, subfolders = _configState.subfolders) {
  const safeSubfolders = sanitizeSubfolders(subfolders)
  const created = []
  try {
    mkdirSync(rootDir, { recursive: true })
    for (const sub of safeSubfolders) {
      const target = join(rootDir, sub)
      if (!existsSync(target)) {
        mkdirSync(target, { recursive: true })
        created.push(sub)
      }
    }
  } catch {}
  return { rootDir, subfolders: [...safeSubfolders], created }
}

export function listMappedOutputFiles({ rootDir = _configState.outputDir, limit = 120 } = {}) {
  const result = {
    rootDir,
    exists: existsSync(rootDir),
    subfolders: _configState.subfolders.map(name => {
      const full = join(rootDir, name)
      return { name, path: full, exists: existsSync(full) }
    }),
    files: [],
  }
  if (!result.exists) return result
  const max = Math.max(10, Math.min(500, Number(limit) || 120))
  const walk = (dir, depth = 0) => {
    if (depth > 3 || result.files.length >= max) return
    let entries = []
    try {
      entries = readdirSync(dir, { withFileTypes: true })
    } catch {
      return
    }
    for (const e of entries) {
      if (result.files.length >= max) break
      const full = join(dir, e.name)
      if (e.isDirectory()) {
        walk(full, depth + 1)
      } else if (e.isFile()) {
        try {
          const st = statSync(full)
          result.files.push({
            name: e.name,
            relPath: relative(rootDir, full),
            category: relative(rootDir, full).split(/[\\/]/)[0] || 'root',
            ext: extname(e.name).toLowerCase(),
            sizeBytes: st.size,
            modifiedAt: st.mtime.toISOString(),
          })
        } catch {}
      }
    }
  }
  walk(rootDir)
  result.files.sort((a, b) => String(b.modifiedAt).localeCompare(String(a.modifiedAt)))
  return result
}

export function recordToolLog(entry = {}, dataRoot) {
  const row = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    at: new Date().toISOString(),
    tool: String(entry.tool || 'unknown'),
    status: String(entry.status || 'ok'),
    durationMs: Number.isFinite(Number(entry.durationMs)) ? Math.round(Number(entry.durationMs)) : null,
    summary: String(entry.summary || '').slice(0, 240),
  }
  _toolLogs.unshift(row)
  if (_toolLogs.length > MAX_TOOL_LOGS) _toolLogs.length = MAX_TOOL_LOGS
  saveToolLogsToDisk(dataRoot)
  return row
}

export function getToolLogs({ limit = 60 } = {}) {
  const cap = Math.max(1, Math.min(MAX_TOOL_LOGS, Number(limit) || 60))
  return _toolLogs.slice(0, cap)
}

export function buildCliMappingSnapshot() {
  const out = _configState.outputDir
  return {
    binary: 'node dsh-creative-orchestrator/bin/dsh-studio.mjs',
    outputDir: out,
    commands: [
      { id: 'capabilities', label: '查看工具与能力', cmd: 'node dsh-creative-orchestrator/bin/dsh-studio.mjs capabilities' },
      { id: 'plan', label: '生成分镜计划', cmd: 'node dsh-creative-orchestrator/bin/dsh-studio.mjs plan --goal "你的主题"' },
      { id: 'compose', label: '合成场景工程', cmd: `node dsh-creative-orchestrator/bin/dsh-studio.mjs compose --out "${out}/renders"` },
      { id: 'audit', label: '渲染前体检', cmd: `node dsh-creative-orchestrator/bin/dsh-studio.mjs audit --dir "${out}"` },
      { id: 'render', label: '并行批处理渲染', cmd: `node dsh-creative-orchestrator/bin/dsh-studio.mjs render --parallel=4 --out "${out}/renders"` },
      { id: 'colab', label: 'Colab 环境引导脚本', cmd: 'bash scripts/setup-remote-render.sh' },
    ],
  }
}
