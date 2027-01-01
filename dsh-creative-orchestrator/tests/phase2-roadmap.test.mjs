import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import {
  estimateBlurSharpness,
  detectBlurTransitions,
  detectBwImpactStrobe,
  classifyFastMotionBursts,
  buildDeepStudyReport,
} from '../modules/atomstudy/src/motion-deep-analysis.js'
import { buildRichFallbackBgmOptions } from '../lib/procedural-beat-synth.js'
import { recordRenderCompletionLearning, listLearningNotes } from '../lib/self-learning-store.js'
import { REFERENCE_DESIGN_SOURCES } from '../lib/aesthetic-search-guide.js'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

test('atomstudy deep motion analysis detects blur pull, B&W impact strobe, and fast motion easing', () => {
  const flat = new Uint8Array(6 * 6 * 3).fill(128)
  assert.equal(estimateBlurSharpness(flat, 6, 6), 0)

  const sharp = new Uint8Array(6 * 6 * 3)
  for (let y = 0; y < 6; y++) {
    for (let x = 0; x < 6; x++) {
      const v = (x + y) % 2 === 0 ? 255 : 0
      const i = (y * 6 + x) * 3
      sharp[i] = sharp[i + 1] = sharp[i + 2] = v
    }
  }
  assert.ok(estimateBlurSharpness(sharp, 6, 6) > 100)

  const blurEvents = detectBlurTransitions([100, 95, 20, 18, 90])
  assert.ok(blurEvents.some(e => e.type === 'defocus-blur-in'))
  assert.ok(blurEvents.some(e => e.type === 'focus-pull-sharpen'))

  const strobe = detectBwImpactStrobe([
    { meanLuma: 120, meanSat: 0.6 },
    { meanLuma: 245, meanSat: 0.02 },
    { meanLuma: 15, meanSat: 0.01 },
    { meanLuma: 250, meanSat: 0.0 },
    { meanLuma: 130, meanSat: 0.5 },
  ])
  assert.equal(strobe.length, 1)
  assert.equal(strobe[0].logicalName, '黑白闪烁冲击动画')

  const bursts = classifyFastMotionBursts([2, 3, 45, 30, 18, 3, 2], 30)
  assert.equal(bursts.length, 1)
  assert.equal(bursts[0].easing, 'expo-out')

  const report = buildDeepStudyReport({
    frameStats: [
      { meanLuma: 240, meanSat: 0.0 },
      { meanLuma: 20, meanSat: 0.0 },
      { meanLuma: 240, meanSat: 0.0 },
    ],
    sharpnessCurve: [100, 20, 95],
    motionDeltas: [2, 48, 30, 14, 2],
    audioMeta: { bpm: 128, key: 'Am', loudnessLufs: -14.0 },
  })
  assert.equal(report.ok, true)
  assert.equal(report.summary.bwStrobeEventCount, 1)
  assert.equal(report.summary.hasAudioAlignment, true)
})

test('rich fallback BGM options prevent silence and single-instrument loops', () => {
  const opts = buildRichFallbackBgmOptions({ mood: 'guzheng-cyber', durationSec: 24 })
  assert.equal(opts.avoidSilence, true)
  assert.equal(opts.avoidSingleInstrumentLoop, true)
  assert.ok(opts.layeredInstruments.length >= 4)
  assert.ok(opts.layeredInstruments.includes('guzheng'))
})

test('recordRenderCompletionLearning respects toggle and saves reference-only .md note', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-hook-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const skipped = await recordRenderCompletionLearning({ dataRoot: dir, enabled: false, projectTitle: 'Skipped' })
  assert.equal(skipped.skipped, true)

  const saved = await recordRenderCompletionLearning({
    dataRoot: dir,
    enabled: true,
    projectTitle: 'Phase2 Demo',
    category: 'camera-motion',
    summary: '使用 C2 quintic 曲线衔接镜头，消除机械感。',
  })
  assert.equal(saved.ok, true)
  assert.equal(saved.injectIntoPromptContext, false)

  const list = await listLearningNotes({ dataRoot: dir, category: 'camera-motion' })
  assert.equal(list.count, 1)
})

test('interactive /tools page & stateful /api/studio/sources mutations work end-to-end', async t => {
  assert.ok(REFERENCE_DESIGN_SOURCES.some(s => s.domain.includes('komako-workshop/stringers')))

  const dir = await mkdtemp(join(tmpdir(), 'dsh-tools-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const srv = await startCreativeWebUiServer({ dataRoot: dir, port: 0, createDashboardBridge: () => ({}) })
  t.after(() => srv.close())
  const base = `http://127.0.0.1:${srv.port}`

  const page = await fetch(`${base}/tools`)
  assert.equal(page.status, 200)
  const pageHtml = await page.text()
  assert.ok(pageHtml.includes('扩展工具与快速设置中心'))
  const csrfMatch = pageHtml.match(/window\.__DSH_CSRF_TOKEN__=([^;]+);/)
  assert.ok(csrfMatch, 'CSRF token should be embedded in /tools')
  const csrfToken = JSON.parse(csrfMatch[1])
  const mutateSources = qs => fetch(`${base}/api/studio/sources?${qs}`, { method: 'POST', headers: { 'x-dsh-csrf-token': csrfToken } })

  const add = await (await mutateSources('action=addAudio&name=TestMF&format=musicfree')).json()
  assert.equal(add.ok, true)
  assert.equal(add.audioSources.length, 3)

  const custom = add.audioSources.find(s => !s.builtin)
  const del = await (await mutateSources(`action=removeAudio&id=${encodeURIComponent(custom.id)}`)).json()
  assert.equal(del.ok, true)
  assert.equal(del.audioSources.length, 2)

  const addKz = await (await mutateSources(`action=addKazumi&id=custom-kz&name=Custom&indexUrl=${encodeURIComponent('https://example.com/index.json')}`)).json()
  assert.equal(addKz.ok, true)
  assert.equal(addKz.kazumiRepos.length, 2)

  const rmOfficial = await mutateSources('action=removeKazumi&id=kazumi-official')
  assert.equal(rmOfficial.status, 400)
})
