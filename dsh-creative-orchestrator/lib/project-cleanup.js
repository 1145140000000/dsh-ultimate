// v3.0.78 Web UI 三 bug 后端：视频项目清理 / 文件夹映射 / 音频项目摘要。
// 删除安全红线：只删 <dataRoot>/renders/ 直属子目录；单段名校验 + realpath 包含校验
// + 符号链接目标校验，防路径穿越；删除须带与目标一致的 confirm，全部清除须 scope+confirm 双确认。
import { lstat, readdir, realpath, rm, stat } from 'node:fs/promises'
import { basename, join, resolve, sep } from 'node:path'
import { assertFsDelete } from './side-effect-boundary.js'

const TEST_NAME_RE = /^(?:probe|test|demo|sample|tmp|temp|fixture)(?:[-_.].*)?$/i
const TEST_SUFFIX_RE = /[-_.](?:probe|test|demo|sample|tmp)(?:[-_.0-9a-z]*)$/i

export function isTestProjectName(val) {
  const s = String(val || '').trim()
  if (!s) return false
  const base = s.split(/[\\/]/).pop() || s
  if (/测试|探针/.test(base)) return true
  return TEST_NAME_RE.test(base) || TEST_SUFFIX_RE.test(base)
}

export function validateProjectName(name) {
  const s = typeof name === 'string' ? name : ''
  if (!s || s.length > 160) throw new Error('invalid project name')
  if (s.includes('\0') || s.includes('/') || s.includes('\\')) throw new Error('invalid project name: path separators are not allowed')
  if (s === '.' || s === '..' || s.startsWith('.')) throw new Error('invalid project name: dot segments are not allowed')
  if (basename(s) !== s) throw new Error('invalid project name')
  return s
}

export function rendersRootOf(dataRoot) {
  if (typeof dataRoot !== 'string' || !dataRoot.trim()) throw new Error('dataRoot is required')
  return resolve(dataRoot, 'renders')
}

/** Resolve a project dir strictly inside rendersRoot; throws on traversal/symlink escape. */
export async function resolveProjectDir(dataRoot, name) {
  const safe = validateProjectName(name)
  const root = rendersRootOf(dataRoot)
  const target = resolve(root, safe)
  if (target === root || !target.startsWith(root + sep)) throw new Error('project path escapes renders root')
  let lst
  try { lst = await lstat(target) } catch { throw new Error('project not found') }
  if (lst.isSymbolicLink()) {
    const real = await realpath(target).catch(() => null)
    const realRoot = await realpath(root).catch(() => root)
    if (!real || real === realRoot || !real.startsWith(realRoot + sep)) throw new Error('project symlink escapes renders root; refusing to delete')
  } else if (!lst.isDirectory()) {
    throw new Error('project path is not a directory')
  }
  return { name: safe, folderPath: target, rendersRoot: root }
}

async function dirStats(dir, cap = 2000) {
  let fileCount = 0, totalBytes = 0, truncated = false
  const walk = async (d, depth) => {
    if (depth > 6 || truncated) return
    const entries = await readdir(d, { withFileTypes: true }).catch(() => [])
    for (const e of entries) {
      if (fileCount >= cap) { truncated = true; return }
      const p = join(d, e.name)
      if (e.isDirectory()) await walk(p, depth + 1)
      else if (e.isFile()) { fileCount++; const st = await stat(p).catch(() => null); if (st) totalBytes += st.size }
    }
  }
  await walk(dir, 0)
  return { fileCount, totalBytes, truncated }
}

/** Real folder mapping: where video projects actually live on disk. */
export async function listVideoFolderMapping({ dataRoot, mediaRoots = [] } = {}) {
  const root = rendersRootOf(dataRoot)
  const rootExists = await stat(root).then(s => s.isDirectory()).catch(() => false)
  const projects = []
  if (rootExists) {
    const dirs = await readdir(root, { withFileTypes: true }).catch(() => [])
    for (const d of dirs) {
      if (!d.isDirectory() && !d.isSymbolicLink()) continue
      if (d.name.startsWith('.')) continue
      const folderPath = join(root, d.name)
      const files = (await readdir(folderPath).catch(() => [])).slice(0, 12)
      const stats = await dirStats(folderPath)
      const st = await stat(folderPath).catch(() => null)
      projects.push({
        name: d.name, folderPath, files, isTest: isTestProjectName(d.name),
        fileCount: stats.fileCount, totalBytes: stats.totalBytes, statsTruncated: stats.truncated,
        updatedAt: st ? st.mtime.toISOString() : null,
      })
    }
    projects.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
  }
  return {
    ok: true,
    dataRoot: resolve(dataRoot),
    rendersRoot: root,
    rendersRootExists: rootExists,
    mediaRoots: (Array.isArray(mediaRoots) ? mediaRoots : []).filter(x => typeof x === 'string').slice(0, 32),
    projects,
    testProjectCount: projects.filter(p => p.isTest).length,
    note: '视频项目文件夹 = <dataRoot>/renders/<项目名>；删除只作用于该目录内的直属子目录。',
  }
}

/** Manual cleanup of one video project. confirm must equal the project name. */
export async function deleteVideoProject({ dataRoot, name, confirm } = {}) {
  const { name: safe, folderPath, rendersRoot } = await resolveProjectDir(dataRoot, name)
  if (confirm !== safe) throw new Error('confirm must exactly equal the project name')
  const boundary = assertFsDelete({ root: rendersRoot, target: folderPath })
  if (!boundary.ok) throw Object.assign(new Error(`delete refused: ${boundary.code}`), { code: boundary.code })
  await rm(boundary.target, { recursive: true, force: false })
  return { ok: true, deleted: [safe], folderPath }
}

/**
 * Bulk cleanup. scope='test' removes only test/probe/demo projects;
 * scope='all' removes every project dir under renders/ and requires confirm='CLEAR-ALL'.
 * Never touches renders/ itself, files directly under it, or anything outside it.
 */
export async function clearVideoProjects({ dataRoot, scope = 'test', confirm } = {}) {
  if (!['test', 'all'].includes(scope)) throw new Error("scope must be 'test' or 'all'")
  if (scope === 'all' && confirm !== 'CLEAR-ALL') throw new Error("scope 'all' requires confirm='CLEAR-ALL'")
  if (scope === 'test' && confirm !== 'CLEAR-TEST') throw new Error("scope 'test' requires confirm='CLEAR-TEST'")
  const mapping = await listVideoFolderMapping({ dataRoot })
  const targets = mapping.projects.filter(p => scope === 'all' || p.isTest)
  const deleted = [], skipped = []
  for (const p of targets) {
    try {
      const { folderPath, rendersRoot } = await resolveProjectDir(dataRoot, p.name)
      const boundary = assertFsDelete({ root: rendersRoot, target: folderPath })
      if (!boundary.ok) throw Object.assign(new Error(`delete refused: ${boundary.code}`), { code: boundary.code })
      await rm(boundary.target, { recursive: true, force: false })
      deleted.push(p.name)
    } catch (err) { skipped.push({ name: p.name, error: String(err?.message || err).slice(0, 200) }) }
  }
  return { ok: skipped.length === 0, scope, deleted, skipped, remaining: mapping.projects.length - deleted.length }
}

/** Audio project summary: real field is `name` (not `title`); duration from clips when unset. */
export function summarizeAudioProject(p) {
  const tracks = Array.isArray(p?.tracks) ? p.tracks : []
  let clipEnd = 0, clipCount = 0
  for (const t of tracks) for (const c of (Array.isArray(t?.clips) ? t.clips : [])) {
    clipCount++
    const end = (Number(c?.at) || 0) + Math.max(0, (Number(c?.sourceOut) || 0) - (Number(c?.sourceIn) || 0))
    if (end > clipEnd) clipEnd = end
  }
  const declared = Number(p?.durationSec)
  return {
    id: p?.id,
    title: p?.name || p?.title || p?.id,
    name: p?.name || p?.title || p?.id,
    sampleRate: p?.sampleRate || 48000,
    channels: p?.channels ?? null,
    trackCount: tracks.length,
    clipCount,
    durationSec: Number.isFinite(declared) && declared > 0 ? declared : (clipEnd > 0 ? Number(clipEnd.toFixed(3)) : 0),
    revision: p?.revision ?? null,
    status: p?.status || null,
    percent: Number.isFinite(p?.percent) ? p.percent : (Number.isFinite(p?.progress?.percent) ? p.progress.percent : null),
    updatedAt: p?.updatedAt || null,
    createdAt: p?.createdAt || null,
  }
}
