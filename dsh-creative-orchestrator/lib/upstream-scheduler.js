import { DEFAULT_CHECK_INTERVAL_HOURS } from './upstream-registry.js'

const HOUR_MS = 60 * 60 * 1000
const MAX_TIMEOUT_MS = 0x7fffffff

const toIso = value => {
  if (value === null || value === undefined) return null
  const number = Number(value)
  return Number.isFinite(number) ? new Date(number).toISOString() : null
}

const parseTimestamp = value => {
  if (typeof value !== 'string' || !value) return null
  const timestamp = Date.parse(value)
  return Number.isFinite(timestamp) ? timestamp : null
}

const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

export function createUpstreamScheduler({
  registry,
  now = () => Date.now(),
  random = Math.random,
  setTimeoutImpl = setTimeout,
  clearTimeoutImpl = clearTimeout,
  jitterRatio = 0.1,
  defaultIntervalHours = DEFAULT_CHECK_INTERVAL_HOURS,
  failureRetryMs = 60 * 1000,
  minDelayMs = 1000,
  onError = () => {},
} = {}) {
  if (!registry || typeof registry.load !== 'function') {
    throw new TypeError('registry.load must be a function')
  }
  if (typeof registry.check !== 'function') {
    throw new TypeError('registry.check must be a function')
  }
  if (typeof now !== 'function') throw new TypeError('now must be a function')
  if (typeof random !== 'function') throw new TypeError('random must be a function')
  if (typeof setTimeoutImpl !== 'function') {
    throw new TypeError('setTimeoutImpl must be a function')
  }
  if (typeof clearTimeoutImpl !== 'function') {
    throw new TypeError('clearTimeoutImpl must be a function')
  }

  const safeJitterRatio = clamp(
    Number.isFinite(Number(jitterRatio)) ? Number(jitterRatio) : 0.1,
    0,
    0.5,
  )

  const safeDefaultIntervalHours = Number.isFinite(Number(defaultIntervalHours))
    ? clamp(Number(defaultIntervalHours), 1, 24 * 30)
    : DEFAULT_CHECK_INTERVAL_HOURS

  const safeFailureRetryMs = Math.max(
    1000,
    Number(failureRetryMs) || 60 * 1000,
  )

  const safeMinDelayMs = Math.max(1, Number(minDelayMs) || 1000)

  let running = false
  let inFlight = false
  let timer = null
  let startedAt = null
  let lastRunAt = null
  let nextRunAt = null
  let entryCount = 0
  let lastRun = null

  // Per-entry scheduling state. The registry remains the source of truth
  // for persisted lastCheck values and for request backoff.
  const nextAtById = new Map()

  const reportError = error => {
    try {
      onError(error)
    } catch {
      // An observer must not break scheduler lifecycle.
    }
  }

  const intervalFor = entry => {
    const configured = Number(entry?.checkIntervalHours)
    const hours = Number.isFinite(configured) && configured > 0
      ? configured
      : safeDefaultIntervalHours

    return clamp(hours, 1, 24 * 30) * HOUR_MS
  }

  const jitteredInterval = entry => {
    const interval = intervalFor(entry)
    let sample = Number(random())

    if (!Number.isFinite(sample)) sample = 0.5
    sample = clamp(sample, 0, 1)

    const factor = 1 + ((sample * 2 - 1) * safeJitterRatio)
    return Math.max(HOUR_MS, Math.round(interval * factor))
  }

  const scheduleEntryFromLastCheck = entry => {
    const lastCheck = parseTimestamp(entry.lastCheck)

    if (lastCheck === null) {
      nextAtById.set(entry.id, now())
      return
    }

    const currentTime = now()
    const interval = intervalFor(entry)
    const earliestEligibleAt = lastCheck + interval * (1 - safeJitterRatio)

    // Permit a check during the early portion of the jitter window.
    // This avoids synchronizing every repository to the exact full interval.
    if (currentTime >= earliestEligibleAt) {
      nextAtById.set(entry.id, currentTime)
      return
    }

    nextAtById.set(entry.id, lastCheck + jitteredInterval(entry))
  }

  const updateEntrySchedule = (entry, result, fallbackNow) => {
    if (result?.ok === true) {
      const checkedAt = parseTimestamp(result.checkedAt) ?? fallbackNow
      nextAtById.set(entry.id, checkedAt + jitteredInterval(entry))
      return
    }

    const retryAt = parseTimestamp(result?.retryAt)

    if (retryAt !== null) {
      nextAtById.set(
        entry.id,
        Math.max(fallbackNow + safeMinDelayMs, retryAt),
      )
      return
    }

    // Registry-level backoff normally supplies retryAt. This fallback covers
    // unexpected adapter or result-shape failures without creating a hot loop.
    nextAtById.set(entry.id, fallbackNow + safeFailureRetryMs)
  }

  const scheduleNext = () => {
    if (!running || inFlight) return

    if (timer !== null) {
      clearTimeoutImpl(timer)
      timer = null
    }

    const dueAt = nextAtById.size
      ? Math.min(...nextAtById.values())
      : now() + safeDefaultIntervalHours * HOUR_MS

    const delay = clamp(dueAt - now(), 0, MAX_TIMEOUT_MS)
    nextRunAt = now() + delay

    timer = setTimeoutImpl(() => {
      timer = null
      void execute({ all: false })
    }, delay)
  }

  const execute = async ({ all = false } = {}) => {
    if (inFlight) return status()

    inFlight = true
    const started = now()
    let attempted = 0
    let succeeded = 0
    let failed = 0
    let skipped = 0

    try {
      const document = await registry.load()
      const entries = Array.isArray(document?.entries) ? document.entries : []
      entryCount = entries.length

      const currentIds = new Set(entries.map(entry => entry?.id))
      for (const id of nextAtById.keys()) {
        if (!currentIds.has(id)) nextAtById.delete(id)
      }

      for (const entry of entries) {
        if (!entry || typeof entry.id !== 'string') {
          skipped += 1
          continue
        }

        if (!nextAtById.has(entry.id)) {
          scheduleEntryFromLastCheck(entry)
        }

        if (!all && (nextAtById.get(entry.id) ?? 0) > now()) {
          skipped += 1
          continue
        }

        // stop() during a check allows that check to finish but prevents
        // the scheduler from starting additional entries.
        if (!running && !all) {
          skipped += 1
          continue
        }

        attempted += 1
        let result = null

        try {
          const response = await registry.check({ id: entry.id })

          result = Array.isArray(response?.results)
            ? response.results.find(item => item?.id === entry.id) ?? null
            : null

          if (result?.ok === true) {
            succeeded += 1
          } else {
            failed += 1
          }
        } catch (error) {
          failed += 1
          reportError(error)
        }

        updateEntrySchedule(entry, result, now())
      }
    } catch (error) {
      failed += 1
      reportError(error)
    } finally {
      inFlight = false
      lastRunAt = now()

      lastRun = {
        startedAt: toIso(started),
        completedAt: toIso(lastRunAt),
        durationMs: Math.max(0, lastRunAt - started),
        attempted,
        succeeded,
        failed,
        skipped,
      }

      if (running) {
        scheduleNext()
      } else {
        nextRunAt = null
      }
    }

    return status()
  }

  const start = () => {
    if (running) return status()

    running = true
    startedAt = toIso(now())

    if (!inFlight) {
      if (timer !== null) {
        clearTimeoutImpl(timer)
        timer = null
      }

      if (nextAtById.size > 0) {
        // Preserve retryAt / failureRetryMs schedules established by checkNow()
        // or a previous run. Do not replace them with an immediate cycle.
        scheduleNext()
      } else {
        // With no known per-entry schedule, load the registry immediately.
        // Entries with no lastCheck are eligible in that initial cycle.
        nextRunAt = now()
        timer = setTimeoutImpl(() => {
          timer = null
          void execute({ all: false })
        }, 0)
      }
    }

    return status()
  }

  const stop = () => {
    running = false

    if (timer !== null) {
      clearTimeoutImpl(timer)
      timer = null
    }

    nextRunAt = null
    return status()
  }

  const checkNow = () => execute({ all: true })

  const status = () => ({
    ok: true,
    running,
    inFlight,
    startedAt,
    lastRunAt: toIso(lastRunAt),
    nextRunAt: toIso(nextRunAt),
    entryCount,
    lastRun: lastRun ? { ...lastRun } : null,
  })

  return Object.freeze({
    start,
    stop,
    checkNow,
    status,
  })
}
