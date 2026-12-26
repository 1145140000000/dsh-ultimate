import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { CAPTION_STYLE_PRESETS, buildWordTimedCaptions } from '../lib/caption-style-presets.js'
import { startCreativeWebUiServer } from '../lib/webui-server.js'

test('caption-style-presets supports 5 styles and honestly flags estimated timings', () => {
  assert.deepEqual(Object.keys(CAPTION_STYLE_PRESETS).sort(), ['bold', 'box', 'highlight', 'karaoke', 'minimal'])

  const est = buildWordTimedCaptions({ text: 'Hello world video', durationSec: 3, preset: 'bold' })
  assert.equal(est.ok, true)
  assert.equal(est.timingSource, 'estimated')
  assert.equal(est.estimated, true)
  assert.equal(est.wordCount, 3)
  assert.equal(est.preset, 'bold')

  const exact = buildWordTimedCaptions({
    durationSec: 2,
    preset: 'highlight',
    asrWordTimings: [
      { word: 'One', start: 0, end: 0.6 },
      { word: 'Two', start: 0.7, end: 1.4 },
    ],
  })
  assert.equal(exact.ok, true)
  assert.equal(exact.timingSource, 'asr-exact')
  assert.equal(exact.estimated, false)
  assert.equal(exact.words.length, 2)
})

test('/api/studio/atomstudy?demo=1&format=videomd returns layered VIDEO.md', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-p12-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const srv = await startCreativeWebUiServer({ dataRoot: dir, port: 0, createDashboardBridge: () => ({}) })
  t.after(() => srv.close())

  const res = await (await fetch(`http://127.0.0.1:${srv.port}/api/studio/atomstudy?demo=1&format=videomd`)).json()
  assert.equal(res.ok, true)
  assert.equal(res.videoMdSample.format, 'VIDEO.md')
  assert.ok(res.videoMdSample.markdown.includes('## [layer:summary]'))
})
