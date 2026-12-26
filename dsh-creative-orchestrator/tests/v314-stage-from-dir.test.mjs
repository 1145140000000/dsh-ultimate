import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync, symlinkSync, rmSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { buildParallaxStageFromDir } from '../lib/see-through-bridge.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const PKG_ROOT = resolve(__dirname, '..')
const REPO_ROOT = resolve(PKG_ROOT, '..')

// Minimal valid 1x1 transparent PNG (67 bytes)
const TINY_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

test('buildParallaxStageFromDir honestly blocks missing or empty directories', () => {
  const missing = buildParallaxStageFromDir(join(tmpdir(), 'dsh-definitely-missing-dir-v314'))
  assert.equal(missing.ok, false)
  assert.equal(missing.blocked, true)
  assert.equal(missing.reason, 'dir_not_found')

  const emptyDir = mkdtempSync(join(tmpdir(), 'dsh-v314-empty-'))
  try {
    writeFileSync(join(emptyDir, 'notes.txt'), 'not a png')
    const res = buildParallaxStageFromDir(emptyDir)
    assert.equal(res.ok, false)
    assert.equal(res.blocked, true)
    assert.equal(res.reason, 'no_png_layers')
  } finally {
    rmSync(emptyDir, { recursive: true, force: true })
  }
})

test('buildParallaxStageFromDir sorts PNG layers, respects manifest.json, embeds small data URIs, and returns alphaAudits', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-v314-layers-'))
  try {
    writeFileSync(join(dir, '03_fx.png'), TINY_PNG)
    writeFileSync(join(dir, '01_bg.png'), TINY_PNG)
    writeFileSync(join(dir, '02_subject.png'), TINY_PNG)
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify({
      layers: [
        { file: '01_bg.png', id: 'bg', name: '天空背景', tag: 'bg', depth: 0, order: 0 },
        { file: '02_subject.png', id: 'hero', name: '主角', tag: 'subject', depth: 2, order: 1 },
        { file: '03_fx.png', id: 'fx', name: '光斑', tag: 'fx', depth: 3, order: 2 },
      ],
    }))

    const res = buildParallaxStageFromDir(dir, {
      embedDataUri: true,
      auditAlpha: true,
      behindSubjectText: 'TAIDADA',
      title: '目录导出舞台',
    })
    assert.equal(res.ok, true)
    assert.equal(res.layerCount, 3)
    assert.equal(res.embeddedCount, 3)
    assert.equal(res.skippedLargeCount, 0)
    assert.equal(res.manifestSource, 'manifest.json')
    assert.equal(res.alphaAudits.length, 3)
    assert.deepEqual(res.manifest.layers.map(l => l.id), ['bg', 'hero', 'fx'])
    assert.match(res.html, /data:image\/png;base64,/)
    assert.match(res.html, /window\.renderFrame/)
    const posBg = res.html.indexOf('data-layer-id="bg"')
    const posBehind = res.html.indexOf('data-layer-id="__behind_subject_text__"')
    const posHero = res.html.indexOf('data-layer-id="hero"')
    assert.ok(posBg > 0 && posBg < posBehind && posBehind < posHero)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
})

test('buildParallaxStageFromDir blocks escaping symlinks and skips embedding oversized PNGs', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dsh-v314-sec-'))
  const outsideDir = mkdtempSync(join(tmpdir(), 'dsh-v314-outside-'))
  try {
    const secretPng = join(outsideDir, 'secret.png')
    writeFileSync(secretPng, TINY_PNG)
    symlinkSync(secretPng, join(dir, '00_escape.png'))
    writeFileSync(join(dir, '01_small.png'), TINY_PNG)
    // Create a PNG larger than our test maxEmbedBytes (200 B)
    const bigBuf = Buffer.concat([TINY_PNG, Buffer.alloc(512, 0)])
    writeFileSync(join(dir, '02_large.png'), bigBuf)

    const res = buildParallaxStageFromDir(dir, {
      embedDataUri: true,
      maxEmbedBytes: 200,
    })
    assert.equal(res.ok, true)
    assert.equal(res.layerCount, 2)
    assert.equal(res.skippedSymlinkCount, 1)
    assert.equal(res.embeddedCount, 1)
    assert.equal(res.skippedLargeCount, 1)
    assert.doesNotMatch(res.html, /00_escape/)
    assert.ok(res.warnings.some(w => w.includes('越界符号链接')))
    assert.ok(res.warnings.some(w => w.includes('超过上限')))
    // Small layer is embedded as base64; large layer stays relative path
    assert.match(res.html, /src="data:image\/png;base64,/)
    assert.match(res.html, /src="02_large\.png"/)
  } finally {
    rmSync(dir, { recursive: true, force: true })
    rmSync(outsideDir, { recursive: true, force: true })
  }
})

test('preset-showcase.html dual mirrors stay byte-identical and expose v3.0.14 standalone HTML export button', () => {
  const rootShowcase = readFileSync(resolve(REPO_ROOT, 'ui/preset-showcase.html'), 'utf8')
  const pkgShowcase = readFileSync(resolve(PKG_ROOT, 'ui/preset-showcase.html'), 'utf8')
  assert.equal(rootShowcase, pkgShowcase)
  assert.doesNotMatch(rootShowcase, /https?:\/\/(cdn\.|unpkg\.com|cdnjs\.cloudflare\.com|fonts\.googleapis\.com)/i)
  assert.match(rootShowcase, /id="v314ExportHtmlBtn"/)
  assert.match(rootShowcase, /buildV314StandaloneParallaxHtml/)
  assert.match(rootShowcase, /URL\.createObjectURL/)
  assert.match(rootShowcase, /导出独立 HTML 预览/)
})
