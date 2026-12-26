/**
 * Multi-File HTML Scene Bundler (`creative_scene_bundle`).
 *
 * Allows multi-file canvas/WebGL projects (`index.html` + `cues.js` + `engine.js`
 * + `scene.js` + `.css`) to be automatically inlined in exact `<script src>` /
 * `<link href>` order into a self-contained single-file HTML under 8 MiB for
 * `chromium-webgl-renderer.js` / `creative_render_execute`.
 */

import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'

const MAX_BUNDLE_BYTES = 8 * 1024 * 1024

const inside = (root, file) => {
  const rel = relative(root, file)
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))
}

export function bundleHtmlProjectSync({ htmlPath, htmlDir = null } = {}) {
  const entryPath = htmlPath
    ? resolve(String(htmlPath))
    : (htmlDir ? resolve(String(htmlDir), 'index.html') : null)
  if (!entryPath || !existsSync(entryPath)) {
    throw new Error(`htmlPath entry file not found: ${entryPath || '<empty>'}`)
  }
  const baseDir = realpathSync(htmlDir ? resolve(String(htmlDir)) : dirname(entryPath))
  const canonEntry = realpathSync(entryPath)
  if (!inside(baseDir, canonEntry)) {
    throw new Error('htmlPath must reside inside htmlDir')
  }

  let html = readFileSync(canonEntry, 'utf8')
  const inlinedFiles = [canonEntry]

  // 1. Inline local <link rel="stylesheet" href="...">
  html = html.replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*>/gi, (full, href) => {
    if (/^(https?:|data:|blob:|\/\/)/i.test(href)) return full
    const target = resolve(dirname(canonEntry), href)
    if (!existsSync(target)) throw new Error(`missing stylesheet referenced by HTML: ${href}`)
    const canon = realpathSync(target)
    if (!inside(baseDir, canon)) throw new Error(`stylesheet escapes project dir: ${href}`)
    inlinedFiles.push(canon)
    return `<style data-inlined="${href}">\n${readFileSync(canon, 'utf8')}\n</style>`
  })

  // 2. Inline local <script src="...">... </script> in exact DOM order
  html = html.replace(/<script\b([^>]*)src=["']([^"']+)["']([^>]*)>\s*<\/script>/gi, (full, pre, src, post) => {
    if (/^(https?:|data:|blob:|\/\/)/i.test(src)) return full
    const target = resolve(dirname(canonEntry), src)
    if (!existsSync(target)) throw new Error(`missing script referenced by HTML: ${src}`)
    const canon = realpathSync(target)
    if (!inside(baseDir, canon)) throw new Error(`script escapes project dir: ${src}`)
    inlinedFiles.push(canon)
    const code = readFileSync(canon, 'utf8').replace(/<\/script/gi, '<\\/script')
    return `<script${pre}${post} data-inlined="${src}">\n${code}\n</script>`
  })

  const bytes = Buffer.byteLength(html, 'utf8')
  if (bytes > MAX_BUNDLE_BYTES) {
    throw new Error(`bundled HTML (${bytes} bytes) exceeds 8 MiB limit`)
  }

  return {
    ok: true,
    entryPath: canonEntry,
    baseDir,
    inlinedCount: inlinedFiles.length,
    inlinedFiles,
    bytes,
    html,
  }
}
