/**
 * Schema-driven panel forms (Round 79, capability direction).
 * 415/456 dashboard panels have no input fields, so their compute submit
 * always ran with {} (status not_evaluated). Most compute modules declare
 * FIELD_BANDS = [[name, lo, hi, warnLo, warnHi, label, unit], ...] — that
 * is a ready-made parameter schema. This module parses it (read-only over
 * module source, never eval) and builds a form model the dashboard renders
 * for no-input panels; panels WITH inputs keep their HTML schema (R78).
 * coercePanelFormValues types/clamps submitted values against the fields
 * so a form submit reaches the module as numbers, not strings.
 */

const BAND_RE = /\[\s*"([A-Za-z0-9_]+)"\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*(-?[\d.]+)\s*,\s*"([^"]*)"\s*,\s*"([^"]*)"\s*\]/g

export function parseFieldBands(source = '') {
  const text = String(source)
  const at = text.indexOf('FIELD_BANDS')
  if (at < 0) return []
  const slice = text.slice(at, at + 4000)
  const end = slice.indexOf(']]')
  const body = end >= 0 ? slice.slice(0, end + 2) : slice
  const bands = []
  for (const m of body.matchAll(BAND_RE)) {
    const [, name, lo, hi, warnLo, warnHi, label, unit] = m
    bands.push({
      name, min: Number(lo), max: Number(hi),
      warnMin: Number(warnLo), warnMax: Number(warnHi),
      label: label || name, unit: unit || '',
    })
    if (bands.length >= 16) break
  }
  return bands
}

function stepFor(min, max) {
  const span = Math.abs(max - min)
  if (!span) return 1
  if (span <= 1) return 0.01
  if (span <= 10) return 0.1
  if (span <= 100) return 1
  return Math.max(1, Math.round(span / 100))
}

const round4 = (v) => Math.round(v * 10000) / 10000

/** Form model: html schema wins; FIELD_BANDS fills no-input panels. */
export function buildPanelFormModel({ panelId = '', parameters = [], fieldBands = [] } = {}) {
  if (Array.isArray(parameters) && parameters.length) {
    return {
      panelId, source: 'html',
      fields: parameters.map((p) => ({
        name: p.name, label: p.name, type: p.type || 'text',
        default: p.default ?? null, min: p.min ?? null, max: p.max ?? null,
        step: p.step ?? null, options: p.options || null, unit: '',
      })),
    }
  }
  if (Array.isArray(fieldBands) && fieldBands.length) {
    return {
      panelId, source: 'field-bands',
      fields: fieldBands.map((b) => ({
        name: b.name, label: b.label || b.name, type: 'number',
        // Default inside the advisory band so first submit evaluates.
        default: round4((b.warnMin + b.warnMax) / 2),
        min: b.min, max: b.max, step: stepFor(b.min, b.max),
        options: null, unit: b.unit || '',
      })),
    }
  }
  return { panelId, source: 'none', fields: [] }
}

/** Type/clamp raw form values against fields; unknown keys pass through. */
export function coercePanelFormValues(fields = [], raw = {}) {
  const values = { ...(raw && typeof raw === 'object' ? raw : {}) }
  const errors = []
  for (const f of fields) {
    if (!(f.name in values) || values[f.name] === '' || values[f.name] == null) {
      if (f.default != null) values[f.name] = f.default
      continue
    }
    const v = values[f.name]
    if (f.type === 'number' || f.type === 'range') {
      const n = Number(v)
      if (!Number.isFinite(n)) { errors.push(`${f.name}: not a number`); values[f.name] = f.default; continue }
      values[f.name] = round4(Math.min(f.max ?? n, Math.max(f.min ?? n, n)))
    } else if (f.type === 'checkbox') {
      values[f.name] = v === true || v === 'true' || v === 'on'
    } else if (f.options && f.options.length && !f.options.includes(String(v))) {
      errors.push(`${f.name}: not in options`); values[f.name] = f.default
    }
  }
  return { values, errors }
}
