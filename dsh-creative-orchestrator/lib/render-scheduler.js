import { randomUUID } from 'node:crypto'

const SAFE_ID = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,79}$/
const iso = value => new Date(value).toISOString()
const clone = value => JSON.parse(JSON.stringify(value))

export function createRenderScheduler({ store, staleLeaseMs = 90_000, clock = () => Date.now() } = {}) {
  if (!store) throw new TypeError('render scheduler requires a store')
  const resources = new Map()
  const staleMs = Math.max(5_000, Math.min(24 * 60 * 60 * 1000, Number(staleLeaseMs) || 90_000))

  async function registerResource({ rendererId, capabilities = [], maxConcurrency = 1, labels = [] } = {}) {
    if (typeof rendererId !== 'string' || !SAFE_ID.test(rendererId)) throw new TypeError('invalid rendererId')
    if (!Array.isArray(capabilities) || capabilities.length > 100 || capabilities.some(x => typeof x !== 'string' || x.length > 120)) throw new TypeError('invalid renderer capabilities')
    if (!Array.isArray(labels) || labels.length > 40 || labels.some(x => typeof x !== 'string' || x.length > 60)) throw new TypeError('invalid renderer labels')
    const capacity = Number(maxConcurrency)
    if (!Number.isSafeInteger(capacity) || capacity < 1 || capacity > 64) throw new TypeError('maxConcurrency must be an integer from 1 to 64')
    const resource = { rendererId, capabilities: [...new Set(capabilities)], maxConcurrency: capacity, labels: [...new Set(labels)], registeredAt: new Date(clock()).toISOString() }
    resources.set(rendererId, resource)
    const existing = await store.readRecord('render-leases', rendererId)
    if (!existing) {
      try { await store.createRecord('render-leases', rendererId, { rendererId, leases: [], updatedAt: new Date(clock()).toISOString() }) }
      catch (error) { if (!/already exists/.test(String(error?.message))) throw error }
    }
    return clone(resource)
  }

  async function releaseReservation(rendererId, leaseId) {
    await store.updateRecord('render-leases', rendererId, current => ({ ...current, leases: (current.leases || []).filter(item => item.leaseId !== leaseId), updatedAt: new Date(clock()).toISOString() }))
  }

  async function claimNext({ workerId, rendererId, capabilities = [], leaseMs = staleMs } = {}) {
    if (typeof workerId !== 'string' || !SAFE_ID.test(workerId)) throw new TypeError('invalid workerId')
    if (rendererId != null && (typeof rendererId !== 'string' || !SAFE_ID.test(rendererId))) throw new TypeError('invalid rendererId')
    if (!Array.isArray(capabilities) || capabilities.some(x => typeof x !== 'string')) throw new TypeError('invalid worker capabilities')
    const duration = Math.max(5_000, Math.min(60 * 60 * 1000, Number(leaseMs) || staleMs))
    const nowMs = clock()
    const jobs = (await store.listRecords('render-jobs')).filter(job => job.status === 'queued').sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)) || String(a.id).localeCompare(String(b.id)))
    for (const job of jobs) {
      if (rendererId && job.rendererId !== rendererId) continue
      const resource = resources.get(job.rendererId)
      if (!resource) continue
      const required = job.requiredCapabilities || []
      if (required.some(cap => !resource.capabilities.includes(cap) || !capabilities.includes(cap))) continue
      const leaseId = `lease-${randomUUID().slice(0, 16)}`
      const lease = { leaseId, jobId: job.id, workerId, rendererId: job.rendererId, acquiredAt: new Date(nowMs).toISOString(), expiresAt: new Date(nowMs + duration).toISOString() }
      let reserved = false
      await store.updateRecord('render-leases', job.rendererId, current => {
        const active = (current.leases || []).filter(item => Date.parse(item.expiresAt) > nowMs)
        if (active.length >= resource.maxConcurrency) return { ...current, leases: active, updatedAt: new Date(nowMs).toISOString() }
        reserved = true
        return { ...current, leases: [...active, lease], updatedAt: new Date(nowMs).toISOString() }
      })
      if (!reserved) continue
      try {
        const claimed = await store.updateRecord('render-jobs', job.id, current => {
          if (current.status !== 'queued') throw new Error('render job was claimed by another worker')
          const next = { ...current, status: 'running', attempt: (current.attempt || 0) + 1, lease: clone(lease), updatedAt: new Date(nowMs).toISOString(), revision: (current.revision || 0) + 1 }
          next.events = [...(current.events || []), { seq: (current.eventSeq || 0) + 1, at: next.updatedAt, type: 'render-claimed', workerId, leaseId }].slice(-300)
          next.eventSeq = (current.eventSeq || 0) + 1
          return next
        })
        return { ok: true, job: claimed, lease }
      } catch (error) {
        await releaseReservation(job.rendererId, leaseId).catch(() => {})
        if (/claimed by another worker/.test(String(error?.message))) continue
        throw error
      }
    }
    return { ok: false, reason: 'no-eligible-render-job', checked: jobs.length }
  }

  async function heartbeat({ jobId, leaseId, workerId, leaseMs = staleMs } = {}) {
    if (typeof jobId !== 'string' || !SAFE_ID.test(jobId) || typeof leaseId !== 'string' || typeof workerId !== 'string') throw new TypeError('jobId, leaseId and workerId are required')
    const nowMs = clock(), expiresAt = new Date(nowMs + Math.max(5_000, Math.min(60 * 60 * 1000, Number(leaseMs) || staleMs))).toISOString()
    const job = await store.updateRecord('render-jobs', jobId, current => {
      if (current.status !== 'running' || current.lease?.leaseId !== leaseId || current.lease?.workerId !== workerId) throw new Error('render lease ownership mismatch')
      return { ...current, lease: { ...current.lease, expiresAt, heartbeatAt: new Date(nowMs).toISOString() }, updatedAt: new Date(nowMs).toISOString(), revision: (current.revision || 0) + 1 }
    })
    await store.updateRecord('render-leases', job.lease.rendererId, current => ({ ...current, leases: (current.leases || []).map(item => item.leaseId === leaseId ? { ...item, expiresAt, heartbeatAt: new Date(nowMs).toISOString() } : item), updatedAt: new Date(nowMs).toISOString() }))
    return { ok: true, jobId, leaseId, expiresAt, revision: job.revision }
  }

  async function release({ jobId, leaseId, workerId } = {}) {
    let rendererId = null
    const job = await store.updateRecord('render-jobs', jobId, current => {
      if (current.lease?.leaseId !== leaseId || current.lease?.workerId !== workerId) throw new Error('render lease ownership mismatch')
      rendererId = current.lease.rendererId
      const next = { ...current, lease: null, updatedAt: new Date(clock()).toISOString(), revision: (current.revision || 0) + 1 }
      next.events = [...(current.events || []), { seq: (current.eventSeq || 0) + 1, at: next.updatedAt, type: 'render-lease-released', workerId, leaseId }].slice(-300)
      next.eventSeq = (current.eventSeq || 0) + 1
      return next
    })
    await releaseReservation(rendererId, leaseId)
    return { ok: true, jobId, status: job.status, revision: job.revision }
  }

  async function recoverStale({ now = clock() } = {}) {
    const leaseRows = await store.listRecords('render-leases')
    const recovered = []
    for (const row of leaseRows) {
      const stale = (row.leases || []).filter(item => Date.parse(item.expiresAt) <= now)
      if (!stale.length) continue
      for (const lease of stale) {
        try {
          const job = await store.updateRecord('render-jobs', lease.jobId, current => {
            if (current.status !== 'running' || current.lease?.leaseId !== lease.leaseId) return current
            const at = new Date(now).toISOString()
            const next = { ...current, status: 'failed', error: 'render lease expired; worker heartbeat was not received', lease: null, updatedAt: at, revision: (current.revision || 0) + 1 }
            next.events = [...(current.events || []), { seq: (current.eventSeq || 0) + 1, at, type: 'render-lease-expired', workerId: lease.workerId, leaseId: lease.leaseId }].slice(-300)
            next.eventSeq = (current.eventSeq || 0) + 1
            return next
          })
          recovered.push({ jobId: lease.jobId, leaseId: lease.leaseId, status: job.status })
        } catch { recovered.push({ jobId: lease.jobId, leaseId: lease.leaseId, status: 'job-missing' }) }
      }
      await store.updateRecord('render-leases', row.rendererId, current => ({ ...current, leases: (current.leases || []).filter(item => Date.parse(item.expiresAt) > now), updatedAt: new Date(now).toISOString() }))
    }
    return { recovered, count: recovered.length }
  }

  async function status() {
    const leases = await store.listRecords('render-leases')
    const jobs = await store.listRecords('render-jobs')
    return { resources: [...resources.values()].map(resource => ({ ...clone(resource), activeLeases: (leases.find(row => row.rendererId === resource.rendererId)?.leases || []).filter(item => Date.parse(item.expiresAt) > clock()).length })), queuedJobs: jobs.filter(job => job.status === 'queued').length, runningJobs: jobs.filter(job => job.status === 'running').length, failedJobs: jobs.filter(job => job.status === 'failed').length }
  }

  return { registerResource, claimNext, heartbeat, release, recoverStale, status, hasResource: rendererId => resources.has(rendererId) }
}
