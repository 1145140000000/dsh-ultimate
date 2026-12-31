/**
 * Job health snapshot (Round 77, capability direction).
 * Pure computation behind dashboard jobHealthPanel: summarizes render/compute
 * job history entries into counts, success rate, recent failures and a
 * health verdict the panel can render directly. No I/O: callers pass the
 * entries they already have (render-job history / adapter list).
 */
const TERMINAL = new Set(['SUCCEEDED', 'FAILED', 'CANCELLED', 'INTERRUPTED'])

export function buildJobHealthSnapshot(input = {}) {
  const entries = Array.isArray(input.entries) ? input.entries : []
  const counts = {}
  let durationTotal = 0
  let durationCount = 0
  for (const e of entries) {
    const state = String(e?.state || 'UNKNOWN').toUpperCase()
    counts[state] = (counts[state] || 0) + 1
    if (Number.isFinite(e?.durationMs)) { durationTotal += e.durationMs; durationCount += 1 }
  }
  const terminal = entries.filter((e) => TERMINAL.has(String(e?.state || '').toUpperCase()))
  const succeeded = counts.SUCCEEDED || 0
  const failed = (counts.FAILED || 0) + (counts.INTERRUPTED || 0)
  const successRate = terminal.length ? succeeded / terminal.length : null
  const recentFailures = entries
    .filter((e) => ['FAILED', 'INTERRUPTED'].includes(String(e?.state || '').toUpperCase()))
    .slice(-5)
    .map((e) => ({ jobId: e.jobId || null, panelId: e.panelId || null, state: e.state, error: e.error || null }))
  const verdict = !entries.length ? 'no-data'
    : successRate !== null && successRate < 0.5 ? 'unhealthy'
    : failed > 0 ? 'degraded'
    : 'healthy'
  return {
    ok: true,
    status: verdict,
    advisoryOnly: true,
    total: entries.length,
    counts,
    terminalCount: terminal.length,
    activeCount: entries.length - terminal.length,
    successRate,
    avgDurationMs: durationCount ? Math.round(durationTotal / durationCount) : null,
    recentFailures,
  }
}
