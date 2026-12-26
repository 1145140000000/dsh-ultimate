import test from 'node:test'
import assert from 'node:assert/strict'
import { buildBehindSubjectTextLayer } from '../lib/caption-style-presets.js'
import { buildGridShowcaseLayout } from '../lib/style-showcase-composer.js'
import { aeFilmstripRollWithSprockets } from '../lib/ae-smooth-transitions.js'

test('round3 behindSubject computes occlusion ratio and enforces >= 65% visibility', () => {
  const pass = buildBehindSubjectTextLayer({
    text: 'REBORN',
    textBox: { x: 160, y: 240, w: 1600, h: 360 },
    subjectBox: { x: 760, y: 120, w: 400, h: 860 },
  })
  assert.equal(pass.ok, true)
  assert.equal(pass.mode, 'behindSubject')
  assert.equal(pass.metrics.occludedRatio, 0.25)
  assert.equal(pass.metrics.heroTextVisibleRatio, 0.75)
  assert.ok(pass.layerOrder.textZIndex < pass.layerOrder.subjectZIndex)

  const fail = buildBehindSubjectTextLayer({
    text: 'HIDDEN',
    textBox: { x: 500, y: 200, w: 400, h: 200 },
    subjectBox: { x: 450, y: 100, w: 500, h: 600 },
  })
  assert.equal(fail.ok, false)
  assert.equal(fail.metrics.heroTextVisibleRatio, 0)
})

test('round3 grid-showcase builds synchronized 2x2, 3x3, and 4x3 layouts', () => {
  const g43 = buildGridShowcaseLayout({
    layout: '4x3',
    items: [{ id: 'white-cutout-mv', label: 'Cutout MV' }, { id: 'noir-magenta-lyric' }],
    syncFps: 24,
  })
  assert.equal(g43.ok, true)
  assert.equal(g43.grid.cols, 4)
  assert.equal(g43.grid.rows, 3)
  assert.equal(g43.tiles.length, 12)
  assert.equal(g43.grid.occupiedCount, 2)
  assert.equal(g43.syncFps, 24)

  const g22 = buildGridShowcaseLayout({ layout: '2x2' })
  assert.equal(g22.tiles.length, 4)
  const g33 = buildGridShowcaseLayout({ layout: '3x3' })
  assert.equal(g33.tiles.length, 9)
})

test('round3 aeFilmstripRollWithSprockets adds Kodak sprocket border and scrolling SMPTE timecode', () => {
  const res = aeFilmstripRollWithSprockets(0.5, {
    baseTimeSec: 10,
    durationSec: 1,
    fps: 24,
    stockLabel: 'KODAK 5219 500T',
  })
  assert.equal(res.id, 'aeFilmstripRoll')
  assert.equal(res.sprocketBorder.enabled, true)
  assert.equal(res.sprocketBorder.scrollOffsetPct, 50)
  assert.equal(res.timecodeStamp.enabled, true)
  assert.equal(res.timecodeStamp.fps, 24)
  assert.equal(res.timecodeStamp.timecode, '00:00:10:12')
  assert.equal(res.timecodeStamp.stockLabel, 'KODAK 5219 500T')
})
