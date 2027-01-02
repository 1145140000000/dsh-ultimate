import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createServer } from 'node:http'

const require = createRequire(import.meta.url)

const {
  createRenderJobsRoutes,
  createRenderJobStore,
} = require('../backend/render-jobs-routes.cjs')

const CSRF = 'r197-test-csrf-token'

function deferred() {
  let resolve
  let reject

  const promise = new Promise((res, rej) => {
    resolve = res
    reject = rej
  })

  return { promise, resolve, reject }
}

async function eventually(check, message = 'condition not reached') {
  for (let i = 0; i < 1000; i++) {
    const result = await check()
    if (result) return result

    await new Promise(resolve => setImmediate(resolve))
  }

  assert.fail(message)
}

async function createHarness(options = {}) {
  const routes = createRenderJobsRoutes({
    csrfToken: CSRF,
    ...options,
  })

  const server = createServer(async (req, res) => {
    let pathname

    try {
      pathname = new URL(req.url, 'http://127.0.0.1').pathname
      const handled = await routes.handleRequest(req, res, pathname)

      if (!handled && !res.writableEnded) {
        res.statusCode = 404
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({
          ok: false,
          code: 'not-found',
        }))
      }
    } catch (error) {
      if (!res.headersSent && !res.writableEnded) {
        res.statusCode = 500
        res.setHeader('Content-Type', 'application/json')
        res.end(JSON.stringify({
          ok: false,
          code: 'test-harness-error',
          message: error.message,
        }))
      }
    }
  })

  await new Promise((resolve, reject) => {
    server.once('error', reject)
    server.listen(0, '127.0.0.1', resolve)
  })

  const address = server.address()
  const baseUrl = `http://127.0.0.1:${address.port}`

  async function request(path, options = {}) {
    const headers = {
      ...(options.body !== undefined
        ? { 'content-type': 'application/json' }
        : {}),
      ...(options.csrf
        ? { 'x-dsh-csrf-token': CSRF }
        : {}),
      ...options.headers,
    }

    const response = await fetch(`${baseUrl}${path}`, {
      method: options.method || 'GET',
      headers,
      body: options.body === undefined
        ? undefined
        : JSON.stringify(options.body),
    })

    const text = await response.text()

    return {
      status: response.status,
      body: text ? JSON.parse(text) : null,
    }
  }

  async function close() {
    await new Promise((resolve, reject) => {
      server.close(error => {
        if (error) reject(error)
        else resolve()
      })
    })
  }

  return {
    routes,
    request,
    close,
  }
}

async function createJob(harness, body = {}) {
  return harness.request('/api/studio/render-jobs', {
    method: 'POST',
    csrf: true,
    body,
  })
}

async function getJob(harness, jobId) {
  return harness.request(
    `/api/studio/render-jobs/${encodeURIComponent(jobId)}`,
  )
}

async function waitForState(harness, jobId, expectedState) {
  return eventually(async () => {
    const response = await getJob(harness, jobId)

    if (
      response.status === 200 &&
      response.body.job.state === expectedState
    ) {
      return response.body.job
    }

    return null
  }, `job ${jobId} did not reach ${expectedState}`)
}

test('R197: no renderer returns honest 503 and creates no job', async () => {
  const harness = await createHarness()

  try {
    const created = await createJob(harness, {
      panelId: 'test-panel',
      operation: 'render',
      parameters: {},
    })

    assert.equal(created.status, 503)
    assert.equal(created.body.ok, false)
    assert.equal(created.body.code, 'renderer-unavailable')
    assert.equal(created.body.rendererAvailable, false)

    const list = await harness.request('/api/studio/render-jobs')

    assert.equal(list.status, 200)
    assert.equal(list.body.ok, true)
    assert.equal(list.body.rendererAvailable, false)
    assert.deepEqual(list.body.jobs, [])

    assert.equal(harness.routes.store.getQueuedCount(), 0)
    assert.equal(harness.routes.store.runningCount, 0)
  } finally {
    await harness.close()
  }
})

test('R197: injected renderer succeeds and progress is clamped', async () => {
  let rendererCalls = 0

  const harness = await createHarness({
    renderer: async (job, context) => {
      rendererCalls++

      assert.equal(job.panelId, 'test-panel')
      assert.equal(job.operation, 'compute')
      assert.deepEqual(job.parameters, {
        width: 1920,
        height: 1080,
      })

      context.onProgress({
        percent: 150,
        phase: 'rendering',
      })

      return {
        outputPath: '/test/output.mp4',
        frames: 100,
      }
    },
  })

  try {
    const created = await createJob(harness, {
      panelId: 'test-panel',
      operation: 'compute',
      parameters: {
        width: 1920,
        height: 1080,
      },
      output: {
        format: 'mp4',
      },
    })

    assert.equal(created.status, 202)
    assert.equal(created.body.ok, true)
    assert.match(created.body.jobId, /^rj-/)
    assert.equal(created.body.statusUrl,
      `/api/studio/render-jobs/${created.body.jobId}`)

    const job = await waitForState(
      harness,
      created.body.jobId,
      'SUCCEEDED',
    )

    assert.deepEqual(job.result, {
      outputPath: '/test/output.mp4',
      frames: 100,
    })

    assert.equal(job.error, null)
    assert.equal(job.progress.percent, 100)
    assert.equal(job.progress.phase, 'rendering')
    assert.ok(job.createdAt > 0)
    assert.ok(job.startedAt >= job.createdAt)
    assert.ok(job.finishedAt >= job.startedAt)

    // Parameters and output are deliberately not exposed publicly.
    assert.equal('parameters' in job, false)
    assert.equal('output' in job, false)

    assert.equal(rendererCalls, 1)
  } finally {
    await harness.close()
  }
})

test('R197: progress percentage is clamped at zero', async () => {
  const harness = await createHarness({
    renderer: async (job, { onProgress }) => {
      onProgress({
        percent: -50,
        phase: 'initializing',
      })

      return 'done'
    },
  })

  try {
    const created = await createJob(harness)

    const job = await waitForState(
      harness,
      created.body.jobId,
      'SUCCEEDED',
    )

    assert.equal(job.progress.percent, 0)
    assert.equal(job.progress.phase, 'initializing')
  } finally {
    await harness.close()
  }
})

test('R197: renderer rejection produces FAILED without stack leakage', async () => {
  const harness = await createHarness({
    renderer: async () => {
      const error = new Error('Synthetic renderer failure')
      error.stack = 'SECRET_INTERNAL_STACK'
      throw error
    },
  })

  try {
    const created = await createJob(harness)

    assert.equal(created.status, 202)

    const job = await waitForState(
      harness,
      created.body.jobId,
      'FAILED',
    )

    assert.equal(job.result, null)
    assert.equal(job.error, 'Synthetic renderer failure')
    assert.equal(
      JSON.stringify(job).includes('SECRET_INTERNAL_STACK'),
      false,
    )
    assert.ok(job.finishedAt >= job.startedAt)
  } finally {
    await harness.close()
  }
})

test('R197: cancelling a queued job prevents renderer invocation', async () => {
  const firstStarted = deferred()
  const releaseFirst = deferred()

  const rendererCalls = []

  const harness = await createHarness({
    maxConcurrent: 1,
    maxQueue: 2,

    renderer: async job => {
      rendererCalls.push(job.jobId)

      if (job.panelId === 'first') {
        firstStarted.resolve()
        await releaseFirst.promise
        return 'first-result'
      }

      return 'unexpected-result'
    },
  })

  try {
    const first = await createJob(harness, {
      panelId: 'first',
    })

    await firstStarted.promise

    const second = await createJob(harness, {
      panelId: 'second',
    })

    assert.equal(second.status, 202)
    assert.equal(second.body.state, 'QUEUED')

    const cancelled = await harness.request(
      `/api/studio/render-jobs/${second.body.jobId}/cancel`,
      {
        method: 'POST',
        csrf: true,
      },
    )

    assert.equal(cancelled.status, 200)
    assert.equal(cancelled.body.ok, true)
    assert.equal(cancelled.body.job.state, 'CANCELLED')

    assert.equal(rendererCalls.length, 1)
    assert.equal(rendererCalls.includes(second.body.jobId), false)

    releaseFirst.resolve()

    const firstJob = await waitForState(
      harness,
      first.body.jobId,
      'SUCCEEDED',
    )

    assert.equal(firstJob.result, 'first-result')

    const secondJob = await getJob(harness, second.body.jobId)

    assert.equal(secondJob.body.job.state, 'CANCELLED')
    assert.equal(rendererCalls.length, 1)
  } finally {
    releaseFirst.resolve()
    await harness.close()
  }
})

test('R197: cancelling a running job aborts signal and discards late result', async () => {
  const rendererStarted = deferred()
  const releaseRenderer = deferred()

  let capturedSignal

  const harness = await createHarness({
    renderer: async (job, { signal }) => {
      capturedSignal = signal
      rendererStarted.resolve()

      // Deliberately ignore abort and resolve late.
      await releaseRenderer.promise

      return {
        shouldBeDiscarded: true,
      }
    },
  })

  try {
    const created = await createJob(harness)

    await rendererStarted.promise

    const cancelled = await harness.request(
      `/api/studio/render-jobs/${created.body.jobId}/cancel`,
      {
        method: 'POST',
        csrf: true,
      },
    )

    assert.equal(cancelled.status, 200)
    assert.equal(capturedSignal.aborted, true)

    // The renderer is still pending, so its slot remains occupied.
    assert.equal(cancelled.body.job.state, 'RUNNING')

    releaseRenderer.resolve()

    const job = await waitForState(
      harness,
      created.body.jobId,
      'CANCELLED',
    )

    assert.equal(job.result, null)
    assert.equal(job.error, 'Job cancelled')
    assert.ok(job.finishedAt >= job.startedAt)
  } finally {
    releaseRenderer.resolve()
    await harness.close()
  }
})

test('R197: cancelling a finished job returns 409', async () => {
  const harness = await createHarness({
    renderer: async () => 'finished',
  })

  try {
    const created = await createJob(harness)

    await waitForState(
      harness,
      created.body.jobId,
      'SUCCEEDED',
    )

    const cancelled = await harness.request(
      `/api/studio/render-jobs/${created.body.jobId}/cancel`,
      {
        method: 'POST',
        csrf: true,
      },
    )

    assert.equal(cancelled.status, 409)
    assert.equal(cancelled.body.code, 'job-already-finished')
    assert.equal(cancelled.body.state, 'SUCCEEDED')
  } finally {
    await harness.close()
  }
})

test('R197: unknown job status and cancellation return 404', async () => {
  const harness = await createHarness({
    renderer: async () => 'unused',
  })

  try {
    const status = await getJob(harness, 'rj-does-not-exist')

    assert.equal(status.status, 404)
    assert.equal(status.body.code, 'job-not-found')

    const cancelled = await harness.request(
      '/api/studio/render-jobs/rj-does-not-exist/cancel',
      {
        method: 'POST',
        csrf: true,
      },
    )

    assert.equal(cancelled.status, 404)
    assert.equal(cancelled.body.code, 'job-not-found')

    const bodyCancelled = await harness.request(
      '/api/studio/render-jobs',
      {
        method: 'POST',
        csrf: true,
        body: {
          action: 'cancel',
          jobId: 'rj-does-not-exist',
        },
      },
    )

    assert.equal(bodyCancelled.status, 404)
    assert.equal(bodyCancelled.body.code, 'job-not-found')
  } finally {
    await harness.close()
  }
})

test('R197: CSRF is required for creation and cancellation', async () => {
  const harness = await createHarness({
    renderer: async () => 'ok',
  })

  try {
    const denied = await harness.request(
      '/api/studio/render-jobs',
      {
        method: 'POST',
        body: {},
      },
    )

    assert.equal(denied.status, 403)
    assert.equal(denied.body.error, 'csrf-invalid')

    const accepted = await createJob(harness)

    assert.equal(accepted.status, 202)

    const deniedCancel = await harness.request(
      `/api/studio/render-jobs/${accepted.body.jobId}/cancel`,
      {
        method: 'POST',
      },
    )

    assert.equal(deniedCancel.status, 403)
    assert.equal(deniedCancel.body.error, 'csrf-invalid')
  } finally {
    await harness.close()
  }
})

test('R197: verifyCsrf callback is supported', async () => {
  let verificationCalls = 0

  const harness = await createHarness({
    verifyCsrf: async req => {
      verificationCalls++
      return req.headers['x-dsh-csrf-token'] === 'custom-token'
    },
    renderer: async () => 'ok',
  })

  try {
    const accepted = await harness.request(
      '/api/studio/render-jobs',
      {
        method: 'POST',
        headers: {
          'x-dsh-csrf-token': 'custom-token',
        },
        body: {},
      },
    )

    assert.equal(accepted.status, 202)
    assert.equal(verificationCalls, 1)
  } finally {
    await harness.close()
  }
})

test('R197: non-object parameters and output return 400', async () => {
  const harness = await createHarness({
    renderer: async () => 'unused',
  })

  try {
    const badParameters = await createJob(harness, {
      parameters: [],
    })

    assert.equal(badParameters.status, 400)
    assert.equal(badParameters.body.code, 'invalid-parameters')

    const badOutput = await createJob(harness, {
      output: null,
    })

    assert.equal(badOutput.status, 400)
    assert.equal(badOutput.body.code, 'invalid-output')

    const list = await harness.request('/api/studio/render-jobs')
    assert.deepEqual(list.body.jobs, [])
  } finally {
    await harness.close()
  }
})

test('R197: unsupported operation returns 400', async () => {
  const harness = await createHarness({
    renderer: async () => 'unused',
  })

  try {
    const response = await createJob(harness, {
      operation: 'transcode-and-publish',
    })

    assert.equal(response.status, 400)
    assert.equal(response.body.code, 'unsupported-operation')

    const list = await harness.request('/api/studio/render-jobs')
    assert.deepEqual(list.body.jobs, [])
  } finally {
    await harness.close()
  }
})

test('R197: unsupported action returns honest 400', async () => {
  const harness = await createHarness({
    renderer: async () => 'unused',
  })

  try {
    const response = await createJob(harness, {
      action: 'history-delete',
      jobId: 'rj-example',
    })

    assert.equal(response.status, 400)
    assert.equal(response.body.ok, false)
    assert.equal(response.body.code, 'unsupported-action')
    assert.equal(response.body.action, 'history-delete')

    const list = await harness.request('/api/studio/render-jobs')
    assert.deepEqual(list.body.jobs, [])
  } finally {
    await harness.close()
  }
})

test('R197: full queue returns 429 without creating another job', async () => {
  const firstStarted = deferred()
  const releaseFirst = deferred()

  const calls = []

  const harness = await createHarness({
    maxConcurrent: 1,
    maxQueue: 1,

    renderer: async job => {
      calls.push(job.jobId)

      if (calls.length === 1) {
        firstStarted.resolve()
        await releaseFirst.promise
      }

      return 'ok'
    },
  })

  try {
    const first = await createJob(harness, {
      panelId: 'running',
    })

    await firstStarted.promise

    const second = await createJob(harness, {
      panelId: 'queued',
    })

    assert.equal(second.status, 202)
    assert.equal(second.body.state, 'QUEUED')

    const third = await createJob(harness, {
      panelId: 'rejected',
    })

    assert.equal(third.status, 429)
    assert.equal(third.body.code, 'render-queue-full')

    const list = await harness.request('/api/studio/render-jobs')

    assert.equal(list.body.jobs.length, 2)
    assert.equal(
      list.body.jobs.some(job => job.panelId === 'rejected'),
      false,
    )

    releaseFirst.resolve()

    await waitForState(harness, first.body.jobId, 'SUCCEEDED')
    await waitForState(harness, second.body.jobId, 'SUCCEEDED')

    assert.equal(calls.length, 2)
  } finally {
    releaseFirst.resolve()
    await harness.close()
  }
})

test('R197: FIFO queue starts jobs in creation order', async () => {
  const firstStarted = deferred()
  const releaseFirst = deferred()
  const secondStarted = deferred()
  const releaseSecond = deferred()

  const order = []

  const harness = await createHarness({
    maxConcurrent: 1,
    maxQueue: 3,

    renderer: async job => {
      order.push(job.panelId)

      if (job.panelId === 'first') {
        firstStarted.resolve()
        await releaseFirst.promise
      }

      if (job.panelId === 'second') {
        secondStarted.resolve()
        await releaseSecond.promise
      }

      return job.panelId
    },
  })

  try {
    const first = await createJob(harness, {
      panelId: 'first',
    })

    await firstStarted.promise

    const second = await createJob(harness, {
      panelId: 'second',
    })

    const third = await createJob(harness, {
      panelId: 'third',
    })

    releaseFirst.resolve()
    await secondStarted.promise

    assert.deepEqual(order, ['first', 'second'])

    releaseSecond.resolve()

    await waitForState(harness, first.body.jobId, 'SUCCEEDED')
    await waitForState(harness, second.body.jobId, 'SUCCEEDED')
    await waitForState(harness, third.body.jobId, 'SUCCEEDED')

    assert.deepEqual(order, ['first', 'second', 'third'])
  } finally {
    releaseFirst.resolve()
    releaseSecond.resolve()
    await harness.close()
  }
})

test('R197: retained finished jobs are evicted oldest first', async () => {
  const harness = await createHarness({
    maxJobsRetained: 2,
    renderer: async job => job.panelId,
  })

  try {
    const first = await createJob(harness, { panelId: 'first' })
    await waitForState(harness, first.body.jobId, 'SUCCEEDED')

    const second = await createJob(harness, { panelId: 'second' })
    await waitForState(harness, second.body.jobId, 'SUCCEEDED')

    const third = await createJob(harness, { panelId: 'third' })
    await waitForState(harness, third.body.jobId, 'SUCCEEDED')

    const firstStatus = await getJob(harness, first.body.jobId)
    const secondStatus = await getJob(harness, second.body.jobId)
    const thirdStatus = await getJob(harness, third.body.jobId)

    assert.equal(firstStatus.status, 404)
    assert.equal(secondStatus.status, 200)
    assert.equal(thirdStatus.status, 200)
  } finally {
    await harness.close()
  }
})

test('R197: other HTTP methods are not handled by this mount', async () => {
  const harness = await createHarness()

  try {
    const req = {
      method: 'DELETE',
      headers: {},
    }

    const res = {
      statusCode: 200,
      headers: {},
      ended: false,
      setHeader(name, value) {
        this.headers[name] = value
      },
      end() {
        this.ended = true
      },
    }

    const handled = await harness.routes.handleRequest(
      req,
      res,
      '/api/studio/render-jobs',
    )

    assert.equal(handled, false)
    assert.equal(res.ended, false)
  } finally {
    await harness.close()
  }
})

test('R197: standalone store exposes empty list without renderer', () => {
  const store = createRenderJobStore()

  assert.equal(store.rendererAvailable, false)
  assert.deepEqual(store.list(), [])
  assert.equal(store.runningCount, 0)
  assert.equal(store.getQueuedCount(), 0)

  const created = store.create({
    operation: 'render',
  })

  assert.equal(created.ok, false)
  assert.equal(created.status, 503)
  assert.equal(created.body.code, 'renderer-unavailable')
  assert.deepEqual(store.list(), [])
})
