#!/usr/bin/env node
export { buildColabEntryManifest } from '../dsh-creative-orchestrator/lib/colab-entry.js'
/**
 * DSH Remote Colab / Cloud Render Worker Server (`colab-worker-server.mjs`).
 *
 * Lightweight HTTP worker server (zero third-party dependencies) that:
 * - Verifies HMAC-SHA256 signed job packets from `remote-worker-protocol.js`
 * - Executes self-contained HTML/Three/Blender render jobs on the remote GPU/CPU host
 * - Reports real-time state & progress via `/jobs/:id`
 * - Streams the verified MP4 artifact with `X-Artifact-SHA256` via `/jobs/:id/artifact`
 */

import http from 'node:http'
import { createHash } from 'node:crypto'
import { execFile } from 'node:child_process'
import { createReadStream } from 'node:fs'
import { lstat, mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { createRemoteJobTracker, verifyRemotePacket } from '../dsh-creative-orchestrator/lib/remote-worker-protocol.js'

const STUDIO_CLI_PATH = fileURLToPath(new URL('../dsh-creative-orchestrator/bin/dsh-studio.mjs', import.meta.url))
const SAFE_JOB_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/
const MAX_BODY_BYTES = 10 * 1024 * 1024

function clampFiniteInt(val, fallback, min, max) {
  const n = Number(val)
  if (!Number.isFinite(n)) return fallback
  return Math.max(min, Math.min(max, Math.round(n)))
}

function redactWorkerError(message, secret) {
  let text = String(message || 'worker-error')
  if (secret && String(secret).length >= 4) {
    text = text.split(String(secret)).join('[REDACTED]')
  }
  return text
    .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, '$1[REDACTED]')
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9_]+|github_pat_[A-Za-z0-9_]+)\b/g, '[REDACTED]')
    .replace(/([?&](?:access_token|token)=)[^&#\s]+/gi, '$1[REDACTED]')
    .slice(0, 500)
}

function makeHttpError(status, message) {
  const err = new Error(message)
  err.statusCode = status
  return err
}

const execFileAsync = promisify(execFile)

async function probeCapabilities() {
  const probe = async (bin, args) => {
    try {
      const { stdout } = await execFileAsync(bin, args, { timeout: 5000 })
      return String(stdout || '').trim().split('\n')[0] || 'available'
    } catch {
      return null
    }
  }
  const [ffmpeg, blender, gpu] = await Promise.all([
    probe('ffmpeg', ['-version']),
    probe(process.env.DSH_BLENDER_PATH || 'blender', ['--version']),
    probe('nvidia-smi', ['--query-gpu=name,memory.total', '--format=csv,noheader']),
  ])
  return {
    ok: true,
    node: process.version,
    ffmpeg,
    blender,
    gpu,
    chromium: process.env.CHROME || null,
  }
}

function readJsonBody(req, maxBytes = MAX_BODY_BYTES) {
  return new Promise((resolvePromise, reject) => {
    const contentLength = Number(req.headers?.['content-length'])
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      reject(makeHttpError(413, 'payload too large'))
      req.resume()
      return
    }
    const chunks = []
    let total = 0
    let done = false
    const fail = (err) => {
      if (done) return
      done = true
      reject(err)
    }
    req.on('data', chunk => {
      if (done) return
      total += chunk.length
      if (total > maxBytes) {
        fail(makeHttpError(413, 'payload too large'))
        req.resume() // drain instead of destroying socket so 413 response can be read
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      if (done) return
      try {
        const parsed = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          return fail(makeHttpError(400, 'invalid-json-object'))
        }
        done = true
        resolvePromise(parsed)
      } catch (err) {
        fail(makeHttpError(400, 'invalid-json'))
      }
    })
    req.on('error', (err) => fail(makeHttpError(400, err?.message || 'request-error')))
  })
}

export function createColabWorkerServer({
  secret = process.env.DSH_WORKER_SECRET || '',
  workRoot = null,
  executeJob = null,
} = {}) {
  if (!secret || String(secret).length < 16) {
    throw new Error('DSH_WORKER_SECRET must be at least 16 characters')
  }
  const jobs = new Map()

  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1')
    const json = (status, body) => {
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', ...(status === 413 ? { connection: 'close' } : {}) })
      res.end(JSON.stringify(body))
    }

    if (req.method === 'GET' && url.pathname === '/health') {
      return json(200, { ...(await probeCapabilities()), activeJobs: jobs.size })
    }

    if (req.method === 'POST' && url.pathname === '/jobs') {
      let body
      try {
        body = await readJsonBody(req)
      } catch (err) {
        const status = err?.statusCode === 413 ? 413 : 400
        return json(status, { ok: false, error: err?.message || 'invalid-json' })
      }
      const verified = verifyRemotePacket(body, secret)
      if (!verified.ok) {
        return json(401, { ok: false, error: verified.reason })
      }
      const { packet } = body
      if (!packet?.jobId || typeof packet.jobId !== 'string' || !SAFE_JOB_ID_RE.test(packet.jobId) || packet.jobId.includes('..') || packet.jobId.includes('\0')) {
        return json(400, { ok: false, error: 'invalid-job-id' })
      }
      if (jobs.has(packet.jobId)) {
        return json(409, { ok: false, error: 'duplicate-job-id' })
      }
      const tracker = createRemoteJobTracker(packet)
      const record = { packet, tracker, outputPath: null, sha256: null, bytes: 0 }
      jobs.set(packet.jobId, record)
      json(202, { ok: true, jobId: packet.jobId, state: tracker.getState() })

      setImmediate(async () => {
        let createdTempBase = null
        try {
          tracker.heartbeat({ nextState: 'rendering', progress: 15 })
          const baseDir = workRoot ? resolve(workRoot) : (createdTempBase = await mkdtemp(join(tmpdir(), 'dsh-colab-job-')))
          const jobDir = resolve(baseDir, packet.jobId)
          if (!jobDir.startsWith(baseDir + sep)) {
            throw new Error('job directory escapes workRoot')
          }
          await mkdir(jobDir, { recursive: true })
          const jobDirStat = await lstat(jobDir)
          if (jobDirStat.isSymbolicLink() || !jobDirStat.isDirectory()) {
            throw new Error('job directory must be a regular directory')
          }
          const outFile = join(jobDir, 'output.mp4')

          if (typeof executeJob === 'function') {
            await executeJob({ packet, body, jobDir, outFile, tracker })
          } else if (typeof body.blenderCode === 'string' && body.blenderCode.trim()) {
            const pyPath = join(jobDir, 'scene.py')
            await writeFile(pyPath, body.blenderCode, 'utf8')
            const blenderBin = process.env.DSH_BLENDER_PATH || 'blender'
            const totalFrames = clampFiniteInt(body.totalFrames, 120, 1, 100000)
            const fps = clampFiniteInt(body.fps, 30, 1, 240)
            await execFileAsync(blenderBin, ['-b', '-P', pyPath, '--', '1', String(totalFrames), join(jobDir, 'frame_####.png')], { timeout: 1800000 })
            await execFileAsync('ffmpeg', ['-y', '-framerate', String(fps), '-i', join(jobDir, 'frame_%04d.png'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outFile], { timeout: 600000 })
          } else if (typeof body.html === 'string' && body.html.trim()) {
            const htmlPath = join(jobDir, 'scene.html')
            await writeFile(htmlPath, body.html, 'utf8')
            const workers = clampFiniteInt(process.env.DSH_RENDER_WORKERS, 4, 1, 64)
            await execFileAsync(process.execPath, [STUDIO_CLI_PATH, 'render', '--html', htmlPath, '--out', outFile, '--parallel', String(workers)], { timeout: 1800000 })
          } else {
            throw new Error('job missing blenderCode, html, or custom executeJob handler')
          }

          tracker.heartbeat({ nextState: 'verifying', progress: 92 })
          const st = await lstat(outFile)
          if (st.isSymbolicLink() || !st.isFile()) {
            throw new Error('artifact output must be a regular file')
          }
          const buf = await readFile(outFile)
          record.outputPath = outFile
          record.bytes = st.size
          record.sha256 = createHash('sha256').update(buf).digest('hex')
          tracker.heartbeat({ nextState: 'completed', progress: 100 })
        } catch (err) {
          if (createdTempBase) {
            await rm(createdTempBase, { recursive: true, force: true }).catch(() => {})
          }
          tracker.heartbeat({ nextState: 'failed', err: redactWorkerError(err?.message || String(err), secret) })
        }
      })
      return
    }

    const jobMatch = url.pathname.match(/^\/jobs\/([^/]+)$/)
    if (req.method === 'GET' && jobMatch) {
      let jobId
      try { jobId = decodeURIComponent(jobMatch[1]) } catch { return json(400, { ok: false, error: 'invalid-job-id' }) }
      const rec = jobs.get(jobId)
      if (!rec) return json(404, { ok: false, error: 'job-not-found' })
      return json(200, { ok: true, jobId: rec.packet.jobId, ...rec.tracker.getState(), sha256: rec.sha256, bytes: rec.bytes })
    }

    const artMatch = url.pathname.match(/^\/jobs\/([^/]+)\/artifact$/)
    if (req.method === 'GET' && artMatch) {
      let jobId
      try { jobId = decodeURIComponent(artMatch[1]) } catch { return json(400, { ok: false, error: 'invalid-job-id' }) }
      const rec = jobs.get(jobId)
      if (!rec || !rec.outputPath) return json(404, { ok: false, error: 'artifact-not-ready' })
      try {
        const st = await lstat(rec.outputPath)
        if (st.isSymbolicLink() || !st.isFile()) {
          return json(404, { ok: false, error: 'artifact-invalid' })
        }
        res.writeHead(200, {
          'content-type': 'video/mp4',
          'content-length': String(st.size),
          'x-artifact-sha256': rec.sha256 || '',
        })
        const stream = createReadStream(rec.outputPath)
        stream.on('error', () => {
          if (!res.headersSent) res.writeHead(500)
          res.end()
        })
        stream.pipe(res)
      } catch {
        return json(404, { ok: false, error: 'artifact-missing' })
      }
      return
    }

    json(404, { ok: false, error: 'not-found' })
  })

  return server
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.DSH_WORKER_PORT) || 8888
  const host = process.env.DSH_WORKER_HOST || '0.0.0.0'
  const srv = createColabWorkerServer()
  srv.listen(port, host, () => {
    console.log(JSON.stringify({ ok: true, listening: `http://${host}:${port}` }))
  })
}
