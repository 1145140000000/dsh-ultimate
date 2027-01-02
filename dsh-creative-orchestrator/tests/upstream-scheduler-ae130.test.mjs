import test from 'node:test'
import assert from 'node:assert/strict'

import { createUpstreamScheduler } from '../lib/upstream-scheduler.js'

const HOUR = 60 * 60 * 1000

function makeClock(initial = Date.parse('2027-01-01T00:00:00.000Z')) {
  let time = initial
  let nextId = 1
  const timers = new Map()

  return {
    now: () => time,

    setTimeout(callback, delay) {
      const id = nextId++
      timers.set(id, {
        callback,
        at: time + Math.max(0, Number(delay) || 0),
      })
      return id
    },

    clearTimeout(id) {
      timers.delete(id)
    },

    async fireNext() {
      const item = [...timers.entries()]
        .sort((a, b) => a[1].at - b[1].at)[0]

      if (!item) return false

      const [id, timer] = item
      timers.delete(id)
      time = Math.max(time, timer.at)
      timer.callback()

      // Let the async scheduler cycle progress through its awaited work.
      for (let i = 0; i < 12; i += 1) await Promise.resolve()
      await new Promise(resolve => setImmediate(resolve))
      return true
    },

    pending() {
      return [...timers.values()].map(timer => timer.at)
    },

    advance(ms) {
      time += ms
    },
  }
}

function makeEntry(id, {
  checkIntervalHours = 24,
  lastCheck = null,
} = {}) {
  return {
    id,
    repo: `owner/${id}`,
    checkIntervalHours,
    lastCheck,
  }
}

function makeRegistry(entries, checkImpl = async ({ id }) => ({
  ok: true,
  checkedAt: new Date().toISOString(),
  results: [{ ok: true, id, checkedAt: new Date().toISOString() }],
})) {
  return {
    load: async () => ({ entries }),
    check: checkImpl,
  }
}

function makeScheduler(registry, clock, options = {}) {
  return createUpstreamScheduler({
    registry,
    now: clock.now,
    random: () => 0.5,
    setTimeoutImpl: clock.setTimeout,
    clearTimeoutImpl: clock.clearTimeout,
    ...options,
  })
}

test('requires registry load and check methods', () => {
  assert.throws(
    () => createUpstreamScheduler(),
    /registry\.load/,
  )

  assert.throws(
    () => createUpstreamScheduler({ registry: { load() {} } }),
    /registry\.check/,
  )
})

test('checkNow checks each registry entry by id', async () => {
  const clock = makeClock()
  const calls = []
  const entries = [makeEntry('alpha'), makeEntry('beta')]

  const registry = makeRegistry(entries, async ({ id }) => {
    calls.push(id)
    return {
      ok: true,
      results: [{
        ok: true,
        id,
        checkedAt: new Date(clock.now()).toISOString(),
      }],
    }
  })

  const scheduler = makeScheduler(registry, clock)
  const result = await scheduler.checkNow()

  assert.deepEqual(calls, ['alpha', 'beta'])
  assert.equal(result.lastRun.attempted, 2)
  assert.equal(result.lastRun.succeeded, 2)
  assert.equal(result.lastRun.failed, 0)
  assert.equal(result.inFlight, false)
})

test('automatic cycle checks only entries whose configured interval is due', async () => {
  const clock = makeClock()
  const calls = []

  const entries = [
    makeEntry('due', {
      checkIntervalHours: 24,
      lastCheck: new Date(clock.now() - 23.5 * HOUR).toISOString(),
    }),
    makeEntry('not-due', {
      checkIntervalHours: 2,
      lastCheck: new Date(clock.now() - 1 * HOUR).toISOString(),
    }),
  ]

  const registry = makeRegistry(entries, async ({ id }) => {
    calls.push(id)
    return {
      ok: true,
      results: [{
        ok: true,
        id,
        checkedAt: new Date(clock.now()).toISOString(),
      }],
    }
  })

  const scheduler = makeScheduler(registry, clock)
  scheduler.start()

  assert.equal(await clock.fireNext(), true)

  assert.deepEqual(calls, ['due'])
  assert.equal(scheduler.status().lastRun.attempted, 1)

  scheduler.stop()
})

test('uses registry retryAt instead of immediately retrying a failed entry', async () => {
  const clock = makeClock()
  const retryAt = clock.now() + 5 * 60 * 1000
  const entry = makeEntry('alpha')

  const registry = makeRegistry([entry], async () => ({
    ok: false,
    results: [{
      ok: false,
      id: 'alpha',
      error: 'backoff',
      retryAt: new Date(retryAt).toISOString(),
    }],
  }))

  const scheduler = makeScheduler(registry, clock)
  const result = await scheduler.checkNow()

  assert.equal(result.lastRun.failed, 1)

  scheduler.start()

  assert.equal(
    scheduler.status().nextRunAt,
    new Date(retryAt).toISOString(),
  )

  scheduler.stop()
})

test('does not overlap concurrent scheduler cycles', async () => {
  const clock = makeClock()
  let calls = 0
  let resolveCheck

  const registry = makeRegistry(
    [makeEntry('alpha')],
    () => {
      calls += 1
      return new Promise(resolve => {
        resolveCheck = resolve
      })
    },
  )

  const scheduler = makeScheduler(registry, clock)
  const first = scheduler.checkNow()

  // Allow the first cycle to enter registry.check().
  await Promise.resolve()
  await Promise.resolve()

  const second = await scheduler.checkNow()

  assert.equal(calls, 1)
  assert.equal(second.inFlight, true)

  resolveCheck({
    ok: true,
    results: [{
      ok: true,
      id: 'alpha',
      checkedAt: new Date(clock.now()).toISOString(),
    }],
  })

  await first
  assert.equal(scheduler.status().inFlight, false)
})

test('stop clears the timer and prevents another scheduled cycle', async () => {
  const clock = makeClock()
  let calls = 0

  const registry = makeRegistry([makeEntry('alpha')], async ({ id }) => {
    calls += 1
    return {
      ok: true,
      results: [{
        ok: true,
        id,
        checkedAt: new Date(clock.now()).toISOString(),
      }],
    }
  })

  const scheduler = makeScheduler(registry, clock)

  scheduler.start()
  assert.equal(scheduler.status().running, true)
  assert.equal(clock.pending().length, 1)

  scheduler.stop()

  assert.equal(scheduler.status().running, false)
  assert.equal(scheduler.status().nextRunAt, null)
  assert.equal(clock.pending().length, 0)
  assert.equal(calls, 0)
})

test('stop during an in-flight cycle prevents later entries from starting', async () => {
  const clock = makeClock()
  const calls = []
  let resolveFirst

  const registry = makeRegistry(
    [makeEntry('first'), makeEntry('second')],
    ({ id }) => {
      calls.push(id)

      if (id === 'first') {
        return new Promise(resolve => {
          resolveFirst = resolve
        })
      }

      return Promise.resolve({
        ok: true,
        results: [{ ok: true, id }],
      })
    },
  )

  const scheduler = makeScheduler(registry, clock)
  scheduler.start()

  await clock.fireNext()
  assert.deepEqual(calls, ['first'])

  scheduler.stop()

  resolveFirst({
    ok: true,
    results: [{
      ok: true,
      id: 'first',
      checkedAt: new Date(clock.now()).toISOString(),
    }],
  })

  for (let i = 0; i < 12; i += 1) await Promise.resolve()

  assert.deepEqual(calls, ['first'])
  assert.equal(scheduler.status().running, false)
  assert.equal(scheduler.status().inFlight, false)
})

test('jitter is bounded by the configured ratio', async () => {
  const clock = makeClock()
  const entry = makeEntry('alpha', {
    checkIntervalHours: 24,
    lastCheck: new Date(clock.now()).toISOString(),
  })

  const scheduler = createUpstreamScheduler({
    registry: makeRegistry([entry]),
    now: clock.now,
    random: () => 1,
    setTimeoutImpl: clock.setTimeout,
    clearTimeoutImpl: clock.clearTimeout,
    jitterRatio: 0.2,
  })

  scheduler.start()
  await clock.fireNext()

  // random=1 and jitterRatio=0.2 means a 24h interval becomes 28.8h.
  assert.equal(
    scheduler.status().nextRunAt,
    new Date(clock.now() + 28.8 * HOUR).toISOString(),
  )

  scheduler.stop()
})

test('unexpected registry errors are reported and receive a retry delay', async () => {
  const clock = makeClock()
  const errors = []

  const registry = makeRegistry([makeEntry('alpha')], async () => {
    throw new Error('adapter unavailable')
  })

  const scheduler = makeScheduler(registry, clock, {
    failureRetryMs: 30 * 1000,
    onError: error => errors.push(error.message),
  })

  const result = await scheduler.checkNow()

  assert.deepEqual(errors, ['adapter unavailable'])
  assert.equal(result.lastRun.failed, 1)
  assert.equal(result.inFlight, false)

  scheduler.start()

  assert.equal(
    scheduler.status().nextRunAt,
    new Date(clock.now() + 30 * 1000).toISOString(),
  )

  scheduler.stop()
})
