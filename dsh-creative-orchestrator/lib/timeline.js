export function validateTimeline(input = {}) {
  const tracks = Array.isArray(input.tracks) ? input.tracks : []
  const durationSecRaw = input.durationSec
  const hasDuration = durationSecRaw !== undefined && durationSecRaw !== null && Number.isFinite(Number(durationSecRaw)) && Number(durationSecRaw) > 0
  const durationSec = hasDuration ? Number(durationSecRaw) : null
  const errors = []
  const warnings = []
  const issues = []
  const ids = new Set()

  for (let ti = 0; ti < tracks.length; ti++) {
    const tr = tracks[ti] || {}
    const trackId = String(tr.id || ti)
    const rawClips = Array.isArray(tr.clips) ? tr.clips : []
    const normalized = []

    for (let ci = 0; ci < rawClips.length; ci++) {
      const c = rawClips[ci] || {}
      const id = String(c.id || `${ti}:${ci}`)
      if (ids.has(id)) errors.push(`duplicate clip id: ${id}`)
      ids.add(id)
      const start = Number(c.startSec)
      const end = Number(c.endSec)
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || end <= start) {
        errors.push(`invalid range: ${id}`)
        issues.push({ code: 'OUT_OF_RANGE', trackId, clipIds: [id], startSec: Number.isFinite(start) ? start : null, endSec: Number.isFinite(end) ? end : null })
      } else if (durationSec !== null && (start < 0 || end > durationSec + 1e-6)) {
        errors.push(`out of durationSec range in track ${trackId}: ${id} (${start}-${end} > ${durationSec})`)
        issues.push({ code: 'OUT_OF_RANGE', trackId, clipIds: [id], startSec: start, endSec: end })
      }
      if (c.assetId && !String(c.assetId).match(/^[\w.-]{1,100}$/)) errors.push(`invalid asset id: ${id}`)
      if (!c.purpose) warnings.push(`missing purpose: ${id}`)
      if (Number.isFinite(start) && Number.isFinite(end) && end > start) {
        normalized.push({ id, startSec: start, endSec: end, origIndex: ci })
      }
    }

    // Sort by startSec ascending before overlap & gap checks
    normalized.sort((a, b) => a.startSec - b.startSec || a.endSec - b.endSec || a.origIndex - b.origIndex)

    let prev = null
    for (const cur of normalized) {
      if (prev) {
        if (cur.startSec < prev.endSec - 1e-6 && !tr.allowOverlap) {
          errors.push(`overlap in track ${trackId}: ${prev.id} & ${cur.id}`)
          issues.push({ code: 'OVERLAP', trackId, clipIds: [prev.id, cur.id], startSec: cur.startSec, endSec: prev.endSec })
        } else if (cur.startSec > prev.endSec + 1e-6) {
          warnings.push(`gap in track ${trackId}: ${prev.endSec}-${cur.startSec}`)
          issues.push({ code: 'GAP', trackId, clipIds: [prev.id, cur.id], startSec: prev.endSec, endSec: cur.startSec })
        }
      }
      if (!prev || cur.endSec > prev.endSec) prev = cur
    }
  }

  return {
    ok: errors.length === 0,
    durationSec,
    errors,
    warnings,
    issues,
    trackCount: tracks.length,
    clipCount: tracks.reduce((n, t) => n + (t.clips || []).length, 0),
  }
}
