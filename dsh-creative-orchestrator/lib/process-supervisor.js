import { spawn } from 'node:child_process'
import { basename } from 'node:path'
import { assertRenderSideEffect } from './execution-context.js'
import { assertProcessSpawn } from './side-effect-boundary.js'
import { commitExecutionPermit, stageVerifiedExecutable, verifyExecutable } from './execution-integrity.js'

// Render-capable subprocesses must cross the authorization boundary;
// probe-only tools (ffprobe) are explicitly non-render.
const RENDER_COMMANDS = new Set(['ffmpeg', 'chromium', 'chromium-browser', 'google-chrome', 'chrome', 'blender'])
export function classifyProcessCommand(command) {
  const base = basename(String(command || '')).toLowerCase().replace(/\.exe$/, '')
  if (base === 'ffprobe') return 'probe'
  return RENDER_COMMANDS.has(base) ? 'render' : 'other'
}

const SAFE_ENV_KEYS = ['PATH', 'HOME', 'TMPDIR', 'TEMP', 'TMP', 'SystemRoot', 'WINDIR', 'COMSPEC', 'PATHEXT']
const boundedText = (current, chunk, limit) => {
  const next = current + chunk.toString('utf8')
  if (Buffer.byteLength(next) <= limit) return { text: next, truncated: false }
  let text = next
  while (Buffer.byteLength(text) > limit) text = text.slice(Math.max(1, Math.floor(text.length / 8)))
  return { text, truncated: true }
}

export function runProcess(command, args = [], options = {}) {
  const {
    cwd, env = {}, timeoutMs = 300000, terminationGraceMs = 3000,
    maxOutputBytes = 256 * 1024, signal, windowsHide = true,
  } = options
  if (typeof command !== 'string' || !command.trim()) throw new TypeError('command is required')
  const spawnBoundary = assertProcessSpawn({ command, args, shell: false, allowShellInterpreter: options.allowShellInterpreter === true })
  if (!spawnBoundary.ok) throw Object.assign(new Error(`process spawn refused: ${spawnBoundary.code}`), { code: spawnBoundary.code })
  if (classifyProcessCommand(command) === 'render' && options.renderSideEffect !== false) {
    const sideEffect = assertRenderSideEffect(`process:${basename(command)}`, { audit: options.audit || null })
    if (!sideEffect.ok) throw Object.assign(new Error(`render denied: ${sideEffect.code}`), { code: sideEffect.code })
  }
  if (!Array.isArray(args) || args.some(arg => typeof arg !== 'string')) throw new TypeError('args must be an array of strings')
  for (const [name, value, min, max] of [['timeoutMs', timeoutMs, 1, 3600000], ['terminationGraceMs', terminationGraceMs, 1, 60000], ['maxOutputBytes', maxOutputBytes, 1024, 8 * 1024 * 1024]]) {
    if (!Number.isInteger(value) || value < min || value > max) throw new RangeError(`${name} is out of range`)
  }
  if (!env || typeof env !== 'object' || Array.isArray(env)) throw new TypeError('env must be an object')
  const safeEnv = {}
  for (const key of SAFE_ENV_KEYS) if (typeof process.env[key] === 'string') safeEnv[key] = process.env[key]
  for (const [key, value] of Object.entries(env)) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key) || typeof value !== 'string') throw new TypeError('env entries must have safe names and string values')
    safeEnv[key] = value
  }

  return new Promise((resolve, reject) => {
    const started = Date.now()
    let child
    let stdout = '', stderr = '', stdoutTruncated = false, stderrTruncated = false
    let settled = false, timeout = false, aborted = false, killTimer = null, timeoutTimer = null
    const finishError = (message, code, terminationConfirmed) => {
      if (settled) return
      settled = true
      cleanup()
      const error = Object.assign(new Error(message), { code, terminationConfirmed, stdout, stderr, stdoutTruncated, stderrTruncated, durationMs: Date.now() - started })
      reject(error)
    }
    const signalTree = sig => {
      if (process.platform !== 'win32' && child?.pid) { try { process.kill(-child.pid, sig); return } catch {} }
      try { child.kill(sig) } catch {}
    }
    const killAndWait = async reason => {
      if (!child || settled) return
      signalTree('SIGTERM')
      const closed = await Promise.race([
        new Promise(resolveClose => child.once('close', () => resolveClose(true))),
        new Promise(resolveForce => { killTimer = setTimeout(() => resolveForce(false), terminationGraceMs) }),
      ])
      if (killTimer) clearTimeout(killTimer)
      if (!closed) {
        signalTree('SIGKILL')
        const forcedClosed = await Promise.race([
          new Promise(resolveClose => child.once('close', () => resolveClose(true))),
          new Promise(resolveForce => { killTimer = setTimeout(() => resolveForce(false), terminationGraceMs) }),
        ])
        if (killTimer) clearTimeout(killTimer)
        if (!forcedClosed) finishError(`${reason}; process termination could not be confirmed`, 'PROCESS_TERMINATION_UNCONFIRMED', false)
      }
    }
    const onAbort = () => { aborted = true; void killAndWait('process aborted').then(() => { if (!settled) finishError('process aborted', 'ABORT_ERR', true) }) }
    if (signal?.aborted) return reject(Object.assign(new Error('process aborted before start'), { code: 'ABORT_ERR', terminationConfirmed: true }))
    // Cross-boundary revocation race (round 9): re-validate at the commit
    // point, immediately before spawn, not only at call entry.
    if (typeof options.commitCheck === 'function') {
      const verdict = options.commitCheck()
      if (verdict && verdict.ok === false) return reject(Object.assign(new Error(`spawn refused at commit: ${verdict.code || 'denied'}`), { code: verdict.code || 'spawn-commit-denied', terminationConfirmed: true }))
    }
    if (classifyProcessCommand(command) === 'render' && options.renderSideEffect !== false) {
      const again = assertRenderSideEffect(`process:${basename(command)}`, { audit: options.audit || null })
      if (!again.ok) return reject(Object.assign(new Error(`render denied at commit: ${again.code}`), { code: again.code, terminationConfirmed: true }))
    }
    // Execution integrity closure (Round 11): when integrity is requested,
    // verify the binary that would actually run at the commit point, bind
    // it to the single-use permit if present, and execute a private staged
    // copy so source substitution after hashing cannot change what runs.
    let execCommand = command
    let stagedCleanup = null
    if (options.integrity || options.permitId) {
      const integrity = options.integrity || {}
      const verified = verifyExecutable({
        command, pinnedSha256: integrity.pinnedSha256 || null,
        pathEnv: integrity.pathEnv, allowUnverified: integrity.allowUnverified === true,
      })
      if (!verified.ok) return reject(Object.assign(new Error(`executable integrity refused at commit: ${verified.code}`), { code: verified.code, terminationConfirmed: true }))
      if (options.permitId) {
        const committed = commitExecutionPermit(options.permitId, {
          authorize: () => ({ ok: true }),
          verifyArtifact: () => verified,
          audit: options.audit || null,
        })
        if (!committed.ok) return reject(Object.assign(new Error(`execution permit refused at commit: ${committed.code}`), { code: committed.code, terminationConfirmed: true }))
      }
      if (integrity.stageCopy !== false && verified.integrity === 'verified') {
        const staged = stageVerifiedExecutable({ resolvedPath: verified.resolvedPath, expectedSha256: verified.sha256, stagingRoot: integrity.stagingRoot })
        if (!staged.ok) return reject(Object.assign(new Error(`executable staging refused: ${staged.code}`), { code: staged.code, terminationConfirmed: true }))
        execCommand = staged.stagedPath
        stagedCleanup = staged.cleanup
      } else {
        execCommand = verified.resolvedPath
      }
      options.audit?.({ event: 'executable-integrity-commit', command: basename(command), resolvedPath: verified.resolvedPath, sha256: verified.sha256, integrity: verified.integrity, staged: Boolean(stagedCleanup) })
    }
    const cleanupStaged = () => { try { stagedCleanup?.() } catch {} }
    try {
      // POSIX: own process group so timeout/abort can terminate descendants,
      // not only the direct child. detached here only sets the group; we
      // never unref, and exit is always awaited via close.
      child = spawn(execCommand, args, { cwd, env: safeEnv, shell: false, windowsHide, detached: process.platform !== 'win32', stdio: ['ignore', 'pipe', 'pipe'] })
    } catch (error) { cleanupStaged(); return reject(error) }
    child.stdout.on('data', chunk => { const next = boundedText(stdout, chunk, maxOutputBytes); stdout = next.text; stdoutTruncated ||= next.truncated })
    child.stderr.on('data', chunk => { const next = boundedText(stderr, chunk, maxOutputBytes); stderr = next.text; stderrTruncated ||= next.truncated })
    child.once('error', error => { cleanupStaged(); if (!settled) { settled = true; cleanup(); reject(error) } })
    child.once('close', (exitCode, exitSignal) => {
      cleanupStaged()
      if (settled) return
      settled = true; cleanup()
      const result = { command, args, exitCode, signal: exitSignal, stdout, stderr, stdoutTruncated, stderrTruncated, durationMs: Date.now() - started }
      if (timeout) { const error = Object.assign(new Error(`process timed out after ${timeoutMs}ms`), { ...result, code: 'PROCESS_TIMEOUT', terminationConfirmed: true }); reject(error) }
      else if (aborted) { const error = Object.assign(new Error('process aborted'), { ...result, code: 'ABORT_ERR', terminationConfirmed: true }); reject(error) }
      else if (exitCode !== 0) { const error = Object.assign(new Error(`process exited with code ${exitCode}${exitSignal ? ` (${exitSignal})` : ''}`), { ...result, code: 'PROCESS_EXIT_NONZERO', terminationConfirmed: true }); reject(error) }
      else resolve(result)
    })
    const cleanup = () => { if (timeoutTimer) clearTimeout(timeoutTimer); if (killTimer) clearTimeout(killTimer); signal?.removeEventListener('abort', onAbort) }
    signal?.addEventListener('abort', onAbort, { once: true })
    timeoutTimer = setTimeout(() => { timeout = true; void killAndWait('process timeout') }, timeoutMs)
  })
}
