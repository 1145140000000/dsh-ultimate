/**
 * Portable Motion.md Template & HTML Timing Contract (`motion-md-spec.js`).
 *
 * Inspired by:
 * - nexu-io/openmotion (Apache-2.0, has native integrations/dsh): Keep/Replace/Timing Motion.md spec.
 * - heygen-com/hyperframes (Apache-2.0): zero-build HTML compositions with declarative data-* timing attrs.
 */

export const MOTION_MD_REQUIRED_SECTIONS = Object.freeze([
  'Keep',
  'Replace',
  'Timing',
  'Materials and sound',
  'Review',
])

export function buildMotionMdTemplate({
  title = 'Untitled Motion Recipe',
  version = '0.1.0',
  sourceRef = '',
  keep = [],
  replace = [],
  timingBeats = [],
  materials = '使用现有字体与确定性代码渲染资产',
  sound = '默认静音；如用户提供/启用自动配乐则独立绑定节拍锚点',
  reviewRules = ['无文字裁切或重叠', '对比度达标', '首尾节奏利落且与时长一致'],
} = {}) {
  const lines = [
    `# ${String(title).trim()} — MOTION.md`,
    `Version: ${String(version).trim()}`,
  ]
  if (sourceRef) lines.push(`Source: ${String(sourceRef).trim()}`)
  lines.push('')

  lines.push('## Keep')
  for (const item of (Array.isArray(keep) && keep.length ? keep : ['镜头节奏、运镜曲线、确定性随机种子与转场锚点'])) {
    lines.push(`- ${String(item).trim()}`)
  }
  lines.push('')

  lines.push('## Replace')
  for (const item of (Array.isArray(replace) && replace.length ? replace : ['主题文案、品牌色板与主体素材'])) {
    lines.push(`- ${String(item).trim()}`)
  }
  lines.push('')

  lines.push('## Timing')
  if (Array.isArray(timingBeats) && timingBeats.length) {
    for (const beat of timingBeats) {
      const range = `${Number(beat.startSec ?? 0)}–${Number(beat.endSec ?? 0)}s`
      lines.push(`- ${range}: ${String(beat.label || '').trim()}`)
    }
  } else {
    lines.push('- 0–2s: 开场钩子与主体建立')
    lines.push('- 2–5s: 核心动效展开')
    lines.push('- 5–6s: 收束定格与退场')
  }
  lines.push('')

  lines.push('## Materials and sound')
  lines.push(`- ${String(materials).trim()}`)
  lines.push(`- ${String(sound).trim()}`)
  lines.push('')

  lines.push('## Review')
  for (const rule of (Array.isArray(reviewRules) ? reviewRules : [])) {
    lines.push(`- ${String(rule).trim()}`)
  }

  return {
    ok: true,
    format: 'MOTION.md',
    markdown: lines.join('\n').trim() + '\n',
  }
}

export function parseMotionMdSections(markdown = '') {
  const sections = {}
  let current = null
  for (const line of String(markdown || '').split(/\r?\n/)) {
    const heading = line.match(/^##\s+(.+?)\s*$/)
    if (heading) {
      current = heading[1].trim()
      sections[current] = []
      continue
    }
    if (current && line.trim()) {
      sections[current].push(line.replace(/^\s*-\s*/, '').trim())
    }
  }
  const missingSections = MOTION_MD_REQUIRED_SECTIONS.filter(sec => !sections[sec] || sections[sec].length === 0)
  return {
    ok: missingSections.length === 0,
    sections,
    missingSections,
  }
}

/**
 * Declarative HTML track/timing attribute builder (HyperFrames-compatible pattern).
 */
export function buildHtmlTrackAttributes({ startSec = 0, durationSec = 2, track = 'main', layer = 0 } = {}) {
  const start = Math.max(0, Number(startSec) || 0)
  const duration = Math.max(0.05, Number(durationSec) || 2)
  const safeTrack = String(track || 'main').replace(/[^a-zA-Z0-9_-]/g, '') || 'main'
  const safeLayer = Math.round(Number(layer) || 0)
  return {
    'data-start': String(Number(start.toFixed(3))),
    'data-duration': String(Number(duration.toFixed(3))),
    'data-track': safeTrack,
    'data-layer': String(safeLayer),
    toAttrString() {
      return `data-start="${this['data-start']}" data-duration="${this['data-duration']}" data-track="${this['data-track']}" data-layer="${this['data-layer']}"`
    },
  }
}
