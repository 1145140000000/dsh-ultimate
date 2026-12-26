import test from 'node:test'
import assert from 'node:assert/strict'

import {
  EMOTION_MOTION_PRESETS,
  VISUAL_STYLE_CARDS,
  listVisualStyleCards,
  resolveEmotionMotionPreset,
  resolveVisualStyleCard,
} from '../lib/visual-style-cards.js'
import {
  buildKeyframePrompt,
  buildImageToVideoPrompt,
  auditVideoPromptContinuity,
} from '../lib/prompt-lab.js'
import {
  resolveVideoStylePreset,
  compileVideoWorkflow,
} from '../lib/video-presets.js'

test('VISUAL_STYLE_CARDS exposes all 13 complete style cards with valid palettes and continuity rules', () => {
  assert.equal(VISUAL_STYLE_CARDS.length, 13)
  const listed = listVisualStyleCards()
  assert.equal(listed.length, 13)
  const codes = new Set()
  for (const card of VISUAL_STYLE_CARDS) {
    assert.ok(/^\d{2}$/.test(card.code), `invalid code ${card.code}`)
    assert.ok(!codes.has(card.code), `duplicate code ${card.code}`)
    codes.add(card.code)
    assert.ok(card.stylePrompt.length > 20)
    assert.ok(card.i2vMotion.length > 10)
    assert.ok(card.continuityLock.length > 10)
    assert.ok(Array.isArray(card.avoidList) && card.avoidList.length >= 4)
    assert.ok(card.motionMapping.palette.every((c) => /^#[0-9a-f]{6}$/i.test(c)))
  }
})

test('resolveVisualStyleCard resolves by code, slug, or Chinese name and maps emotion presets', () => {
  const byCode = resolveVisualStyleCard('05')
  assert.equal(byCode.ok, true)
  assert.equal(byCode.card.id, '05-bioluminescent-organic')
  assert.equal(byCode.emotionMotion.id, 'mysterious-immersive')

  const byNum = resolveVisualStyleCard(10, { emotion: 'light-nimble' })
  assert.equal(byNum.ok, true)
  assert.equal(byNum.card.id, '10-eastern-translucent-3d')
  assert.equal(byNum.emotionMotion.id, 'light-nimble')

  const byName = resolveVisualStyleCard('复古手绘赛璐璐动画风')
  assert.equal(byName.ok, true)
  assert.equal(byName.card.code, '13')

  assert.equal(Object.keys(EMOTION_MOTION_PRESETS).length, 5)
  const clamped = resolveEmotionMotionPreset('powerful-decisive', { motion: { speed: 99, damping: 0.1 } })
  assert.equal(clamped.ok, true)
  assert.equal(clamped.emotion.motion.speed, 1.5)
  assert.equal(clamped.emotion.motion.damping, 0.3)
})

test('video-presets integrates all 13 style cards and keyframe-first-style-video workflow', () => {
  const resolved = resolveVideoStylePreset('08-nocturnal-glow-forest')
  assert.equal(resolved.ok, true)
  assert.equal(resolved.profile.presetId, '08-nocturnal-glow-forest')

  const wf = compileVideoWorkflow('keyframe-first-style-video', { style: '10-eastern-translucent-3d' })
  assert.equal(wf.ok, true)
  assert.equal(wf.resolved.style.presetId, '10-eastern-translucent-3d')
  assert.ok(wf.steps.some((s) => s.tool === 'creative_video_keyframe_prompt_build'))
  assert.ok(wf.steps.some((s) => s.tool === 'creative_image_cutout_extract'))
})

test('prompt-lab builds keyframe & i2v prompts and audits continuity locks and single-dimension iteration', () => {
  const kf = buildKeyframePrompt({
    styleCard: '01',
    subject: '穿风衣的插画师',
    action: '站在画架前微侧身',
    scene: '留白充足的现代画室',
    aspectRatio: '16:9 横幅',
  })
  assert.equal(kf.ok, true)
  assert.match(kf.prompt, /现代欧洲独立艺术插画/)
  assert.match(kf.prompt, /负面约束/)

  const i2v = buildImageToVideoPrompt({
    styleCard: '01',
    referenceKeyframe: 'keyframe-01.png',
  })
  assert.equal(i2v.ok, true)
  assert.match(i2v.prompt, /必须保持不变/)
  assert.match(i2v.prompt, /禁止项/)

  const badAudit = auditVideoPromptContinuity({
    promptText: '使用塑料 3D 渲染风格生成日漫角色',
    styleCard: '01',
    stage: 'image-to-video',
    changedDimensions: ['色彩', '构图'],
  })
  assert.equal(badAudit.ok, false)
  assert.ok(badAudit.issues.some((x) => x.code === 'avoid-term-in-positive-prompt'))
  assert.ok(badAudit.warnings.some((x) => x.code === 'multi-dimension-iteration'))
})

import { resolveDesignPalette, resolveSpringPreset } from '../lib/design-engineer.js'
import { composeHybrid3dPopoutHtml } from '../lib/hybrid-3d-compositor.js'
import { resolveColorLock } from '../lib/micro-shot-director.js'
import { buildSequenceTimelineHtml } from '../lib/sequence-composer.js'

test('code-video engines natively resolve all 13 style cards and 5 emotion spring presets', () => {
  const pal08 = resolveDesignPalette('08')
  assert.equal(pal08.id, '08-nocturnal-glow-forest')
  assert.equal(pal08.bg, '#070E24')
  assert.equal(pal08.primary, '#2DD4BF')

  const pal10 = resolveDesignPalette('10-eastern-translucent-3d')
  assert.equal(pal10.bg, '#E2EAF0')
  assert.equal(pal10.ink, '#1A1F26')

  const sp = resolveSpringPreset('mysterious-immersive')
  assert.equal(sp.id, 'mysterious-immersive')
  assert.ok(sp.stiffness >= 120 && sp.damping >= 14)

  const hybridHtml = composeHybrid3dPopoutHtml({
    style: '08',
    springPreset: 'mysterious-immersive',
    title: 'NOCTURNAL',
  })
  assert.match(hybridHtml, /#070E24/)
  assert.match(hybridHtml, /#2DD4BF/)

  const lock10 = resolveColorLock('10')
  assert.equal(lock10.id, '10-eastern-translucent-3d')
  assert.equal(lock10.bg, '#E2EAF0')

  const seqHtml = buildSequenceTimelineHtml({
    palette: '10-eastern-translucent-3d',
    durationSec: 3,
    topic: 'EASTERN 3D',
  })
  assert.match(seqHtml, /#E2EAF0/)
  assert.match(seqHtml, /#5E8C84/)
})

test('reference-video color locks, style presets, and 6 new sequence shot renderers compile cleanly', () => {
  const refLocks = ['optical-darkroom', 'duotone-ember', 'white-cutout-mv', 'gothic-crimson', 'cyber-astrolabe', 'origami-crimson-gold']
  for (const id of refLocks) {
    const lock = resolveColorLock(id)
    assert.equal(lock.id, id)
  }

  const refPresets = ['opticalTelemetry', 'duotoneVector', 'whiteCollageMv', 'gothicAstrolabe', 'origamiStage', 'galleryFrame25d']
  for (const id of refPresets) {
    const res = resolveVideoStylePreset(id)
    assert.equal(res.ok, true, `preset ${id} failed`)
  }

  const html = buildSequenceTimelineHtml({
    palette: 'optical-darkroom',
    shots: [
      { kind: 'optical-telemetry-hud', title: 'LIGHT', durationSec: 1.5 },
      { kind: 'duotone-vector-morph', title: 'ORBIT', durationSec: 1.5 },
      { kind: 'white-collage-cutout', title: 'TAIDADA', durationSec: 1.5 },
      { kind: 'gothic-astrolabe', title: 'ASTROLABE', durationSec: 1.5 },
      { kind: 'origami-ring-stage', title: 'ORIGAMI', durationSec: 1.5 },
      { kind: 'gallery-frame-25d', title: 'GALLERY', durationSec: 1.5 },
    ],
  })
  assert.match(html, /optical-telemetry-hud/)
  assert.match(html, /duotone-vector-morph/)
  assert.match(html, /white-collage-cutout/)
  assert.match(html, /gothic-astrolabe/)
  assert.match(html, /origami-ring-stage/)
  assert.match(html, /gallery-frame-25d/)
  assert.match(html, /scrollOff/)
})
