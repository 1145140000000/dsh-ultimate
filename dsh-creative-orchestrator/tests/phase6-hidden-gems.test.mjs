import test from 'node:test'
import assert from 'node:assert/strict'
import { buildJianyingDraftExport, applyJianyingDraftEditCommands, JIANYING_ALLOWED_EDIT_OPS } from '../lib/jianying-bridge.js'
import {
  AGENT_RENDER_VERBS,
  hashFrameRandom,
  listFfmpegToolContracts,
  buildFfmpegContractArgs,
  SELF_REVIEW_CHECKLIST,
} from '../lib/ffmpeg-tool-contracts.js'
import { REFERENCE_DESIGN_SOURCES } from '../lib/aesthetic-search-guide.js'

test('applyJianyingDraftEditCommands gates schema and updates text/fade/mix-mode/cover safely', () => {
  const exported = buildJianyingDraftExport({
    draftName: 'Phase6_Test',
    baseVideoPath: '/tmp/base.mp4',
    transparentOverlayPaths: ['/tmp/ov.mov'],
    subtitleText: '旧字幕',
  })
  const videoSegId = exported.draftContent.tracks[0].segments[0].id
  const textSegId = exported.draftContent.tracks[2].segments[0].id

  assert.ok(JIANYING_ALLOWED_EDIT_OPS.includes('set-text'))
  const applied = applyJianyingDraftEditCommands(exported.draftContent, [
    { op: 'set-text', segmentId: textSegId, text: '新字幕内容' },
    { op: 'audio-fade', segmentId: videoSegId, fadeInSec: 0.4, fadeOutSec: 0.8 },
    { op: 'mix-mode', segmentId: videoSegId, mode: 'screen' },
    { op: 'set-cover', path: '/tmp/cover.png', timeSec: 1.5 },
  ])
  assert.equal(applied.ok, true)
  assert.equal(applied.appliedCount, 4)
  assert.equal(JSON.parse(applied.draftContent.materials.texts[0].content).text, '新字幕内容')
  assert.equal(applied.draftContent.materials.audio_fades.length, 1)
  assert.equal(applied.draftContent.tracks[0].segments[0].mix_mode, 'screen')
  assert.equal(applied.draftContent.cover.path, '/tmp/cover.png')

  // Original draft must remain untouched
  assert.equal(JSON.parse(exported.draftContent.materials.texts[0].content).text, '旧字幕')

  const rejected = applyJianyingDraftEditCommands(exported.draftContent, [
    { op: 'raw-shell', segmentId: videoSegId },
  ])
  assert.equal(rejected.ok, false)
  assert.equal(rejected.errors.length, 1)
})

test('ffmpeg-tool-contracts builds deterministic shell-free args and hashed PRNG', () => {
  assert.equal(AGENT_RENDER_VERBS.length, 6)
  assert.equal(SELF_REVIEW_CHECKLIST.length, 5)
  assert.equal(hashFrameRandom('scene-a', 42), hashFrameRandom('scene-a', 42))
  assert.notEqual(hashFrameRandom('scene-a', 42), hashFrameRandom('scene-a', 43))

  const contracts = listFfmpegToolContracts()
  assert.ok(contracts.some(c => c.id === 'contact-sheet'))
  assert.ok(contracts.some(c => c.id === 'platform-export'))

  const built = buildFfmpegContractArgs('platform-export', {
    input: 'in.mp4',
    output: 'out.mp4',
    platform: 'bilibili',
  })
  assert.equal(built.ok, true)
  assert.equal(built.shell, false)
  assert.ok(built.args.includes('loudnorm=I=-14:TP=-1:LRA=11'))

  const sheet = buildFfmpegContractArgs('contact-sheet', { input: 'in.mp4', output: 'sheet.png', cols: 4, rows: 3 })
  assert.equal(sheet.ok, true)
  assert.ok(sheet.args.some(a => a.includes('tile=4x3')))

  const missing = buildFfmpegContractArgs('trim', { input: 'in.mp4' })
  assert.equal(missing.ok, false)
})

test('aesthetic-search-guide registers hidden-gem open-source repos', () => {
  for (const domain of [
    'github.com/renezander030/capcut-cli',
    'github.com/bangtutorial/bang-motion',
    'github.com/Ar9av/framesmith',
    'github.com/iart-ai/awesome-motion-skills',
    'github.com/openmontageinc/openmontage',
    'github.com/mao-data/vidcut',
  ]) {
    assert.ok(REFERENCE_DESIGN_SOURCES.some(r => r.domain === domain), domain)
  }
})
