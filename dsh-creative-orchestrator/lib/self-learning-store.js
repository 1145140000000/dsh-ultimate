/**
 * Self-Learning Markdown Knowledge Store (reference-only, NOT auto-injected into prompt context).
 * Organizes post-run learnings and reference-video breakdowns under dedicated subfolders:
 * aesthetic, visual-effects, camera-motion, audio-bgm, blender-3d, reference-videos.
 */

import { mkdir, readdir, readFile, writeFile, stat } from 'node:fs/promises'
import { join, resolve, sep, extname } from 'node:path'

export const SELF_LEARNING_CATEGORIES = Object.freeze([
  { id: 'aesthetic', label: '审美（排版/海报/配色/字体）' },
  { id: 'visual-effects', label: '视觉效果（AE动效/转场/辉光/模糊）' },
  { id: 'camera-motion', label: '运镜（曲线/推拉摇移/去AI感）' },
  { id: 'audio-bgm', label: '音频与BGM（卡点/乐器/配乐）' },
  { id: 'blender-3d', label: '3D 与街景建模' },
  { id: 'reference-videos', label: '参考视频学习成果' },
])

const ALLOWED_CATEGORY_IDS = new Set(SELF_LEARNING_CATEGORIES.map(c => c.id))

function safeSlug(input, fallback = 'note') {
  const cleaned = String(input || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5_-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
  return cleaned || fallback
}

function assertInsideRoot(rootDir, targetPath) {
  const root = resolve(rootDir)
  const target = resolve(targetPath)
  if (target !== root && !target.startsWith(root + sep)) {
    throw new Error('path escapes self-learning root')
  }
  return target
}

export function resolveSelfLearningRoot(dataRoot) {
  return join(resolve(dataRoot || '.'), 'self-learning')
}

export async function ensureSelfLearningDirs(dataRoot) {
  const root = resolveSelfLearningRoot(dataRoot)
  await mkdir(root, { recursive: true })
  for (const cat of SELF_LEARNING_CATEGORIES) {
    await mkdir(join(root, cat.id), { recursive: true })
  }
  return { ok: true, root, categories: SELF_LEARNING_CATEGORIES.map(c => c.id) }
}

export async function saveLearningNote({
  dataRoot,
  category = 'aesthetic',
  title = 'Untitled Learning',
  summary = '',
  webFindings = [],
  parameters = {},
  tags = [],
  date = new Date().toISOString().slice(0, 10),
} = {}) {
  const cat = ALLOWED_CATEGORY_IDS.has(category) ? category : 'aesthetic'
  const { root } = await ensureSelfLearningDirs(dataRoot)
  const slug = `${safeSlug(date, 'note')}-${safeSlug(title, 'untitled')}.md`
  const filePath = assertInsideRoot(root, join(root, cat, slug))

  const safeTags = Array.isArray(tags) ? tags.map(t => String(t || '').trim()).filter(Boolean).slice(0, 12) : []
  const findings = Array.isArray(webFindings) ? webFindings.map(f => String(f || '').trim()).filter(Boolean).slice(0, 30) : []
  const paramEntries = parameters && typeof parameters === 'object' ? Object.entries(parameters).slice(0, 30) : []

  const lines = [
    `# ${String(title || 'Untitled Learning').trim()}`,
    '',
    `- **日期**: ${date}`,
    `- **分类**: \`${cat}\``,
    `- **标签**: ${safeTags.length ? safeTags.join(', ') : '无'}`,
    `- **上下文策略**: 仅作参考归档（不自动注入提示词上下文）`,
    '',
    '## 制作总结',
    String(summary || '暂无总结。').trim(),
    '',
    '## 联网检索有效信息',
    ...(findings.length ? findings.map(f => `- ${f}`) : ['- 暂无记录。']),
    '',
  ]
  if (paramEntries.length) {
    lines.push('## 关键参数记录')
    for (const [k, v] of paramEntries) {
      lines.push(`- \`${k}\`: ${JSON.stringify(v)}`)
    }
    lines.push('')
  }

  await writeFile(filePath, lines.join('\n'), 'utf8')
  return {
    ok: true,
    category: cat,
    filename: slug,
    relativePath: `${cat}/${slug}`,
    filePath,
    injectIntoPromptContext: false,
  }
}

export async function listLearningNotes({ dataRoot, category = '' } = {}) {
  const root = resolveSelfLearningRoot(dataRoot)
  const targetCats = category && ALLOWED_CATEGORY_IDS.has(category)
    ? SELF_LEARNING_CATEGORIES.filter(c => c.id === category)
    : SELF_LEARNING_CATEGORIES

  const items = []
  for (const cat of targetCats) {
    const dir = join(root, cat.id)
    let entries = []
    try {
      entries = await readdir(dir, { withFileTypes: true })
    } catch {
      continue
    }
    for (const entry of entries) {
      if (!entry.isFile() || extname(entry.name).toLowerCase() !== '.md') continue
      const full = assertInsideRoot(root, join(dir, entry.name))
      const info = await stat(full).catch(() => null)
      items.push({
        category: cat.id,
        categoryLabel: cat.label,
        filename: entry.name,
        relativePath: `${cat.id}/${entry.name}`,
        sizeBytes: info?.size || 0,
        updatedAt: info?.mtime?.toISOString() || null,
        injectIntoPromptContext: false,
      })
    }
  }
  items.sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
  return {
    ok: true,
    root,
    injectIntoPromptContext: false,
    categories: SELF_LEARNING_CATEGORIES,
    count: items.length,
    notes: items,
  }
}

export async function readLearningNote({ dataRoot, relativePath } = {}) {
  const rel = String(relativePath || '').replace(/\\/g, '/').replace(/^\/+/, '')
  const parts = rel.split('/').filter(Boolean)
  if (parts.length !== 2 || !ALLOWED_CATEGORY_IDS.has(parts[0]) || extname(parts[1]).toLowerCase() !== '.md') {
    throw new Error('invalid learning note relativePath')
  }
  const root = resolveSelfLearningRoot(dataRoot)
  const full = assertInsideRoot(root, join(root, parts[0], parts[1]))
  const content = await readFile(full, 'utf8')
  return {
    ok: true,
    category: parts[0],
    filename: parts[1],
    relativePath: `${parts[0]}/${parts[1]}`,
    content,
    injectIntoPromptContext: false,
  }
}

/**
 * Post-render hook: persists a reference-only Markdown summary when selfLearningEnabled is true.
 * Never injects saved files into the LLM prompt context.
 */
export async function recordRenderCompletionLearning({
  dataRoot,
  enabled = false,
  projectTitle = 'Untitled Render',
  category = 'visual-effects',
  summary = '',
  webFindings = [],
  parameters = {},
  tags = ['auto-archived'],
} = {}) {
  if (!enabled) {
    return { ok: true, skipped: true, reason: 'self-learning-disabled', injectIntoPromptContext: false }
  }
  return saveLearningNote({
    dataRoot,
    category,
    title: projectTitle,
    summary,
    webFindings,
    parameters,
    tags,
  })
}
