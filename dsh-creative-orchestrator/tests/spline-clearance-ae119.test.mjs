import test from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import {
  DEFAULT_CLEARANCE,
  sampleCatmullRom,
  heightAt,
  checkSplineClearance,
} from '../lib/spline-clearance.js'

const require = createRequire(import.meta.url)
const hw48bCjs = require('../../backend/hw48b-spline-clearance-routes.cjs')

test('sampleCatmullRom: exact endpoints, finite intermediate orientation/speed, and lookAt interpolation', () => {
  const cps = [
    { position: [0, 5, 0], lookAt: [10, 2, 0] },
    { position: [10, 7, 5], lookAt: [10, 2, 5] },
    { position: [20, 6, 12], lookAt: [20, 3, 10] },
  ]
  const frames = sampleCatmullRom(cps, { fps: 24, durationSec: 1 })
  assert.equal(frames.length, 24)
  assert.deepEqual(frames[0].position, [0, 5, 0])
  assert.deepEqual(frames[frames.length - 1].position, [20, 6, 12])
  assert.deepEqual(frames[0].lookAt, [10, 2, 0])
  assert.deepEqual(frames[frames.length - 1].lookAt, [20, 3, 10])

  for (const f of frames) {
    assert.ok(Number.isFinite(f.yawDeg))
    assert.ok(Number.isFinite(f.pitchDeg))
    assert.ok(Number.isFinite(f.speed) && f.speed >= 0)
    const norm = Math.hypot(f.tangent[0], f.tangent[1], f.tangent[2])
    assert.ok(Math.abs(norm - 1) < 1e-9)
    assert.ok(Array.isArray(f.lookAt) && f.lookAt.every(Number.isFinite))
  }
  assert.equal(frames[0].speed, frames[1].speed)

  const noLookAtFrames = sampleCatmullRom([[0, 1, 2], [5, 3, 4]], { samplesPerSegment: 10 })
  assert.equal(noLookAtFrames.length, 11)
  assert.deepEqual(noLookAtFrames[0].position, [0, 1, 2])
  assert.deepEqual(noLookAtFrames[10].position, [5, 3, 4])
  assert.equal(noLookAtFrames[5].lookAt, null)
})

test('heightAt: null when omitted, analytic formula exact, grid bilinear + edge clamping', () => {
  assert.equal(heightAt(null, 3, 4), null)
  assert.equal(heightAt(undefined, 3, 4), null)

  const analytic = {
    type: 'analytic',
    base: 2.5,
    amplitude: 1.5,
    frequencyX: 0.5,
    frequencyZ: 0.25,
    phase: 0.3,
  }
  const expectedAnalytic = 2.5 + 1.5 * Math.sin(4 * 0.5 + 0.3) * Math.cos(8 * 0.25)
  assert.ok(Math.abs(heightAt(analytic, 4, 8) - expectedAnalytic) < 1e-12)

  const grid = {
    type: 'grid',
    origin: [10, 20],
    cellSize: 2,
    rows: [
      [1, 3],
      [5, 7],
    ],
  }
  assert.equal(heightAt(grid, 10, 20), 1)
  assert.equal(heightAt(grid, 12, 20), 3)
  assert.equal(heightAt(grid, 10, 22), 5)
  assert.equal(heightAt(grid, 12, 22), 7)
  assert.ok(Math.abs(heightAt(grid, 11, 21) - 4) < 1e-12)
  // Clamping out of bounds
  assert.equal(heightAt(grid, -100, -100), 1)
  assert.equal(heightAt(grid, 100, 100), 7)
})

test('checkSplineClearance: detects landmark sphere collision with quantitative suggestions', () => {
  const res = checkSplineClearance({
    controlPoints: [
      [0, 5, 0],
      [10, 5, 0],
      [20, 5, 0],
    ],
    frameCount: 21,
    fps: 24,
    minClearance: 1.5,
    landmarks: [
      { id: 'central-orb', center: [10, 5, 0], radius: 2.5 },
    ],
  })

  assert.equal(res.ok, true)
  assert.equal(res.engine, 'pure-js-geometry')
  assert.equal(res.blenderRender, false)
  assert.equal(res.verdict, 'fail')
  assert.ok(res.summary.collisionFrames > 0)
  assert.ok(res.summary.worstClearance < 0)
  assert.ok(res.badFrames.length > 0)

  const worst = res.badFrames.find((b) => b.frame === res.summary.worstFrame)
  assert.ok(worst)
  assert.ok(worst.flags.includes('collision'))
  assert.equal(worst.nearestObstacle.kind, 'landmark')
  assert.equal(worst.nearestObstacle.id, 'central-orb')
  assert.ok(Array.isArray(worst.suggestions) && worst.suggestions.length > 0)
  assert.ok(worst.suggestions.some((s) => /\d+\.\d{2}/.test(s)))
})

test('checkSplineClearance: detects too-close frames and AABB/cylinder/water/terrain clearances', () => {
  const res = checkSplineClearance({
    controlPoints: [
      [0, 2.0, 0],
      [10, 2.0, 0],
    ],
    frameCount: 11,
    waterLevel: 1.2,
    minClearance: 1.5,
    landmarks: [
      { id: 'box-1', min: [4, 0, 3], max: [6, 4, 5] },
      { id: 'pillar-1', position: [8, 6], height: 4, radius: 1 },
    ],
  })

  assert.equal(res.ok, true)
  assert.equal(res.verdict, 'fail')
  assert.equal(res.summary.collisionFrames, 0)
  assert.equal(res.summary.tooCloseFrames, 11)
  assert.ok(Math.abs(res.summary.worstClearance - 0.8) < 1e-9)
  assert.ok(res.badFrames[0].flags.includes('too-close'))
  assert.equal(res.badFrames[0].nearestObstacle.kind, 'water')
  assert.ok(res.badFrames[0].suggestions[0].includes('0.70'))
})

test('checkSplineClearance: clean trajectory passes', () => {
  const res = checkSplineClearance({
    controlPoints: [
      [0, 12, 0],
      [10, 14, 5],
      [20, 13, 10],
    ],
    frameCount: 15,
    waterLevel: 0,
    heightfield: {
      type: 'analytic',
      base: 1,
      amplitude: 2,
      frequencyX: 0.1,
      frequencyZ: 0.1,
    },
    landmarks: [
      { id: 'tower', position: [10, 5], height: 6, radius: 2 },
    ],
  })

  assert.equal(res.ok, true)
  assert.equal(res.engine, 'pure-js-geometry')
  assert.equal(res.blenderRender, false)
  assert.equal(res.minClearance, DEFAULT_CLEARANCE)
  assert.equal(res.verdict, 'pass')
  assert.equal(res.badFrames.length, 0)
  assert.equal(res.summary.collisionFrames, 0)
  assert.equal(res.summary.tooCloseFrames, 0)
  assert.ok(res.summary.pathLength > 20)
  assert.ok(res.summary.avgSpeed > 0)
  assert.ok(res.summary.maxSpeed >= res.summary.avgSpeed)
})

test('checkSplineClearance: invalid inputs return ok:false without throwing', () => {
  assert.equal(checkSplineClearance(null).ok, false)
  assert.equal(checkSplineClearance({ controlPoints: [[0, 0, 0]] }).ok, false)
  assert.equal(checkSplineClearance({ controlPoints: [[0, NaN, 0], [1, 2, 3]] }).ok, false)
  assert.equal(checkSplineClearance({ controlPoints: [[0, 0, 0], [1, 2, 3]], frameCount: 1 }).ok, false)
  assert.equal(
    checkSplineClearance({
      controlPoints: [[0, 5, 0], [10, 5, 0]],
      landmarks: [{ id: 'bad', center: [0, 0, 0], radius: -1 }],
    }).ok,
    false
  )
  assert.equal(
    checkSplineClearance({
      controlPoints: [[0, 5, 0], [10, 5, 0]],
      landmarks: [{ id: 'bad-aabb', min: [5, 0, 0], max: [2, 1, 1] }],
    }).ok,
    false
  )
  assert.equal(
    checkSplineClearance({
      controlPoints: [[0, 5, 0], [10, 5, 0]],
      heightfield: { type: 'unknown' },
    }).ok,
    false
  )
})

test('CJS backend route hw48b matches ESM checkSplineClearance and enforces CSRF', async () => {
  const route = hw48bCjs.createHw48bSplineClearanceRoutes({ csrfToken: 'secret-token' })

  function makeMockRes() {
    return {
      status: 0,
      headers: {},
      body: '',
      writeHead(s, h) {
        this.status = s
        this.headers = h
      },
      end(b) {
        this.body = b
      },
    }
  }

  // GET metadata
  const getRes = makeMockRes()
  const handledGet = await route.handleRequest({ method: 'GET', headers: {} }, getRes, '/api/studio/spline-clearance')
  assert.equal(handledGet, true)
  assert.equal(getRes.status, 200)
  const getJson = JSON.parse(getRes.body)
  assert.equal(getJson.ok, true)
  assert.equal(getJson.engine, 'pure-js-geometry')
  assert.equal(getJson.blenderRender, false)
  assert.equal(getJson.defaultMinClearance, 1.5)

  // POST without CSRF -> 403
  const badCsrfRes = makeMockRes()
  await route.handleRequest({ method: 'POST', headers: {} }, badCsrfRes, '/api/studio/spline-clearance')
  assert.equal(badCsrfRes.status, 403)

  // POST with valid CSRF & body -> 200 matching ESM
  const payload = {
    controlPoints: [[0, 5, 0], [10, 5, 0]],
    frameCount: 5,
    landmarks: [{ id: 'orb', center: [5, 5, 0], radius: 2 }],
  }
  const { Readable } = await import('node:stream')
  const postReq = Readable.from([Buffer.from(JSON.stringify(payload))])
  postReq.method = 'POST'
  postReq.headers = { 'x-dsh-csrf-token': 'secret-token' }
  const postRes = makeMockRes()
  await route.handleRequest(postReq, postRes, '/api/studio/spline-clearance')
  assert.equal(postRes.status, 200)
  const cjsOut = JSON.parse(postRes.body)
  const esmOut = checkSplineClearance(payload)
  assert.equal(cjsOut.verdict, esmOut.verdict)
  assert.equal(cjsOut.summary.collisionFrames, esmOut.summary.collisionFrames)
  assert.equal(cjsOut.summary.worstClearance, esmOut.summary.worstClearance)
})
