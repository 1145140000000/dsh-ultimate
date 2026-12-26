import test from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import {
  quantizeRgbBuffer,
  measurePaletteFromVideo,
  classifyPacingCadence,
  buildMoodreelLedgerAndStyle,
  compareRemakeAgainstReference,
} from '../src/moodreel-distill.js'

const execFileAsync = promisify(execFile)

test('moodreel-distill: quantizes RGB palette, classifies cadence, and builds LEDGER + STYLE', () => {
  const buf = Buffer.from([
    26, 43, 255, 26, 43, 255, 26, 43, 255,
    244, 244, 239, 244, 244, 239,
    8, 9, 12,
  ])
  const q = quantizeRgbBuffer(buf, 3)
  assert.equal(q.palette.length, 3)
  assert.ok(q.polarity === 'dark' || q.polarity === 'light')

  assert.equal(classifyPacingCadence(3.2), 'hypercut-3to4fps')
  assert.equal(classifyPacingCadence(0.2), 'slow-ppt')

  const out = buildMoodreelLedgerAndStyle({
    styleCard: {
      pace: { cutsPerMin: 180, avgShotSec: 0.33, minShotSec: 0.25 },
      motion: { motionMean: 0.42, motionP95: 0.85, ramp: 'accelerating' },
      color: { lumaMean: 95 },
    },
    paletteData: q,
    styleName: 'Klein Hypercut',
    styleSlug: 'klein-hypercut',
    setPieceInventory: ['Win98 dialog box', 'Tokyo Tower photo'],
  })
  assert.equal(out.ok, true)
  assert.equal(out.cadenceClass, 'hypercut-3to4fps')
  assert.ok(out.ledgerMd.includes('observed'))
  assert.ok(out.styleMd.includes('Set-Piece Inventory'))
})

test('moodreel-distill: compareRemakeAgainstReference flags slow motion and cut drift', () => {
  const cmp = compareRemakeAgainstReference({
    reference: { motion: { motionMean: 0.5 }, pace: { cutsPerMin: 180 }, cuts: [0.5, 1.0, 1.5] },
    remake: { motion: { motionMean: 0.3 }, pace: { cutsPerMin: 60 }, cuts: [0.5, 1.3, 1.5] },
    fps: 30,
  })
  assert.equal(cmp.ok, true)
  assert.equal(cmp.motionSpeedRatio, 0.6)
  assert.equal(cmp.passed, false)
  assert.ok(cmp.worstCuts[0].deltaFrames === 9)
})

test('moodreel-distill: measurePaletteFromVideo extracts real Hex palette from MP4', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-atomstudy-moodreel-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const mp4 = join(dir, 'blue.mp4')
  await execFileAsync('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'color=c=#1A2BFF:s=160x90:d=1', '-c:v', 'libx264', '-pix_fmt', 'yuv420p', mp4])
  const res = await measurePaletteFromVideo({ videoPath: mp4 })
  assert.ok(res.palette.length >= 1)
  assert.equal(res.polarity, 'dark')
})
