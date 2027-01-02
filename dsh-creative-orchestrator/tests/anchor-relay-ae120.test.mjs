import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import {
  ANTI_MINIATURE_TERMS,
  DEFAULT_RELAY_THRESHOLDS,
  planAnchorFrames,
  buildRelayChain,
  validateRelayChain,
  buildStyleMasterSpec,
} from '../lib/anchor-relay.js'

const require = createRequire(import.meta.url)
const hw48cCjs = require('../../backend/hw48c-anchor-relay-routes.cjs')

test('planAnchorFrames: packaging/intro/outro excluded, landmarks inside narrative sampled, timeSec converted', () => {
  const res = planAnchorFrames({
    fps: 24,
    segments: [
      { id: 'intro-rise', kind: 'intro', startFrame: 0, endFrame: 47, label: '片头崛起' },
      { id: 'main-1', kind: 'narrative', startFrame: 48, endFrame: 239 },
      { id: 'main-2', kind: 'narrative', startFrame: 240, endFrame: 479 },
      { id: 'outro-freeze', kind: 'outro', startFrame: 480, endFrame: 527, label: '片尾定格' },
    ],
    landmarks: [
      { id: 'front-gate', frame: 96 },
      { id: 'mid-tower', timeSec: 7.5 },
      { id: 'in-packaging', frame: 12 },
      { id: 'outside-everything', frame: 9999 },
    ],
    minGapFrames: 12,
  })
  assert.equal(res.ok, true)
  assert.equal(res.engine, 'pure-js-planning')
  assert.deepEqual(res.excludedSegments.map((s) => s.id), ['intro-rise', 'outro-freeze'])
  assert.ok(res.excludedSegments.every((s) => typeof s.reason === 'string' && s.reason.length > 0))
  const frames = res.anchors.map((a) => a.frame)
  assert.deepEqual(frames, [48, 96, 180, 239, 479]) // 239(end)与240(start)落在minGap内合并，保留先到者（无地标优先）
  assert.ok(!frames.includes(12))
  assert.ok(!frames.includes(9999))
  const gate = res.anchors.find((a) => a.landmarkId === 'front-gate')
  assert.equal(gate.source, 'landmark')
  assert.equal(gate.segmentId, 'main-1')
  assert.equal(gate.timeSec, 4)
  const mid = res.anchors.find((a) => a.landmarkId === 'mid-tower')
  assert.equal(mid.source, 'landmark')
  assert.equal(mid.frame, 180)
  assert.equal(res.anchorCount, res.anchors.length)
})

test('planAnchorFrames: minGapFrames merging keeps landmark anchor over segment boundaries', () => {
  const res = planAnchorFrames({
    segments: [{ id: 's1', kind: 'narrative', startFrame: 0, endFrame: 100 }],
    landmarks: [{ id: 'near-start', frame: 5 }],
    minGapFrames: 12,
  })
  assert.equal(res.ok, true)
  assert.deepEqual(res.anchors.map((a) => a.frame), [5, 100])
  assert.equal(res.anchors[0].source, 'landmark')

  const dedup = planAnchorFrames({
    segments: [{ id: 's1', kind: 'narrative', startFrame: 10, endFrame: 10 }],
    landmarks: [{ id: 'lm', frame: 10 }],
  })
  assert.equal(dedup.anchors.length, 1)
  assert.equal(dedup.anchors[0].source, 'landmark')
})

test('planAnchorFrames: illegal inputs return ok:false without throwing', () => {
  assert.equal(planAnchorFrames(null).ok, false)
  assert.equal(planAnchorFrames({}).ok, false)
  assert.equal(planAnchorFrames({ segments: [] }).ok, false)
  assert.equal(planAnchorFrames({ segments: [{ id: 'x', kind: 'weird', startFrame: 0, endFrame: 10 }] }).ok, false)
  assert.equal(planAnchorFrames({ segments: [{ id: 'x', kind: 'narrative', startFrame: 10, endFrame: 5 }] }).ok, false)
  assert.equal(planAnchorFrames({ segments: [{ id: 'x', kind: 'narrative', startFrame: -1, endFrame: 5 }] }).ok, false)
  assert.equal(planAnchorFrames({ segments: [{ id: 'x', kind: 'narrative', startFrame: 0.5, endFrame: 5 }] }).ok, false)
  assert.equal(planAnchorFrames({ segments: [{ kind: 'narrative', startFrame: 0, endFrame: 5 }] }).ok, false)
  assert.equal(planAnchorFrames({ segments: [{ id: 'x', kind: 'narrative', startFrame: 0, endFrame: 5 }], landmarks: [{ id: 'l', frame: -3 }] }).ok, false)
})

test('buildRelayChain: adjacent anchors form clips and long gaps get relay inserts', () => {
  const res = buildRelayChain({ anchors: [{ frame: 0 }, { frame: 72 }, { frame: 300 }], clipDurationFrames: 72 })
  assert.equal(res.ok, true)
  assert.deepEqual(res.relayFrames, [144, 216, 288])
  assert.deepEqual(res.clips.map((c) => [c.startFrame, c.endFrame]), [[0, 72], [72, 144], [144, 216], [216, 288], [288, 300]])
  assert.ok(res.clips.every((c) => c.expectedEndEqualsNextStart === true))
  assert.ok(res.clips.every((c, i) => c.index === i))
  assert.equal(res.clips[1].endAnchor.source, 'relay-insert')
  assert.equal(res.clips[2].startAnchor.source, 'relay-insert')
  assert.equal(res.clipCount, res.clips.length)

  const byFrames = buildRelayChain({ frames: [100, 10, 10, 200], clipDurationFrames: 100 })
  assert.equal(byFrames.ok, true)
  assert.deepEqual(byFrames.clips.map((c) => c.startFrame), [10, 100])
  assert.deepEqual(byFrames.relayFrames, [])

  const exactStep = buildRelayChain({ frames: [0, 144], clipDurationFrames: 72 })
  assert.deepEqual(exactStep.relayFrames, [72])

  assert.equal(buildRelayChain({}).ok, false)
  assert.equal(buildRelayChain({ frames: [] }).ok, false)
  assert.equal(buildRelayChain({ frames: [-1] }).ok, false)
  assert.equal(buildRelayChain({ frames: [0], clipDurationFrames: 0 }).ok, false)
})

test('validateRelayChain: exact / similar / broken / unverifiable four states and verdict precedence', () => {
  const exact = validateRelayChain({ clips: [
    { index: 0, startHash: 'a', endHash: 'b' },
    { index: 1, startHash: 'b', endHash: 'c' },
  ] })
  assert.equal(exact.ok, true)
  assert.deepEqual(exact.links.map((l) => l.status), ['exact'])
  assert.equal(exact.links[0].similarity, 1)
  assert.equal(exact.verdict, 'pass')

  const similar = validateRelayChain({ clips: [
    { startHistogram: [3, 1], endHistogram: [3, 1] },
    { startHistogram: [2, 2], endHistogram: [9, 0] },
  ] })
  assert.equal(similar.links[0].status, 'similar')
  assert.ok(similar.links[0].similarity >= DEFAULT_RELAY_THRESHOLDS.minSimilarity)
  assert.ok(similar.links[0].similarity < 1)
  assert.equal(similar.verdict, 'pass')

  const brokenByHash = validateRelayChain({ clips: [
    { endHash: 'x' },
    { startHash: 'y' },
  ] })
  assert.deepEqual(brokenByHash.links.map((l) => l.status), ['broken'])
  assert.equal(brokenByHash.brokenLinks.length, 1)
  assert.equal(brokenByHash.verdict, 'fail')

  const brokenByHist = validateRelayChain({ clips: [
    { endHistogram: [10, 0] },
    { startHistogram: [0, 10] },
  ] })
  assert.equal(brokenByHist.links[0].status, 'broken')
  assert.ok(brokenByHist.links[0].similarity < 0.92)
  assert.equal(brokenByHist.verdict, 'fail')

  const unverifiable = validateRelayChain({ clips: [
    { startFrame: 0, endFrame: 72 },
    { startFrame: 72, endFrame: 144 },
  ] })
  assert.deepEqual(unverifiable.links.map((l) => l.status), ['unverifiable'])
  assert.equal(unverifiable.unverifiableLinks.length, 1)
  assert.equal(unverifiable.verdict, 'unverifiable')

  const mixed = validateRelayChain({ clips: [
    { endHash: 'a' },
    { startHash: 'b' },
    { startFrame: 72 },
  ] })
  assert.equal(mixed.verdict, 'fail')
  assert.equal(mixed.brokenLinks.length, 1)
  assert.equal(mixed.unverifiableLinks.length, 1)

  const single = validateRelayChain({ clips: [{ endHash: 'a' }] })
  assert.equal(single.verdict, 'pass')
  assert.equal(single.links.length, 0)

  assert.equal(validateRelayChain({}).ok, false)
  assert.equal(validateRelayChain({ clips: 'nope' }).ok, false)
  assert.equal(validateRelayChain({ clips: [], thresholds: { minSimilarity: 2 } }).ok, false)
})

test('validateRelayChain: hash mismatch falls back to histogram similarity', () => {
  const res = validateRelayChain({ clips: [
    { endHash: 'x', endHistogram: [4, 0] },
    { startHash: 'y', startHistogram: [4, 0] },
  ] })
  assert.equal(res.links[0].status, 'similar')
  assert.equal(res.links[0].similarity, 1)
})

test('buildStyleMasterSpec: dual-image lock merges anti-miniature terms deduped; missing ref errors', () => {
  assert.ok(ANTI_MINIATURE_TERMS.includes('miniature'))
  assert.ok(ANTI_MINIATURE_TERMS.includes('tilt-shift'))
  assert.ok(ANTI_MINIATURE_TERMS.includes('toy model'))
  assert.ok(ANTI_MINIATURE_TERMS.includes('diorama'))
  assert.ok(ANTI_MINIATURE_TERMS.some((t) => /微缩/.test(t)))
  assert.equal(DEFAULT_RELAY_THRESHOLDS.minSimilarity, 0.92)

  const res = buildStyleMasterSpec({
    styleMasterRef: 'style/master.png',
    compositionRef: 'comp/frame-096.png',
    stylePrompt: 'cinematic wide shot',
    negativePrompt: 'miniature, blurry, miniature',
    aspectRatio: '16:9',
  })
  assert.equal(res.ok, true)
  assert.deepEqual(res.spec.styleMaster, { ref: 'style/master.png', role: 'style' })
  assert.deepEqual(res.spec.composition, { ref: 'comp/frame-096.png', role: 'composition' })
  assert.equal(res.spec.dualImageLock, true)
  assert.equal(res.spec.imageModelRequired, true)
  assert.equal(res.spec.degraded, 'spec-only-no-image-model')
  const terms = res.spec.negativePrompt.split(',').map((s) => s.trim()).filter(Boolean)
  const lower = terms.map((s) => s.toLowerCase())
  assert.equal(new Set(lower).size, lower.length)
  for (const t of ANTI_MINIATURE_TERMS) assert.ok(lower.includes(t.toLowerCase()), t)
  assert.ok(lower.includes('blurry'))

  assert.equal(buildStyleMasterSpec({ compositionRef: 'c.png' }).ok, false)
  assert.equal(buildStyleMasterSpec({ styleMasterRef: 's.png' }).ok, false)
  assert.equal(buildStyleMasterSpec({ styleMasterRef: '', compositionRef: 'c.png' }).ok, false)
  assert.equal(buildStyleMasterSpec(null).ok, false)
})

test('CJS backend route hw48c matches ESM and enforces CSRF; mount order exposed', async () => {
  assert.equal(typeof hw48cCjs.createHw48cAnchorRelayRoutes, 'function')
  assert.equal(typeof hw48cCjs.planAnchorFrames, 'function')
  assert.equal(typeof hw48cCjs.buildRelayChain, 'function')
  assert.equal(typeof hw48cCjs.validateRelayChain, 'function')
  assert.equal(typeof hw48cCjs.buildStyleMasterSpec, 'function')

  const payload = {
    action: 'plan',
    segments: [
      { id: 'intro', kind: 'intro', startFrame: 0, endFrame: 23 },
      { id: 'main', kind: 'narrative', startFrame: 24, endFrame: 119 },
    ],
    landmarks: [{ id: 'gate', frame: 72 }],
  }
  assert.deepEqual(hw48cCjs.planAnchorFrames(payload), planAnchorFrames(payload))

  const route = hw48cCjs.createHw48cAnchorRelayRoutes({ csrfToken: 'secret-token' })
  function makeMockRes() {
    return { status: 0, headers: {}, body: '', writeHead(s, h) { this.status = s; this.headers = h }, end(b) { this.body = b } }
  }
  const getRes = makeMockRes()
  assert.equal(await route.handleRequest({ method: 'GET', headers: {} }, getRes, '/api/studio/anchor-relay'), true)
  assert.equal(getRes.status, 200)
  const getJson = JSON.parse(getRes.body)
  assert.deepEqual(getJson.actions, ['plan', 'build', 'validate', 'spec'])
  assert.equal(getJson.engine, 'pure-js-planning')

  const badRes = makeMockRes()
  await route.handleRequest({ method: 'POST', headers: {} }, badRes, '/api/studio/anchor-relay')
  assert.equal(badRes.status, 403)

  const { Readable } = await import('node:stream')
  const req = Readable.from([Buffer.from(JSON.stringify(payload))])
  req.method = 'POST'
  req.headers = { 'x-dsh-csrf-token': 'secret-token' }
  const postRes = makeMockRes()
  await route.handleRequest(req, postRes, '/api/studio/anchor-relay')
  assert.equal(postRes.status, 200)
  assert.equal(JSON.parse(postRes.body).anchorCount, planAnchorFrames(payload).anchorCount)

  const badActionReq = Readable.from([Buffer.from(JSON.stringify({ action: 'nope' }))])
  badActionReq.method = 'POST'
  badActionReq.headers = { 'x-dsh-csrf-token': 'secret-token' }
  const badActionRes = makeMockRes()
  await route.handleRequest(badActionReq, badActionRes, '/api/studio/anchor-relay')
  assert.equal(badActionRes.status, 400)
  assert.equal(JSON.parse(badActionRes.body).ok, false)
})
