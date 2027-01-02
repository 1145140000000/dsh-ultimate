/**
 * SFX timeline sync-point planner.
 *
 * Planning only: this module does not render, move, normalize, or repair audio.
 * Source loudness (LUFS) and timeline gain (dB) are separate measurements.
 */

export const SFX_TIMELINE_CONSTRAINTS = Object.freeze({
  maxSfxPerShot: 2,
  minStartSpacingSec: 0.8,
  maxTimelineGainDb: -12,
})

const isObject = (value) =>
  value !== null && typeof value === 'object' && !Array.isArray(value)

const isFiniteNumber = (value) =>
  typeof value === 'number' && Number.isFinite(value)

const round6 = (value) => Math.round(value * 1e6) / 1e6

function addError(errors, code, details = {}) {
  errors.push({ code, ...details })
}

/**
 * Build SFX placements from shot action/cut anchors.
 *
 * Input:
 * {
 *   shots: [{
 *     id: string,
 *     actionTimeSec?: number,
 *     cutTimeSec?: number,
 *     sfx: [{
 *       id: string,
 *       alignment: 'sync' | 'peak',
 *       syncPointSec?: number,
 *       peakSec?: number,
 *       durationSec: number,
 *       timelineGainDb: number,
 *       sourceLoudnessLufs?: number
 *     }]
 *   }]
 * }
 *
 * The operation is transactional: if any constraint fails, placements is
 * empty. Invalid values are reported, never silently clamped or defaulted.
 */
export function planSfxTimeline(input = {}) {
  const errors = []

  if (!isObject(input) || !Array.isArray(input.shots)) {
    return {
      status: 'not_evaluated',
      reason: 'shots_array_required',
      placements: [],
      errors: [{ code: 'shots_array_required' }],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  if (input.shots.length === 0) {
    return {
      status: 'not_evaluated',
      reason: 'empty_shots',
      placements: [],
      errors: [],
      advisoryOnly: true,
      hardBlock: false,
    }
  }

  const placements = []
  const seenShotIds = new Set()

  for (let shotIndex = 0; shotIndex < input.shots.length; shotIndex++) {
    const shot = input.shots[shotIndex]

    if (!isObject(shot)) {
      addError(errors, 'invalid_shot_object', { shotIndex })
      continue
    }

    const shotId = typeof shot.id === 'string' ? shot.id.trim() : ''
    if (!shotId) {
      addError(errors, 'missing_shot_id', { shotIndex })
    } else if (seenShotIds.has(shotId)) {
      addError(errors, 'duplicate_shot_id', { shotIndex, shotId })
    } else {
      seenShotIds.add(shotId)
    }

    if (!Array.isArray(shot.sfx)) {
      addError(errors, 'shot_sfx_array_required', { shotIndex, shotId: shotId || null })
      continue
    }

    if (shot.sfx.length > SFX_TIMELINE_CONSTRAINTS.maxSfxPerShot) {
      addError(errors, 'shot_sfx_limit_exceeded', {
        shotIndex,
        shotId: shotId || null,
        count: shot.sfx.length,
        max: SFX_TIMELINE_CONSTRAINTS.maxSfxPerShot,
      })
    }

    for (let sfxIndex = 0; sfxIndex < shot.sfx.length; sfxIndex++) {
      const sfx = shot.sfx[sfxIndex]
      const context = {
        shotIndex,
        shotId: shotId || null,
        sfxIndex,
      }

      if (!isObject(sfx)) {
        addError(errors, 'invalid_sfx_object', context)
        continue
      }

      const sfxId = typeof sfx.id === 'string' ? sfx.id.trim() : ''
      if (!sfxId) {
        addError(errors, 'missing_sfx_id', context)
      }

      if (!isFiniteNumber(sfx.durationSec) || sfx.durationSec <= 0) {
        addError(errors, 'invalid_duration_sec', {
          ...context,
          value: sfx.durationSec ?? null,
        })
      }

      if (!isFiniteNumber(sfx.timelineGainDb)) {
        addError(errors, 'timeline_gain_db_required', {
          ...context,
          value: sfx.timelineGainDb ?? null,
        })
      } else if (sfx.timelineGainDb > SFX_TIMELINE_CONSTRAINTS.maxTimelineGainDb) {
        addError(errors, 'timeline_gain_above_ceiling', {
          ...context,
          timelineGainDb: sfx.timelineGainDb,
          maxTimelineGainDb: SFX_TIMELINE_CONSTRAINTS.maxTimelineGainDb,
        })
      }

      if (
        Object.hasOwn(sfx, 'sourceLoudnessLufs') &&
        sfx.sourceLoudnessLufs !== undefined &&
        !isFiniteNumber(sfx.sourceLoudnessLufs)
      ) {
        addError(errors, 'invalid_source_loudness_lufs', {
          ...context,
          value: sfx.sourceLoudnessLufs,
        })
      }

      let anchorTimeSec = null
      let syncPointSec = null
      let peakSec = null
      let startSec = null

      if (sfx.alignment === 'sync') {
        anchorTimeSec = shot.actionTimeSec
        syncPointSec = sfx.syncPointSec

        if (!isFiniteNumber(anchorTimeSec) || anchorTimeSec < 0) {
          addError(errors, 'invalid_action_time_sec', {
            ...context,
            value: anchorTimeSec ?? null,
          })
        }
        if (!isFiniteNumber(syncPointSec) || syncPointSec < 0) {
          addError(errors, 'invalid_sync_point_sec', {
            ...context,
            value: syncPointSec ?? null,
          })
        }
        if (
          isFiniteNumber(syncPointSec) &&
          isFiniteNumber(sfx.durationSec) &&
          syncPointSec > sfx.durationSec
        ) {
          addError(errors, 'sync_point_exceeds_duration', {
            ...context,
            syncPointSec,
            durationSec: sfx.durationSec,
          })
        }
        if (isFiniteNumber(anchorTimeSec) && isFiniteNumber(syncPointSec)) {
          startSec = round6(anchorTimeSec - syncPointSec)
        }
      } else if (sfx.alignment === 'peak') {
        anchorTimeSec = shot.cutTimeSec
        peakSec = sfx.peakSec

        if (!isFiniteNumber(anchorTimeSec) || anchorTimeSec < 0) {
          addError(errors, 'invalid_cut_time_sec', {
            ...context,
            value: anchorTimeSec ?? null,
          })
        }
        if (!isFiniteNumber(peakSec) || peakSec < 0) {
          addError(errors, 'invalid_peak_sec', {
            ...context,
            value: peakSec ?? null,
          })
        }
        if (
          isFiniteNumber(peakSec) &&
          isFiniteNumber(sfx.durationSec) &&
          peakSec > sfx.durationSec
        ) {
          addError(errors, 'peak_exceeds_duration', {
            ...context,
            peakSec,
            durationSec: sfx.durationSec,
          })
        }
        if (isFiniteNumber(anchorTimeSec) && isFiniteNumber(peakSec)) {
          startSec = round6(anchorTimeSec - peakSec)
        }
      } else {
        addError(errors, 'unsupported_alignment', {
          ...context,
          alignment: sfx.alignment ?? null,
        })
      }

      if (startSec !== null && startSec < 0) {
        addError(errors, 'negative_start_time', {
          ...context,
          startSec,
          reason: 'anchor_precedes_required_source_preroll',
        })
      }

      const itemHasError = errors.some(
        (error) =>
          error.shotIndex === shotIndex &&
          error.sfxIndex === sfxIndex
      )

      if (
        !itemHasError &&
        shotId &&
        sfxId &&
        startSec !== null
      ) {
        placements.push({
          shotId,
          sfxId,
          alignment: sfx.alignment,
          anchorTimeSec,
          syncPointSec: sfx.alignment === 'sync' ? syncPointSec : null,
          peakSec: sfx.alignment === 'peak' ? peakSec : null,
          startSec,
          durationSec: sfx.durationSec,
          endSec: round6(startSec + sfx.durationSec),
          timelineGainDb: sfx.timelineGainDb,
          sourceLoudnessLufs:
            sfx.sourceLoudnessLufs === undefined
              ? null
              : sfx.sourceLoudnessLufs,
        })
      }
    }
  }

  const chronological = [...placements].sort(
    (a, b) => a.startSec - b.startSec
  )

  for (let i = 1; i < chronological.length; i++) {
    const previous = chronological[i - 1]
    const current = chronological[i]
    const spacingSec = round6(current.startSec - previous.startSec)

    if (spacingSec <= SFX_TIMELINE_CONSTRAINTS.minStartSpacingSec) {
      addError(errors, 'sfx_start_spacing_not_strictly_greater_than_minimum', {
        previous: {
          shotId: previous.shotId,
          sfxId: previous.sfxId,
          startSec: previous.startSec,
        },
        current: {
          shotId: current.shotId,
          sfxId: current.sfxId,
          startSec: current.startSec,
        },
        spacingSec,
        requiredStrictlyGreaterThanSec:
          SFX_TIMELINE_CONSTRAINTS.minStartSpacingSec,
      })
    }
  }

  const ok = errors.length === 0

  return {
    status: ok ? 'ok' : 'error',
    reason: ok ? null : 'sfx_timeline_constraints_failed',
    placements: ok ? chronological : [],
    errors,
    constraints: SFX_TIMELINE_CONSTRAINTS,
    advisoryOnly: true,
    hardBlock: false,
  }
}
