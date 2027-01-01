import test from 'node:test'
import assert from 'node:assert/strict'
import { buildArtDirection, ART_DIRECTION_FAMILIES } from '../art-direction.js'

test('anime illustration receives a character-first direction without a forced preset', () => {
  const result = buildArtDirection({ task: '制作一张可爱二次元角色插画，适配手机壁纸', mediaType: 'illustration' })
  assert.equal(result.schemaVersion, 1)
  assert.equal(result.visualFamily.id, 'anime-illustration')
  assert.equal(result.styleRecommendation.status, 'no-direct-match')
  assert.equal(result.styleRecommendation.selected, null)
  assert.match(result.direction.subject, /脸部/)
  assert.match(result.direction.background, /角色/)
  assert.ok(result.reviewItems.some((item) => item.includes('素材/主体细节')))
  assert.ok(result.checkpoints.some((row) => row.id === 'art-direction:06-first-preview' && row.status === 'blocked'))
})

test('explicit style preset is accepted and its non-destructive parameters are returned', () => {
  const result = buildArtDirection({
    task: '制作一张角色设定展示图',
    mediaType: 'illustration',
    assetDescription: '用户已提供角色正面设定图，深蓝头发、浅蓝眼睛、白色背景',
    styleId: 'editorial-natural',
  })
  assert.equal(result.styleRecommendation.status, 'explicit')
  assert.equal(result.styleRecommendation.selected.id, 'editorial-natural')
  assert.equal(result.styleRecommendation.presetOverlay.palette.bg, '#F4F2ED')
  assert.ok(result.checkpoints.some((row) => row.id === 'art-direction:04-style' && row.status === 'pass'))
})

test('explainer and typography tasks are classified distinctly', () => {
  const explainer = buildArtDirection({ task: '制作四季形成原理的科普短片', mediaType: 'video', durationSec: 35 })
  assert.equal(explainer.visualFamily.id, 'data-explainer')
  assert.ok(explainer.toolchain.some((row) => row.tool === 'svg_motion_storyboard' && row.required))
  const typography = buildArtDirection({ task: '做一段动态文字字幕特效', mediaType: 'motion-graphics' })
  assert.equal(typography.visualFamily.id, 'kinetic-typography')
  assert.match(typography.direction.motion, /语义/)
})

test('tool chain is selective and only includes storyboard for longer motion work', () => {
  const still = buildArtDirection({ task: '设计一个产品海报', mediaType: 'poster' })
  assert.equal(still.toolchain.some((row) => row.tool === 'svg_motion_storyboard'), false)
  assert.equal(still.toolchain.some((row) => row.tool === 'svg_motion_transition'), false)
  const short = buildArtDirection({ task: '制作 10 秒片头动效', mediaType: 'video', durationSec: 10 })
  assert.equal(short.toolchain.some((row) => row.tool === 'svg_motion_storyboard'), false)
  const long = buildArtDirection({ task: '制作 45 秒 MV', mediaType: 'video', durationSec: 45 })
  assert.equal(long.toolchain.some((row) => row.tool === 'svg_motion_storyboard'), true)
  assert.equal(long.toolchain.some((row) => row.tool === 'svg_motion_transition'), true)
})

test('checkpoint IDs and status values are stable and do not claim external Kilo wiring', () => {
  const result = buildArtDirection({ task: '制作一支科普短片', mediaType: 'video', durationSec: 30, assetDescription: '已有实验记录和授权素材' })
  assert.equal(result.checkpointContract.idPrefix, 'art-direction:')
  assert.deepEqual(result.checkpointContract.statusEnum, ['pass', 'review', 'pending', 'blocked'])
  assert.equal(result.checkpointContract.externalRunner, 'not-connected')
  assert.ok(result.checkpoints.every((row) => result.checkpointContract.statusEnum.includes(row.status)))
  assert.ok(result.checkpoints.every((row) => Array.isArray(row.evidence)))
})

test('invalid style ids and missing tasks fail safely', () => {
  const missing = buildArtDirection({})
  assert.equal(missing.status, 'blocked')
  assert.equal(missing.code, 'missing-task')
  const invalid = buildArtDirection({ task: '制作片头', styleId: 'not-a-real-style' })
  assert.equal(invalid.styleRecommendation.status, 'invalid-style-id')
  assert.ok(invalid.reviewItems.some((item) => item.includes('未知 styleId')))
})

test('family catalog remains non-empty and deterministic', () => {
  assert.ok(ART_DIRECTION_FAMILIES.includes('anime-illustration'))
  assert.ok(ART_DIRECTION_FAMILIES.includes('product-ui'))
  const input = { task: '制作一支关于光合作用的科普视频', durationSec: 25 }
  assert.deepEqual(buildArtDirection(input), buildArtDirection(input))
})

test('auto media infers static character art without motion checkpoints', () => {
  const result = buildArtDirection({ task: '设计一张二次元角色立绘', mediaType: 'auto' })
  assert.equal(result.visualFamily.id, 'anime-illustration')
  assert.match(result.direction.motion, /^静态媒介：/)
  assert.equal(result.checkpoints.some((row) => row.id === 'art-direction:08-motion-continuity'), false)
  assert.equal(result.toolchain.some((row) => row.tool === 'svg_motion_storyboard'), false)
})

test('auto media recognizes long explainer video and requests a storyboard', () => {
  const result = buildArtDirection({ task: '制作 45 秒科普短片，讲清光合作用原理', mediaType: 'auto', durationSec: 45 })
  assert.equal(result.visualFamily.id, 'data-explainer')
  assert.equal(result.toolchain.some((row) => row.tool === 'svg_motion_storyboard' && row.required), true)
  assert.equal(result.checkpoints.some((row) => row.id === 'art-direction:08-motion-continuity'), true)
})
