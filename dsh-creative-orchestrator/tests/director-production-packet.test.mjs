import test from 'node:test'
import assert from 'node:assert/strict'
import { buildDirectorPlan, matchDirectorShotsToAssets, buildDirectorProductionPacket } from '../lib/director.js'

test('director asset matching is explainable and only uses supplied metadata', () => {
  const plan = buildDirectorPlan({ topic: 'ocean whale', durationSec: 12, fps: 24, beats: [{ name: 'Whale in ocean', job: 'ocean whale reveal', metaphor: 'whale', ratio: 1 }] })
  const match = matchDirectorShotsToAssets(plan, [
    { id: 'asset-whale', kind: 'video', title: 'Blue whale ocean footage', tags: ['whale', 'ocean'], license: 'licensed' },
    { id: 'asset-city', kind: 'video', title: 'City skyline', tags: ['city'] },
  ])
  assert.equal(match.matches[0].candidates[0].assetId, 'asset-whale')
  assert.ok(match.matches[0].candidates[0].matchedTerms.includes('whale'))
  assert.equal(match.automaticAssetSelection, false)
})

test('production packet keeps asset bindings and approval gates pending', () => {
  const plan = buildDirectorPlan({ topic: 'forest', durationSec: 10, fps: 30 })
  const packet = buildDirectorProductionPacket(plan, [{ id: 'forest-1', kind: 'video', title: 'forest trees', tags: ['forest'] }])
  assert.equal(packet.readiness.readyForTimelineAssembly, false)
  assert.ok(packet.shotCards.every(shot => shot.assetBinding === null && shot.status === 'awaiting-asset-selection'))
  assert.equal(packet.claims.timelineAssembled, false)
})

test('director assigns deterministic non-repeating visual grammar and internal change beats', () => {
  const input = { topic: 'visual story', durationSec: 100, fps: 30 }
  const a = buildDirectorPlan(input)
  const b = buildDirectorPlan(input)
  assert.deepEqual(a.shots.map(shot => shot.visualGrammar), b.shots.map(shot => shot.visualGrammar))
  assert.equal(new Set(a.shots.map(shot => shot.visualGrammar.mode)).size, a.shots.length)
  assert.ok(a.shots.every(shot => shot.visualTask && shot.visualChangePlan.length >= 2))
  assert.ok(a.shots.some(shot => shot.visualGrammar.mode === 'full-bleed-footage'))
})

test('production packet exposes visual directives and keeps diversity audit separate from rendered-pixel claims', () => {
  const plan = buildDirectorPlan({ topic: 'varied', durationSec: 60, fps: 30 })
  const packet = buildDirectorProductionPacket(plan, [])
  assert.equal(packet.schemaVersion, 2)
  assert.equal(packet.visualDiversity.verdict, 'pass')
  assert.equal(packet.renderDirectives.consumePerShotVisualGrammar, true)
  assert.equal(packet.visualDiversity.claims.renderedPixelsInspected, false)
})

test('visual diversity audit blocks repetitive custom shot grammar', async () => {
  const { auditDirectorVisualDiversity } = await import('../lib/director.js')
  const repeated = Array.from({ length: 5 }, (_, index) => ({
    id: `S${index + 1}`, startSec: index * 15, endSec: (index + 1) * 15,
    visualTask: 'show the idea', visualChangePlan: [{ atRatio: 0.3, action: 'text fades' }, { atRatio: 0.7, action: 'text scales' }],
    visualGrammar: { mode: 'hero-typography' },
  }))
  const audit = auditDirectorVisualDiversity(repeated)
  assert.equal(audit.verdict, 'fail')
  assert.ok(audit.issues.some(issue => issue.code === 'VISUAL_MODE_VARIETY_LOW'))
  assert.ok(audit.issues.some(issue => issue.code === 'VISUAL_MODE_REPEAT_RUN'))
  assert.equal(audit.claims.renderedPixelsInspected, false)
})

test('visual diversity audit catches a reused background even when the named visual modes differ', async () => {
  const { auditDirectorVisualDiversity } = await import('../lib/director.js')
  const plan = buildDirectorPlan({ durationSec: 90, fps: 30 })
  const repeatedBackground = plan.shots.map((shot, index) => ({
    ...shot,
    visualGrammar: { ...shot.visualGrammar, backgroundFamily: 'same-particle-background', composition: `layout-${index}` },
  }))
  const audit = auditDirectorVisualDiversity(repeatedBackground)
  assert.ok(audit.issues.some(issue => issue.code === 'BACKGROUND_FAMILY_REPEAT_RUN'))
})

test('3-minute director plan auto-scales to 12 distinct visual modes with infoHierarchy and internal changes', () => {
  const plan = buildDirectorPlan({ topic: '3-min deep dive', durationSec: 180, fps: 24 })
  assert.equal(plan.shots.length, 12)
  assert.equal(plan.rendererContract.frames, 4320)
  assert.equal(new Set(plan.shots.map(shot => shot.visualGrammar.mode)).size, 12)
  assert.ok(plan.shots.every(shot => shot.infoHierarchy?.layoutZone && shot.visualChangePlan.length >= 4))
  const packet = buildDirectorProductionPacket(plan, [])
  assert.equal(packet.visualDiversity.verdict, 'pass')
})

test('visual diversity audit catches text-card/particle overuse and low shot density in long videos', async () => {
  const { auditDirectorVisualDiversity } = await import('../lib/director.js')
  const repetitiveLong = Array.from({ length: 5 }, (_, index) => ({
    id: `SC0${index + 1}`,
    startSec: index * 36,
    endSec: (index + 1) * 36,
    visualTask: 'display lyrics card',
    visualChangePlan: [{ atRatio: 0.3, action: 'fade in' }, { atRatio: 0.7, action: 'fade out' }],
    visualGrammar: { mode: 'hero-typography', backgroundFamily: 'graphic-field', subjectTreatment: 'type-as-subject', composition: 'centered' },
    infoHierarchy: { layoutZone: 'center-anchor' },
  }))
  const audit = auditDirectorVisualDiversity(repetitiveLong)
  assert.equal(audit.verdict, 'fail')
  assert.ok(audit.issues.some(issue => issue.code === 'TEXT_CARD_PARTICLE_OVERUSE'))
  assert.ok(audit.issues.some(issue => issue.code === 'SHOT_DENSITY_TOO_LOW'))
  assert.ok(audit.issues.some(issue => issue.code === 'INFO_HIERARCHY_MONOTONY'))
})
