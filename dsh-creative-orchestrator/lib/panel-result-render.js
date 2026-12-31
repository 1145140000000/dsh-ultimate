/**
 * Panel result render model + parameter schema + A-class thumbnail
 * (Round 78, capability direction).
 *
 * - buildPanelResultRenderModel(result): normalizes any compute result into
 *   { status, cards, warnings, exemptions } so the dashboard can backfill
 *   result cards into the panel (and call the panel's own render<Name>Panel
 *   when one exists) instead of only showing a text preview.
 * - extractPanelParameterSchema(html, panelId): reads the panel's own
 *   input/select/textarea fields from dashboard HTML into a typed schema
 *   (name/type/default/min/max/step/options), so parameters are discoverable
 *   before submit instead of guessed from DOM at click time.
 * - buildPanelThumbnailPreview({panelId, category, parameters}): a small
 *   deterministic SVG thumbnail for class-A (EffectCraft render) panels,
 *   category-colored, no gradient, text escaped. It is a preview of the
 *   recipe identity, not a rendered frame; real frames come from render jobs.
 */

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function scalarText(value) {
  if (value === null || value === undefined) return '—'
  if (typeof value === 'number') return Number.isInteger(value) ? String(value) : String(Math.round(value * 10000) / 10000)
  if (typeof value === 'boolean') return value ? 'true' : 'false'
  const s = String(value)
  return s.length > 80 ? s.slice(0, 80) + '…' : s
}

export function buildPanelResultRenderModel(result) {
  if (!result || typeof result !== 'object') return { status: null, cards: [], warnings: [], exemptions: [] }
  const cards = []
  if (Array.isArray(result.cards)) {
    for (const c of result.cards.slice(0, 12)) {
      if (c && typeof c === 'object' && ('label' in c || 'value' in c)) {
        cards.push({ label: scalarText(c.label ?? c.key ?? ''), value: scalarText(c.value), kind: 'card' })
      }
    }
  }
  if (!cards.length) {
    for (const [key, value] of Object.entries(result)) {
      if (cards.length >= 12) break
      if (['status', 'cards', 'warnings', 'exemptions'].includes(key)) continue
      if (value === null || ['string', 'number', 'boolean'].includes(typeof value)) {
        cards.push({ label: key, value: scalarText(value), kind: typeof value })
      } else if (Array.isArray(value)) cards.push({ label: key, value: `[${value.length} items]`, kind: 'array' })
      else if (typeof value === 'object') cards.push({ label: key, value: `{${Object.keys(value).length} fields}`, kind: 'object' })
    }
  }
  const list = (v) => (Array.isArray(v) ? v.slice(0, 8).map((w) => (w && typeof w === 'object'
    ? { code: scalarText(w.code ?? ''), message: scalarText(w.message ?? w.label ?? '') }
    : { code: '', message: scalarText(w) })) : [])
  return {
    status: typeof result.status === 'string' ? result.status : null,
    cards,
    warnings: list(result.warnings),
    exemptions: list(result.exemptions),
  }
}

const attr = (tag, name) => {
  const m = tag.match(new RegExp(`${name}\\s*=\\s*"([^"]*)"`, 'i')) || tag.match(new RegExp(`${name}\\s*=\\s*'([^']*)'`, 'i'))
  return m ? m[1] : null
}
const numOrNull = (v) => (v === null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v))

export function extractPanelParameterSchema(html = '', panelId = '') {
  const text = String(html)
  const start = text.indexOf(`id="${panelId}"`)
  if (start < 0) return []
  const rest = text.slice(start + panelId.length + 5)
  const next = rest.search(/id="[A-Za-z0-9]+Panel"/)
  const section = next >= 0 ? rest.slice(0, next) : rest.slice(0, 20000)
  const schema = []
  for (const m of section.matchAll(/<(input|select|textarea)\b[^>]*>/gi)) {
    const tag = m[0]
    const kind = m[1].toLowerCase()
    const type = kind === 'input' ? (attr(tag, 'type') || 'text').toLowerCase() : kind
    if (['button', 'submit', 'file', 'hidden'].includes(type)) continue
    const name = attr(tag, 'data-param') || attr(tag, 'name') || attr(tag, 'id')
    if (!name) continue
    const entry = { name, type, default: attr(tag, 'value') }
    if (type === 'number' || type === 'range') {
      entry.min = numOrNull(attr(tag, 'min'))
      entry.max = numOrNull(attr(tag, 'max'))
      entry.step = numOrNull(attr(tag, 'step'))
      entry.default = numOrNull(entry.default)
    }
    if (type === 'checkbox') entry.default = /\bchecked\b/i.test(tag)
    if (kind === 'select') {
      const tail = section.slice(m.index, m.index + 4000)
      const end = tail.search(/<\/select>/i)
      const body = end >= 0 ? tail.slice(0, end) : tail
      entry.options = [...body.matchAll(/<option\b[^>]*value="([^"]*)"/gi)].map((o) => o[1]).slice(0, 32)
      if (!entry.options.length) entry.options = [...body.matchAll(/<option\b[^>]*>([^<]*)</gi)].map((o) => o[1].trim()).slice(0, 32)
      entry.default = entry.options[0] ?? null
    }
    schema.push(entry)
    if (schema.length >= 32) break
  }
  return schema
}

const CATEGORY_COLORS = Object.freeze({
  glow: '#f5b942', particles: '#7dd3fc', 'text-animation': '#f472b6', 'transition-mask': '#a3e635',
})

export function buildPanelThumbnailPreview({ panelId = '', category = '', parameters = {} } = {}) {
  const width = 320
  const height = 180
  const color = CATEGORY_COLORS[category] || '#94a3b8'
  const title = esc(parameters.text || parameters.title || panelId || category || 'preview')
  const sub = esc(category || 'effectcraft')
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">`
    + `<rect width="${width}" height="${height}" fill="#181818"/>`
    + `<circle cx="160" cy="78" r="34" fill="${color}" opacity="0.9"/>`
    + `<circle cx="160" cy="78" r="52" fill="none" stroke="${color}" stroke-width="2" opacity="0.45"/>`
    + `<text x="160" y="146" fill="#f5f5f5" font-family="sans-serif" font-size="17" text-anchor="middle">${title}</text>`
    + `<text x="160" y="166" fill="#a3a3a3" font-family="sans-serif" font-size="12" text-anchor="middle">${sub}</text></svg>`
  return { kind: 'svg-thumbnail', width, height, category: category || null, panelId: panelId || null, svg }
}
