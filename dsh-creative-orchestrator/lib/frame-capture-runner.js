/**
 * Frame Capture Runner Spec, Engine Selection & Zero-Dep CDP Engine (`v3.0.58`).
 *
 * Turns an `export-capture-plan` JSON into a validated, shell-free
 * Playwright or Chromium Headless CDP + FFmpeg execution. Never fabricates
 * browser availability or rendered MP4 outputs.
 */

import { spawn } from 'node:child_process'
import { randomBytes, createHash } from 'node:crypto'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createConnection } from 'node:net'
import { homedir, tmpdir } from 'node:os'
import { join, relative, resolve } from 'node:path'
import { guardedFetchAdapter } from './egress-guard.js'

const MAX_TOTAL_FRAMES = 18000
const UNSAFE_FFMPEG_ARG_RE = /[\0\r\n;]/
export const ALLOWED_CAPTURE_ENGINES = new Set(['auto', 'playwright', 'cdp'])

function hasNullByte(v) {
  return typeof v === 'string' && v.includes('\0')
}

function resolveExistingFile(candidates) {
  for (const c of candidates) {
    if (!c || typeof c !== 'string' || hasNullByte(c)) continue
    const trimmed = c.trim()
    if (!trimmed) continue
    try {
      if (existsSync(trimmed)) return trimmed
    } catch {
      // ignore permission/stat errors
    }
  }
  return null
}

/**
 * Resolves a real Chrome/Chromium binary path, preferring explicit path,
 * env vars, `chrome-linux64/chrome` cache locations, and standard Linux paths.
 * Returns `null` if no executable exists.
 */
export function resolveChromeExecutable(customPath = null) {
  const home = homedir()
  const envPaths = [
    customPath,
    process.env.DSH_CHROME_PATH,
    process.env.CHROME_PATH,
    process.env.CHROMIUM_PATH,
  ]
  const linux64Candidates = [
    '/opt/chrome-linux64/chrome',
    '/usr/local/bin/chrome-linux64/chrome',
    join(home, '.cache/ms-playwright/chrome-linux64/chrome'),
    '/root/.cache/ms-playwright/chrome-linux64/chrome',
  ]
  const systemCandidates = [
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/usr/bin/google-chrome',
    '/usr/local/bin/chromium',
    '/usr/local/bin/google-chrome',
  ]
  return resolveExistingFile([...envPaths, ...linux64Candidates, ...systemCandidates])
}

export function resolveFfmpegExecutable(customPath = null) {
  return resolveExistingFile([
    customPath,
    process.env.FFMPEG_PATH,
    '/usr/bin/ffmpeg',
    '/usr/local/bin/ffmpeg',
  ])
}

export function resolveCaptureEngine(requestedEngine = 'auto', { playwrightFound = false, chromeFound = false } = {}) {
  const eng = String(requestedEngine ?? 'auto').trim().toLowerCase()
  if (!ALLOWED_CAPTURE_ENGINES.has(eng)) {
    throw new Error(`invalid capture engine: ${requestedEngine} (allowed: auto, playwright, cdp)`)
  }
  if (eng === 'playwright') return playwrightFound ? 'playwright' : 'none'
  if (eng === 'cdp') return chromeFound ? 'cdp' : 'none'
  if (playwrightFound) return 'playwright'
  if (chromeFound) return 'cdp'
  return 'none'
}

export function buildChromiumCdpArgs({ width = 1280, height = 720, userDataDir }) {
  const w = Math.max(64, Math.min(7680, Math.round(Number(width) || 1280)))
  const h = Math.max(64, Math.min(4320, Math.round(Number(height) || 720)))
  if (!userDataDir || hasNullByte(userDataDir) || /[\r\n]/.test(userDataDir)) {
    throw new Error('invalid userDataDir for Chromium CDP launch')
  }
  return [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-extensions',
    '--disable-background-networking',
    '--no-first-run',
    '--remote-debugging-address=127.0.0.1',
    '--remote-debugging-port=0',
    `--window-size=${w},${h}`,
    `--user-data-dir=${userDataDir}`,
    'about:blank',
  ]
}

export function validateCapturePlanFiles(plan) {
  if (!plan || typeof plan !== 'object' || Array.isArray(plan)) {
    throw new Error('capture plan must be a JSON object')
  }
  const fps = Number(plan.fps)
  const width = Number(plan.width)
  const height = Number(plan.height)
  const durationSec = Number(plan.durationSec)
  const totalFrames = Number(plan.totalFrames)

  if (!Number.isFinite(fps) || fps < 1 || fps > 120) {
    throw new Error(`invalid plan.fps: ${plan.fps} (expected 1..120)`)
  }
  if (!Number.isFinite(width) || width < 64 || width > 7680) {
    throw new Error(`invalid plan.width: ${plan.width} (expected 64..7680)`)
  }
  if (!Number.isFinite(height) || height < 64 || height > 4320) {
    throw new Error(`invalid plan.height: ${plan.height} (expected 64..4320)`)
  }
  if (!Number.isFinite(durationSec) || durationSec < 0.1 || durationSec > 600) {
    throw new Error(`invalid plan.durationSec: ${plan.durationSec} (expected 0.1..600)`)
  }
  if (!Number.isInteger(totalFrames) || totalFrames < 1 || totalFrames > MAX_TOTAL_FRAMES) {
    throw new Error(`invalid plan.totalFrames: ${plan.totalFrames} (expected integer 1..${MAX_TOTAL_FRAMES})`)
  }

  return {
    ok: true,
    fps: Math.round(fps),
    width: Math.round(width),
    height: Math.round(height),
    durationSec,
    totalFrames,
  }
}

function assertSafeTargetPath(rawPath, label, allowedRoot = null) {
  if (typeof rawPath !== 'string' || !rawPath.trim()) {
    throw new Error(`${label} must be a non-empty string`)
  }
  if (hasNullByte(rawPath) || /[\r\n]/.test(rawPath)) {
    throw new Error(`${label} contains invalid control characters`)
  }
  if (rawPath.trim().startsWith('-')) {
    throw new Error(`${label} must not start with '-'`)
  }
  const abs = allowedRoot ? resolve(allowedRoot, rawPath.trim()) : resolve(rawPath.trim())
  if (allowedRoot) {
    const rootAbs = resolve(allowedRoot)
    const rel = relative(rootAbs, abs)
    if (rel.startsWith('..') || rel === '') {
      throw new Error(`${label} escapes allowedRoot (${rootAbs}): ${rawPath}`)
    }
  }
  return abs
}

export function buildCaptureExecutionSpec(plan, options = {}) {
  const validated = validateCapturePlanFiles(plan)
  const opts = (options && typeof options === 'object' && !Array.isArray(options)) ? options : {}
  const allowedRoot = opts.allowedRoot ? resolve(String(opts.allowedRoot)) : null
  const probeOnly = Boolean(opts.probeOnly)

  const stagePath = opts.stagePath
    ? assertSafeTargetPath(String(opts.stagePath), 'stagePath', allowedRoot)
    : null
  const outDir = assertSafeTargetPath(String(opts.outDir || 'capture-out'), 'outDir', allowedRoot)
  const mp4Path = assertSafeTargetPath(String(opts.mp4Path || join(outDir, 'render.mp4')), 'mp4Path', allowedRoot)
  const framePattern = join(outDir, 'frame_%05d.png')

  if (UNSAFE_FFMPEG_ARG_RE.test(framePattern) || UNSAFE_FFMPEG_ARG_RE.test(mp4Path)) {
    throw new Error('unsafe characters detected in capture output path')
  }

  const probeTimestamps = Array.isArray(plan.probeTimestamps) && plan.probeTimestamps.length
    ? plan.probeTimestamps
      .map(Number)
      .filter((n) => Number.isFinite(n) && n >= 0 && n <= validated.durationSec)
      .map((n) => Number(n.toFixed(3)))
    : [0, Number((validated.durationSec * 0.5).toFixed(3)), Number(validated.durationSec.toFixed(3))]

  const audioPath = opts.audioPath
    ? assertSafeTargetPath(String(opts.audioPath), 'audioPath', allowedRoot)
    : null
  if (audioPath && UNSAFE_FFMPEG_ARG_RE.test(audioPath)) {
    throw new Error('unsafe characters detected in audioPath')
  }

  const ffmpegArgs = [
    '-y',
    '-framerate', String(validated.fps),
    '-i', framePattern,
    ...(audioPath ? ['-i', audioPath] : []),
    '-c:v', 'libx264',
    '-pix_fmt', 'yuv420p',
    ...(audioPath ? ['-c:a', 'aac', '-b:a', '192k', '-shortest'] : ['-frames:v', String(validated.totalFrames)]),
    '-movflags', '+faststart',
    mp4Path,
  ]

  const chromePath = resolveChromeExecutable(opts.chromePath || null)
  const ffmpegPath = resolveFfmpegExecutable(opts.ffmpegPath || null)

  return {
    schema: 'dsh.capture-execution-spec.v1',
    captureMode: 'cpu-playwright',
    usesGpu: false,
    stagePath,
    stageUrl: stagePath ? `file://${stagePath}?capture=1` : null,
    outDir,
    framePattern,
    audioPath,
    hasAudio: Boolean(audioPath),
    mp4Path,
    probeOnly,
    fps: validated.fps,
    width: validated.width,
    height: validated.height,
    durationSec: validated.durationSec,
    totalFrames: validated.totalFrames,
    frameCountToCapture: probeOnly ? probeTimestamps.length : validated.totalFrames,
    probeTimestamps,
    chromeFound: Boolean(chromePath),
    chromePath,
    ffmpegFound: Boolean(ffmpegPath),
    ffmpegPath,
    ffmpegArgs,
  }
}

/**
 * Minimal loopback-only RFC6455 WebSocket client for Chrome DevTools Protocol
 * (supports Node 18 where global `WebSocket` is absent).
 */
export class MinimalCdpClient {
  constructor(wsUrl) {
    const parsed = new URL(wsUrl)
    if (parsed.protocol !== 'ws:' || (parsed.hostname !== '127.0.0.1' && parsed.hostname !== 'localhost')) {
      throw new Error(`refusing non-loopback CDP WebSocket URL: ${wsUrl}`)
    }
    this.url = parsed
    this.socket = null
    this.buf = Buffer.alloc(0)
    this.nextId = 1
    this.pending = new Map()
    this.eventListeners = new Map()
    this.closed = false
    this.fragChunks = []
  }

  on(method, fn) {
    if (!this.eventListeners.has(method)) this.eventListeners.set(method, [])
    this.eventListeners.get(method).push(fn)
  }

  off(method, fn) {
    const list = this.eventListeners.get(method)
    if (!list) return
    const idx = list.indexOf(fn)
    if (idx >= 0) list.splice(idx, 1)
  }

  connect(timeoutMs = 10000) {
    return new Promise((resolveConn, rejectConn) => {
      const port = Number(this.url.port) || 80
      const key = randomBytes(16).toString('base64')
      const expectedAccept = createHash('sha1')
        .update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11')
        .digest('base64')
      const sock = createConnection({ host: this.url.hostname, port })
      this.socket = sock
      let upgraded = false
      let headerBuf = ''

      const timer = setTimeout(() => {
        sock.destroy()
        rejectConn(new Error('CDP WebSocket handshake timeout'))
      }, timeoutMs)

      sock.on('error', (err) => {
        clearTimeout(timer)
        if (!upgraded) rejectConn(err)
        else this._rejectAll(err)
      })

      sock.on('close', () => {
        this.closed = true
        this._rejectAll(new Error('CDP WebSocket closed'))
      })

      sock.on('connect', () => {
        const pathAndQuery = this.url.pathname + (this.url.search || '')
        sock.write(
          `GET ${pathAndQuery} HTTP/1.1\r\n` +
          `Host: ${this.url.host}\r\n` +
          'Upgrade: websocket\r\n' +
          'Connection: Upgrade\r\n' +
          `Sec-WebSocket-Key: ${key}\r\n` +
          'Sec-WebSocket-Version: 13\r\n\r\n'
        )
      })

      sock.on('data', (chunk) => {
        if (!upgraded) {
          headerBuf += chunk.toString('latin1')
          const sep = headerBuf.indexOf('\r\n\r\n')
          if (sep < 0) return
          const head = headerBuf.slice(0, sep)
          const rest = Buffer.from(headerBuf.slice(sep + 4), 'latin1')
          if (!/^HTTP\/1\.1 101\b/i.test(head) || !head.includes(expectedAccept)) {
            clearTimeout(timer)
            sock.destroy()
            rejectConn(new Error('CDP WebSocket upgrade rejected'))
            return
          }
          upgraded = true
          clearTimeout(timer)
          if (rest.length) {
            this.buf = Buffer.concat([this.buf, rest])
            this._drainFrames()
          }
          resolveConn()
          return
        }
        this.buf = Buffer.concat([this.buf, chunk])
        this._drainFrames()
      })
    })
  }

  _sendFrame(opcode, payloadBuf) {
    if (this.closed || !this.socket) throw new Error('CDP WebSocket is closed')
    const len = payloadBuf.length
    const mask = randomBytes(4)
    let header
    if (len < 126) {
      header = Buffer.alloc(2)
      header[0] = 0x80 | opcode
      header[1] = 0x80 | len
    } else if (len < 65536) {
      header = Buffer.alloc(4)
      header[0] = 0x80 | opcode
      header[1] = 0x80 | 126
      header.writeUInt16BE(len, 2)
    } else {
      header = Buffer.alloc(10)
      header[0] = 0x80 | opcode
      header[1] = 0x80 | 127
      header.writeBigUInt64BE(BigInt(len), 2)
    }
    const masked = Buffer.alloc(len)
    for (let i = 0; i < len; i++) masked[i] = payloadBuf[i] ^ mask[i & 3]
    this.socket.write(Buffer.concat([header, mask, masked]))
  }

  _drainFrames() {
    while (this.buf.length >= 2) {
      const b0 = this.buf[0]
      const b1 = this.buf[1]
      const fin = (b0 & 0x80) !== 0
      const opcode = b0 & 0x0f
      const masked = (b1 & 0x80) !== 0
      let payloadLen = b1 & 0x7f
      let offset = 2
      if (payloadLen === 126) {
        if (this.buf.length < 4) return
        payloadLen = this.buf.readUInt16BE(2)
        offset = 4
      } else if (payloadLen === 127) {
        if (this.buf.length < 10) return
        payloadLen = Number(this.buf.readBigUInt64BE(2))
        offset = 10
      }
      const maskLen = masked ? 4 : 0
      if (this.buf.length < offset + maskLen + payloadLen) return
      let payload = this.buf.subarray(offset + maskLen, offset + maskLen + payloadLen)
      if (masked) {
        const m = this.buf.subarray(offset, offset + 4)
        const un = Buffer.alloc(payloadLen)
        for (let i = 0; i < payloadLen; i++) un[i] = payload[i] ^ m[i & 3]
        payload = un
      }
      this.buf = this.buf.subarray(offset + maskLen + payloadLen)

      if (opcode === 0x09) {
        // ping -> pong
        try { this._sendFrame(0x0a, payload) } catch {}
        continue
      }
      if (opcode === 0x08) {
        this.close()
        return
      }
      if (opcode === 0x01 || opcode === 0x00) {
        this.fragChunks.push(Buffer.from(payload))
        if (fin) {
          const text = Buffer.concat(this.fragChunks).toString('utf8')
          this.fragChunks = []
          this._handleMessage(text)
        }
      }
    }
  }

  _handleMessage(text) {
    let msg
    try { msg = JSON.parse(text) } catch { return }
    if (msg.id !== undefined && this.pending.has(msg.id)) {
      const { resolve: res, reject: rej, timer } = this.pending.get(msg.id)
      this.pending.delete(msg.id)
      clearTimeout(timer)
      if (msg.error) rej(new Error(`CDP error (${msg.error.code}): ${msg.error.message}`))
      else res(msg.result)
    } else if (msg.method) {
      const list = this.eventListeners.get(msg.method)
      if (list) for (const fn of [...list]) fn(msg.params)
    }
  }

  _rejectAll(err) {
    for (const { reject: rej, timer } of this.pending.values()) {
      clearTimeout(timer)
      rej(err)
    }
    this.pending.clear()
  }

  send(method, params = {}, timeoutMs = 20000) {
    return new Promise((res, rej) => {
      if (this.closed) return rej(new Error('CDP WebSocket is closed'))
      const id = this.nextId++
      const timer = setTimeout(() => {
        if (this.pending.has(id)) {
          this.pending.delete(id)
          rej(new Error(`CDP command timed out: ${method}`))
        }
      }, timeoutMs)
      this.pending.set(id, { resolve: res, reject: rej, timer })
      try {
        this._sendFrame(0x01, Buffer.from(JSON.stringify({ id, method, params }), 'utf8'))
      } catch (err) {
        this.pending.delete(id)
        clearTimeout(timer)
        rej(err)
      }
    })
  }

  close() {
    if (this.closed) return
    this.closed = true
    try { this._sendFrame(0x08, Buffer.alloc(0)) } catch {}
    try { this.socket?.end(); this.socket?.destroy() } catch {}
  }
}

function waitForDevToolsPort(proc, timeoutMs = 15000) {
  return new Promise((res, rej) => {
    let stderr = ''
    const timer = setTimeout(() => {
      rej(new Error(`Chromium DevTools did not start within ${timeoutMs}ms: ${stderr.slice(-400)}`))
    }, timeoutMs)
    const onData = (chunk) => {
      stderr += chunk.toString('utf8')
      const m = stderr.match(/DevTools listening on (ws:\/\/127\.0\.0\.1:(\d+)\/\S+)/)
      if (m) {
        clearTimeout(timer)
        proc.stderr.off('data', onData)
        res({ port: Number(m[2]), browserWsUrl: m[1] })
      }
    }
    proc.stderr.on('data', onData)
    proc.once('exit', (code) => {
      clearTimeout(timer)
      rej(new Error(`Chromium exited early with code ${code}: ${stderr.slice(-400)}`))
    })
  })
}

export async function captureFramesViaCdp(spec, { probeOnly = false } = {}) {
  if (!spec || !spec.chromePath) throw new Error('chromePath is required for CDP capture')
  if (!spec.stageUrl) throw new Error('stageUrl is required for CDP capture')

  mkdirSync(spec.outDir, { recursive: true })
  const userDataDir = mkdtempSync(join(tmpdir(), 'dsh-cdp-'))
  const args = buildChromiumCdpArgs({ width: spec.width, height: spec.height, userDataDir })
  const proc = spawn(spec.chromePath, args, { stdio: ['ignore', 'ignore', 'pipe'] })
  let client = null
  const capturedFiles = []

  try {
    const { port } = await waitForDevToolsPort(proc)
    const listRes = await guardedFetchAdapter({ purpose: 'cdp:frame-capture-discovery', allowPrivateNetwork: true, privateOnlyLoopback: true, allowHttp: true, timeoutMs: 5000, maxBodyBytes: 1024 * 1024 })(`http://127.0.0.1:${port}/json/list`, { redirect: 'error' })
    if (!listRes.ok) throw new Error(`CDP /json/list HTTP ${listRes.status}`)
    const targets = await listRes.json()
    const pageTarget = targets.find((t) => t.type === 'page' && t.webSocketDebuggerUrl) || targets[0]
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('No page target found in Chromium CDP /json/list')
    }

    client = new MinimalCdpClient(pageTarget.webSocketDebuggerUrl)
    await client.connect()
    await client.send('Page.enable')
    await client.send('Runtime.enable')
    await client.send('Emulation.setDeviceMetricsOverride', {
      width: spec.width,
      height: spec.height,
      deviceScaleFactor: 1,
      mobile: false,
    })
    await client.send('Page.addScriptToEvaluateOnNewDocument', {
      source: 'window.__DSH_CAPTURE_MODE__ = true;',
    })

    const loadDone = new Promise((res) => {
      const handler = () => {
        client.off('Page.loadEventFired', handler)
        res()
      }
      client.on('Page.loadEventFired', handler)
      setTimeout(() => {
        client.off('Page.loadEventFired', handler)
        res()
      }, 8000)
    })

    await client.send('Page.navigate', { url: spec.stageUrl })
    await loadDone
    // Allow initial layout/images to settle
    await new Promise((r) => setTimeout(r, 120))

    const timestamps = probeOnly
      ? spec.probeTimestamps
      : Array.from({ length: spec.totalFrames }, (_, i) => i / spec.fps)

    for (let i = 0; i < timestamps.length; i++) {
      const t = Number(timestamps[i])
      await client.send('Runtime.evaluate', {
        expression: `window.renderFrame(${t});`,
        returnByValue: false,
        awaitPromise: true,
      })
      const shot = await client.send('Page.captureScreenshot', { format: 'png' })
      if (!shot?.data) throw new Error(`Empty screenshot returned at frame ${i} (t=${t})`)
      const file = join(spec.outDir, `frame_${String(i).padStart(5, '0')}.png`)
      writeFileSync(file, Buffer.from(shot.data, 'base64'))
      capturedFiles.push(file)
    }
    return capturedFiles
  } finally {
    try { client?.close() } catch {}
    if (proc && !proc.killed) {
      try { proc.kill('SIGTERM') } catch {}
      await new Promise((r) => setTimeout(r, 300))
      if (proc.exitCode === null) {
        try { proc.kill('SIGKILL') } catch {}
      }
    }
    try { rmSync(userDataDir, { recursive: true, force: true }) } catch {}
  }
}
