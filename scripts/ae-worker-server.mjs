#!/usr/bin/env node
/**
 * DSH Windows / macOS Real Adobe After Effects Remote Worker (`ae-worker-server.mjs`).
 *
 * Run this lightweight HTTP worker on a Windows or macOS machine that has
 * Adobe After Effects installed. Cloud / Colab / Linux agents can dispatch
 * HMAC-SHA256 signed ExtendScript (.jsx) or .aep render jobs to produce
 * genuine .aep projects and aerender MP4 outputs.
 *
 * Usage:
 *   DSH_REMOTE_SECRET="your-secret-16chars+" node scripts/ae-worker-server.mjs --port 8899
 */

import { createServer } from 'node:http'
import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { lstat, mkdir, readFile, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { verifyRemotePacket } from '../dsh-creative-orchestrator/lib/remote-worker-protocol.js'

const execFileAsync = promisify(execFile)
const SAFE_JOB_ID_RE = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/
const DEFAULT_MAX_BODY_BYTES = 64 * 1024 * 1024

export function isSafeJobId(jobId) {
  return typeof jobId === 'string' && jobId.length > 0 && jobId.length <= 128 && SAFE_JOB_ID_RE.test(jobId) && !jobId.includes('..') && !jobId.includes('\0')
}

function redactAeWorkerError(message, secret) {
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

async function readRegularFileBase64(filePath) {
  const st = await lstat(filePath)
  if (st.isSymbolicLink() || !st.isFile()) {
    throw new Error('refusing symlink or non-regular output file')
  }
  return (await readFile(filePath)).toString('base64')
}

function readJsonBody(req, maxBytes = DEFAULT_MAX_BODY_BYTES) {
  return new Promise((resolvePromise, reject) => {
    const contentLength = Number(req.headers?.['content-length'])
    if (Number.isFinite(contentLength) && contentLength > maxBytes) {
      const err = new Error('payload too large')
      err.statusCode = 413
      reject(err)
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
        const err = new Error('payload too large')
        err.statusCode = 413
        fail(err)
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
          const err = new Error('invalid JSON object body')
          err.statusCode = 400
          return fail(err)
        }
        done = true
        resolvePromise(parsed)
      } catch (err) {
        err.statusCode = 400
        fail(err)
      }
    })
    req.on('error', fail)
  })
}

export function discoverAfterEffectsBinaries() {
  const candidatesAfterFx = [
    process.env.DSH_AFTERFX_BIN,
    'C:\\Program Files\\Adobe\\Adobe After Effects 2026\\Support Files\\AfterFX.exe',
    'C:\\Program Files\\Adobe\\Adobe After Effects 2025\\Support Files\\AfterFX.exe',
    'C:\\Program Files\\Adobe\\Adobe After Effects 2024\\Support Files\\AfterFX.exe',
    '/Applications/Adobe After Effects 2026/Adobe After Effects 2026.app/Contents/MacOS/After Effects',
    '/Applications/Adobe After Effects 2025/Adobe After Effects 2025.app/Contents/MacOS/After Effects',
  ].filter(Boolean)

  const candidatesAerender = [
    process.env.DSH_AERENDER_BIN,
    'C:\\Program Files\\Adobe\\Adobe After Effects 2026\\Support Files\\aerender.exe',
    'C:\\Program Files\\Adobe\\Adobe After Effects 2025\\Support Files\\aerender.exe',
    'C:\\Program Files\\Adobe\\Adobe After Effects 2024\\Support Files\\aerender.exe',
    '/Applications/Adobe After Effects 2026/aerender',
    '/Applications/Adobe After Effects 2025/aerender',
    '/Applications/Adobe After Effects 2024/aerender',
  ].filter(Boolean)

  return {
    platform: process.platform,
    afterFx: candidatesAfterFx.find(p => existsSync(p)) || null,
    aerender: candidatesAerender.find(p => existsSync(p)) || null,
  }
}

function ensureJsxSavesProject(jsx, aepPath) {
  const src = String(jsx || '')
  if (/app\.project\.save\s*\(/.test(src)) return src
  const escaped = String(aepPath).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\r/g, '\\r').replace(/\n/g, '\\n').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029').replace(/\0/g, '')
  return `${src}\n// Injected by dsh-ae-worker to persist project for aerender\n(function(){ var _f = new File("${escaped}"); if (_f.parent && !_f.parent.exists) _f.parent.create(); app.project.save(_f); })();\n`
}

export function startAeWorkerServer({
  port = Number(process.env.PORT || 8899),
  host = '127.0.0.1',
  secret = process.env.DSH_REMOTE_SECRET || '',
  workRoot = join(tmpdir(), 'dsh-ae-worker'),
  maxBodyBytes = DEFAULT_MAX_BODY_BYTES,
  discoverBinaries = discoverAfterEffectsBinaries,
  execRunner = execFileAsync,
} = {}) {
  if (!secret || secret.length < 16) {
    throw new Error('DSH_REMOTE_SECRET (>= 16 chars) is required for AE worker')
  }
  const resolvedWorkRoot = resolve(workRoot)

  const server = createServer(async (req, res) => {
    const sendJson = (status, payload) => {
      if (res.headersSent) return
      res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', ...(status === 413 ? { connection: 'close' } : {}) })
      res.end(JSON.stringify(payload))
    }

    let pathname = '/'
    try {
      pathname = new URL(req.url || '/', 'http://127.0.0.1').pathname
    } catch {
      return sendJson(400, { ok: false, error: 'invalid-url' })
    }

    const bins = discoverBinaries()
    if (req.method === 'GET' && pathname === '/health') {
      return sendJson(200, { ok: true, worker: 'dsh-ae-worker', ...bins })
    }

    if (req.method === 'POST' && pathname === '/ae-render') {
      try {
        const body = await readJsonBody(req, maxBodyBytes)
        const verification = verifyRemotePacket(body.packet, secret)
        if (!verification.ok) {
          return sendJson(403, { ok: false, error: verification.reason })
        }

        const rawJobId = body.packet?.packet?.jobId ?? body.packet?.jobId ?? `ae-${Date.now()}`
        if (!isSafeJobId(rawJobId)) {
          return sendJson(400, { ok: false, error: 'invalid-job-id' })
        }
        const jobDir = resolve(resolvedWorkRoot, rawJobId)
        if (!jobDir.startsWith(resolvedWorkRoot + sep)) {
          return sendJson(400, { ok: false, error: 'invalid-job-id' })
        }

        const compName = String(body.compName || 'DSH_3D_Workflow_Master').trim()
        if (!compName || compName.startsWith('-') || /[\x00-\x1f]/.test(compName)) {
          return sendJson(400, { ok: false, error: 'invalid-comp-name' })
        }

        await mkdir(jobDir, { recursive: true })
        const jobDirStat = await lstat(jobDir)
        if (jobDirStat.isSymbolicLink() || !jobDirStat.isDirectory()) {
          return sendJson(400, { ok: false, error: 'invalid-job-dir' })
        }
        const jsxPath = join(jobDir, 'ae_job.jsx')
        const aepPath = join(jobDir, 'ae_project.aep')
        const outMp4 = join(jobDir, 'ae_output.mp4')

        const hasJsx = typeof body.jsx === 'string' && body.jsx.trim().length > 0
        const hasAep = typeof body.aepBase64 === 'string' && body.aepBase64.trim().length > 0
        if (hasJsx) {
          const finalJsx = hasAep ? body.jsx : ensureJsxSavesProject(body.jsx, aepPath)
          await writeFile(jsxPath, finalJsx, 'utf8')
        }
        if (hasAep) {
          await writeFile(aepPath, Buffer.from(body.aepBase64, 'base64'))
        }

        if (!bins.aerender && !bins.afterFx) {
          return sendJson(503, {
            ok: false,
            error: 'Adobe After Effects (aerender / AfterFX) not found on this host',
            jobDir,
            jsxSaved: existsSync(jsxPath),
            aepSaved: existsSync(aepPath),
          })
        }

        const requireMp4 = body.requireMp4 !== false
        if (existsSync(jsxPath) && bins.afterFx && !existsSync(aepPath)) {
          await execRunner(bins.afterFx, ['-noui', '-r', jsxPath], { timeout: 180000 })
        }
        const aepExists = existsSync(aepPath)
        if (!aepExists) {
          return sendJson(500, {
            ok: false,
            jobId: rawJobId,
            error: 'After Effects execution did not produce ae_project.aep',
            aepExists: false,
            mp4Exists: false,
          })
        }
        if (bins.aerender) {
          await execRunner(bins.aerender, [
            '-project', aepPath,
            '-comp', compName,
            '-output', outMp4,
          ], { timeout: 600000 })
        }
        const mp4Exists = existsSync(outMp4)
        if (requireMp4 && !mp4Exists) {
          return sendJson(500, {
            ok: false,
            jobId: rawJobId,
            error: bins.aerender
              ? 'aerender did not produce expected ae_output.mp4'
              : 'aerender binary not found on host to render MP4',
            aepExists: true,
            mp4Exists: false,
            aepBase64: await readRegularFileBase64(aepPath),
          })
        }

        return sendJson(200, {
          ok: true,
          jobId: rawJobId,
          aepExists,
          mp4Exists,
          aepBase64: await readRegularFileBase64(aepPath),
          mp4Base64: mp4Exists ? await readRegularFileBase64(outMp4) : null,
        })
      } catch (err) {
        const status = Number.isInteger(err?.statusCode) ? err.statusCode : 500
        return sendJson(status, { ok: false, error: redactAeWorkerError(err?.message || String(err), secret) })
      }
    }

    return sendJson(404, { ok: false, error: 'not found' })
  })

  return new Promise(resolveStart => {
    server.listen(port, host, () => resolveStart({ server, port: server.address()?.port ?? port, host }))
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const portIdx = process.argv.indexOf('--port')
  const rawPort = portIdx >= 0 ? Number(process.argv[portIdx + 1]) : Number(process.env.PORT || 8899)
  const port = Number.isInteger(rawPort) && rawPort >= 1 && rawPort <= 65535 ? rawPort : 8899
  startAeWorkerServer({ port }).then(({ host: h, port: p }) => {
    console.log(JSON.stringify({ ok: true, worker: 'dsh-ae-worker', listening: `http://${h}:${p}` }))
  })
}
