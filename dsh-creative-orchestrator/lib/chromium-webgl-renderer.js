import { bundleHtmlProjectSync } from './scene-bundler.js'
import { spawn } from 'node:child_process'
import { mkdtemp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { runProcess } from './process-supervisor.js'
import { guardedFetchAdapter } from './egress-guard.js'
import { resolveChromiumExecutable } from './chromium-discovery.js'
import { randomBytes, createHash } from 'node:crypto'
import {
  preflightChromiumCapabilities,
  planHybridChunks,
  buildContactSheetRequirement,
  computeFileSha256,
  verifyContactSheetEvidence,
  createDegradationLedger,
} from './phase44-anti-slop.js'
import { isGuidedMode } from './pipeline-mode.js'
import { auditRenderSources } from './render-source-audit.js'
import { auditRenderedFrame } from './quality-pipeline.js'
import { verifyUiReferenceManifest } from './ui-reference-gate.js'
import { audit3dTitleDesign } from './title-3d-quality-gate.js'
import { verifyResearchBrief } from './research-brief-gate.js'
import { get as httpGet } from 'node:http'
import { sanitizeNumber, sanitizeObject } from './core/spec-engine.js'

function createCdpWebSocket(urlString) {
  if (typeof globalThis.WebSocket === 'function') return new globalThis.WebSocket(urlString)
  const target = new URL(urlString)
  const listeners = { open: [], message: [], close: [], error: [] }
  const emit = (type, evt) => {
    for (const fn of [...(listeners[type] || [])]) {
      try { fn(evt) } catch {}
    }
  }
  let socket = null, closed = false, buf = Buffer.alloc(0)
  const key = randomBytes(16).toString('base64')
  const req = httpGet({
    hostname: target.hostname,
    port: sanitizeNumber(target.port, { fallback: 80, min: 1, max: 65535, integer: true }),
    path: `${target.pathname}${target.search}`,
    headers: { Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Key': key, 'Sec-WebSocket-Version': '13' },
  })
  const ws = {
    addEventListener(type, fn, opts) {
      if (!listeners[type]) listeners[type] = []
      const wrapped = opts?.once ? (e) => { ws.removeEventListener(type, wrapped); fn(e) } : fn
      listeners[type].push(wrapped)
    },
    removeEventListener(type, fn) {
      if (listeners[type]) listeners[type] = listeners[type].filter(f => f !== fn)
    },
    send(text) {
      if (!socket || closed) return
      const payload = Buffer.from(String(text), 'utf8')
      const len = payload.length
      const header = len < 126 ? Buffer.from([0x81, 0x80 | len]) : len < 65536 ? Buffer.from([0x81, 0xFE, len >> 8, len & 0xff]) : (() => { const b = Buffer.alloc(10); b[0] = 0x81; b[1] = 0xFF; b.writeBigUInt64BE(BigInt(len), 2); return b })()
      const mask = randomBytes(4)
      const masked = Buffer.allocUnsafe(len)
      for (let i = 0; i < len; i++) masked[i] = payload[i] ^ mask[i & 3]
      socket.write(Buffer.concat([header, mask, masked]))
    },
    close() {
      if (closed) return
      closed = true
      try { req.destroy() } catch {}
      try { socket?.end(); socket?.destroy() } catch {}
      emit('close', {})
    },
  }
  req.on('upgrade', (res, sock) => {
    if (closed) { sock.destroy(); return }
    const expected = createHash('sha1').update(`${key}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64')
    if (res.headers['sec-websocket-accept'] !== expected) { sock.destroy(); emit('error', new Error('Invalid WebSocket accept header')); return }
    socket = sock
    sock.on('data', chunk => {
      buf = Buffer.concat([buf, chunk])
      while (buf.length >= 2) {
        const b0 = buf[0], b1 = buf[1], opcode = b0 & 0x0f, masked = (b1 & 0x80) !== 0
        let len = b1 & 0x7f, offset = 2
        if (len === 126) { if (buf.length < 4) break; len = buf.readUInt16BE(2); offset = 4 }
        else if (len === 127) { if (buf.length < 10) break; len = Number(buf.readBigUInt64BE(2)); offset = 10 }
        const total = offset + (masked ? 4 : 0) + len
        if (buf.length < total) break
        let payload = buf.subarray(offset + (masked ? 4 : 0), total)
        if (masked) { const m = buf.subarray(offset, offset + 4); payload = Buffer.from(payload); for (let i = 0; i < payload.length; i++) payload[i] ^= m[i & 3] }
        buf = buf.subarray(total)
        if (opcode === 0x8) { ws.close(); break }
        if (opcode === 0x9) {
          const pong = Buffer.allocUnsafe(2 + 4 + payload.length)
          pong[0] = 0x8A; pong[1] = 0x80 | payload.length
          const m = randomBytes(4); m.copy(pong, 2)
          for (let i = 0; i < payload.length; i++) pong[6 + i] = payload[i] ^ m[i & 3]
          socket.write(pong)
          continue
        }
        if (opcode === 0x1 || opcode === 0x0) emit('message', { data: payload.toString('utf8') })
      }
    })
    sock.on('close', () => ws.close())
    sock.on('error', err => emit('error', err))
    emit('open', {})
  })
  req.on('error', err => { if (!closed) emit('error', err) })
  return ws
}


const sleep = ms => new Promise(r => setTimeout(r, ms))
const abortErr = () => Object.assign(new Error('render aborted'), { code: 'ABORT_ERR', terminationConfirmed: true })

class CDP {
  constructor(ws, defaultTimeoutMs = 90000) {
    this.ws = ws
    this.defaultTimeoutMs = Number.isInteger(defaultTimeoutMs) && defaultTimeoutMs > 0 ? defaultTimeoutMs : 90000
    this.next = 0
    this.pending = new Map()
    this.events = []
    this.closed = false
    ws.addEventListener('message', event => {
      let msg
      try { msg = JSON.parse(event.data) } catch { return }
      if (msg.id && this.pending.has(msg.id)) {
        const p = this.pending.get(msg.id)
        this.pending.delete(msg.id)
        p.cleanup()
        msg.error ? p.reject(new Error(msg.error.message)) : p.resolve(msg.result || {})
      } else {
        this.events.push(msg)
        if (this.events.length > 256) this.events.shift()
      }
    })
    ws.addEventListener('close', () => {
      this.closed = true
      for (const p of this.pending.values()) {
        p.cleanup()
        p.reject(new Error('CDP connection closed'))
      }
      this.pending.clear()
    })
  }
  send(method, params = {}, sessionId, options = {}) {
    if (this.closed) return Promise.reject(new Error('CDP connection closed'))
    const signal = options?.signal
    if (signal?.aborted) return Promise.reject(abortErr())
    const timeoutMs = Number.isInteger(options?.timeoutMs) && options.timeoutMs > 0 ? options.timeoutMs : this.defaultTimeoutMs
    const id = ++this.next
    return new Promise((resolve, reject) => {
      let settled = false
      const onAbort = () => {
        if (settled) return
        settled = true
        this.pending.delete(id)
        cleanup()
        reject(abortErr())
      }
      const timer = setTimeout(() => {
        if (settled) return
        settled = true
        this.pending.delete(id)
        cleanup()
        reject(new Error(`CDP timeout: ${method}`))
      }, timeoutMs)
      const cleanup = () => {
        clearTimeout(timer)
        signal?.removeEventListener?.('abort', onAbort)
      }
      signal?.addEventListener?.('abort', onAbort, { once: true })
      this.pending.set(id, {
        resolve: val => { if (!settled) { settled = true; resolve(val) } },
        reject: err => { if (!settled) { settled = true; reject(err) } },
        cleanup,
      })
      try {
        this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }))
      } catch (err) {
        if (!settled) {
          settled = true
          this.pending.delete(id)
          cleanup()
          reject(err)
        }
      }
    })
  }
}

async function launchBrowser(binary, profileDir, signal, cdpTimeoutMs = 90000) {
  if (signal?.aborted) throw abortErr()
  const args = ['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','--disable-extensions','--disable-sync','--metrics-recording-only','--no-first-run','--no-default-browser-check','--mute-audio','--enable-webgl','--ignore-gpu-blocklist','--use-gl=angle','--use-angle=swiftshader','--disable-gpu-vsync','--remote-debugging-port=0','--remote-allow-origins=*',`--user-data-dir=${profileDir}`,'about:blank']
  const child = spawn(binary, args, { shell: false, detached: process.platform !== 'win32', stdio: 'ignore', env: { PATH: process.env.PATH || '', HOME: process.env.HOME || tmpdir(), TMPDIR: tmpdir() } })
  let ws = null
  try {
    let portFile = join(profileDir, 'DevToolsActivePort'), port
    for (let i=0;i<150;i++) {
      if (signal?.aborted) throw abortErr()
      try { const raw = await readFile(portFile,'utf8'); port = Number(raw.split(/\r?\n/)[0]); if (port) break } catch {}
      if (child.exitCode !== null) throw new Error(`Chromium exited before CDP startup (code ${child.exitCode})`)
      await sleep(100)
    }
    if (!port) throw new Error('Chromium CDP startup timed out')
    const fetchController = new AbortController()
    const fetchTimer = setTimeout(() => fetchController.abort(), 5000)
    const onFetchAbort = () => fetchController.abort()
    signal?.addEventListener?.('abort', onFetchAbort, { once: true })
    let response
    try {
      response = await guardedFetchAdapter({ purpose: 'cdp:chromium-discovery', allowPrivateNetwork: true, privateOnlyLoopback: true, allowHttp: true, timeoutMs: 5000, maxBodyBytes: 1024 * 1024 })(`http://127.0.0.1:${port}/json/version`, { signal: fetchController.signal, redirect: 'error' })
    } finally {
      clearTimeout(fetchTimer)
      signal?.removeEventListener?.('abort', onFetchAbort)
    }
    if (signal?.aborted) throw abortErr()
    if (!response.ok) throw new Error(`Chromium CDP discovery failed: HTTP ${response.status}`)
    const version = await response.json()
    ws = createCdpWebSocket(version.webSocketDebuggerUrl)
    await new Promise((resolve, reject) => {
      const timer = setTimeout(() => { cleanup(); reject(new Error('Chromium WebSocket handshake timed out')) }, 5000)
      const onAbort = () => { cleanup(); reject(abortErr()) }
      const onOpen = () => { cleanup(); resolve() }
      const onError = error => { cleanup(); reject(error) }
      const cleanup = () => {
        clearTimeout(timer)
        signal?.removeEventListener?.('abort', onAbort)
        ws.removeEventListener('open', onOpen)
        ws.removeEventListener('error', onError)
      }
      signal?.addEventListener?.('abort', onAbort, { once: true })
      ws.addEventListener('open', onOpen, { once: true })
      ws.addEventListener('error', onError, { once: true })
    })
    return { child, cdp: new CDP(ws, cdpTimeoutMs), port }
  } catch(error) {
    try { ws?.close() } catch {}
    if(child.exitCode===null){signalBrowserTree(child,'SIGTERM');await Promise.race([new Promise(r=>child.once('exit',r)),sleep(1000)]);if(child.exitCode===null)signalBrowserTree(child,'SIGKILL')}
    throw error
  }
}

function processGroupExists(pid) {
  if (process.platform === 'win32' || !Number.isInteger(pid) || pid <= 0) return false
  try { process.kill(-pid, 0); return true }
  catch (error) { return error.code !== 'ESRCH' }
}

async function waitForProcessGroupExit(pid, timeoutMs) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    if (!processGroupExists(pid)) return true
    await sleep(50)
  }
  return !processGroupExists(pid)
}

async function closeBrowser(browser) {
  const pid = browser?.child?.pid
  try {
    await Promise.race([browser.cdp.send('Browser.close', {}, undefined, { timeoutMs: 400 }), sleep(400)])
  } catch {}
  try {
    // Always signal the process group, even if the Chromium parent has already
    // exited normally. Its GPU/renderer children can otherwise survive it.
    signalBrowserTree(browser.child, 'SIGTERM')
    let groupStopped = await waitForProcessGroupExit(pid, 1500)
    if (!groupStopped) {
      signalBrowserTree(browser.child, 'SIGKILL')
      groupStopped = await waitForProcessGroupExit(pid, 1500)
    }
    if (browser.child.exitCode === null && browser.child.signalCode === null) {
      await Promise.race([new Promise(r => browser.child.once('exit', r)), sleep(250)])
    }
    if (browser.child.exitCode === null && browser.child.signalCode === null) {
      throw Object.assign(new Error('Chromium process-tree termination could not be confirmed'), { terminationConfirmed: false })
    }
    return true
  } finally {
    try { browser?.cdp?.ws?.close() } catch {}
  }
}

function bindAbort(browser, signal) {
  if (!signal) return () => {}
  const onAbort = () => { signalBrowserTree(browser.child, 'SIGTERM') }
  if (signal.aborted) onAbort()
  else signal.addEventListener('abort', onAbort, { once: true })
  return () => signal.removeEventListener('abort', onAbort)
}

function signalBrowserTree(child, signal) {
  if (!child) return
  // Chromium is a multi-process tree. Signal the group even after the parent
  // exited: descendants may still be alive under PID 1.
  if (process.platform !== 'win32' && child.pid) {
    try { process.kill(-child.pid, signal); return } catch (error) { if (error.code !== 'ESRCH') throw error }
  }
  if (child.exitCode !== null || child.signalCode !== null) return
  try { child.kill(signal) } catch (error) { if (error.code !== 'ESRCH') throw error }
}

function serializeForInlineScript(value) {
  const json = JSON.stringify(value ?? null)
    .replace(/</g, '\\u003c')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029')
  if (Buffer.byteLength(json) > 256 * 1024) throw new RangeError('directorContext exceeds 256 KiB')
  return json
}

export function directorContextAtFrame(context, frame) {
  if (!context || !Number.isSafeInteger(frame) || frame < 0) return null
  if (context.scope === 'frame') return context.frame === frame ? context : null
  if (context.scope !== 'segment' || !Array.isArray(context.shots)) return null
  const idx = context.shots.findIndex(item => frame >= item.startFrame && frame < item.endFrameExclusive)
  if (idx < 0) return null
  const shot = context.shots[idx]
  const next = context.shots[idx + 1] || null
  const span = Math.max(1, shot.endFrameExclusive - shot.startFrame)
  const shotProgress = Number(Math.max(0, Math.min(1, (frame - shot.startFrame) / span)).toFixed(6))
  return {
    schemaVersion: context.schemaVersion || 1,
    source: context.source || 'director-plan',
    fps: context.fps,
    scope: 'frame',
    frame,
    shotProgress,
    activeShot: shot,
    nextShot: next ? { id: next.id, title: next.title || null, visualGrammar: next.visualGrammar || null, infoHierarchy: next.infoHierarchy || null } : null,
    activeChanges: (shot.visualChanges || []).filter(event => event.frame <= frame),
  }
}

function htmlFor(project, directorContext = null) {
  let rawHtml = typeof project?.html === 'string' && project.html.trim() ? project.html : ''
  if (!rawHtml && (project?.htmlPath || project?.htmlDir)) {
    const bundled = bundleHtmlProjectSync({ htmlPath: project.htmlPath, htmlDir: project.htmlDir || null })
    rawHtml = typeof bundled === 'string' ? bundled : String(bundled?.html || '')
  }
  if (!rawHtml.trim()) throw new TypeError('project.html must contain a self-contained HTML document')
  if (Buffer.byteLength(rawHtml) > 8 * 1024 * 1024) throw new RangeError('project.html exceeds 8 MiB')
  if (!/window\.(?:renderAt|renderFrame)\s*=|window\.(?:renderAt|renderFrame)\s*\(/.test(rawHtml)) throw new Error('project.html must define window.renderAt(t) or window.renderFrame(t)')
  const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' blob: data:; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; object-src 'none'; frame-src 'none'">`
  const directorBootstrap = `<script>window.__DSH_DIRECTOR_CONTEXT__=${serializeForInlineScript(directorContext)};window.__DSH_setDirectorContext=function(context){window.__DSH_DIRECTOR_CONTEXT__=context||null;if(typeof window.onDirectorContext==='function')window.onDirectorContext(window.__DSH_DIRECTOR_CONTEXT__);return window.__DSH_DIRECTOR_CONTEXT__;};</script>`
  if (/<head[^>]*>/i.test(rawHtml)) return rawHtml.replace(/<head[^>]*>/i, match => `${match}${policy}${directorBootstrap}`)
  if (/<html[^>]*>/i.test(rawHtml)) return rawHtml.replace(/<html[^>]*>/i, match => `${match}<head>${policy}${directorBootstrap}</head>`)
  return `<!doctype html><html><head>${policy}${directorBootstrap}</head><body>${rawHtml}</body></html>`
}

function validateProjectShape(project) {
  const errors = []
  for (const [k, min, max] of [['width', 16, 4096], ['height', 16, 4096]]) {
    if (!Number.isInteger(project?.[k]) || project[k] < min || project[k] > max) errors.push(`${k} must be an integer in [${min}, ${max}]`)
  }
  if (!Number.isInteger(project?.durationFrames) || project.durationFrames < 1 || project.durationFrames > 300000) errors.push('durationFrames must be an integer in [1, 300000]')
  if (!Number.isFinite(project?.fps) || project.fps < 1 || project.fps > 120) errors.push('fps must be in [1, 120]')
  try { htmlFor(project) } catch (e) { errors.push(e.message) }
  if (isGuidedMode(project)) {
    if (project?.promptText || Array.isArray(project?.uiReferences)) {
      const uiCheck = verifyUiReferenceManifest({
        promptText: project?.promptText || '',
        references: project?.uiReferences || [],
        allowHanddrawnFallback: Boolean(project?.allowHanddrawnFallback),
      })
      if (!uiCheck.ok) {
        for (const issue of uiCheck.issues) errors.push(`[${issue.code}] ${issue.message}`)
      }
    }
    if (project?.title3dSpec && typeof project.title3dSpec === 'object') {
      const titleCheck = audit3dTitleDesign(project.title3dSpec)
      if (!titleCheck.ok) {
        for (const issue of titleCheck.issues) errors.push(`[${issue.code}] ${issue.message}`)
      }
    }
    if (project?.requireResearchBrief === true || project?.researchBrief !== undefined) {
      const briefCheck = verifyResearchBrief(project?.researchBrief)
      if (!briefCheck.ok) {
        for (const issue of briefCheck.issues) errors.push(`[${issue.code}] ${issue.message}`)
      }
    }
  }
  return errors
}

async function withPage(browser, project, signal, directorContext = null, pipelineMode = process.env.DSH_PIPELINE_MODE || 'guided') {
  const { cdp } = browser
  const target = await cdp.send('Target.createTarget', { url: 'about:blank' }, undefined, { signal })
  const attached = await cdp.send('Target.attachToTarget', { targetId: target.targetId, flatten: true }, undefined, { signal })
  const sid = attached.sessionId
  await cdp.send('Page.enable', {}, sid, { signal })
  await cdp.send('Runtime.enable', {}, sid, { signal })
  await cdp.send('Emulation.setDeviceMetricsOverride', { width: project.width, height: project.height, deviceScaleFactor: 1, mobile: false }, sid, { signal })
  const html = htmlFor(project, directorContext)
  const sourceAudit = auditRenderSources(html)
  if (isGuidedMode(pipelineMode) && !sourceAudit.ok) {
    const blocked = sourceAudit.findings.filter(item => item.severity === 'high')
    throw Object.assign(new Error(`Guided Chromium HTML/GLSL source audit blocked: ${blocked.map(item => item.ruleId).join(', ')}`), {
      code: 'RENDER_SOURCE_AUDIT_BLOCKED',
      findings: sourceAudit.findings,
      retrySafe: false,
    })
  }
  const tree = await cdp.send('Page.getFrameTree', {}, sid, { signal })
  await cdp.send('Page.setDocumentContent', { frameId: tree.frameTree.frame.id, html }, sid, { signal })
  for (let i=0;i<200;i++) {
    if (signal?.aborted) throw abortErr()
    const result = await cdp.send('Runtime.evaluate', { expression: '(function(){ if (typeof window.renderAt !== "function" && typeof window.renderFrame === "function") window.renderAt = function(t){ return window.renderFrame(t); }; return document.readyState === "complete" && typeof window.renderAt === "function"; })()', returnByValue: true }, sid, { signal })
    if (result.result?.value === true) {
      await evalValue(cdp, sid, 'document.fonts ? document.fonts.ready.then(()=>true) : true', { signal, timeoutMs: 5000 }).catch(() => {})
      return { sid, targetId: target.targetId }
    }
    await sleep(50)
  }
  const debug = await cdp.send('Runtime.evaluate', { expression: 'JSON.stringify({ready:document.readyState,href:location.href,renderAt:typeof window.renderAt,body:document.body?.innerText})', returnByValue: true }, sid, { signal }).catch(e=>({error:e.message}))
  throw new Error('render page did not become ready or window.renderAt(t) is missing: '+JSON.stringify(debug.result?.value || debug))
}

async function evalValue(cdp, sid, expression, options = {}) {
  const r = await cdp.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: false }, sid, options)
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text || 'page evaluation failed')
  return r.result?.value
}

async function captureFrameScreenshot(cdp, sid, signal, timeoutMs) {
  for (let attempt = 0; attempt < 2; attempt++) {
    if (signal?.aborted) throw abortErr()
    try {
      return await cdp.send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: false }, sid, { signal, timeoutMs })
    } catch (err) {
      if (attempt === 0 && !signal?.aborted && /CDP timeout: Page\.captureScreenshot/.test(String(err?.message || ''))) {
        continue
      }
      throw err
    }
  }
}

async function disposePage(browser, page, disposeTimeoutMs = 2000) {
  if (!browser || !page) return
  try {
    await evalValue(browser.cdp, page.sid, "typeof window.dispose === 'function' ? window.dispose() : undefined", { timeoutMs: disposeTimeoutMs })
  } catch {}
  try {
    await browser.cdp.send('Target.closeTarget', { targetId: page.targetId }, undefined, { timeoutMs: disposeTimeoutMs })
  } catch {}
}

export function createChromiumWebGLRendererAdapter({
  chromiumPath = 'chromium',
  ffmpegPath = 'ffmpeg',
  processRunner = runProcess,
  browserLauncher = launchBrowser,
  cdpTimeoutMs = 90000,
  captureTimeoutMs,
  disposeTimeoutMs = 2000,
} = {}) {
  const resolvedChromium = resolveChromiumExecutable(chromiumPath) || chromiumPath
  const effectiveCaptureTimeoutMs = Number.isInteger(captureTimeoutMs) && captureTimeoutMs > 0
    ? captureTimeoutMs
    : Math.max(cdpTimeoutMs, 120000)
  const capabilityPreflight = preflightChromiumCapabilities(
    {
      webgl2: null,
      floatTextures: null,
      glRenderer: process.env.DSH_GL_RENDERER || null,
      swiftShader: process.env.DSH_FORCE_SWIFTSHADER === '1'
        ? true
        : (/swiftshader/i.test(String(process.env.DSH_RENDER_BACKEND || '')) ? true : null),
      probeSource: 'env-fallback-before-cdp',
    }
  )
  const adapter = {
    id: 'chromium-webgl',
    capabilities: async () => ({ formats: ['video/mp4','image/png'], deterministic: 'scene-dependent', webgl: true, threeJs: 'self-contained HTML bundle required', browser: 'Chromium CDP', frameCapture: true, softwareFallback: 'SwiftShader', directorContext: { frame: true, segment: true, callback: 'window.onDirectorContext(context)' } }),
    planSegments: (shots = [], options = {}) => planHybridChunks(shots, { softMaxSec: 30, hardMaxSec: 45, ...options }),
    preflight: () => capabilityPreflight,
    validate: async project => {
      const errors = validateProjectShape(project)
      return { ok: !errors.length, errors }
    },
    renderFrame: async (timeSec, { project, fps = project?.fps, signal, directorContext = null, includeDomBoxes = false, includeGlslProbe = false, includePixelAudit = false, enforcePixelAudit = false, pipelineMode = process.env.DSH_PIPELINE_MODE || 'guided' } = {}) => {
      if (signal?.aborted) throw abortErr()
      const errors = validateProjectShape(project)
      if (errors.length) throw new TypeError(`Invalid Chromium WebGL project: ${errors.join('; ')}`)
      if (!Number.isFinite(fps) || fps < 1 || fps > 120) throw new RangeError('fps must be in [1, 120]')
      if (!Number.isFinite(timeSec) || timeSec < 0 || timeSec >= project.durationFrames / fps) throw new RangeError('timeSec must be within the project duration')
      const dir = await mkdtemp(join(tmpdir(),'dsh-frame-'))
      const profile = join(dir,'profile')
      await mkdir(profile)
      let browser, page, unbindAbort=()=>{}
      try {
        browser = await browserLauncher(resolvedChromium, profile, signal, cdpTimeoutMs)
        unbindAbort = bindAbort(browser, signal)
        page = await withPage(browser, project, signal, directorContext, pipelineMode)
        const frame = Math.min(project.durationFrames - 1, Math.max(0, Math.floor(timeSec * fps + 1e-9)))
        await evalValue(browser.cdp, page.sid, `window.__DSH_setDirectorContext(${serializeForInlineScript(directorContextAtFrame(directorContext, frame))});window.renderAt(${Number(timeSec.toFixed(9))},${frame})`, { signal, timeoutMs: effectiveCaptureTimeoutMs })
        const shot = await captureFrameScreenshot(browser.cdp, page.sid, signal, effectiveCaptureTimeoutMs)
        let domBoxes = null
        if (includeDomBoxes) {
          domBoxes = await evalValue(browser.cdp, page.sid, `(function(){
            const els = Array.from(document.querySelectorAll('[id],[data-audit-id],h1,h2,p,div')).slice(0, 60);
            const out = [];
            for (const el of els) {
              if (el === document.body || el === document.documentElement) continue;
              const r = el.getBoundingClientRect();
              if (r.width <= 0 || r.height <= 0) continue;
              const id = el.getAttribute('data-audit-id') || el.id || el.tagName.toLowerCase();
              out.push({ id, x: Math.round(r.x), y: Math.round(r.y), width: Math.round(r.width), height: Math.round(r.height), text: String(el.innerText || '').trim().slice(0, 80) });
            }
            return out;
          })()`, { signal, timeoutMs: 5000 }).catch(() => [])
        }
        let glslProbe = null
        if (includeGlslProbe) {
          glslProbe = await evalValue(browser.cdp, page.sid, `(function(){
            const c = document.querySelector('canvas');
            if (!c) return { runtimeGlslPath: 'dom-css', webglAvailable: false };
            try {
              const gl = c.getContext('webgl2') || c.getContext('webgl') || c.getContext('experimental-webgl');
              if (gl) return { runtimeGlslPath: 'webgl', webglAvailable: true };
            } catch {}
            return { runtimeGlslPath: '2d-canvas', webglAvailable: false };
          })()`, { signal, timeoutMs: 5000 }).catch(() => null)
        }
        const pngData = Buffer.from(shot.data, 'base64')
        const pixelAudit = (includePixelAudit || enforcePixelAudit) ? auditRenderedFrame({ pngBuffer: pngData }) : null
        if (enforcePixelAudit && isGuidedMode(pipelineMode) && pixelAudit && !pixelAudit.ok) {
          const err = new Error(`Guided pixel audit failed: ${pixelAudit.issues.map(i => i.code).join(', ')}`)
          err.code = 'FRAME_PIXEL_AUDIT_FAILED'
          err.pixelAudit = pixelAudit
          throw err
        }
        return { format: 'image/png', data: pngData, timeSec, frame, ...(includeDomBoxes ? { domBoxes } : {}), ...(includeGlslProbe ? { glslProbe } : {}), ...(pixelAudit ? { pixelAudit } : {}) }
      } finally {
        unbindAbort()
        try {
          if (browser) {
            await disposePage(browser, page, disposeTimeoutMs)
            await closeBrowser(browser)
          }
        } finally {
          await rm(dir, { recursive: true, force: true }).catch(() => {})
        }
      }
    },
    renderSegment: async (segment, { project, fps = project?.fps, outputPath, signal, directorContext = null, pipelineMode = process.env.DSH_PIPELINE_MODE || 'guided' } = {}) => {
      if (signal?.aborted) throw abortErr()
      const errors = validateProjectShape(project)
      if (errors.length) throw new TypeError(`Invalid Chromium WebGL project: ${errors.join('; ')}`)
      if (!Number.isFinite(fps) || fps < 1 || fps > 120) throw new RangeError('fps must be in [1, 120]')
      if (typeof outputPath !== 'string' || !outputPath.trim()) throw new TypeError('outputPath must be a non-empty string')
      if (!Number.isSafeInteger(segment?.startFrame)||!Number.isSafeInteger(segment?.endFrame)||segment.startFrame<0||segment.endFrame<=segment.startFrame||segment.endFrame>project.durationFrames) throw new RangeError('invalid half-open segment frame range')
      const dir = await mkdtemp(join(tmpdir(),'dsh-webgl-'))
      const profile = join(dir,'profile'), frames = join(dir,'frames')
      await mkdir(profile)
      await mkdir(frames)
      let browser, page, unbindAbort=()=>{}
      try {
        browser = await browserLauncher(resolvedChromium, profile, signal, cdpTimeoutMs)
        unbindAbort = bindAbort(browser, signal)
        page = await withPage(browser, project, signal, directorContext, pipelineMode)
        for (let frame = segment.startFrame; frame < segment.endFrame; frame++) {
          if (signal?.aborted) throw abortErr()
          const t = frame / fps
          const frameContext = directorContextAtFrame(directorContext, frame)
          await evalValue(browser.cdp, page.sid, `window.__DSH_setDirectorContext(${serializeForInlineScript(frameContext)});window.renderAt(${t.toFixed(9)},${frame})`, { signal, timeoutMs: effectiveCaptureTimeoutMs })
          const shot = await captureFrameScreenshot(browser.cdp, page.sid, signal, effectiveCaptureTimeoutMs)
          await writeFile(join(frames, `frame-${String(frame - segment.startFrame).padStart(8, '0')}.png`), Buffer.from(shot.data, 'base64'), { mode: 0o600 })
        }
        const out = outputPath.endsWith('.render') ? `${outputPath.slice(0, -7)}.mp4` : outputPath
        await processRunner(ffmpegPath, ['-hide_banner','-loglevel','error','-y','-framerate',String(fps),'-i',join(frames,'frame-%08d.png'),'-frames:v',String(segment.endFrame-segment.startFrame),'-c:v','libx264','-preset','veryfast','-crf','18','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-movflags','+faststart',out], { signal, timeoutMs: 3600000, maxOutputBytes: 256*1024 })
        const info = await stat(out)
        if (!info.isFile() || info.size < 1) throw new Error('Chromium segment output missing or empty')
        const shotSpec = segment?.shotSpec || { id: segment?.id || `seg-${segment.startFrame}-${segment.endFrame}`, effects: segment?.effects || [] }
        const sheetReq = buildContactSheetRequirement(shotSpec)
        let boundEvidence = segment?.contactSheetEvidence || null
        const evPath = boundEvidence?.filePath || boundEvidence?.outputPath
        const isRendererBound = boundEvidence?.sidecarVerified === true // phase48: generatedByRenderer is self-reported hint only, never attestation
        if (boundEvidence && typeof boundEvidence === 'object' && evPath && isRendererBound) {
          const fileHash = computeFileSha256(evPath)
          boundEvidence = {
            ...boundEvidence,
            specDigest: boundEvidence.specDigest || sheetReq.specDigest,
            sha256: boundEvidence.sha256 || fileHash?.sha256 || null,
          }
        }
        const sheetCheck = verifyContactSheetEvidence(shotSpec, boundEvidence)
        const semanticDegradations = Array.isArray(segment?.semanticDegradations) ? segment.semanticDegradations : []
        const budgetDegradations = Array.isArray(segment?.budgetDegradations) ? segment.budgetDegradations : []
        const degradationLedger = createDegradationLedger({
          environment: capabilityPreflight.environmentDegradations,
          semantic: [
            ...semanticDegradations,
            ...(sheetCheck.verified ? [] : [{ effect: 'contact-sheet-evidence', actualTier: 'unverified', reason: sheetCheck.reason, expectedDigest: sheetCheck.req.specDigest }]),
          ],
          budget: budgetDegradations,
        })
        return {
          outputPath: out,
          format: 'video/mp4',
          frameRange: [segment.startFrame, segment.endFrame],
          frameCount: segment.endFrame - segment.startFrame,
          durationSec: (segment.endFrame - segment.startFrame) / fps,
          directorContextApplied: Boolean(directorContext),
          degradationLedger,
          contactSheetRequirement: { ...sheetCheck.req, verified: sheetCheck.verified, reason: sheetCheck.reason, fileSha256: sheetCheck.fileSha256 || null },
        }
      } finally {
        unbindAbort()
        try {
          if (browser) {
            await disposePage(browser, page, disposeTimeoutMs)
            await closeBrowser(browser)
          }
        } finally {
          await rm(dir, { recursive: true, force: true }).catch(() => {})
        }
      }
    },
  }
  const createSession = ({ project, fps = project?.fps, directorContext = null } = {}) => ({
    project,
    fps,
    directorContext,
    renderFrame: (timeSec, options = {}) => adapter.renderFrame(timeSec, { project, fps, directorContext, ...options }),
    renderSegment: (segment, options = {}) => adapter.renderSegment(segment, { project, fps, outputPath: options.outputPath, directorContext, ...options }),
    close: async () => {},
  })
  const closeSession = async session => {
    try { await session?.close?.() } catch {}
  }
  return { ...adapter, createSession, closeSession }
}

