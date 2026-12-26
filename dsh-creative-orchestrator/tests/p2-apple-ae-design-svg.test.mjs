import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SPRING_PRESETS,
  DESIGN_PALETTES,
  solveSpring,
  evaluateCameraRig,
  buildGraphicDesignSpec,
  composeAppleMotionHtml,
} from '../lib/design-engineer.js'
import { createSvgRendererAdapter } from '../lib/svg-renderer.js'

test('design-engineer: spring solver, 2.5D Anti-AI-Camera rig, and Graphic Design Engineer spec', () => {
  assert.ok(SPRING_PRESETS.appleKeynote)
  assert.ok(SPRING_PRESETS.microsoftFluent)
  assert.ok(SPRING_PRESETS.kineticPop)
  assert.ok(DESIGN_PALETTES['apple-obsidian'])
  assert.ok(DESIGN_PALETTES['microsoft-fluent-ice'])

  assert.equal(solveSpring(0, SPRING_PRESETS.appleKeynote), 0)
  const mid = solveSpring(0.18, SPRING_PRESETS.kineticPop)
  const settled = solveSpring(2.0, SPRING_PRESETS.appleKeynote)
  assert.ok(mid > 0.2)
  assert.ok(Math.abs(settled - 1) < 0.01)

  const camIdle = evaluateCameraRig(2.5, 8, { popActive: false })
  const camPop = evaluateCameraRig(2.5, 8, { popActive: true })
  assert.ok(camIdle.zoom > 1.0)
  assert.notEqual(camIdle.panX, 0)
  assert.notEqual(camIdle.tiltDeg, 0)
  assert.equal(camIdle.backgroundPlane.blurPx, 0)
  assert.ok(camPop.backgroundPlane.blurPx > 4)
  assert.ok(camPop.backgroundPlane.scale < 1)

  const spec = buildGraphicDesignSpec({ topic: 'World Execute', style: 'apple-obsidian', springPreset: 'appleKeynote', durationSec: 12, bpm: 129, calloutCount: 3 })
  assert.equal(spec.role, 'graphic-design-engineer')
  assert.equal(spec.cameraGrammar.antiAiCamera, true)
  assert.equal(spec.popOutLayers.length, 3)

  const html = composeAppleMotionHtml({ title: 'TEST MOTION', durationSec: 3, fps: 30 })
  assert.ok(html.includes('window.renderFrame'))
  assert.ok(html.includes('fg-popout'))
  assert.ok(html.includes('blur('))
})

test('svg-renderer: supports gradients, glow/shadow filters, arcRing, bezierPath trim, and floatingCard', async () => {
  const adapter = createSvgRendererAdapter()
  const project = {
    width: 1280,
    height: 720,
    background: '#06080D',
    elements: [
      { type: 'arcRing', cx: 300, cy: 300, r: 60, progress: 0.75, glow: true, shadow: true },
      { type: 'bezierPath', d: 'M 100 100 C 200 50 300 150 400 100', pathLength: 360, trimStart: 0.1, trimEnd: 0.85, glow: true },
      { type: 'floatingCard', x: 500, y: 180, width: 320, height: 140, title: 'POP-OUT LAYER', subtitle: 'Independent zDepth' },
    ],
  }
  const val = await adapter.validate(project)
  assert.equal(val.ok, true, `validate errors: ${JSON.stringify(val.errors)}`)
  const out = await adapter.renderFrame(0.5, { project, fps: 30 })
  assert.equal(typeof out.content, 'string')
  const svg = out.content
  assert.ok(svg.includes('<defs>'))
  assert.ok(svg.includes('dsh-ae-glow'))
  assert.ok(svg.includes('dsh-ae-shadow'))
  assert.ok(svg.includes('stroke-dasharray'))
  assert.ok(svg.includes('POP-OUT LAYER'))
})
