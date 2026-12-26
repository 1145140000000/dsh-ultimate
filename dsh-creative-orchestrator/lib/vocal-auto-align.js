/**
 * Optional Demucs Stem Separation & WhisperX Word-Level Lyric Auto-Alignment.
 *
 * Safely wraps local `demucs` and `whisperx` CLIs when installed on the host,
 * enforcing `allowedRoots` path containment (`shell: false`), and degrades
 * cleanly with `skipped-missing-runtime` when absent.
 */

import { lstat, mkdir, readFile, realpath } from 'node:fs/promises'
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path'
import { runProcess } from './process-supervisor.js'

const inside = (root, file) => {
  const rel = relative(root, file)
  return rel === '' || (!rel.startsWith(`..${sep}`) && rel !== '..' && !isAbsolute(rel))
}

async function assertInsideAllowedRoots(targetPath, allowedRoots = []) {
  const roots = Array.isArray(allowedRoots) ? allowedRoots.filter(Boolean) : []
  if (!roots.length) throw new Error('mediaRoots must be configured before running stem/lyric extraction')
  const abs = resolve(String(targetPath))
  const st = await lstat(abs)
  if (st.isSymbolicLink()) throw new Error('symbolic links are not permitted for audio paths')
  const canon = await realpath(abs)
  const canonRoots = await Promise.all(roots.map(r => realpath(resolve(r)).catch(() => null)))
  if (!canonRoots.some(r => r && inside(r, canon))) {
    throw new Error(`audio path escapes configured mediaRoots: ${targetPath}`)
  }
  return canon
}

export async function separateStemsWithDemucs({
  filePath,
  outputDir = null,
  allowedRoots = [],
  demucsPath = 'demucs',
  model = 'htdemucs',
  processRunner = runProcess,
  timeoutMs = 600000,
} = {}) {
  const canonInput = await assertInsideAllowedRoots(filePath, allowedRoots)
  const outRoot = outputDir ? resolve(String(outputDir)) : join(dirname(canonInput), '.dsh-stems')
  await mkdir(outRoot, { recursive: true })
  try {
    await processRunner(demucsPath, ['-n', model, '-o', outRoot, canonInput], { timeoutMs, maxOutputBytes: 512 * 1024 })
    const stemName = basename(canonInput).replace(/\.[^.]+$/, '')
    const stemDir = join(outRoot, model, stemName)
    return {
      ok: true,
      status: 'completed',
      model,
      stemDir,
      stems: {
        vocals: join(stemDir, 'vocals.wav'),
        drums: join(stemDir, 'drums.wav'),
        bass: join(stemDir, 'bass.wav'),
        other: join(stemDir, 'other.wav'),
      },
    }
  } catch (err) {
    if (err?.code === 'ENOENT') {
      return { ok: false, status: 'skipped-missing-runtime', missingRuntime: 'demucs', installHint: 'pip install demucs' }
    }
    return { ok: false, status: 'failed', error: String(err?.message || err).slice(0, 400) }
  }
}

export async function extractLyricsWithWhisperX({
  filePath,
  outputDir = null,
  allowedRoots = [],
  whisperxPath = 'whisperx',
  language = null,
  processRunner = runProcess,
  timeoutMs = 600000,
} = {}) {
  const canonInput = await assertInsideAllowedRoots(filePath, allowedRoots)
  const outRoot = outputDir ? resolve(String(outputDir)) : join(dirname(canonInput), '.dsh-lyrics')
  await mkdir(outRoot, { recursive: true })
  const args = [canonInput, '--output_dir', outRoot, '--output_format', 'json']
  if (language) args.push('--language', String(language))
  try {
    await processRunner(whisperxPath, args, { timeoutMs, maxOutputBytes: 512 * 1024 })
    const base = basename(canonInput).replace(/\.[^.]+$/, '')
    const jsonPath = join(outRoot, `${base}.json`)
    const parsed = JSON.parse(await readFile(jsonPath, 'utf8'))
    const lyricCues = (parsed?.segments || []).map((seg, idx) => ({
      id: `cue-${idx + 1}`,
      startSec: Number(seg.start) || 0,
      endSec: Number(seg.end) || (Number(seg.start) || 0) + 1.2,
      text: String(seg.text || '').trim(),
      words: Array.isArray(seg.words) ? seg.words : [],
    })).filter(c => c.text)
    return { ok: true, status: 'completed', jsonPath, lyricCues }
  } catch (err) {
    if (err?.code === 'ENOENT') {
      return { ok: false, status: 'skipped-missing-runtime', missingRuntime: 'whisperx', installHint: 'pip install whisperx', lyricCues: [] }
    }
    return { ok: false, status: 'failed', error: String(err?.message || err).slice(0, 400), lyricCues: [] }
  }
}
