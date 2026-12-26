import test from 'node:test'
import assert from 'node:assert/strict'

import {
  PIPELINE_MODES,
  GUIDED_CORE_TOOLS,
  resolvePipelineMode,
  describePipelineMode,
} from '../lib/pipeline-mode.js'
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

test('phase51: pipeline-mode defaults to guided with compact 9-tool surface and supports studio opt-in', () => {
  assert.equal(resolvePipelineMode({}), PIPELINE_MODES.GUIDED)
  assert.equal(resolvePipelineMode({ pipelineMode: 'studio' }), PIPELINE_MODES.STUDIO)
  assert.ok(GUIDED_CORE_TOOLS.length <= 10)
  assert.equal(describePipelineMode('guided').enforceHardGates, true)
  assert.equal(describePipelineMode('studio').enforceHardGates, false)

  const guidedPrompt = buildDynamicDirectorPrompt({ pipelineMode: 'guided' })
  assert.match(guidedPrompt, /当前模式：严格流水线（guided/)
  assert.match(guidedPrompt, /黄金路径/)

  const studioPrompt = buildDynamicDirectorPrompt({ pipelineMode: 'studio' })
  assert.match(studioPrompt, /当前模式：自由工作站（studio/)
})

test('phase51: chromium-webgl-renderer physically blocks bad UI & WordArt in guided mode, allows in studio mode', async () => {
  const adapter = createChromiumWebGLRendererAdapter()

  // Legacy project without gate metadata remains 100% compatible
  const legacyRes = await adapter.validate(baseProject())
  assert.equal(legacyRes.ok, true)

  // Bad multi-brand UI + cheesy 3D WordArt in guided mode -> BLOCKED!
  const badProject = baseProject({
    promptText: '场景切换 ChatGPT、Gemini、DeepSeek 网页端。',
    uiReferences: [
      { brand: 'chatgpt', sourceUrl: 'https://openai.com', sha256: 'dup' },
      { brand: 'gemini', sourceUrl: 'https://gemini.google.com', sha256: 'dup' },
    ],
    title3dSpec: {
      preset: 'kinetic-3d-title',
      extrude: 0.14,
      bevel: 0.025,
      description: 'shiny gold text with brown bokeh',
      easing: 'linear',
    },
  })
  const guidedFail = await adapter.validate(badProject)
  assert.equal(guidedFail.ok, false)
  assert.ok(guidedFail.errors.some(e => e.includes('UI_REFERENCE_MISSING')))
  assert.ok(guidedFail.errors.some(e => e.includes('UI_TEMPLATE_CLONE_DETECTED')))
  assert.ok(guidedFail.errors.some(e => e.includes('LAZY_EXTRUDE_WORDART')))

  // Same project with explicit studio opt-in -> ALLOWED (non-blocking)
  const studioPass = await adapter.validate({ ...badProject, pipelineMode: 'studio' })
  assert.equal(studioPass.ok, true)

  // Valid sourced distinct UIs + modern 3D preset -> PASS in guided mode!
  const goodProject = baseProject({
    pipelineMode: 'guided',
    promptText: '场景切换 ChatGPT、Gemini、DeepSeek 网页端。',
    uiReferences: [
      { brand: 'chatgpt', sourceUrl: 'https://openai.com/chatgpt', sha256: 'h1' },
      { brand: 'gemini', sourceUrl: 'https://gemini.google.com', sha256: 'h2' },
      { brand: 'deepseek', sourceUrl: 'https://chat.deepseek.com', sha256: 'h3' },
    ],
    title3dSpec: {
      preset: 'LiquidGlassHero',
      description: 'frosted glass layers with subtle rim light',
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
    },
  })
  const guidedPass = await adapter.validate(goodProject)
  assert.equal(guidedPass.ok, true)
})
