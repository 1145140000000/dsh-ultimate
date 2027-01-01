// panel-theme-dark: dashboard 新面板统一深色主题，无白底残留。
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'

// 读取主 HTML 并拼接外链样式层全文（零削弱断言，Gemini ae12/ae15 patch）
const html = readFileSync(new URL('../ui/production-dashboard.html', import.meta.url), 'utf8')
const extCss = ['dsh-styles-core.css', 'dsh-styles-panels.css']
  .map(name => {
    const url = new URL(`../ui/${name}`, import.meta.url)
    return existsSync(url) ? readFileSync(url, 'utf8') : ''
  })
  .join('\n')
const combined = `${html}\n<style data-external="dsh-styles-core+panels.css">\n${extCss}\n</style>`
const style = combined

test('no white/light template panel backgrounds remain', () => {
  assert.equal((style.match(/background(?:-color)?:\s*#(?:ffffff|fafafa|f7f7f7|f5f5f5|fff)\b/gi) || []).length, 0)
})
test('no dark template text colors remain', () => {
  assert.equal((style.match(/(?<![-\w])color:\s*#(?:181818|6a6a6a)\b/gi) || []).length, 0)
})
test('panels use dark theme variables', () => {
  assert.match(style, /#effectCraftPanel \{\s*background: var\(--surface-solid\)/)
  assert.match(style, /#punchPanel \{\s*background: var\(--surface-solid\)/)
  assert.match(style, /panel-theme-dark/)
})
test('mirrors identical', () => {
  const mirror = readFileSync(new URL('../../ui/production-dashboard.html', import.meta.url), 'utf8')
  assert.equal(mirror, html)
})
