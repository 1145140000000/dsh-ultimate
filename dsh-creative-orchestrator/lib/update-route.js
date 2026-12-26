/**
 * Host HTTP route for the GitHub hot-updater.
 * Kept in lib/ so index.js stays below its size budget.
 */
export function createUpdateRoute(updater) {
  const headers = { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  return {
    path: '/api/dsh-creative-orchestrator/update',
    methods: ['GET', 'POST'],
    requestBody: 'buffered',
    fetch: async (request) => {
      try {
        if ((request.method || 'GET').toUpperCase() === 'POST') {
          let parsed = {}
          try { const text = await request.text(); parsed = text ? JSON.parse(text) : {} } catch { parsed = {} }
          const action = String(parsed.action || 'status')
          let result
          if (action === 'check') result = await updater.check({ includeNotes: true, allowPrerelease: parsed.allowPrerelease === true, timeoutMs: parsed.timeoutMs })
          else if (action === 'apply') result = await updater.apply({ includeNotes: true, dryRun: parsed.dryRun === true, force: parsed.force === true, allowPrerelease: parsed.allowPrerelease === true, timeoutMs: parsed.timeoutMs })
          else if (action === 'rollback') result = await updater.rollback({ backupDir: parsed.backupDir || undefined })
          else result = await updater.status()
          return new Response(JSON.stringify(result), { status: 200, headers })
        }
        const status = await updater.status()
        return new Response(JSON.stringify(status), { status: 200, headers })
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: String(err?.message || err) }), { status: 500, headers })
      }
    },
  }
}
