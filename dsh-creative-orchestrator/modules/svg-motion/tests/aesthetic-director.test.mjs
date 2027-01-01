import test from 'node:test'
import assert from 'node:assert/strict'
import {
  AESTHETIC_PRESETS_8,
  GLOBAL_AUDIT_13,
  REFERENCE_CATALOG_13,
  buildAudioContract,
  evaluateAestheticPresets,
  getAeExecutionSheet,
  getAestheticPreset,
  getReferenceVideo,
  makeEvidence,
  validateEmotionVector,
} from '../aesthetic-director.js'
import { buildArtDirection } from '../art-direction.js'
import { apply } from '../index.js'

function createMockCtx() {
  const tools = new Map()
  const sections = []
  return {
    tools: {
      register(tool) {
        tools.set(tool.name, tool)
        return () => tools.delete(tool.name)
      },
    },
    systemPrompt: {
      section(def) {
        sections.push(def)
        return () => {}
      },
    },
    _tools: tools,
    _sections: sections,
  }
}

test('unit: 13-video reference catalog matches global audit counts and never fabricates verified BPM', () => {
  assert.equal(REFERENCE_CATALOG_13.length, 13)
  assert.equal(GLOBAL_AUDIT_13.sourceCount, 13)
  const sumSamples = REFERENCE_CATALOG_13.reduce((acc, r) => acc + r.measured.denseSamples, 0)
  const sumCandidates = REFERENCE_CATALOG_13.reduce((acc, r) => acc + r.measured.changeCandidates, 0)
  assert.equal(sumSamples, 1433)
  assert.equal(sumCandidates, 252)

  for (const ref of REFERENCE_CATALOG_13) {
    assert.equal(ref.measured.evidence_type, 'measured')
    assert.equal(ref.observed.evidence_type, 'observed')
    assert.equal(ref.inferred.evidence_type, 'inferred')
    assert.equal(ref.inferred.verified, false)
    assert.ok(Array.isArray(ref.measured.rough_periodicity_candidates_bpm))
    assert.ok(ref.measured.rough_periodicity_candidates_bpm.length >= 1)
    for (const c of ref.measured.rough_periodicity_candidates_bpm) {
      assert.equal(c.verified, false)
    }
    assert.equal('verified_bpm' in ref.measured, false)
    const audio = buildAudioContract({ referenceId: ref.id })
    assert.equal(audio.verified_bpm, null)
    assert.equal(audio.beat_grid_status, 'unknown')
    assert.equal(audio.human_listening_verified, false)
  }
})

test('unit: all 8 aesthetic presets have valid 8D emotion vectors marked as design controls', () => {
  assert.equal(AESTHETIC_PRESETS_8.length, 8)
  for (const preset of AESTHETIC_PRESETS_8) {
    assert.ok(preset.id && preset.display_name)
    assert.ok(Array.isArray(preset.reference_ids) && preset.reference_ids.length >= 1)
    assert.ok(Array.isArray(preset.when_to_use) && preset.when_to_use.length >= 1)
    assert.ok(Array.isArray(preset.avoid_when) && preset.avoid_when.length >= 1)
    const check = validateEmotionVector(preset.starting_emotion_vector)
    assert.equal(check.valid, true, `${preset.id}: ${check.errors.join(', ')}`)
    assert.match(preset.starting_emotion_vector.scale, /design controls/i)
  }
})

test('unit: makeEvidence preserves strict evidence taxonomy', () => {
  const ev = makeEvidence({ claim: 'test', evidence_type: 'invalid_type' })
  assert.equal(ev.evidence_type, 'unknown')
  const valid = makeEvidence({ claim: '14.3s', evidence_type: 'measured', verified: true })
  assert.equal(valid.evidence_type, 'measured')
  assert.equal(valid.verified, true)
})

test('simulation 1: instructional / data / multilingual task rejects glitch and drama presets and prioritizes clarity', () => {
  const result = buildArtDirection({
    task: '制作一个多语言数据科普教学短片，讲解光谱与棱镜原理',
    mediaType: 'explainer',
    durationSec: 40,
  })
  const ad = result.aestheticDirector
  assert.ok(ad.rejectedPresets.some((r) => r.id === 'editorial_collage_glitch' && r.rejected))
  assert.ok(ad.rejectedPresets.some((r) => r.id === 'illustrated_drama' && r.rejected))
  assert.ok(['mathematical_visualizer', 'architectural_product_system', 'kinetic_lyric_type'].includes(ad.primaryPreset.id))
  assert.equal(ad.primaryPreset.fit_score.heuristic, true)
  assert.equal(ad.primaryPreset.fit_score.not_measured, true)
  assert.ok(ad.emotion_vector.clarity >= 0.85)
  assert.equal(ad.flash_policy, 'no full-screen high-intensity white flash by default')
  assert.equal(ad.reduced_motion_available, true)
  assert.equal(ad.audio.verified_bpm, null)
  assert.equal(ad.audio.beat_grid_status, 'unknown')
  // Empty-evidence checkpoints must never be marked pass
  for (const cp of result.checkpoints) {
    if (cp.evidence.length === 0) assert.notEqual(cp.status, 'pass')
  }
})

test('simulation 2: product showcase keeps abstract geometry non-occluding and prefers architectural/product clarity', () => {
  const evalRes = evaluateAestheticPresets({
    task: '为新款工业级声学硬件做结构拆解与产品演示动画',
    mediaType: 'video',
    durationSec: 25,
  })
  assert.equal(evalRes.primary.id, 'architectural_product_system')
  assert.ok(evalRes.alternative)
  assert.ok(evalRes.rejected.some((r) => r.id === 'character_scrapbook'))
  assert.ok(evalRes.tradeoffs.length >= 2)
})

test('simulation 3: static character asset never claims skeletal animation', () => {
  const evalRes = evaluateAestheticPresets({
    task: '为二次元角色静态立绘制作多章节收藏展示',
    assetDescription: '用户提供一张透明背景 PNG 角色立绘',
  })
  assert.equal(evalRes.primary.id, 'character_scrapbook')
  assert.equal(evalRes.characterRigStatus, 'static-layer-transform-only')
  assert.match(evalRes.characterRigNote, /不得声称已实现骨骼动画/)
})

test('tool integration (mock ctx): svg_motion_score requires preview/evidence and svg_motion_reference_catalog serves 13 refs', () => {
  const ctx = createMockCtx()
  apply(ctx, {})

  const scoreTool = ctx._tools.get('svg_motion_score')
  assert.ok(scoreTool)
  const emptyScore = scoreTool.execute({})
  assert.equal(emptyScore.status, 'not_run')
  assert.match(emptyScore.verdict, /^pending/)

  const briefTool = ctx._tools.get('svg_motion_brief')
  const briefRes = briefTool.execute({ topic: '双语数据可视化教学' })
  assert.equal(briefRes.visual_rules.flash_policy, 'no full-screen high-intensity white flash by default')
  assert.equal(briefRes.audio.verified_bpm, null)
  assert.equal(briefRes.audio.beat_grid_status, 'unknown')
  assert.equal(briefRes.evidence[0].evidence_type, 'suggestion')

  const catTool = ctx._tools.get('svg_motion_reference_catalog')
  assert.ok(catTool)
  assert.equal(catTool.execute({ action: 'list' }).count, 13)
  assert.equal(catTool.execute({ action: 'presets' }).count, 8)
  assert.equal(catTool.execute({ action: 'get', id: '1000010487' }).reference.measured.frames, 429)
  assert.equal(getReferenceVideo('1000010474.mp4').measured.lufs, -14.1)
  assert.equal(getAestheticPreset('kinetic_lyric_type').starting_emotion_vector.clarity, 0.86)
})

test('3D spatial compositing rules enforce cutout-first, front/back Z-occlusion, and web-search fallback', () => {
  const withoutUpload = buildArtDirection({ task: '制作一个赛博都市 3D 动效短片', mediaType: 'video', durationSec: 12 })
  assert.equal(withoutUpload.aestheticDirector.spatial3dRules.occlusionMode, 'true-front-back-z-split')
  assert.equal(withoutUpload.aestheticDirector.spatial3dRules.assetSourceStrategy, 'search-web-image-and-cutout-subject')
  assert.ok(withoutUpload.aestheticDirector.spatial3dRules.workflow.some((r) => r.includes('主体抠图')))

  const withUpload = buildArtDirection({
    task: '制作铁塔 3D 动效视频',
    mediaType: 'video',
    assetDescription: '用户上传 3 张夜晚高压铁塔实景图',
  })
  assert.equal(withUpload.aestheticDirector.spatial3dRules.assetSourceStrategy, 'cutout-user-supplied-asset')
})

test('kinetic_lyric_type preset and art direction expose 5 distilled AE/code motion techniques', () => {
  const preset = getAestheticPreset('kinetic_lyric_type')
  assert.equal(preset.techniques.length, 5)
  assert.ok(preset.techniques.some((t) => t.id === '3d-perspective-room'))
  assert.ok(preset.techniques.some((t) => t.id === 'hierarchy-trim-petals'))
  const dir = buildArtDirection({ task: '制作动态歌词短片，需要 3D 透视房间与花瓣波浪转场', mediaType: 'motion-graphics' })
  assert.equal(dir.aestheticDirector.kineticTechniques.length, 5)
})

test('all 13 reference videos have matching AE execution sheets accessible via getAeExecutionSheet', () => {
  for (const ref of REFERENCE_CATALOG_13) {
    const sheet = getAeExecutionSheet(ref.id)
    assert.ok(sheet, `missing AE execution sheet for ${ref.id}`)
    assert.ok(sheet.markdown.length > 500)
  }
})

test('extra motion techniques capture 1000010662 and 1000010663 visual grammars', async () => {
  const mod = await import('../aesthetic-director.js')
  assert.equal(mod.EXTRA_MOTION_TECHNIQUES_10662_10663.length, 2)
  assert.equal(mod.EXTRA_MOTION_TECHNIQUES_10662_10663[0].sourceRef, '1000010662.mp4')
  assert.equal(mod.EXTRA_MOTION_TECHNIQUES_10662_10663[1].sourceRef, '1000010663.mp4')
})

test('CONSTRUCTIVIST_COLLAGE_RECIPE captures threshold + contour + square-wave starburst + clipped ring workflow', async () => {
  const mod = await import('../aesthetic-director.js')
  assert.equal(mod.CONSTRUCTIVIST_COLLAGE_RECIPE.sourceRef, '1000010665.mp4')
  assert.equal(mod.CONSTRUCTIVIST_COLLAGE_RECIPE.layers.length, 6)
})

test('EXTRA_MOTION_TECHNIQUES_10668_10670 captures 3D DOF flythrough, elastic smear, and glitch invert montage', async () => {
  const mod = await import('../aesthetic-director.js')
  assert.equal(mod.EXTRA_MOTION_TECHNIQUES_10668_10670.length, 3)
  assert.deepEqual(
    mod.EXTRA_MOTION_TECHNIQUES_10668_10670.map((x) => x.sourceRef),
    ['1000010670.mp4', '1000010669.mp4', '1000010668.mp4'],
  )
})

test('SPATIAL_TILE_MATTE_REVEAL_10671 captures 3D camera-tracked spatial tile matte reveal', async () => {
  const mod = await import('../aesthetic-director.js')
  assert.equal(mod.SPATIAL_TILE_MATTE_REVEAL_10671.sourceRef, '1000010671.mp4')
  assert.equal(mod.SPATIAL_TILE_MATTE_REVEAL_10671.id, '3d-camera-tracked-tile-matte-reveal')
  assert.match(mod.SPATIAL_TILE_MATTE_REVEAL_10671.aeMethod, /3D Camera Tracker/)
  assert.match(mod.SPATIAL_TILE_MATTE_REVEAL_10671.aeMethod, /Alpha Track Matte/)
})

test('EXTRA_MOTION_TECHNIQUES_10673_10674 captures corner-pin sign replacement and depth-map 2D-to-3D parallax', async () => {
  const mod = await import('../aesthetic-director.js')
  assert.equal(mod.EXTRA_MOTION_TECHNIQUES_10673_10674.length, 2)
  assert.deepEqual(
    mod.EXTRA_MOTION_TECHNIQUES_10673_10674.map((x) => x.sourceRef),
    ['1000010673.mp4', '1000010674.mp4'],
  )
  assert.match(mod.EXTRA_MOTION_TECHNIQUES_10673_10674[0].aeMethod, /Perspective Corner Pin/)
  assert.match(mod.EXTRA_MOTION_TECHNIQUES_10673_10674[1].aeMethod, /Displacement Map/)
  assert.match(mod.EXTRA_MOTION_TECHNIQUES_10673_10674[1].aeMethod, /Motion Tile/)
})

test('SHATTER_DISINTEGRATION_10675 captures mask-controlled shatter disintegration', async () => {
  const mod = await import('../aesthetic-director.js')
  assert.equal(mod.SHATTER_DISINTEGRATION_10675.sourceRef, '1000010675.mp4')
  assert.equal(mod.SHATTER_DISINTEGRATION_10675.id, 'masked-shatter-disintegration')
  assert.match(mod.SHATTER_DISINTEGRATION_10675.aeMethod, /Shatter/)
  assert.match(mod.SHATTER_DISINTEGRATION_10675.aeMethod, /Gradient Layer/)
})

test('MAGAZINE_COLLAGE_3D_10676 captures anime magazine 3D collage, strobe cuts, and time-reverse loop', async () => {
  const mod = await import('../aesthetic-director.js')
  assert.equal(mod.MAGAZINE_COLLAGE_3D_10676.sourceRef, '1000010676.mp4')
  assert.equal(mod.MAGAZINE_COLLAGE_3D_10676.id, 'anime-magazine-3d-collage-reverse')
  assert.match(mod.MAGAZINE_COLLAGE_3D_10676.aeMethod, /CC Jaws/)
  assert.match(mod.MAGAZINE_COLLAGE_3D_10676.aeMethod, /Time-Reverse Layer/)
})

test('CARD_WIPE_TEXT_MORPH_10677 captures card-wipe text morph with find-edges and RGB shift channels', async () => {
  const mod = await import('../aesthetic-director.js')
  assert.equal(mod.CARD_WIPE_TEXT_MORPH_10677.sourceRef, '1000010677.mp4')
  assert.equal(mod.CARD_WIPE_TEXT_MORPH_10677.id, 'card-wipe-text-morph-rgb')
  assert.match(mod.CARD_WIPE_TEXT_MORPH_10677.aeMethod, /Card Wipe/)
  assert.match(mod.CARD_WIPE_TEXT_MORPH_10677.aeMethod, /Shift Channels/)
})

test('PORTAL_VFX_3D_10679 captures 3D-tracked electric portal VFX workflow', async () => {
  const mod = await import('../aesthetic-director.js')
  assert.equal(mod.PORTAL_VFX_3D_10679.sourceRef, '1000010679.mp4')
  assert.equal(mod.PORTAL_VFX_3D_10679.id, '3d-tracked-electric-portal-vfx')
  assert.match(mod.PORTAL_VFX_3D_10679.aeMethod, /3D Camera Tracker/)
  assert.match(mod.PORTAL_VFX_3D_10679.aeMethod, /Saber/)
})

test('unified AE_WORKFLOW_CATALOG organizes all 22 workflows into 6 non-empty categories', async () => {
  const mod = await import('../aesthetic-director.js')
  const cats = mod.listAeWorkflowCategories()
  assert.equal(cats.length, 6)
  assert.deepEqual(
    cats.map((c) => c.id),
    [
      'kinetic-typography',
      '3d-camera-spatial',
      'collage-graphic-layout',
      'shatter-glitch-reveal',
      'vfx-portal-compositing',
      'ui-chat-storytelling',
    ],
  )
  for (const c of cats) {
    assert.ok(c.count >= 1, `category ${c.id} should be non-empty`)
    assert.equal(mod.listAeWorkflows(c.id).length, c.count)
  }
  assert.equal(mod.AE_WORKFLOW_CATALOG.length, 22)
  const ids = new Set(mod.AE_WORKFLOW_CATALOG.map((w) => w.id))
  assert.equal(ids.size, 22)
})

test('AE_WORKFLOW_CATALOG includes 1000009989 (3D manga wall DOF) and 1000009766 (chibi checkerboard MV)', async () => {
  const mod = await import('../aesthetic-director.js')
  const w1 = mod.getAeWorkflow('3d-manga-wall-dof-mad')
  const w2 = mod.getAeWorkflow('chibi-checkerboard-squash-mv')
  assert.equal(w1.sourceRef, '1000009989.mp4')
  assert.equal(w1.category, '3d-camera-spatial')
  assert.equal(w2.sourceRef, '1000009766.mp4')
  assert.equal(w2.category, 'collage-graphic-layout')
})

import { listPresetCharacterSvgs, getPresetCharacterSvg } from '../presets/character-svgs.js'

test('preset character SVGs include all 7 AI squad characters + combined showcase', () => {
  const list = listPresetCharacterSvgs()
  assert.equal(list.length, 8)
  assert.ok(list.every(x => x.exists))
  const ds = getPresetCharacterSvg('DeepSeek')
  assert.ok(ds && ds.svg.includes('<svg') && ds.svg.includes('<path'))
})
