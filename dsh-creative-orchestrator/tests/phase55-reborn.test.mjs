import test from 'node:test'
import assert from 'node:assert/strict'
import { deflateSync } from 'node:zlib'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

import {
  decodePngToRgba,
  auditPngBuffer,
  PIXEL_AUDIT_ERRORS,
} from '../lib/frame-pixel-audit.js'
import {
  runPreflightQualityPipeline,
  auditRenderedFrame,
} from '../lib/quality-pipeline.js'

function crc32(buf) {
  let c = 0xffffffff
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return (c ^ 0xffffffff) >>> 0
}

function makeChunk(type, data) {
  const t = Buffer.from(type, 'ascii')
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length, 0)
  const crcBuf = Buffer.alloc(4)
  crcBuf.writeUInt32BE(crc32(Buffer.concat([t, data])), 0)
  return Buffer.concat([len, t, data, crcBuf])
}

function encodeTestPngRgba(width, height, rgba) {
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(width, 0)
  ihdr.writeUInt32BE(height, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 6 // RGBA
  ihdr[10] = 0
  ihdr[11] = 0
  ihdr[12] = 0
  const raw = Buffer.alloc(height * (width * 4 + 1))
  for (let y = 0; y < height; y++) {
    raw[y * (width * 4 + 1)] = 0 // filter: None
    rgba.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4)
  }
  return Buffer.concat([sig, makeChunk('IHDR', ihdr), makeChunk('IDAT', deflateSync(raw)), makeChunk('IEND', Buffer.alloc(0))])
}

test('phase55: pure JS PNG decoder & auditPngBuffer catch real blackout PNG and pass balanced PNG', () => {
  const w = 16, h = 16
  const blackRgba = Buffer.alloc(w * h * 4)
  for (let i = 3; i < blackRgba.length; i += 4) blackRgba[i] = 255
  const blackPng = encodeTestPngRgba(w, h, blackRgba)

  const decoded = decodePngToRgba(blackPng)
  assert.equal(decoded.width, w)
  assert.equal(decoded.height, h)
  assert.equal(decoded.rgba.length, w * h * 4)

  const bAudit = auditPngBuffer(blackPng)
  assert.equal(bAudit.ok, false)
  assert.ok(bAudit.issues.some(i => i.code === PIXEL_AUDIT_ERRORS.BLACKOUT))

  const goodRgba = Buffer.alloc(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y * w + x) * 4
      const v = (x >= 4 && x <= 11 && y >= 4 && y <= 11) ? 215 : 30
      goodRgba[i] = v; goodRgba[i + 1] = v; goodRgba[i + 2] = v; goodRgba[i + 3] = 255
    }
  }
  const goodPng = encodeTestPngRgba(w, h, goodRgba)
  const gAudit = auditRenderedFrame({ pngBuffer: goodPng, minCenterEdgeDelta: 20 })
  assert.equal(gAudit.ok, true)
  assert.ok(gAudit.metrics.centerEdgeDelta > 100)
})

test('phase55: unified quality-pipeline enforces all gates in guided mode and warns in studio mode', () => {
  const badProject = {
    promptText: '四川宜宾宣传片：切换 ChatGPT 和 Gemini 网页端，用 3D 展示宜宾二字。',
    uiReferences: [
      { brand: 'chatgpt', sourceUrl: 'https://openai.com', sha256: 'same' },
      { brand: 'gemini', sourceUrl: 'https://gemini.google.com', sha256: 'same' },
    ],
    title3dSpec: {
      preset: 'kinetic-3d-title',
      extrude: 0.14,
      bevel: 0.025,
      description: 'shiny gold text with brown bokeh',
      easing: 'linear',
    },
    requireResearchBrief: true,
    html: '<div class="halftone-mask" style="opacity:0.8"></div>',
  }

  const guided = runPreflightQualityPipeline({ project: badProject, pipelineMode: 'guided' })
  assert.equal(guided.ok, false)
  assert.equal(guided.blocking, true)
  assert.ok(guided.errors.some(e => e.includes('UI_TEMPLATE_CLONE_DETECTED')))
  assert.ok(guided.errors.some(e => e.includes('LAZY_EXTRUDE_WORDART')))
  assert.ok(guided.errors.some(e => e.includes('RESEARCH_BRIEF_REQUIRED')))
  assert.ok(guided.errors.some(e => e.includes('excessive-halftone-overlay')))
  assert.equal(guided.recommended3dPreset.id, 'LiquidGlassHero')
  assert.ok(guided.suggestedRepos.length >= 1)

  const studio = runPreflightQualityPipeline({ project: badProject, pipelineMode: 'studio' })
  assert.equal(studio.ok, true)
  assert.equal(studio.blocking, false)
  assert.ok(studio.warnings.length >= 4)
})

test('phase55: all 4 version metadata files stay aligned to 3.0.0-phase55', () => {
  const repoRoot = resolve(new URL('../..', import.meta.url).pathname)
  const ver = '3.0.0-phase55'
  assert.equal(readFileSync(resolve(repoRoot, 'VERSION'), 'utf8').trim(), ver)
  assert.equal(readFileSync(resolve(repoRoot, 'dsh-creative-orchestrator/VERSION'), 'utf8').trim(), ver)
  assert.equal(JSON.parse(readFileSync(resolve(repoRoot, 'package.json'), 'utf8')).version, ver)
  assert.equal(JSON.parse(readFileSync(resolve(repoRoot, 'dsh-creative-orchestrator/package.json'), 'utf8')).version, ver)
})
