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
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { createRemoteJobTracker, verifyRemotePacket } from '../dsh-creative-orchestrator/lib/remote-worker-protocol.js'

const STUDIO_CLI_PATH = fileURLToPath(new URL('../dsh-creative-orchestrator/bin/dsh-studio.mjs', import.meta.url))
const SAFE_JOB_ID_RE = /^[a-zA-Z0-9._-]+$/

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

function readJsonBody(req, maxBytes = 10 * 1024 * 1024) {
  return new Promise((resolvePromise, reject) => {
    const chunks = []
    let total = 0
    req.on('data', chunk => {
      total += chunk.length
      if (total > maxBytes) {
        reject(new Error('payload too large'))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        resolvePromise(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'))
      } catch (err) {
        reject(err)
      }
    })
    req.on('error', reject)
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
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8' })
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
        return json(400, { ok: false, error: err.message })
      }
      const verified = verifyRemotePacket(body, secret)
      if (!verified.ok) {
        return json(401, { ok: false, error: verified.reason })
      }
      const { packet } = body
      if (!packet?.jobId || typeof packet.jobId !== 'string' || !SAFE_JOB_ID_RE.test(packet.jobId) || packet.jobId.includes('..')) {
        return json(400, { ok: false, error: 'invalid-job-id' })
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
          const jobDir = join(baseDir, packet.jobId)
          await mkdir(jobDir, { recursive: true })
          const outFile = join(jobDir, 'output.mp4')

          if (typeof executeJob === 'function') {
            await executeJob({ packet, body, jobDir, outFile, tracker })
          } else if (typeof body.blenderCode === 'string' && body.blenderCode.trim()) {
            const pyPath = join(jobDir, 'scene.py')
            await writeFile(pyPath, body.blenderCode, 'utf8')
            const blenderBin = process.env.DSH_BLENDER_PATH || 'blender'
            await execFileAsync(blenderBin, ['-b', '-P', pyPath, '--', '1', String(body.totalFrames || 120), join(jobDir, 'frame_####.png')], { timeout: 1800000 })
            await execFileAsync('ffmpeg', ['-y', '-framerate', String(body.fps || 30), '-i', join(jobDir, 'frame_%04d.png'), '-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', outFile], { timeout: 600000 })
          } else if (typeof body.html === 'string' && body.html.trim()) {
            const htmlPath = join(jobDir, 'scene.html')
            await writeFile(htmlPath, body.html, 'utf8')
            await execFileAsync(process.execPath, [STUDIO_CLI_PATH, 'render', '--html', htmlPath, '--out', outFile, '--parallel', String(process.env.DSH_RENDER_WORKERS || 4)], { timeout: 1800000 })
          } else {
            throw new Error('job missing blenderCode, html, or custom executeJob handler')
          }

          tracker.heartbeat({ nextState: 'verifying', progress: 92 })
          const buf = await readFile(outFile)
          const st = await stat(outFile)
          record.outputPath = outFile
          record.bytes = st.size
          record.sha256 = createHash('sha256').update(buf).digest('hex')
          tracker.heartbeat({ nextState: 'completed', progress: 100 })
        } catch (err) {
          if (createdTempBase) {
            await rm(createdTempBase, { recursive: true, force: true }).catch(() => {})
          }
          tracker.heartbeat({ nextState: 'failed', err: err?.message || String(err) })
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
        const st = await stat(rec.outputPath)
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
