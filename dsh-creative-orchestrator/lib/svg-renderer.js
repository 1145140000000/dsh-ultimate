import { writeFile } from 'node:fs/promises'

const escapeXml = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[ch])
const finite = (value, fallback = 0) => Number.isFinite(Number(value)) ? Number(value) : fallback
const clamp = (value, min, max) => Math.min(max, Math.max(min, value))
const SUPPORTED_TYPES = new Set([
  'rect', 'circle', 'text', 'line', 'path', 'polygon', 'polyline',
  'arcRing', 'bezierPath', 'floatingCard',
])

function validateProject(project = {}) {
  const errors = []
  const width = Number(project.width || 1920), height = Number(project.height || 1080)
  if (!Number.isInteger(width) || width < 16 || width > 16384) errors.push('width must be an integer in [16, 16384]')
  if (!Number.isInteger(height) || height < 16 || height > 16384) errors.push('height must be an integer in [16, 16384]')
  if (!Array.isArray(project.elements) || project.elements.length > 2000) errors.push('elements must be an array with at most 2000 items')
  for (const [index, item] of (project.elements || []).entries()) {
    if (!SUPPORTED_TYPES.has(item?.type)) errors.push(`elements[${index}].type is unsupported`)
    for (const key of ['fromFrame', 'toFrame']) if (item?.[key] !== undefined && (!Number.isSafeInteger(item[key]) || item[key] < 0)) errors.push(`elements[${index}].${key} must be a non-negative integer`)
    if (item?.fromFrame !== undefined && item?.toFrame !== undefined && item.toFrame <= item.fromFrame) errors.push(`elements[${index}] has an empty frame interval`)
  }
  return { ok: errors.length === 0, errors, capabilities: { formats: ['image/svg+xml'], deterministic: true, browserPreview: true, smilAnimation: true, vectorPrimitives: [...SUPPORTED_TYPES] } }
}

function elementMarkup(item, frame = null, fps = 30, segmentStart = 0, segmentEnd = Number.MAX_SAFE_INTEGER) {
  const from = Math.max(segmentStart, Number.isSafeInteger(item.fromFrame) ? item.fromFrame : 0)
  const to = Math.min(segmentEnd, Number.isSafeInteger(item.toFrame) ? item.toFrame : segmentEnd)
  if (frame !== null && !(frame >= from && frame < to)) return ''
  const opacity = clamp(finite(item.opacity, 1), 0, 1)
  const fill = escapeXml(item.fill ?? (['line', 'polyline', 'arcRing', 'bezierPath'].includes(item.type) ? 'none' : '#ffffff'))
  const strokeAttr = item.stroke ? ` stroke="${escapeXml(item.stroke)}" stroke-width="${Math.max(0, finite(item.strokeWidth, 2))}"` : ''
  const filterAttr = item.glow ? ' filter="url(#dsh-ae-glow)"' : (item.shadow ? ' filter="url(#dsh-ae-shadow)"' : '')
  const common = `fill="${fill}" opacity="${opacity}"${strokeAttr}${filterAttr}`
  let body = ''
  if (item.type === 'rect') body = `<rect x="${finite(item.x)}" y="${finite(item.y)}" width="${Math.max(0, finite(item.width))}" height="${Math.max(0, finite(item.height))}" rx="${Math.max(0, finite(item.rx))}" ${common}/>`
  if (item.type === 'circle') body = `<circle cx="${finite(item.cx)}" cy="${finite(item.cy)}" r="${Math.max(0, finite(item.r))}" ${common}/>`
  if (item.type === 'line') body = `<line x1="${finite(item.x1)}" y1="${finite(item.y1)}" x2="${finite(item.x2)}" y2="${finite(item.y2)}" ${common}/>`
  if (item.type === 'path') body = `<path d="${escapeXml(item.d || '')}" ${common}/>`
  if (item.type === 'polygon') body = `<polygon points="${escapeXml(item.points || '')}" ${common}/>`
  if (item.type === 'polyline') body = `<polyline points="${escapeXml(item.points || '')}" ${common}/>`
  if (item.type === 'text') body = `<text x="${finite(item.x)}" y="${finite(item.y)}" font-size="${clamp(finite(item.fontSize, 48), 1, 1024)}" font-family="${escapeXml(item.fontFamily || 'sans-serif')}" font-weight="${escapeXml(item.fontWeight || '400')}" ${common}>${escapeXml(item.text)}</text>`
  if (item.type === 'arcRing') {
    const cx = finite(item.cx), cy = finite(item.cy), r = Math.max(4, finite(item.r, 48))
    const sw = Math.max(1, finite(item.strokeWidth, 8))
    const circ = 2 * Math.PI * r
    const progress = clamp(finite(item.progress01, 0.75), 0, 1)
    const offset = circ * (1 - progress)
    const track = escapeXml(item.trackColor || 'rgba(255,255,255,0.14)')
    const ringColor = escapeXml(item.stroke || '#38bdf8')
    body = `<g opacity="${opacity}"${filterAttr}><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${track}" stroke-width="${sw}"/><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${ringColor}" stroke-width="${sw}" stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset.toFixed(2)}" transform="rotate(-90 ${cx} ${cy})"/></g>`
  }
  if (item.type === 'bezierPath') {
    const pathLen = Math.max(1, finite(item.pathLength, 400))
    const trim = clamp(finite(item.trim01, 1), 0, 1)
    const offset = pathLen * (1 - trim)
    body = `<path d="${escapeXml(item.d || '')}" fill="none" stroke="${escapeXml(item.stroke || '#38bdf8')}" stroke-width="${Math.max(1, finite(item.strokeWidth, 3))}" stroke-linecap="round" stroke-dasharray="${pathLen}" stroke-dashoffset="${offset.toFixed(2)}" opacity="${opacity}"${filterAttr}/>`
  }
  if (item.type === 'floatingCard') {
    const x = finite(item.x), y = finite(item.y), w = Math.max(40, finite(item.width, 320)), h = Math.max(40, finite(item.height, 180))
    const rx = Math.max(0, finite(item.rx, 18))
    const cardFill = escapeXml(item.fill || 'rgba(18,24,36,0.88)')
    const cardStroke = escapeXml(item.stroke || 'rgba(255,255,255,0.28)')
    const title = item.title ? `<text x="${x + 22}" y="${y + 42}" fill="#f8fafc" font-size="20" font-weight="600" font-family="sans-serif">${escapeXml(item.title)}</text>` : ''
    const subtitle = item.subtitle ? `<text x="${x + 22}" y="${y + 72}" fill="#94a3b8" font-size="14" font-family="sans-serif">${escapeXml(item.subtitle)}</text>` : ''
    body = `<g data-layer="floating-callout" opacity="${opacity}" filter="url(#dsh-ae-shadow)"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${cardFill}" stroke="${cardStroke}" stroke-width="1.5"/>${title}${subtitle}</g>`
  }
  if (frame !== null) return body
  const start = Math.max(0, from - segmentStart) / fps
  const end = Math.max(0, to - segmentStart) / fps
  const duration = Math.max(1 / fps, end - start)
  return `<g opacity="0"><set attributeName="opacity" to="${opacity}" begin="${start.toFixed(6)}s" dur="${duration.toFixed(6)}s"/>${body}</g>`
}

export const SVG_RENDERER_SEMANTICS = Object.freeze([
  'shot.transition', 'shot.visualGrammar.mode', 'shot.infoHierarchy.layoutZone',
  'shot.visualChangePlan', 'beat.ease', 'beat.morphScale',
])

const NAMED_EASES = {
  linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], 'ease-in': [0.42, 0, 1, 1],
  'ease-out': [0, 0, 0.58, 1], 'ease-in-out': [0.42, 0, 0.58, 1],
}
export function parseEase(value) {
  if (Array.isArray(value) && value.length === 4 && value.every(v => Number.isFinite(Number(v)))) return value.map(Number)
  const text = String(value || '').trim().toLowerCase()
  if (NAMED_EASES[text]) return [...NAMED_EASES[text]]
  const m = text.match(/cubic-bezier\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*\)/)
  if (m) return m.slice(1).map(Number)
  return null
}
export function easeAt(progress, ease) {
  const pts = parseEase(ease) || NAMED_EASES['ease-out']
  const x = clamp(progress, 0, 1)
  if (x === 0 || x === 1) return x
  const [x1, y1, x2, y2] = pts
  let lo = 0, hi = 1, t = x
  for (let i = 0; i < 24; i++) {
    const cx = 3 * (1 - t) ** 2 * t * x1 + 3 * (1 - t) * t ** 2 * x2 + t ** 3
    if (Math.abs(cx - x) < 1e-6) break
    if (cx < x) lo = t; else hi = t
    t = (lo + hi) / 2
  }
  return 3 * (1 - t) ** 2 * t * y1 + 3 * (1 - t) * t ** 2 * y2 + t ** 3
}

/**
 * Measured shot state at a progress point: the actual opacity/scale/offset
 * the renderer applies for the declared transition, ease and morphScale.
 * This is the deterministic visual behavior SRR samples, not a marker.
 */
export function shotStateAt(shot, progress) {
  const p = clamp(finite(progress), 0, 1)
  const ease = shot?.parameters?.ease
  const eased = easeAt(p, ease)
  const transP = easeAt(clamp(p / 0.25, 0, 1), ease)
  let opacity = 1, scale = 1, translateX = 0
  switch (shot?.transition) {
    case 'opacity-fade-in': case 'cross-dissolve-breath': opacity = transP; break
    case 'scale-match-push': scale = 0.92 + 0.08 * transP; break
    case 'polarity-cut': opacity = p > 0 ? 1 : 0; break
    case 'spatial-pan-bridge': translateX = (1 - transP) * 120; break
    case 'whip-pan-focus': translateX = (1 - transP) * 360; break
    case 'split-wipe-contrast': translateX = (1 - transP) * 60; opacity = 0.35 + 0.65 * transP; break
    default: break
  }
  const morph = Number(shot?.parameters?.morphScale)
  if (Number.isFinite(morph) && morph > 0) scale *= 1 + (morph - 1) * eased
  const changes = Array.isArray(shot?.visualChangePlan) ? shot.visualChangePlan.length : 0
  const changePhase = changes ? Number((Math.sin(p * Math.PI * changes) * 0.04).toFixed(6)) : 0
  return {
    shotId: String(shot?.id || ''), progress: Number(p.toFixed(6)),
    opacity: Number(opacity.toFixed(6)), scale: Number((scale + changePhase).toFixed(6)),
    translateX: Number(translateX.toFixed(3)), easedProgress: Number(eased.toFixed(6)),
  }
}

function shotAnimations(shot, beginSec, durSec) {
  const ease = parseEase(shot?.parameters?.ease)
  const spline = ease ? ` calcMode="spline" keyTimes="0;1" keySplines="${ease.join(' ')}"` : ''
  const begin = `begin="${beginSec.toFixed(6)}s" dur="${Math.max(0.001, durSec).toFixed(6)}s" fill="freeze"`
  const transDur = Math.max(0.001, durSec * 0.25)
  const transBegin = `begin="${beginSec.toFixed(6)}s" dur="${transDur.toFixed(6)}s" fill="freeze"`
  let out = ''
  switch (shot?.transition) {
    case 'opacity-fade-in': case 'cross-dissolve-breath':
      out += `<animate attributeName="opacity" values="0;1"${spline} ${transBegin}/>`; break
    case 'scale-match-push':
      out += `<animateTransform attributeName="transform" type="scale" values="0.92;1"${spline} ${transBegin}/>`; break
    case 'polarity-cut':
      out += `<set attributeName="opacity" to="1" begin="${beginSec.toFixed(6)}s" dur="${Math.max(0.001, durSec).toFixed(6)}s"/>`; break
    case 'spatial-pan-bridge':
      out += `<animateTransform attributeName="transform" type="translate" values="120 0;0 0"${spline} ${transBegin}/>`; break
    case 'whip-pan-focus':
      out += `<animateTransform attributeName="transform" type="translate" values="360 0;0 0"${spline} ${transBegin}/>`; break
    case 'split-wipe-contrast':
      out += `<animateTransform attributeName="transform" type="translate" values="60 0;0 0"${spline} ${transBegin}/><animate attributeName="opacity" values="0.35;1"${spline} ${transBegin}/>`; break
    default: break
  }
  const morph = Number(shot?.parameters?.morphScale)
  if (Number.isFinite(morph) && morph > 0) {
    out += `<animateTransform attributeName="transform" type="scale" values="1;${morph}" additive="sum"${spline} ${begin}/>`
  }
  const changes = Array.isArray(shot?.visualChangePlan) ? shot.visualChangePlan : []
  if (changes.length) {
    const vals = changes.map((_, i) => (1 + (i % 2 ? -0.04 : 0.04)).toFixed(3)).join(';')
    out += `<animateTransform attributeName="transform" type="scale" values="1;${vals};1" additive="sum" ${begin}/>`
  }
  return out
}

function directorGrammarLayer(project, directorContext, timing = null) {
  const shot = directorContext?.activeShot
  if (!shot) return ''
  if (!project?.consumeDirectorGrammar && !directorContext?.consumeSemantics && !timing) return ''
  const width = Number(project.width || 1920), height = Number(project.height || 1080)
  const mode = String(shot.visualGrammar?.mode || 'general-visual')
  const zone = String(shot.infoHierarchy?.layoutZone || shot.visualGrammar?.layoutZone || 'center-anchor')
  const accent = escapeXml(project.accentColor || '#4fa894')
  let stage = ''
  if (zone === 'split-50-50' || mode === 'split-screen' || mode === 'contrast-before-after') {
    stage = `<rect x="${Math.round(width * 0.05)}" y="${Math.round(height * 0.14)}" width="${Math.round(width * 0.42)}" height="${Math.round(height * 0.72)}" rx="12" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/><rect x="${Math.round(width * 0.53)}" y="${Math.round(height * 0.14)}" width="${Math.round(width * 0.42)}" height="${Math.round(height * 0.72)}" rx="12" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>`
  } else if (zone === 'left-heavy') {
    stage = `<rect x="${Math.round(width * 0.06)}" y="${Math.round(height * 0.16)}" width="${Math.round(width * 0.52)}" height="${Math.round(height * 0.68)}" rx="12" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/><line x1="${Math.round(width * 0.64)}" y1="${Math.round(height * 0.2)}" x2="${Math.round(width * 0.92)}" y2="${Math.round(height * 0.2)}" stroke="${accent}" stroke-opacity="0.45" stroke-width="2"/>`
  } else if (zone === 'right-heavy') {
    stage = `<rect x="${Math.round(width * 0.42)}" y="${Math.round(height * 0.16)}" width="${Math.round(width * 0.52)}" height="${Math.round(height * 0.68)}" rx="12" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="2"/>`
  } else {
    stage = `<rect x="${Math.round(width * 0.08)}" y="${Math.round(height * 0.14)}" width="${Math.round(width * 0.84)}" height="${Math.round(height * 0.72)}" rx="12" fill="none" stroke="${accent}" stroke-opacity="0.28" stroke-width="2"/>`
  }
  const transition = String(shot.transition || '')
  const attrs = `data-shot-id="${escapeXml(shot.id || '')}" data-transition="${escapeXml(transition)}" data-mode="${escapeXml(mode)}" data-grammar-mode="${escapeXml(mode)}" data-layout-zone="${escapeXml(zone)}"`
  if (timing) {
    return `<g id="dsh-director-stage-${escapeXml(shot.id || '')}" ${attrs}>${shotAnimations(shot, timing.beginSec, timing.durSec)}${stage}</g>`
  }
  const state = shotStateAt(shot, directorContext.shotProgress ?? 0.5)
  return `<g id="dsh-director-stage" ${attrs} opacity="${state.opacity}" transform="translate(${state.translateX} 0) scale(${state.scale})">${stage}</g>`
}

function svgDefs(project) {
  const accent = escapeXml(project.accentColor || '#38bdf8')
  const customGrads = Array.isArray(project.gradients) ? project.gradients.map(g => {
    const stops = (g.stops || []).map(s => `<stop offset="${escapeXml(s.offset || '0%')}" stop-color="${escapeXml(s.color || '#ffffff')}"/>`).join('')
    return `<linearGradient id="${escapeXml(g.id || 'dsh-grad')}" x1="${escapeXml(g.x1 || '0%')}" y1="${escapeXml(g.y1 || '0%')}" x2="${escapeXml(g.x2 || '100%')}" y2="${escapeXml(g.y2 || '100%')}">${stops}</linearGradient>`
  }).join('') : ''
  return `<defs><filter id="dsh-ae-glow" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="5" result="blur"/><feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge></filter><filter id="dsh-ae-shadow" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#000000" flood-opacity="0.55"/></filter><linearGradient id="dsh-accent-grad" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${accent}"/><stop offset="100%" stop-color="#a78bfa"/></linearGradient>${customGrads}</defs>`
}

function svgDocument(project, body, metadata = '') {
  const width = Number(project.width || 1920), height = Number(project.height || 1080)
  const background = escapeXml(project.background || '#111318')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><title>${escapeXml(project.title || 'DSH Motion Render')}</title>${svgDefs(project)}<rect width="100%" height="100%" fill="${background}"/>${metadata}${body}</svg>`
}

export function createSvgRendererAdapter() {
  return {
    id: 'svg-native',
    capabilities: async () => ({ formats: ['image/svg+xml'], deterministic: true, browserPreview: true, maxElements: 2000, vectorPrimitives: [...SUPPORTED_TYPES], directorContext: { frame: true, segment: true, serialization: 'svg-metadata', visualStageOptIn: 'consumeDirectorGrammar', semantics: [...SVG_RENDERER_SEMANTICS], measuredShotState: true } }),
    validate: async project => validateProject(project),
    renderFrame: async (timeSec, { project, fps = 30, directorContext = null } = {}) => {
      const frame = Math.floor(timeSec * fps)
      const stage = directorGrammarLayer(project, directorContext)
      const body = stage + (project.elements || []).map(item => elementMarkup(item, frame, fps)).join('')
      const directive = directorContext?.activeShot ? `<metadata id="dsh-director">${escapeXml(JSON.stringify(directorContext))}</metadata>` : ''
      const shotState = directorContext?.activeShot ? shotStateAt(directorContext.activeShot, directorContext.shotProgress ?? 0.5) : null
      return { format: 'image/svg+xml', frame, directorContext, shotState, content: svgDocument(project, body, directive) }
    },
    renderSegment: async (segment, { project, fps = 30, outputPath, signal, directorContext = null } = {}) => {
      if (signal?.aborted) throw signal.reason || new Error('render aborted')
      const shotLayers = (Array.isArray(directorContext?.shots) ? directorContext.shots : [])
        .filter(shot => shot && Number.isSafeInteger(shot.startFrame) && Number.isSafeInteger(shot.endFrameExclusive) && shot.endFrameExclusive > segment.startFrame && shot.startFrame < segment.endFrame)
        .map(shot => directorGrammarLayer(project, { activeShot: shot, consumeSemantics: true }, {
          beginSec: Math.max(0, shot.startFrame - segment.startFrame) / fps,
          durSec: Math.max(1, Math.min(shot.endFrameExclusive, segment.endFrame) - Math.max(shot.startFrame, segment.startFrame)) / fps,
        })).join('')
      const body = shotLayers + (project.elements || []).map(item => elementMarkup(item, null, fps, segment.startFrame, segment.endFrame)).join('')
      const duration = (segment.endFrame - segment.startFrame) / fps
      const directive = directorContext ? `<metadata id="dsh-director">${escapeXml(JSON.stringify(directorContext))}</metadata>` : ''
      const metadata = `<metadata>DSH deterministic SVG segment; frames [${segment.startFrame}, ${segment.endFrame}); fps=${fps}; duration=${duration.toFixed(6)}s</metadata>${directive}`
      const content = svgDocument(project, body, metadata)
      const svgPath = outputPath.endsWith('.render') ? `${outputPath.slice(0, -7)}.svg` : outputPath
      await writeFile(svgPath, content, { mode: 0o600 })
      return { outputPath: svgPath, format: 'image/svg+xml', frameRange: [segment.startFrame, segment.endFrame], durationSec: duration, directorContext, realizedShotIds: (Array.isArray(directorContext?.shots) ? directorContext.shots : []).map(s2 => String(s2?.id || '')).filter(Boolean) }
    },
  }
}
