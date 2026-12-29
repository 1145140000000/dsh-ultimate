import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFileSync } from 'node:child_process'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PKG_ROOT = resolve(__dirname, '..')
const REPO_ROOT = resolve(PKG_ROOT, '..')

const V315_RECIPE_IDS = [
  'ref-gothic-chapter',
  'ref-klein-kinetic',
  'ref-wave-compass',
  'ref-spatial-tiles',
  'ref-manga-desk',
  'ref-retro-ascii',
  'ref-color-pop-beat',
]

const V315_KEYFRAMES = [
  'v315GothicChapter',
  'v315KleinKinetic',
  'v315WaveCompass',
  'v315SpatialTiles',
  'v315MangaDesk',
  'v315RetroAscii',
  'v315ColorPop',
]

test('v3.0.15 dual HTML mirrors are byte-identical, zero external CDN, and preserve updatePanel', () => {
  const rootShowcase = readFileSync(resolve(REPO_ROOT, 'ui/preset-showcase.html'), 'utf8')
  const pkgShowcase = readFileSync(resolve(PKG_ROOT, 'ui/preset-showcase.html'), 'utf8')
  assert.equal(rootShowcase, pkgShowcase, 'preset-showcase.html mirrors must match byte-for-byte')

  const rootDash = readFileSync(resolve(REPO_ROOT, 'ui/production-dashboard.html'), 'utf8')
  const pkgDash = readFileSync(resolve(PKG_ROOT, 'ui/production-dashboard.html'), 'utf8')
  assert.equal(rootDash, pkgDash, 'production-dashboard.html mirrors must match byte-for-byte')

  for (const [name, html] of [['preset-showcase.html', rootShowcase], ['production-dashboard.html', rootDash]]) {
    assert.doesNotMatch(html, /https?:\/\/(cdn\.|unpkg\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com)/i, `${name} must stay zero-CDN`)
  }
  assert.match(rootDash, /id="updatePanel"/)
  assert.match(rootDash, /loadUpdate\s*\(/)
})

test('v3.0.15 preset-showcase.html has 25 recipes and 7 unique v315* @keyframes with zero broken refs', () => {
  const html = readFileSync(resolve(REPO_ROOT, 'ui/preset-showcase.html'), 'utf8')
  assert.match(html, /全部 \(21\)/)

  const arrMatch = html.match(/const V304_DRIVE_RECIPES = \[([\s\S]*?)\n\];/)
  assert.ok(arrMatch, 'V304_DRIVE_RECIPES array must exist')
  const idMatches = [...arrMatch[1].matchAll(/id:\s*'([^']+)'/g)].map(m => m[1])
  assert.equal(idMatches.length, 25, `expected 25 recipes, got ${idMatches.length}`)
  for (const id of V315_RECIPE_IDS) {
    assert.ok(idMatches.includes(id), `missing recipe id: ${id}`)
  }

  for (const kf of V315_KEYFRAMES) {
    assert.match(html, new RegExp(`@keyframes\\s+${kf}\\b`), `missing @keyframes ${kf}`)
    assert.match(html, new RegExp(`animation:${kf}\\b`), `missing animation reference to ${kf}`)
  }
  assert.match(html, /aeSpatialTileReveal/)
  assert.match(html, /Blender 5\.x/)
  assert.match(html, /It\\'s now safe to turn off your computer\. \(Is it\?\)/)
  assert.match(html, /cedar shed/)
})

test('v3.0.15 production-dashboard.html #tweakerPresetStrip has all 7 new presets wired', () => {
  const html = readFileSync(resolve(REPO_ROOT, 'ui/production-dashboard.html'), 'utf8')
  const labels = [
    '哥特章回漫画',
    '克莱因蓝动能',
    '波浪罗盘极简',
    '3D空间方块揭示',
    '漫画桌面叙事',
    '复古系统ASCII梗',
    '灰底色彩卡点',
  ]
  for (const id of V315_RECIPE_IDS) {
    assert.match(html, new RegExp(`data-tw-preset="${id}"`), `missing preset button for ${id}`)
    assert.match(html, new RegExp(`'${id}':\\s*\\{`), `missing TWEAKER_STYLE_PRESETS entry for ${id}`)
  }
  for (const label of labels) {
    assert.ok(html.includes(label), `missing preset button label: ${label}`)
  }
})

test('v3.0.15 all inline scripts in preset-showcase.html and production-dashboard.html parse cleanly', () => {
  for (const rel of ['ui/preset-showcase.html', 'ui/production-dashboard.html']) {
    const html = readFileSync(resolve(REPO_ROOT, rel), 'utf8')
    const scripts = [...html.matchAll(/<script(?:\s+type="module")?>([\s\S]*?)<\/script>/g)]
    assert.ok(scripts.length >= 1, `${rel} must contain inline script`)
    scripts.forEach((m, idx) => {
      assert.doesNotThrow(() => {
        execFileSync(process.execPath, ['--check', '--input-type=module'], {
          input: m[1],
          stdio: ['pipe', 'pipe', 'pipe'],
        })
      }, `${rel} inline script #${idx} must parse cleanly`)
    })
  }
})
