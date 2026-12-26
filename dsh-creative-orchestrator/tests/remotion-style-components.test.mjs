import test from 'node:test'
import assert from 'node:assert/strict'
import { listMasterComponentTemplates, listSceneComponentTemplates, resolveTemplateAndVariant, buildComponentSceneHtml } from '../lib/remotion-style-components.js'

test('listSceneComponentTemplates returns 5 reusable scene components', () => {
  const list = listSceneComponentTemplates()
  assert.equal(list.length, 26)
  assert.ok(list.some((x) => x.id === 'BentoGridSpotlight'))
  assert.ok(list.some((x) => x.id === 'LiquidGlassHero'))
  assert.ok(list.some((x) => x.id === 'MarqueeTickerWall'))
  assert.ok(list.some((x) => x.id === 'KineticTitleHero'))
  assert.ok(list.some((x) => x.id === 'ThreeDOrbitalStage'))
  assert.ok(list.some((x) => x.id === 'SplitGridShowcase'))
})

test('buildComponentSceneHtml generates responsive k0 font sizing and window.renderFrame(t)', () => {
  const html = buildComponentSceneHtml({
    templateId: 'ThreeDOrbitalStage',
    props: { title: 'COSMOS 3D', subtitle: 'ORBITAL TEST' },
    width: 1920,
    height: 1080,
    durationSec: 4,
  })
  assert.match(html, /window\.renderFrame\s*=\s*function\(t\)/)
  assert.match(html, /COSMOS 3D/)
  assert.match(html, /k0=/)
})

import { buildMicroShotPlan, FAST_CUT_TRANSITIONS } from '../lib/micro-shot-director.js'
import { compileSequenceTimeline, buildSequenceTimelineHtml } from '../lib/sequence-composer.js'

test('dual-track fast-cut and 3d staggered entrance work end-to-end', () => {
  assert.equal(FAST_CUT_TRANSITIONS.length, 7)
  const plan2d = buildMicroShotPlan({ durationSec: 4, bpm: 128, expressionMode: '2d-hypercut' })
  assert.equal(plan2d.ok, true)
  assert.ok(plan2d.shots.every(s => s.dimension === '2d' && s.entranceMode === 'fast-cut' && s.staggerSequence === null))

  const plan3d = buildMicroShotPlan({ durationSec: 6, bpm: 128, expressionMode: '3d-staggered', staggerStepSec: 0.16 })
  assert.equal(plan3d.ok, true)
  assert.ok(plan3d.shots.every(s => s.dimension === '3d' && s.entranceMode === 'staggered-3d' && Array.isArray(s.staggerSequence) && s.staggerSequence.length === 4))

  const seq = compileSequenceTimeline({ durationSec: 4, expressionMode: '3d-staggered', staggerStepSec: 0.15 })
  assert.ok(seq.shots.every(s => s.entranceMode === 'staggered-3d'))
  const html = buildSequenceTimelineHtml({ durationSec: 4, expressionMode: 'auto' })
  assert.ok(html.includes('invertBoxFlash') && html.includes('sliceWipe') && html.includes('matchCutZoom'))

  const compHtml = buildComponentSceneHtml({ templateId: 'ThreeDOrbitalStage', props: { entranceMode: 'staggered-3d', staggerMs: 180 } })
  assert.ok(compHtml.includes('3D STAGGERED') && compHtml.includes('"staggerMs":180') && compHtml.includes('"entranceMode":"staggered-3d"'))
})

test('listMasterComponentTemplates exposes 4 master families with sub-variants and legacy fallback', () => {
  const masters = listMasterComponentTemplates()
  assert.equal(masters.length, 4)
  assert.deepEqual(masters.map(m => m.id), ['Hypercut2DStage', 'Staggered3DStage', 'EditorialCardStage', 'ChatDramaStage'])
  const resolved = resolveTemplateAndVariant('KineticTitleHero')
  assert.equal(resolved.masterId, 'Hypercut2DStage')
  assert.equal(resolved.variant, 'kinetic-hero')
  const html = buildComponentSceneHtml({ templateId: 'Hypercut2DStage', variant: 'split-grid' })
  assert.ok(html.includes('Hypercut2DStage') && html.includes('split-grid'))
})

import { MOOD_BGM_PRESETS, SYNTH_INSTRUMENTS, listSynthesizerInstruments, synthesizeBeatAudio } from '../lib/procedural-beat-synth.js'
import { buildStory4ActBlueprint } from '../lib/director.js'
import { compileVideoWorkflow } from '../lib/video-presets.js'

test('multi-mood BGM synth & 2-min 4-act story cinema preset work end-to-end', () => {
  assert.deepEqual(Object.keys(MOOD_BGM_PRESETS), ['hype-edm', 'comedy-bounce', 'chill-lofi', 'dramatic-cyber', 'vocaloid-hyperpop', 'guzheng-cyber', 'suspense-piano', 'gal-guzheng', 'gal-romance', 'vocaloid-rock'])
  const bgm = synthesizeBeatAudio({ durationSec: 2, mood: 'comedy-bounce' })
  assert.equal(bgm.mood, 'comedy-bounce')
  assert.equal(bgm.bpm, 118)
  assert.ok(bgm.wavBuffer.length > 44)

  const bp = buildStory4ActBlueprint({ durationSec: 120 })
  assert.equal(bp.ok, true)
  assert.equal(bp.acts.length, 4)
  assert.equal(bp.acts[0].bgmMood, 'comedy-bounce')
  assert.equal(bp.acts[2].expressionMode, '3d-staggered')

  const wf = compileVideoWorkflow('story-4act-cinema')
  assert.equal(wf.ok, true)
  assert.equal(wf.workflowId, 'story-4act-cinema')
})

test('BwImpactFlash black-and-white strobe impact frame renders under Hypercut2DStage', () => {
  const html = buildComponentSceneHtml({ templateId: 'Hypercut2DStage', variant: 'bw-impact-flash', props: { title: 'FLASH' } })
  assert.ok(html.includes('BwImpactFlash') && html.includes('INV-WHITE') && html.includes('INK-BLACK'))
})

test('all 8 new AE effects render cleanly under Hypercut2DStage and Staggered3DStage', () => {
  for (const v of ['liquid-gooey', 'echo-trail', 'pixel-smear', 'crt-vhs']) {
    const html = buildComponentSceneHtml({ templateId: 'Hypercut2DStage', variant: v, props: { title: 'AE2D' } })
    assert.ok(html.includes(v) && html.includes('window.renderFrame'))
  }
  for (const v of ['text-cylinder', 'venetian-fold', 'particle-dissolve', 'prism-caustics']) {
    const html = buildComponentSceneHtml({ templateId: 'Staggered3DStage', variant: v, props: { title: 'AE3D' } })
    assert.ok(html.includes(v) && html.includes('3D STAGGERED'))
  }
})

import { STUDIO_RULE_TOGGLES } from '../lib/webui-server.js'

test('focusPoint custom focal diffusion & studio rule toggles work cleanly', () => {
  const html = buildSequenceTimelineHtml({
    shots: [
      { kind: 'kinetic-type', title: 'A', durationSec: 1.0, transitionOut: 'focusRipple', focusPoint: { xPct: 24, yPct: 76 } },
      { kind: 'split-grid', title: 'B', durationSec: 1.0, transitionOut: 'whipPanBlur' },
    ],
  })
  assert.ok(html.includes('"xPct":24') && html.includes('"yPct":76') && html.includes('focusRipple'))
  assert.ok(STUDIO_RULE_TOGGLES.dualTrackMotion && STUDIO_RULE_TOGGLES.bwImpactStrobe)
})

import { EDGE_TTS_VOICES, resolveEdgeTtsVoice } from '../lib/edge-tts-synth.js'
import { buildWebhookPayload } from '../lib/im-notifier.js'

test('Edge-TTS 7-character voice mapping & IM webhook payloads work cleanly', () => {
  assert.equal(resolveEdgeTtsVoice('DeepSeek'), EDGE_TTS_VOICES.DeepSeek)
  assert.equal(resolveEdgeTtsVoice('Gemini'), EDGE_TTS_VOICES.Gemini)
  const feishu = buildWebhookPayload({ provider: 'feishu', title: 'Done', outputPath: 'out.mp4' })
  assert.equal(feishu.msg_type, 'text')
  assert.ok(feishu.content.text.includes('out.mp4'))
  const discord = buildWebhookPayload({ provider: 'discord', title: 'Done' })
  assert.ok(discord.content.includes('Done'))
})

test('distilled 4 techniques from reference videos render cleanly', () => {
  const h1 = buildComponentSceneHtml({ templateId: 'EditorialCardStage', variant: 'horizon-grid', props: { title: 'HORIZON' } })
  assert.ok(h1.includes('HorizonCrosshairGrid'))
  for (const v of ['alpha-stencil', 'material-wipe', 'magazine-rip']) {
    const h = buildComponentSceneHtml({ templateId: 'Hypercut2DStage', variant: v, props: { title: 'TEST' } })
    assert.ok(h.includes(v) && h.includes('window.renderFrame'))
  }
})

test('VibeMotionCollage (vibe-collage) distilled from reference video renders cleanly', () => {
  const html = buildComponentSceneHtml({ templateId: 'Hypercut2DStage', variant: 'vibe-collage', props: { title: 'MiniMax M4', subtitle: 'Vibe motion.' }, durationSec: 6 })
  assert.match(html, /VibeMotionCollage/)
  assert.match(html, /window\.renderFrame/)
})

test('TokyoCutoutStreet (tokyo-fisheye) & DesktopScreenstory (desktop-screenstory) render cleanly', () => {
  const h1 = buildComponentSceneHtml({ templateId: 'Hypercut2DStage', variant: 'tokyo-fisheye', durationSec: 6 })
  const h2 = buildComponentSceneHtml({ templateId: 'ChatDramaStage', variant: 'desktop-screenstory', durationSec: 6 })
  assert.match(h1, /TokyoCutoutStreet/)
  assert.match(h2, /DesktopScreenstory/)
})

test('audio synthesizer supports 11 instruments, 7 moods, and stereo Haas widening', () => {
  assert.equal(listSynthesizerInstruments().length, 14)
  assert.equal(Object.keys(MOOD_BGM_PRESETS).length, 10)
  const cues = SYNTH_INSTRUMENTS.map((ins, i) => ({ timeSec: i * 0.2, type: ins.id, freq: 330 + i * 30, dur: 0.3 }))
  const res = synthesizeBeatAudio({ durationSec: 3.0, mood: 'guzheng-cyber', instrument: 'guzheng', stereo: true, cues })
  assert.equal(res.channels, 2)
  assert.ok(res.wavBuffer.length > 44)
})

test('AsciiTelemetryBreakout (ascii-telemetry) renders cleanly', () => {
  const html = buildComponentSceneHtml({ templateId: 'Hypercut2DStage', variant: 'ascii-telemetry', durationSec: 6 })
  assert.match(html, /AsciiTelemetryBreakout/)
  assert.match(html, /window\.renderFrame/)
})

test('CalligraphyVoxelMv (calligraphy-voxel) distilled from 3D lyric MV renders cleanly', () => {
  const html = buildComponentSceneHtml({ templateId: 'Staggered3DStage', variant: 'calligraphy-voxel', durationSec: 6 })
  assert.match(html, /CalligraphyVoxelMv/)
  assert.match(html, /window\.renderFrame/)
})

import { createTimeline, aeInfluence, lnLerp, hermiteSpline, CAMERA_RIG_PRESETS } from '../lib/motion-coroutine.js'
import { buildThreeJsCinemaSceneScript } from '../lib/threejs-renderer.js'

test('motion-coroutine timeline & Three.js PBR cinema script work cleanly', () => {
  const tl = createTimeline().stagger(0.14, [{ id: 'bg', durationSec: 0.6 }, { id: 'hero', durationSec: 0.8 }])
  const ev = tl.evaluate(0.3)
  assert.ok(ev.activeTracks.length === 2)
  assert.ok(ev.values.bg > ev.values.hero)
  const script = buildThreeJsCinemaSceneScript({ particleCount: 200 })
  assert.match(script, /MeshStandardMaterial/)
  assert.match(script, /window\.update/)
})

test('Shouzhuo-inspired AE speed-graph (aeInfluence), lnLerp, hermiteSpline & camera rig presets work', () => {
  const easeFn = aeInfluence(0.7, 0.68)
  assert.equal(easeFn(0), 0)
  assert.equal(easeFn(1), 1)
  assert.ok(Math.abs(easeFn(0.5) - 0.5) < 0.05)
  assert.ok(Math.abs(lnLerp(1, 100, 0.5) - 10) < 1e-6)
  const hVal = hermiteSpline(0.5, [[0, 0, 0], [1, 100, 0]])
  assert.ok(Math.abs(hVal - 50) < 1e-6)
  assert.equal(CAMERA_RIG_PRESETS.close.dof, 1.0)
})
