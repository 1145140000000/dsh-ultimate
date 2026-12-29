#!/usr/bin/env node
/**
 * UI Single-Source-of-Truth Mirror Sync & Check Tool (`v3.0.48`).
 *
 * Source of truth: `dsh-creative-orchestrator/ui/`
 * Mirror target:   `ui/`
 *
 * Usage:
 *   node scripts/sync-ui-mirrors.mjs --check   # Verify byte & SHA-256 parity (exit 1 on drift)
 *   node scripts/sync-ui-mirrors.mjs --write   # Sync source -> mirror
 */

import { createHash } from 'node:crypto'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const REPO_ROOT = resolve(__dirname, '..')
const SRC_ROOT = resolve(REPO_ROOT, 'dsh-creative-orchestrator/ui')
const DST_ROOT = resolve(REPO_ROOT, 'ui')

function sha256(buf) {
  return createHash('sha256').update(buf).digest('hex').slice(0, 12)
}

function collectFiles(rootDir, relDir = '') {
  const out = []
  if (!existsSync(rootDir)) return out
  const abs = relDir ? join(rootDir, relDir) : rootDir
  for (const entry of readdirSync(abs, { withFileTypes: true })) {
    const nextRel = relDir ? join(relDir, entry.name) : entry.name
    if (entry.isDirectory()) {
      out.push(...collectFiles(rootDir, nextRel))
    } else if (entry.isFile()) {
      out.push(nextRel.replace(/\\/g, '/'))
    }
  }
  return out.sort()
}

const args = process.argv.slice(2)
const modeWrite = args.includes('--write')
const modeCheck = args.includes('--check') || !modeWrite

if (!existsSync(SRC_ROOT)) {
  console.error(`[sync-ui-mirrors] missing source directory: ${SRC_ROOT}`)
  process.exit(1)
}

const relFiles = collectFiles(SRC_ROOT)
const mismatches = []
const synced = []

for (const rel of relFiles) {
  const srcPath = join(SRC_ROOT, rel)
  const dstPath = join(DST_ROOT, rel)
  const srcBuf = readFileSync(srcPath)
  const srcHash = sha256(srcBuf)
  const dstExists = existsSync(dstPath)
  const dstBuf = dstExists ? readFileSync(dstPath) : null
  const dstHash = dstBuf ? sha256(dstBuf) : null
  const identical = Boolean(dstBuf && Buffer.compare(srcBuf, dstBuf) === 0)

  if (!identical) {
    if (modeWrite) {
      mkdirSync(dirname(dstPath), { recursive: true })
      copyFileSync(srcPath, dstPath)
      synced.push({ file: rel, bytes: srcBuf.length, sha256: srcHash })
    } else {
      mismatches.push({
        file: rel,
        srcBytes: srcBuf.length,
        srcSha256: srcHash,
        dstBytes: dstBuf ? dstBuf.length : null,
        dstSha256: dstHash,
      })
    }
  }
}

if (modeWrite) {
  console.log(`[sync-ui-mirrors] synced ${synced.length} file(s) from dsh-creative-orchestrator/ui/ -> ui/ (${relFiles.length} total checked).`)
  for (const s of synced) {
    console.log(`  - ${s.file}: ${s.bytes} B (sha256=${s.sha256})`)
  }
  process.exit(0)
}

if (modeCheck) {
  if (mismatches.length > 0) {
    console.error(`[sync-ui-mirrors] FAILED: ${mismatches.length} file(s) out of sync:`)
    for (const m of mismatches) {
      console.error(`  - ${m.file}: src=${m.srcBytes}B(${m.srcSha256}) vs dst=${m.dstBytes ?? 'MISSING'}B(${m.dstSha256 ?? 'MISSING'})`)
    }
    process.exit(1)
  }
  console.log(`[sync-ui-mirrors] OK: ${relFiles.length} file(s) byte-identical between dsh-creative-orchestrator/ui/ and ui/.`)
  for (const rel of relFiles) {
    if (rel.endsWith('.html')) {
      const buf = readFileSync(join(SRC_ROOT, rel))
      console.log(`  - ${rel}: ${buf.length} B, sha256=${sha256(buf)}`)
    }
  }
}
