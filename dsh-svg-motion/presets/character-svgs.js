import { existsSync, readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const HERE = dirname(fileURLToPath(import.meta.url))
const SVG_DIR = join(HERE, 'svg-characters')

export const PRESET_CHARACTER_SVGS = Object.freeze([
  { id: 'GPT', name: 'GPT（白紫龙角）', file: 'GPT.svg' },
  { id: 'Gemini', name: 'Gemini（紫蓝猫耳）', file: 'Gemini.svg' },
  { id: 'GLM', name: 'GLM（黑红女仆）', file: 'GLM.svg' },
  { id: 'DeepSeek', name: 'DeepSeek（蓝发蝴蝶结）', file: 'DeepSeek.svg' },
  { id: 'Claude', name: 'Claude（橙发向日葵）', file: 'Claude.svg' },
  { id: 'Qwen', name: 'Qwen（青花折扇）', file: 'Qwen.svg' },
  { id: 'Grok', name: 'Grok（金发哥特）', file: 'Grok.svg' },
  { id: 'AI-Squad-All', name: 'AI 小分队全员合集', file: 'AI-Squad-All.svg' },
])

export function listPresetCharacterSvgs() {
  return PRESET_CHARACTER_SVGS.map((item) => {
    const absPath = join(SVG_DIR, item.file)
    return { ...item, path: absPath, exists: existsSync(absPath) }
  })
}

export function getPresetCharacterSvg(id) {
  const key = String(id || '').trim().toLowerCase()
  const item = PRESET_CHARACTER_SVGS.find((x) => x.id.toLowerCase() === key)
  if (!item) return null
  const absPath = join(SVG_DIR, item.file)
  if (!existsSync(absPath)) return null
  const svg = readFileSync(absPath, 'utf8')
  return { ...item, path: absPath, bytes: Buffer.byteLength(svg, 'utf8'), svg }
}
