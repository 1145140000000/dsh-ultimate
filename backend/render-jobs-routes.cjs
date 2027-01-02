'use strict'

// Render jobs are intentionally in-memory only.
// Jobs are lost when the hosting process restarts.
// No renderer is selected implicitly: production must inject one explicitly.

const crypto = require('node:crypto')

const JOBS_PATH = '/api/studio/render-jobs'
const MAX_BODY_BYTES = 1024 * 1024

function sendJson(res, statusCode, payload) {
  res.statusCode = statusCode
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(payload))
}

function isPlainObject(value) {
  if (value === null || typeof value !== 'object') return false

  const prototype = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

function normalizeLimit(value, fallback, minimum) {
  if (value === undefined) return fallback

  const number = Number(value)
  if (!Number.isSafeInteger(number) || number < minimum) {
    throw new TypeError(`Invalid render job limit: ${value}`)
  }

  return number
}

function errorMessage(error) {
  if (error && typeof error.message === 'string' && error.message) {
    return error.message
  }

  return 'Renderer failed'
}

function publicJob(job) {
  return {
    jobId: job.jobId,
    panelId: job.panelId,
    operation: job.operation,
    state: job.state,
    progress: job.progress
      ? {
          percent: job.progress.percent,
          phase: job.progress.phase,
        }
      : null,
    result: job.state === 'SUCCEEDED' ? job.result : null,
    error:
      job.state === 'FAILED' || job.state === 'CANCELLED'
        ? job.error
        : null,
    createdAt: job.createdAt,
    startedAt: job.startedAt,
    finishedAt: job.finishedAt,
  }
}

function normalizeProgress(value) {
  if (!value || typeof value !== 'object') return null

  const rawPercent = Number(value.percent)
  const percent = Number.isFinite(rawPercent)
    ? Math.max(0, Math.min(100, rawPercent))
    : 0

  return {
    percent,
    phase:
      typeof value.phase === 'string'
        ? value.phase
        : null,
  }
}

function createRenderJobStore(options = {}) {
  const renderer =
    typeof options.renderer === 'function'
      ? options.renderer
      : null

  const maxConcurrent = normalizeLimit(
    options.maxConcurrent,
    1,
    1,
  )

  const maxQueue = normalizeLimit(
    options.maxQueue,
    16,
    0,
  )

  const maxJobsRetained = normalizeLimit(
    options.maxJobsRetained,
    100,
    0,
  )

  const jobs = new Map()
  const queue = []

  let runningCount = 0

  function getQueuedCount() {
    return queue.reduce((count, jobId) => {
      const job = jobs.get(jobId)
      return count + (job && job.state === 'QUEUED' ? 1 : 0)
    }, 0)
  }

  function evictFinished() {
    const finished = []

    for (const job of jobs.values()) {
      if (
        job.state === 'SUCCEEDED' ||
        job.state === 'FAILED' ||
        job.state === 'CANCELLED'
      ) {
        finished.push(job)
      }
    }

    finished.sort((a, b) => {
      return a.finishedAt - b.finishedAt ||
        a.createdAt - b.createdAt
    })

    while (finished.length > maxJobsRetained) {
      const oldest = finished.shift()
      jobs.delete(oldest.jobId)
    }
  }

  function finish(job, state, result = null, error = null) {
    if (
      job.state !== 'RUNNING' &&
      job.state !== 'QUEUED'
    ) {
      return
    }

    job.state = state
    job.finishedAt = Date.now()
    job.result = state === 'SUCCEEDED' ? result : null
    job.error =
      state === 'FAILED' || state === 'CANCELLED'
        ? error
        : null

    evictFinished()
  }

  function pump() {
    if (!renderer) return

    while (
      runningCount < maxConcurrent &&
      queue.length > 0
    ) {
      const jobId = queue.shift()
      const job = jobs.get(jobId)

      if (!job || job.state !== 'QUEUED') continue

      job.state = 'RUNNING'
      job.startedAt = Date.now()
      runningCount++

      const controller = new AbortController()
      job.controller = controller

      Promise.resolve()
        .then(() => renderer(
          {
            jobId: job.jobId,
            panelId: job.panelId,
            operation: job.operation,
            parameters: job.parameters,
            output: job.output,
          },
          {
            signal: controller.signal,
            onProgress(value) {
              if (job.state !== 'RUNNING') return
              job.progress = normalizeProgress(value)
            },
          },
        ))
        .then(result => {
          if (job.cancelRequested || controller.signal.aborted) {
            finish(job, 'CANCELLED', null, 'Job cancelled')
          } else {
            finish(job, 'SUCCEEDED', result, null)
          }
        })
        .catch(error => {
          if (job.cancelRequested || controller.signal.aborted) {
            finish(job, 'CANCELLED', null, 'Job cancelled')
          } else {
            finish(job, 'FAILED', null, errorMessage(error))
          }
        })
        .finally(() => {
          job.controller = null
          runningCount = Math.max(0, runningCount - 1)
          pump()
        })
    }
  }

  function create(input) {
    if (!renderer) {
      return {
        ok: false,
        status: 503,
        body: {
          ok: false,
          code: 'renderer-unavailable',
          rendererAvailable: false,
          message: 'No render job renderer is configured; no job was created.',
        },
      }
    }

    if (getQueuedCount() >= maxQueue && runningCount >= maxConcurrent) {
      return {
        ok: false,
        status: 429,
        body: {
          ok: false,
          code: 'render-queue-full',
        },
      }
    }

    const jobId = `rj-${crypto.randomUUID()}`

    const job = {
      jobId,
      panelId:
        typeof input.panelId === 'string'
          ? input.panelId
          : null,
      operation: input.operation || 'render',
      parameters: input.parameters || {},
      output: input.output || {},
      state: 'QUEUED',
      progress: null,
      result: null,
      error: null,
      createdAt: Date.now(),
      startedAt: null,
      finishedAt: null,
      controller: null,
      cancelRequested: false,
    }

    jobs.set(jobId, job)
    queue.push(jobId)

    pump()

    return {
      ok: true,
      job,
    }
  }

  function cancel(jobId) {
    const job = jobs.get(jobId)

    if (!job) {
      return {
        ok: false,
        status: 404,
        body: {
          ok: false,
          code: 'job-not-found',
        },
      }
    }

    if (
      job.state === 'SUCCEEDED' ||
      job.state === 'FAILED' ||
      job.state === 'CANCELLED'
    ) {
      return {
        ok: false,
        status: 409,
        body: {
          ok: false,
          code: 'job-already-finished',
          state: job.state,
        },
      }
    }

    if (job.state === 'QUEUED') {
      job.cancelRequested = true

      const index = queue.indexOf(jobId)
      if (index !== -1) queue.splice(index, 1)

      finish(job, 'CANCELLED', null, 'Job cancelled')
      evictFinished()
      pump()

      return {
        ok: true,
        job,
      }
    }

    if (job.state === 'RUNNING') {
      job.cancelRequested = true

      if (job.controller && !job.controller.signal.aborted) {
        job.controller.abort()
      }

      return {
        ok: true,
        job,
      }
    }

    return {
      ok: false,
      status: 409,
      body: {
        ok: false,
        code: 'job-already-finished',
        state: job.state,
      },
    }
  }

  function get(jobId) {
    return jobs.get(jobId) || null
  }

  function list() {
    return Array.from(jobs.values())
      .sort((a, b) => {
        return b.createdAt - a.createdAt ||
          b.jobId.localeCompare(a.jobId)
      })
      .map(publicJob)
  }

  return {
    create,
    cancel,
    get,
    list,
    publicJob,
    getQueuedCount,
    get runningCount() {
      return runningCount
    },
    get rendererAvailable() {
      return Boolean(renderer)
    },
    get maxConcurrent() {
      return maxConcurrent
    },
    get maxQueue() {
      return maxQueue
    },
  }
}

async function readJsonBody(req) {
  const chunks = []
  let size = 0

  for await (const chunk of req) {
    const buffer = Buffer.isBuffer(chunk)
      ? chunk
      : Buffer.from(chunk)

    size += buffer.length

    if (size > MAX_BODY_BYTES) {
      const error = new Error('Request body too large')
      error.status = 413
      throw error
    }

    chunks.push(buffer)
  }

  if (size === 0) {
    const error = new Error('Request body must be a JSON object')
    error.status = 400
    throw error
  }

  let parsed

  try {
    parsed = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  } catch {
    const error = new Error('Invalid JSON body')
    error.status = 400
    throw error
  }

  if (!isPlainObject(parsed)) {
    const error = new Error('Request body must be a JSON object')
    error.status = 400
    throw error
  }

  return parsed
}

function timingSafeTokenMatch(expected, supplied) {
  if (
    typeof expected !== 'string' ||
    typeof supplied !== 'string'
  ) {
    return false
  }

  const a = Buffer.from(expected)
  const b = Buffer.from(supplied)

  if (a.length !== b.length) return false

  return crypto.timingSafeEqual(a, b)
}

async function verifyRequestCsrf(req, options) {
  if (typeof options.verifyCsrf === 'function') {
    try {
      return (await options.verifyCsrf(req)) === true
    } catch {
      return false
    }
  }

  return timingSafeTokenMatch(
    options.csrfToken,
    req.headers && req.headers['x-dsh-csrf-token'],
  )
}

function decodeJobId(value) {
  try {
    return decodeURIComponent(value)
  } catch {
    return null
  }
}

function createRenderJobsRoutes(options = {}) {
  const store = createRenderJobStore(options)

  async function checkRendererAvailability() {
    if (typeof options.isRendererAvailable !== 'function') {
      return store.rendererAvailable
    }

    try {
      return (await options.isRendererAvailable()) === true
    } catch {
      return false
    }
  }

  async function handleRequest(req, res, pathname) {
    if (pathname === JOBS_PATH) {
      if (req.method === 'GET') {
        return sendJson(res, 200, {
          ok: true,
          rendererAvailable: await checkRendererAvailability(),
          jobs: store.list(),
        }) || true
      }

      if (req.method !== 'POST') return false

      if (!(await verifyRequestCsrf(req, options))) {
        sendJson(res, 403, {
          ok: false,
          error: 'csrf-invalid',
        })
        return true
      }

      let body

      try {
        body = await readJsonBody(req)
      } catch (error) {
        sendJson(res, error.status || 400, {
          ok: false,
          code: error.status === 413
            ? 'body-too-large'
            : 'invalid-json',
          message: error.message,
        })
        return true
      }

      if (Object.prototype.hasOwnProperty.call(body, 'action')) {
        if (body.action !== 'cancel') {
          sendJson(res, 400, {
            ok: false,
            code: 'unsupported-action',
            action: body.action,
          })
          return true
        }

        if (typeof body.jobId !== 'string' || !body.jobId) {
          sendJson(res, 400, {
            ok: false,
            code: 'invalid-job-id',
          })
          return true
        }

        const cancelled = store.cancel(body.jobId)

        if (!cancelled.ok) {
          sendJson(res, cancelled.status, cancelled.body)
          return true
        }

        sendJson(res, 200, {
          ok: true,
          job: store.publicJob(cancelled.job),
        })
        return true
      }

      if (
        Object.prototype.hasOwnProperty.call(body, 'parameters') &&
        !isPlainObject(body.parameters)
      ) {
        sendJson(res, 400, {
          ok: false,
          code: 'invalid-parameters',
          message: 'parameters must be a plain object',
        })
        return true
      }

      if (
        Object.prototype.hasOwnProperty.call(body, 'output') &&
        !isPlainObject(body.output)
      ) {
        sendJson(res, 400, {
          ok: false,
          code: 'invalid-output',
          message: 'output must be a plain object',
        })
        return true
      }

      const operation = body.operation === undefined
        ? 'render'
        : body.operation

      if (
        typeof operation !== 'string' ||
        !['render', 'compute'].includes(operation)
      ) {
        sendJson(res, 400, {
          ok: false,
          code: 'unsupported-operation',
        })
        return true
      }

      if (
        body.panelId !== undefined &&
        body.panelId !== null &&
        typeof body.panelId !== 'string'
      ) {
        sendJson(res, 400, {
          ok: false,
          code: 'invalid-panel-id',
        })
        return true
      }

      if (!(await checkRendererAvailability())) {
        sendJson(res, 503, {
          ok: false,
          code: 'renderer-unavailable',
          rendererAvailable: false,
          message: 'No render backend is currently available; no job was created.',
        })
        return true
      }

      const created = store.create({
        panelId: body.panelId,
        operation,
        parameters: body.parameters,
        output: body.output,
      })

      if (!created.ok) {
        sendJson(res, created.status, created.body)
        return true
      }

      sendJson(res, 202, {
        ok: true,
        jobId: created.job.jobId,
        state: created.job.state,
        statusUrl: `${JOBS_PATH}/${encodeURIComponent(created.job.jobId)}`,
      })

      return true
    }

    const cancelMatch = pathname.match(
      /^\/api\/studio\/render-jobs\/([^/]+)\/cancel$/,
    )

    if (cancelMatch) {
      if (req.method !== 'POST') return false

      if (!(await verifyRequestCsrf(req, options))) {
        sendJson(res, 403, {
          ok: false,
          error: 'csrf-invalid',
        })
        return true
      }

      const jobId = decodeJobId(cancelMatch[1])

      if (!jobId) {
        sendJson(res, 404, {
          ok: false,
          code: 'job-not-found',
        })
        return true
      }

      const cancelled = store.cancel(jobId)

      if (!cancelled.ok) {
        sendJson(res, cancelled.status, cancelled.body)
        return true
      }

      sendJson(res, 200, {
        ok: true,
        job: store.publicJob(cancelled.job),
      })

      return true
    }

    const statusMatch = pathname.match(
      /^\/api\/studio\/render-jobs\/([^/]+)$/,
    )

    if (statusMatch) {
      if (req.method !== 'GET') return false

      const jobId = decodeJobId(statusMatch[1])
      const job = jobId ? store.get(jobId) : null

      if (!job) {
        sendJson(res, 404, {
          ok: false,
          code: 'job-not-found',
        })
        return true
      }

      sendJson(res, 200, {
        ok: true,
        job: store.publicJob(job),
      })

      return true
    }

    return false
  }

  return {
    name: 'render-jobs',
    mutatingPaths: [
      JOBS_PATH,
      /^\/api\/studio\/render-jobs\/[^/]+\/cancel$/,
    ],
    handleRequest,
    store,
  }
}

module.exports = {
  createRenderJobsRoutes,
  createRenderJobStore,
}
