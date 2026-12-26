import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

const __dirname = dirname(fileURLToPath(import.meta.url))
const repoRoot = resolve(__dirname, '../..')

test('Round 10: preset-showcase.html mirrors are identical and inline script passes ESM syntax check', () => {
  const rootHtml = readFileSync(join(repoRoot, 'ui/preset-showcase.html'), 'utf8')
  const pluginHtml = readFileSync(join(repoRoot, 'dsh-creative-orchestrator/ui/preset-showcase.html'), 'utf8')
  assert.equal(rootHtml, pluginHtml, 'preset-showcase.html copies must stay byte-identical')
  assert.ok(!/https?:\/\/cdn\.|fonts\.googleapis\.com/i.test(rootHtml), 'must have zero external CDN dependencies')

  const match = rootHtml.match(/<script[^>]*type="module"[^>]*>([\s\S]*?)<\/script>/)
  assert.ok(match, 'expected inline module script in preset-showcase.html')
  const tmpDir = mkdtempSync(join(tmpdir(), 'dsh-r10-check-'))
  try {
    const tmpScript = join(tmpDir, 'preset-showcase.mjs')
    writeFileSync(tmpScript, match[1], 'utf8')
    execFileSync(process.execPath, ['--check', tmpScript])
  } finally {
    rmSync(tmpDir, { recursive: true, force: true })
  }
})

test('Round 10: webui-server serves /preset-showcase and live /api/presets-catalog with full counts', async () => {
  const dataRoot = mkdtempSync(join(tmpdir(), 'dsh-r10-srv-'))
  const srv = await startCreativeWebUiServer({ port: 0, host: '127.0.0.1', dataRoot })
  try {
    const pageRes = await fetch(`${srv.url}preset-showcase`)
    assert.equal(pageRes.status, 200)
    assert.match(pageRes.headers.get('content-type') || '', /text\/html/)
    const pageHtml = await pageRes.text()
    assert.ok(pageHtml.includes('DSH 动效预设展厅'))
    assert.ok(pageHtml.includes('/api/presets-catalog'))

    const pageRes2 = await fetch(`${srv.url}preset-showcase.html`)
    assert.equal(pageRes2.status, 200)

    const catRes = await fetch(`${srv.url}api/presets-catalog`)
    assert.equal(catRes.status, 200)
    assert.match(catRes.headers.get('content-type') || '', /application\/json/)
    const cat = await catRes.json()
    assert.equal(cat.ok, true)
    assert.equal(cat.styles.length, 26, 'expected all 26 style presets')
    assert.equal(cat.rhythms.length, 7, 'expected all 7 rhythm presets')
    assert.deepEqual(cat.supportedFps, [24, 30, 60])
    assert.ok(Object.keys(cat.transitions).length >= 13, 'expected A-M transitions catalog')
    assert.ok(cat.aeSmoothTransitions.length >= 9, 'expected AE smooth transitions')
    assert.ok(cat.aeSmoothTransitionIds.includes('aeAnchorMatchCut'))
    assert.ok(cat.aeSmoothTransitionIds.includes('aeContourLineToMask'))
    assert.ok(cat.aeSmoothTransitionIds.includes('aeMosaicBlockShatter'))
    assert.ok(cat.aeSmoothTransitionIds.includes('aeFilmstripRoll'))
    assert.ok(cat.aeSmoothHelpers.includes('aeFilmstripRollWithSprockets'))
    assert.equal(Object.keys(cat.masterTemplates).length, 4)
    assert.ok(cat.darkThinkingUiPresets && typeof cat.darkThinkingUiPresets === 'object')
    assert.deepEqual(cat.pipelineModes, ['guided', 'studio'])
    assert.deepEqual(cat.qualityProfiles, ['strict', 'production', 'previs', 'draft'])
  } finally {
    await srv.close()
    rmSync(dataRoot, { recursive: true, force: true })
  }
})

test('Round 10: production-dashboard.html embeds /preset-showcase iframe and preserves liveTasks fix', () => {
  const dash = readFileSync(join(repoRoot, 'ui/production-dashboard.html'), 'utf8')
  assert.ok(dash.includes('data-view="presets"'))
  assert.ok(dash.includes('id="presetShowcaseFrame"'))
  assert.ok(dash.includes('src="/preset-showcase"'))
  assert.ok(dash.includes('dsh-preset-prompt'))
  assert.ok(dash.includes('liveTasks.filter('))
  assert.equal(/\btasks\.filter\(/.test(dash), false)
})
