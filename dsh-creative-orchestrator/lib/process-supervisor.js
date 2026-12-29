import { spawn } from 'node:child_process'
import { basename } from 'node:path'
import { assertRenderSideEffect } from './execution-context.js'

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
    const killAndWait = async reason => {
      if (!child || settled) return
      try { child.kill('SIGTERM') } catch {}
      const closed = await Promise.race([
        new Promise(resolveClose => child.once('close', () => resolveClose(true))),
        new Promise(resolveForce => { killTimer = setTimeout(() => resolveForce(false), terminationGraceMs) }),
      ])
      if (killTimer) clearTimeout(killTimer)
      if (!closed) {
        try { child.kill('SIGKILL') } catch {}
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
    try {
      child = spawn(command, args, { cwd, env: safeEnv, shell: false, windowsHide, stdio: ['ignore', 'pipe', 'pipe'] })
    } catch (error) { return reject(error) }
    child.stdout.on('data', chunk => { const next = boundedText(stdout, chunk, maxOutputBytes); stdout = next.text; stdoutTruncated ||= next.truncated })
    child.stderr.on('data', chunk => { const next = boundedText(stderr, chunk, maxOutputBytes); stderr = next.text; stderrTruncated ||= next.truncated })
    child.once('error', error => { if (!settled) { settled = true; cleanup(); reject(error) } })
    child.once('close', (exitCode, exitSignal) => {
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
