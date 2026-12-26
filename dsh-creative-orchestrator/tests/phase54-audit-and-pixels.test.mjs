import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import { auditRenderSources } from '../lib/render-source-audit.js'
import { PIXEL_AUDIT_ERRORS, auditFrameRgba } from '../lib/frame-pixel-audit.js'

test('phase54: render-source-audit stops false-positiving on vignettes and volumetric prism scenes', () => {
  const vignetteHtml = '<div style="position:fixed;inset:0;background:rgba(0,0,0,0.45);pointer-events:none"></div>'
  const res1 = auditRenderSources({ html: vignetteHtml })
  assert.equal(res1.ok, true)

  const prismHtml = `
    <style>body{position:fixed;inset:0;background:#000}</style>
    <script>const effect = "volumetric prism god-ray Tyndall dust particles";</script>
  `
  const res2 = auditRenderSources({ html: prismHtml })
  assert.equal(res2.ok, true)
})

test('phase54: render-source-audit catches near-black bypass, gold bevel, and excessive halftone', () => {
  const bypassHtml = '<style>body{background:#020202}</style><script>const stars = true;</script>'
  const r1 = auditRenderSources({ html: bypassHtml })
  assert.equal(r1.ok, false)
  assert.ok(r1.findings.some(f => f.ruleId === 'pure-black-starfield'))

  const goldHtml = '<script>const title = { color: "#d4af37", extrude: 0.14, bevel: 0.03 };</script>'
  const r2 = auditRenderSources({ html: goldHtml })
  assert.equal(r2.ok, false)
  assert.ok(r2.findings.some(f => f.ruleId === 'heavy-gold-bevel-title' && f.severity === 'high'))

  const halftoneHtml = '<div class="halftone-mask" style="opacity:0.8"></div>'
  const r3 = auditRenderSources({ html: halftoneHtml })
  assert.equal(r3.ok, false)
  assert.ok(r3.findings.some(f => f.ruleId === 'excessive-halftone-overlay' && f.severity === 'high'))
})

test('phase54: frame-pixel-audit detects blackout, low contrast, and passes balanced frame', () => {
  const w = 16, h = 16
  const black = new Uint8Array(w * h * 4)
  for (let i = 3; i < black.length; i += 4) black[i] = 255
  const bRes = auditFrameRgba({ width: w, height: h, rgba: black })
  assert.equal(bRes.ok, false)
  assert.ok(bRes.issues.some(i => i.code === PIXEL_AUDIT_ERRORS.BLACKOUT))
  assert.ok(bRes.issues.some(i => i.code === PIXEL_AUDIT_ERRORS.LOW_CONTRAST))

  const flat = new Uint8Array(w * h * 4)
  for (let i = 0; i < flat.length; i += 4) { flat[i] = 128; flat[i + 1] = 128; flat[i + 2] = 128; flat[i + 3] = 255 }
  const fRes = auditFrameRgba({ width: w, height: h, rgba: flat, minCenterEdgeDelta: 10 })
  assert.equal(fRes.ok, false)
  assert.ok(fRes.issues.some(i => i.code === PIXEL_AUDIT_ERRORS.LOW_CONTRAST))
  assert.ok(fRes.issues.some(i => i.code === PIXEL_AUDIT_ERRORS.FLAT_OVERLAY))

  // Balanced scene: dark studio edge + bright center subject
  const good = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const inCenter = x >= 4 && x <= 11 && y >= 4 && y <= 11
      const v = inCenter ? 210 : 28
      good[i] = v; good[i + 1] = v; good[i + 2] = v; good[i + 3] = 255
    }
  }
  const gRes = auditFrameRgba({ width: w, height: h, rgba: good, minCenterEdgeDelta: 20 })
  assert.equal(gRes.ok, true)
  assert.ok(gRes.metrics.centerEdgeDelta > 100)
})

test('phase54: all root and orchestrator version metadata stay aligned', () => {
  const repoRoot = resolve(new URL('../..', import.meta.url).pathname)
  const rootVer = readFileSync(resolve(repoRoot, 'VERSION'), 'utf8').trim()
  const orchVer = readFileSync(resolve(repoRoot, 'dsh-creative-orchestrator/VERSION'), 'utf8').trim()
  const rootPkg = JSON.parse(readFileSync(resolve(repoRoot, 'package.json'), 'utf8'))
  const orchPkg = JSON.parse(readFileSync(resolve(repoRoot, 'dsh-creative-orchestrator/package.json'), 'utf8'))
  assert.equal(rootVer, orchVer)
  assert.equal(rootPkg.version, rootVer)
  assert.equal(orchPkg.version, rootVer)
})
