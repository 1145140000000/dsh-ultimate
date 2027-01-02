import test from 'node:test'
import assert from 'node:assert/strict'
import {
  SFX_TIMELINE_CONSTRAINTS,
  planSfxTimeline,
} from '../lib/sfx-timeline-planner.js'

test('sync alignment places the sync point exactly on the action time', () => {
  const result = planSfxTimeline({
    shots: [{
      id: 'shot-1',
      actionTimeSec: 5,
      sfx: [{
        id: 'hit',
        alignment: 'sync',
        syncPointSec: 0.25,
        durationSec: 0.5,
        timelineGainDb: -12,
        sourceLoudnessLufs: -18,
      }],
    }],
  })

  assert.equal(result.status, 'ok')
  assert.equal(result.placements[0].startSec, 4.75)
  assert.equal(
    result.placements[0].startSec + result.placements[0].syncPointSec,
    5,
  )
})

test('peak alignment places the source peak exactly on the cut time', () => {
  const result = planSfxTimeline({
    shots: [{
      id: 'shot-1',
      cutTimeSec: 8,
      sfx: [{
        id: 'impact',
        alignment: 'peak',
        peakSec: 0.12,
        durationSec: 0.6,
        timelineGainDb: -14,
      }],
    }],
  })

  assert.equal(result.status, 'ok')
  assert.equal(result.placements[0].startSec, 7.88)
  assert.equal(
    result.placements[0].startSec + result.placements[0].peakSec,
    8,
  )
})

test('a shot cannot contain more than two SFX cues', () => {
  const result = planSfxTimeline({
    shots: [{
      id: 'shot-1',
      actionTimeSec: 5,
      sfx: [0, 1, 2].map((i) => ({
        id: `sfx-${i}`,
        alignment: 'sync',
        syncPointSec: 0,
        durationSec: 0.2,
        timelineGainDb: -15,
      })),
    }],
  })

  assert.equal(result.status, 'error')
  assert.ok(result.errors.some((e) => e.code === 'shot_sfx_limit_exceeded'))
  assert.deepEqual(result.placements, [])
  assert.equal(SFX_TIMELINE_CONSTRAINTS.maxSfxPerShot, 2)
})

test('SFX start spacing must be strictly greater than 0.8 seconds', () => {
  const makeInput = (secondStart) => ({
    shots: [
      {
        id: 'shot-1',
        actionTimeSec: 2,
        sfx: [{
          id: 'first',
          alignment: 'sync',
          syncPointSec: 0,
          durationSec: 0.1,
          timelineGainDb: -15,
        }],
      },
      {
        id: 'shot-2',
        actionTimeSec: secondStart,
        sfx: [{
          id: 'second',
          alignment: 'sync',
          syncPointSec: 0,
          durationSec: 0.1,
          timelineGainDb: -15,
        }],
      },
    ],
  })

  const boundary = planSfxTimeline(makeInput(2.8))
  assert.equal(boundary.status, 'error')
  assert.ok(
    boundary.errors.some(
      (e) => e.code === 'sfx_start_spacing_not_strictly_greater_than_minimum',
    ),
  )

  const valid = planSfxTimeline(makeInput(2.80001))
  assert.equal(valid.status, 'ok')
  assert.equal(valid.placements.length, 2)
})

test('timeline gain above -12 dB is rejected; -12 dB is accepted', () => {
  const makeInput = (gain) => ({
    shots: [{
      id: 'shot-1',
      actionTimeSec: 3,
      sfx: [{
        id: 'hit',
        alignment: 'sync',
        syncPointSec: 0,
        durationSec: 0.2,
        timelineGainDb: gain,
      }],
    }],
  })

  assert.equal(planSfxTimeline(makeInput(-12)).status, 'ok')

  const tooLoud = planSfxTimeline(makeInput(-11.99))
  assert.equal(tooLoud.status, 'error')
  assert.ok(
    tooLoud.errors.some((e) => e.code === 'timeline_gain_above_ceiling'),
  )
  assert.deepEqual(tooLoud.placements, [])
})

test('LUFS source loudness is retained separately from timeline gain dB', () => {
  const result = planSfxTimeline({
    shots: [{
      id: 'shot-1',
      actionTimeSec: 4,
      sfx: [{
        id: 'ambience',
        alignment: 'sync',
        syncPointSec: 0,
        durationSec: 1,
        sourceLoudnessLufs: -7,
        timelineGainDb: -16,
      }],
    }],
  })

  assert.equal(result.status, 'ok')
  assert.equal(result.placements[0].sourceLoudnessLufs, -7)
  assert.equal(result.placements[0].timelineGainDb, -16)
})

test('missing gain is an explicit error and is never silently defaulted', () => {
  const result = planSfxTimeline({
    shots: [{
      id: 'shot-1',
      actionTimeSec: 4,
      sfx: [{
        id: 'hit',
        alignment: 'sync',
        syncPointSec: 0,
        durationSec: 0.2,
      }],
    }],
  })

  assert.equal(result.status, 'error')
  assert.ok(
    result.errors.some((e) => e.code === 'timeline_gain_db_required'),
  )
  assert.deepEqual(result.placements, [])
})

test('negative calculated start is reported rather than repaired', () => {
  const result = planSfxTimeline({
    shots: [{
      id: 'shot-1',
      actionTimeSec: 0.1,
      sfx: [{
        id: 'whoosh',
        alignment: 'sync',
        syncPointSec: 0.2,
        durationSec: 0.5,
        timelineGainDb: -15,
      }],
    }],
  })

  assert.equal(result.status, 'error')
  const error = result.errors.find((e) => e.code === 'negative_start_time')
  assert.equal(error.startSec, -0.1)
  assert.deepEqual(result.placements, [])
})

test('invalid sync point and peak values return specific reasons', () => {
  const result = planSfxTimeline({
    shots: [
      {
        id: 'sync-shot',
        actionTimeSec: 3,
        sfx: [{
          id: 'bad-sync',
          alignment: 'sync',
          syncPointSec: 2,
          durationSec: 1,
          timelineGainDb: -15,
        }],
      },
      {
        id: 'peak-shot',
        cutTimeSec: 4,
        sfx: [{
          id: 'bad-peak',
          alignment: 'peak',
          peakSec: 2,
          durationSec: 1,
          timelineGainDb: -15,
        }],
      },
    ],
  })

  assert.equal(result.status, 'error')
  assert.ok(result.errors.some((e) => e.code === 'sync_point_exceeds_duration'))
  assert.ok(result.errors.some((e) => e.code === 'peak_exceeds_duration'))
  assert.deepEqual(result.placements, [])
})

test('empty input and malformed input have explicit non-evaluated reasons', () => {
  assert.equal(
    planSfxTimeline({ shots: [] }).reason,
    'empty_shots',
  )
  assert.equal(
    planSfxTimeline({}).reason,
    'shots_array_required',
  )
})
