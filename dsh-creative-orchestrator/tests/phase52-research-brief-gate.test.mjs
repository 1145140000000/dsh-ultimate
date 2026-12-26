import test from 'node:test'
import assert from 'node:assert/strict'

import {
  RESEARCH_BRIEF_ERRORS,
  suggestReferenceRepos,
  verifyResearchBrief,
} from '../lib/research-brief-gate.js'
import { createChromiumWebGLRendererAdapter } from '../lib/chromium-webgl-renderer.js'
import { buildDynamicDirectorPrompt } from '../lib/rules-and-prompts.js'

function baseProject(extra = {}) {
  return {
    width: 1280,
    height: 720,
    fps: 30,
    durationFrames: 90,
    html: '<html><body><script>window.renderAt=()=>{}</script></body></html>',
    ...extra,
  }
}

test('phase52: suggestReferenceRepos pulls real matching GitHub/design repos from aesthetic-search-guide', () => {
  const glslRepos = suggestReferenceRepos('暗场棱镜 丁达尔 体积光 GLSL shader', { limit: 3 })
  assert.ok(glslRepos.length >= 1 && glslRepos.length <= 3)
  assert.ok(glslRepos.every(r => r.url.startsWith('https://')))

  const titleRepos = suggestReferenceRepos('现代 3D 文字动效 排版', { limit: 3 })
  assert.ok(titleRepos.length >= 1)
  assert.ok(titleRepos.every(r => r.url.startsWith('https://')))
})

test('phase52: verifyResearchBrief enforces bounded difficulties, valid URLs, and concrete params', () => {
  assert.equal(verifyResearchBrief(null).issues[0].code, RESEARCH_BRIEF_ERRORS.REQUIRED)

  const badBrief = {
    difficulties: [
      { topic: 'a', sources: [], adoptedParams: [] },
      {
        topic: 'b',
        sources: [
          { url: 'https://github.com/1' },
          { url: 'https://github.com/2' },
          { url: 'https://github.com/3' },
        ],
        adoptedParams: ['easing: expo-out'],
      },
      { topic: 'c', sources: [{ url: 'https://github.com/c' }], adoptedParams: ['lut: agx'] },
      { topic: 'd', sources: [{ url: 'https://github.com/d' }], adoptedParams: ['fps: 30'] },
    ],
  }
  const badRes = verifyResearchBrief(badBrief)
  assert.equal(badRes.ok, false)
  const codes = badRes.issues.map(i => i.code)
  assert.ok(codes.includes(RESEARCH_BRIEF_ERRORS.MAX_DIFFICULTIES_EXCEEDED))
  assert.ok(codes.includes(RESEARCH_BRIEF_ERRORS.SOURCE_URL_REQUIRED))
  assert.ok(codes.includes(RESEARCH_BRIEF_ERRORS.PARAMS_REQUIRED))
  assert.ok(codes.includes(RESEARCH_BRIEF_ERRORS.MAX_SOURCES_EXCEEDED))

  const goodBrief = {
    difficulties: [
      {
        topic: '棱镜暗场丁达尔体积光',
        sources: [{ url: 'https://github.com/MengTo/Skills', note: '侧掠主光与低密度体积雾' }],
        adoptedParams: ['directional-cone-light', 'low-density-fog-falloff', 'depth-layered-dust'],
        avoidPatterns: ['pure black starfield', 'static white dots'],
      },
    ],
  }
  const goodRes = verifyResearchBrief(goodBrief, { requireAvoidList: true })
  assert.equal(goodRes.ok, true)
  assert.equal(goodRes.summary.difficultyCount, 1)
  assert.equal(goodRes.summary.totalSources, 1)
  assert.equal(goodRes.summary.totalParams, 3)
})

test('phase52: chromium-webgl-renderer enforces researchBrief in guided mode and allows studio opt-in', async () => {
  const adapter = createChromiumWebGLRendererAdapter()

  // Missing required brief in guided mode -> BLOCKED
  const failRes = await adapter.validate(baseProject({
    pipelineMode: 'guided',
    requireResearchBrief: true,
  }))
  assert.equal(failRes.ok, false)
  assert.ok(failRes.errors.some(e => e.includes('RESEARCH_BRIEF_REQUIRED')))

  // Same project in studio mode -> ALLOWED
  const studioRes = await adapter.validate(baseProject({
    pipelineMode: 'studio',
    requireResearchBrief: true,
  }))
  assert.equal(studioRes.ok, true)

  // Valid brief in guided mode -> PASS
  const passRes = await adapter.validate(baseProject({
    pipelineMode: 'guided',
    requireResearchBrief: true,
    researchBrief: {
      difficulties: [
        {
          topic: '现代 3D 标题动效',
          sources: [{ url: 'https://github.com/sirdath/frontendmaxxing' }],
          adoptedParams: ['cubic-bezier(0.22, 1, 0.36, 1)', 'stagger: 80ms'],
        },
      ],
    },
  }))
  assert.equal(passRes.ok, true)

  const guidedPrompt = buildDynamicDirectorPrompt({ pipelineMode: 'guided' })
  assert.match(guidedPrompt, /researchBrief/)
})
