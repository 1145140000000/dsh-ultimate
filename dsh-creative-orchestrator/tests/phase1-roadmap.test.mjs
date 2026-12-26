import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

import { resolveTransitionConflictPolicy, KIRO_HARD_CUT_TO_AE_MAP } from '../lib/ae-smooth-transitions.js'
import {
  ensureSelfLearningDirs,
  saveLearningNote,
  listLearningNotes,
  readLearningNote,
} from '../lib/self-learning-store.js'
import {
  OFFICIAL_KAZUMI_RULES_REPO,
  validateKazumiRule,
  validateAudioSourcePlugin,
  evaluateAutoMusicPolicy,
  classifyVideoPlatformUrl,
  buildSafeVideoParseCommand,
  createMediaSourceRegistry,
} from '../lib/media-sources.js'
import { buildAestheticSearchGuide, CROSS_END_AI_POLICY } from '../lib/aesthetic-search-guide.js'
import { getEffectsShowcaseCatalog, buildEffectsShowcaseHtml } from '../lib/effects-showcase.js'
import { STUDIO_RULE_TOGGLES, startCreativeWebUiServer } from '../lib/webui-server.js'

test('KIRO hard-cut vs AE smooth transition conflict resolver', () => {
  const replaced = resolveTransitionConflictPolicy({ transitionId: 'glitch-slice', preferSmoothAe: true })
  assert.equal(replaced.conflictDetected, true)
  assert.equal(replaced.resolvedId, KIRO_HARD_CUT_TO_AE_MAP['glitch-slice'])

  const kept = resolveTransitionConflictPolicy({ transitionId: 'whip-pan', preferSmoothAe: false })
  assert.equal(kept.conflictDetected, true)
  assert.equal(kept.resolvedId, 'whip-pan')

  const clean = resolveTransitionConflictPolicy({ transitionId: 'ae3dCameraWhip', preferSmoothAe: true })
  assert.equal(clean.conflictDetected, false)
  assert.equal(clean.resolvedId, 'ae3dCameraWhip')
})

test('self-learning store manages categorized .md notes and never auto-injects into context', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'dsh-learn-'))
  t.after(() => rm(dir, { recursive: true, force: true }))

  const dirs = await ensureSelfLearningDirs(dir)
  assert.equal(dirs.ok, true)
  assert.ok(dirs.categories.includes('aesthetic'))
  assert.ok(dirs.categories.includes('reference-videos'))

  const saved = await saveLearningNote({
    dataRoot: dir,
    category: 'visual-effects',
    title: '黑白闪烁冲击动画逻辑',
    summary: '在鼓点停顿处触发 2-3 帧黑白反色闪动提升冲击力。',
    webFindings: ['Motionographer 案例常用 2 帧高对比反色帧'],
    parameters: { strobeFrames: 2, contrast: 1.8 },
    tags: ['AE', 'impact'],
    date: '2026-12-18',
  })
  assert.equal(saved.ok, true)
  assert.equal(saved.injectIntoPromptContext, false)

  const list = await listLearningNotes({ dataRoot: dir, category: 'visual-effects' })
  assert.equal(list.count, 1)
  assert.equal(list.injectIntoPromptContext, false)

  const read = await readLearningNote({ dataRoot: dir, relativePath: saved.relativePath })
  assert.ok(read.content.includes('黑白闪烁冲击动画逻辑'))
  assert.equal(read.injectIntoPromptContext, false)

  await assert.rejects(() => readLearningNote({ dataRoot: dir, relativePath: '../secret.md' }))
})

test('media-sources validates KazumiRules, MusicFree/LX plugins, auto-music mutex, and video parsers', () => {
  assert.equal(OFFICIAL_KAZUMI_RULES_REPO.repoUrl, 'https://github.com/Predidit/KazumiRules')

  const validRule = validateKazumiRule({
    type: 'anime',
    name: 'sample',
    version: '1.0',
    api: 5,
    baseURL: 'https://example.com/',
    searchURL: 'https://example.com/search?wd=@keyword',
    searchList: '//li',
    searchName: '//a/text()',
    searchResult: '//a',
  })
  assert.equal(validRule.ok, true)

  const badRule = validateKazumiRule({ name: 'broken', baseURL: 'http://insecure.example.com' })
  assert.equal(badRule.ok, false)

  const src = validateAudioSourcePlugin({ format: 'lx-music', name: 'CustomLX', sourceUrl: 'https://example.com/lx.js' })
  assert.equal(src.ok, true)

  assert.equal(evaluateAutoMusicPolicy({ autoMusicEnabled: true, userUploadedAudio: true }).allowed, false)
  assert.equal(evaluateAutoMusicPolicy({ autoMusicEnabled: true, userSpecifiedMusic: true }).allowed, false)
  assert.equal(evaluateAutoMusicPolicy({ autoMusicEnabled: true }).allowed, true)

  assert.equal(classifyVideoPlatformUrl('https://www.bilibili.com/video/BV1xx').platform, 'bilibili')
  assert.equal(classifyVideoPlatformUrl('https://www.douyin.com/video/123').platform, 'douyin')
  assert.equal(classifyVideoPlatformUrl('https://www.tiktok.com/@a/video/123').platform, 'tiktok')
  assert.equal(classifyVideoPlatformUrl('https://youtu.be/abc').platform, 'youtube')
  assert.equal(classifyVideoPlatformUrl('https://evil.example.com/x').ok, false)

  const cmd = buildSafeVideoParseCommand({ url: 'https://youtu.be/abc', outputDir: '../escape' })
  assert.equal(cmd.ok, true)
  assert.equal(cmd.shell, false)

  const reg = createMediaSourceRegistry()
  assert.equal(reg.removeKazumiRepo('kazumi-official').ok, false)
  assert.equal(reg.addAudioSource({ format: 'musicfree', name: 'Demo' }).ok, true)
  assert.equal(reg.snapshot().audioSources.length, 3)
})

test('effects-showcase and aesthetic-search-guide expose complete catalogs and rules', () => {
  const catalog = getEffectsShowcaseCatalog()
  assert.equal(catalog.ok, true)
  assert.ok(catalog.counts.fxLibrary >= 23)
  assert.ok(catalog.counts.shaders >= 6)
  assert.ok(catalog.counts.transitions >= 6)

  const html = buildEffectsShowcaseHtml()
  assert.ok(html.includes('特效与视觉示例库'))
  assert.ok(html.includes('黑白闪烁冲击动画'))

  const guide = buildAestheticSearchGuide({ comprehensive: true, hasRealLocation: true })
  assert.equal(guide.workflow.length, 5)
  assert.equal(guide.streetViewPriority[0].source, 'Google Maps / 3D Street View')
  assert.equal(CROSS_END_AI_POLICY.sessionTurnWindow.min, 15)
  assert.equal(CROSS_END_AI_POLICY.sessionTurnWindow.max, 30)
  assert.equal(CROSS_END_AI_POLICY.gptRules.maxUploadImagesPerMessage, 2)
  assert.equal(CROSS_END_AI_POLICY.gptRules.storageLimitMb, 500)
  assert.equal(CROSS_END_AI_POLICY.imageGenerationRules.animeModel.dailyQuota, 2)
})

test('main Web UI serves /showcase and Phase-1 APIs with new rule toggles', async t => {
  assert.ok(STUDIO_RULE_TOGGLES.autoMusicSelect)
  assert.ok(STUDIO_RULE_TOGGLES.comprehensiveWebSearch)
  assert.ok(STUDIO_RULE_TOGGLES.selfLearningEnabled)
  assert.ok(STUDIO_RULE_TOGGLES.preferAeSmoothTransitions)

  const dir = await mkdtemp(join(tmpdir(), 'dsh-ui-p1-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  const srv = await startCreativeWebUiServer({ dataRoot: dir, port: 0, createDashboardBridge: () => ({}) })
  t.after(() => srv.close())

  const base = `http://127.0.0.1:${srv.port}`
  const showcaseRes = await fetch(`${base}/showcase`)
  assert.equal(showcaseRes.status, 200)
  assert.ok((await showcaseRes.text()).includes('特效与视觉示例库'))

  const srcRes = await (await fetch(`${base}/api/studio/sources?userUploadedAudio=1&classifyUrl=${encodeURIComponent('https://youtu.be/abc')}`)).json()
  assert.equal(srcRes.ok, true)
  assert.equal(srcRes.kazumiRepos[0].repoUrl, 'https://github.com/Predidit/KazumiRules')
  assert.equal(srcRes.autoMusicPolicy.allowed, false)
  assert.equal(srcRes.classifiedUrl.platform, 'youtube')

  const learnRes = await (await fetch(`${base}/api/studio/learning`)).json()
  assert.equal(learnRes.ok, true)
  assert.equal(learnRes.injectIntoPromptContext, false)

  const atomRes = await (await fetch(`${base}/api/studio/atomstudy`)).json()
  assert.equal(atomRes.integratedIntoMainWebUi, true)
  assert.equal(atomRes.separateWebUiDisabled, true)
})
