import test from 'node:test'
import assert from 'node:assert/strict'
import { createVideoTimeline, createVideoTrack, createVideoClip, addVideoTrack, addVideoClip, splitVideoClip, trimVideoClip, rippleInsertVideoGap, moveVideoClip, rippleDeleteVideoClip, setVideoTrackState, setVideoClipKeyframes, setVideoClipColorGrade, undoVideoTimeline, redoVideoTimeline, validateVideoTimeline, getVideoTimelineHistory, clipEndSec } from '../lib/video-edit-project.js'

function fixture() {
  let p = createVideoTimeline({ id: 'edit-demo', fps: 25, durationSec: 20 })
  p = addVideoTrack(p, { id: 'v1', kind: 'video', allowOverlap: false })
  p = addVideoTrack(p, { id: 'v2', kind: 'video', allowOverlap: false })
  p = addVideoClip(p, 'v1', { id: 'c1', assetId: 'asset-a', sourceInSec: 2, sourceOutSec: 12, startSec: 0, playbackRate: 2, purpose: 'opening' })
  p = addVideoClip(p, 'v1', { id: 'c2', assetId: 'asset-b', sourceInSec: 0, sourceOutSec: 5, startSec: 5, purpose: 'follow-up' })
  return p
}

test('video timeline creates deterministic frame-addressable clip ranges and validates tracks', () => {
  const p = fixture()
  assert.equal(p.fps, 25)
  assert.equal(clipEndSec(p.tracks[0].clips[0]), 5)
  assert.equal(validateVideoTimeline(p).ok, true)
})
test('split respects playback rate and preserves source continuity', () => {
  const p = fixture()
  const next = splitVideoClip(p, 'c1', 2.5)
  const [a, b] = next.tracks[0].clips.filter(c => c.id.startsWith('c1-'))
  assert.equal(a.sourceOutSec, 7)
  assert.equal(b.sourceInSec, 7)
  assert.equal(b.startSec, 2.5)
  assert.equal(validateVideoTimeline(next).ok, true)
})
test('move supports track handoff and rejects stale revisions or locked tracks', () => {
  const p = fixture()
  const next = moveVideoClip(p, 'c1', { trackId: 'v2', startSec: 8 })
  assert.equal(next.tracks[1].clips[0].startSec, 8)
  assert.throws(() => moveVideoClip(p, 'c1', { startSec: 1 }, { expectedRevision: 0 }), /revision conflict/)
  const locked = setVideoTrackState(p, 'v1', { locked: true })
  assert.throws(() => moveVideoClip(locked, 'c1', { startSec: 1 }), /locked/)
})
test('ripple delete closes a gap across unlocked tracks and refuses locked-track collateral edits', () => {
  let p = fixture()
  p = addVideoClip(p, 'v2', { id: 'c3', assetId: 'asset-c', sourceInSec: 0, sourceOutSec: 2, startSec: 8 })
  const next = rippleDeleteVideoClip(p, 'c1')
  assert.equal(next.tracks[0].clips.find(c => c.id === 'c2').startSec, 0)
  assert.equal(next.tracks[1].clips.find(c => c.id === 'c3').startSec, 3)
  const locked = setVideoTrackState(p, 'v2', { locked: true })
  assert.throws(() => rippleDeleteVideoClip(locked, 'c1'), /locked track/)
})
test('keyframes are normalized, bounded by clip duration, and track lock is respected', () => {
  const p = fixture()
  const next = setVideoClipKeyframes(p, 'c1', [{ property: 'opacity', timeSec: 1, value: 0.5, interpolation: 'ease' }])
  assert.equal(next.tracks[0].clips[0].keyframes[0].value, 0.5)
  assert.throws(() => setVideoClipKeyframes(p, 'c1', [{ property: 'opacity', timeSec: 9, value: 1 }]), /keyframe exceeds/)
  assert.throws(() => setVideoClipKeyframes(p, 'c1', [{ property: 'volume', timeSec: 0, value: 4.01 }]), /volume keyframes must be within/)
})
test('undo and redo restore snapshots while monotonically advancing revision', () => {
  const p = fixture(), edited = setVideoTrackState(p, 'v1', { muted: true })
  const undone = undoVideoTimeline(edited)
  assert.equal(undone.project.tracks[0].muted, false)
  assert.equal(undone.project.revision, edited.revision + 1)
  const redone = redoVideoTimeline(undone.project)
  assert.equal(redone.project.tracks[0].muted, true)
  assert.equal(getVideoTimelineHistory(redone.project).canUndo, true)
})

test('director shot plan becomes an editable timeline only with complete explicit asset bindings', async () => {
  const { buildDirectorPlan } = await import('../lib/director.js')
  const { buildVideoTimelineFromDirectorPlan } = await import('../lib/video-edit-project.js')
  const plan = buildDirectorPlan({ topic: 'director assembly', durationSec: 10, fps: 24, beats: [{ name: 'A', ratio: 1 }, { name: 'B', ratio: 1 }] })
  const missing = buildVideoTimelineFromDirectorPlan(plan, { SC01: { assetId: 'asset-a' } })
  assert.equal(missing.ok, false)
  assert.deepEqual(missing.missingAssetBindings, ['SC02'])
  const assembled = buildVideoTimelineFromDirectorPlan(plan, { SC01: { assetId: 'asset-a' }, SC02: { assetId: 'asset-b' } })
  assert.equal(assembled.ok, true)
  assert.equal(assembled.timeline.tracks[0].clips.length, 2)
  assert.equal(assembled.timeline.tracks[0].clips.at(-1).startSec, plan.shots[1].startFrame / 24)
  assert.equal(validateVideoTimeline(assembled.timeline).ok, true)
})


test('track control flags reject string booleans on construction and imported timelines', () => {
  assert.throws(() => createVideoTrack({ id: 'bad-track', kind: 'video', allowOverlap: 'false' }), /allowOverlap must be boolean/)
  const p = fixture()
  const imported = structuredClone(p)
  imported.tracks[0].allowOverlap = 'false'
  assert.equal(validateVideoTimeline(imported).ok, false)
  assert.match(validateVideoTimeline(imported).errors.join('; '), /allowOverlap must be boolean/)
})

test('clip color grade is non-destructive, revisioned, undoable and included in EDL', async () => {
  const p = fixture()
  const grade = { exposureEV: 0.75, contrast: 1.08, saturation: 0.92, temperature: 12, curves: { master: [{ x: 0, y: 0 }, { x: 0.5, y: 0.46 }, { x: 1, y: 1 }] } }
  const graded = setVideoClipColorGrade(p, 'c1', grade)
  assert.equal(graded.revision, p.revision + 1)
  assert.equal(graded.tracks[0].clips.find(clip => clip.id === 'c1').colorGrade.exposureEV, 0.75)
  assert.equal(p.tracks[0].clips.find(clip => clip.id === 'c1').colorGrade, null)
  const { compileVideoTimeline } = await import('../lib/video-edit-project.js')
  const edl = compileVideoTimeline(graded)
  assert.equal(edl.tracks[0].clips.find(clip => clip.id === 'c1').colorGrade.exposureEV, 0.75)
  const undone = undoVideoTimeline(graded)
  assert.equal(undone.project.tracks[0].clips.find(clip => clip.id === 'c1').colorGrade, null)
  assert.equal(undone.project.revision, graded.revision + 1)
  assert.throws(() => setVideoClipColorGrade(setVideoTrackState(p, 'v1', { locked: true }), 'c1', grade), /locked/)
  assert.throws(() => setVideoClipColorGrade(p, 'c1', { exposureEV: 9 }), /exposureEV/)
})


test('left and right trim preserve source alignment, rebase keyframes, clamp transitions and remain undoable', () => {
  let p = fixture()
  p = setVideoClipKeyframes(p, 'c1', [
    { property: 'opacity', timeSec: 0, value: 0, interpolation: 'ease' },
    { property: 'opacity', timeSec: 4, value: 1, interpolation: 'linear' },
    { property: 'scale', timeSec: 0, value: 1, interpolation: 'linear' },
    { property: 'scale', timeSec: 4, value: 2, interpolation: 'linear' },
  ])
  p.tracks[0].clips.find(clip => clip.id === 'c1').transitionIn = { type: 'fade', durationSec: 2 }
  p.tracks[0].clips.find(clip => clip.id === 'c1').transitionOut = { type: 'dissolve', durationSec: 2 }
  const left = trimVideoClip(p, 'c1', { edge: 'left', to: 1.5 })
  const clip = left.tracks[0].clips.find(item => item.id === 'c1')
  assert.equal(clip.startSec, 1.5)
  assert.equal(clip.sourceInSec, 5)
  assert.equal(clip.sourceOutSec, 12)
  assert.equal(clip.keyframes.find(point => point.property === 'opacity' && point.timeSec === 0).value, 0.31640625)
  assert.equal(clip.keyframes.find(point => point.property === 'opacity' && point.timeSec === 2.5).value, 1)
  assert.equal(clip.transitionIn.durationSec, 1.75)
  assert.equal(validateVideoTimeline(left).ok, true)
  const right = trimVideoClip(p, 'c1', { edge: 'right', to: 2.5 })
  const rightClip = right.tracks[0].clips.find(item => item.id === 'c1')
  assert.equal(rightClip.sourceOutSec, 7)
  assert.equal(rightClip.keyframes.find(point => point.property === 'opacity' && point.timeSec === 2.5).value, 0.68359375)
  assert.equal(rightClip.transitionOut.durationSec, 1.25)
  assert.equal(validateVideoTimeline(right).ok, true)
  assert.throws(() => trimVideoClip(p, 'c1', { edge: 'left', to: 0 }), /strictly inside/)
  assert.throws(() => trimVideoClip(setVideoTrackState(p, 'v1', { locked: true }), 'c1', { edge: 'right', to: 4 }), /locked/)
  const undone = undoVideoTimeline(left)
  assert.equal(undone.project.tracks[0].clips.find(item => item.id === 'c1').sourceInSec, 2)
})

test('ripple insert splits crossing clips deterministically and shifts all later unlocked media', () => {
  let p = fixture()
  p = addVideoClip(p, 'v2', { id: 'c3', assetId: 'asset-c', sourceInSec: 0, sourceOutSec: 6, startSec: 2 })
  const first = rippleInsertVideoGap(p, 4, 1)
  const second = rippleInsertVideoGap(p, 4, 1)
  assert.equal(first.durationSec, 21)
  const v1 = first.tracks.find(track => track.id === 'v1').clips
  assert.equal(v1.find(clip => clip.id === 'c1').sourceOutSec, 10)
  assert.equal(v1.find(clip => clip.id === 'c1').startSec, 0)
  const right = v1.find(clip => clip.id.startsWith('c1-ri'))
  assert.equal(right.sourceInSec, 10)
  assert.equal(right.startSec, 5)
  assert.equal(v1.find(clip => clip.id === 'c2').startSec, 6)
  const v2 = first.tracks.find(track => track.id === 'v2').clips
  assert.equal(v2.find(clip => clip.id === 'c3').startSec, 2)
  assert.equal(v2.find(clip => clip.id.startsWith('c3-ri')).startSec, 5)
  assert.deepEqual(first.tracks.map(track => track.clips.map(clip => clip.id)), second.tracks.map(track => track.clips.map(clip => clip.id)))
  assert.equal(validateVideoTimeline(first).ok, true)
  assert.throws(() => rippleInsertVideoGap(setVideoTrackState(p, 'v2', { locked: true }), 4, 1), /locked track/)
  assert.throws(() => rippleInsertVideoGap(p, 4, 0), /durationSec/)
  const undone = undoVideoTimeline(first)
  assert.equal(undone.project.durationSec, p.durationSec)
  assert.equal(undone.project.tracks.find(track => track.id === 'v1').clips.length, p.tracks.find(track => track.id === 'v1').clips.length)
})

test('track overlap validation detects a long clip hidden behind a shorter adjacent clip', () => {
  const imported = createVideoTimeline({ id: 'overlap-import', durationSec: 20 })
  const track = createVideoTrack({ id: 'v-overlap', kind: 'video', allowOverlap: false })
  track.clips = [
    createVideoClip({ id: 'long', assetId: 'a', sourceInSec: 0, sourceOutSec: 10, startSec: 0 }),
    createVideoClip({ id: 'short-a', assetId: 'b', sourceInSec: 0, sourceOutSec: 1, startSec: 1 }),
    createVideoClip({ id: 'short-b', assetId: 'c', sourceInSec: 0, sourceOutSec: 1, startSec: 3 }),
  ]
  imported.tracks.push(track)
  const validation = validateVideoTimeline(imported)
  assert.equal(validation.ok, false)
  assert.match(validation.errors.join('; '), /overlap in track v-overlap: short-b intersects long/)
})

test('speed curves are normalized, deterministic, duration-preserving and included in frame EDL', async () => {
  const { setVideoClipSpeedCurve, mapVideoClipProgressToSource, sampleVideoClipSpeed, compileVideoTimeline } = await import('../lib/video-edit-project.js')
  const p = fixture()
  const curve = [{ progress: 0, rate: 0.5 }, { progress: 0.5, rate: 1.5 }, { progress: 1, rate: 0.5 }]
  const edited = setVideoClipSpeedCurve(p, 'c1', curve)
  const clip = edited.tracks[0].clips.find(item => item.id === 'c1')
  assert.equal(clipEndSec(clip), clipEndSec(p.tracks[0].clips.find(item => item.id === 'c1')))
  assert.equal(mapVideoClipProgressToSource(clip, 0), 0)
  assert.equal(mapVideoClipProgressToSource(clip, 0.5), 0.5)
  assert.equal(mapVideoClipProgressToSource(clip, 1), 1)
  assert.equal(sampleVideoClipSpeed(clip, 0.5), 1.5)
  const edl = compileVideoTimeline(edited)
  assert.deepEqual(edl.tracks[0].clips.find(item => item.id === 'c1').speedCurve, curve)
  assert.equal(edl.tracks[0].clips.find(item => item.id === 'c1').speedCurveMapping, 'piecewise-linear-rate-integral')
  assert.equal(clipEndSec(setVideoClipSpeedCurve(p, 'c1', [{ progress: 0, rate: 2 }, { progress: 1, rate: 2 }]).tracks[0].clips.find(item => item.id === 'c1')), 2.5)
  assert.throws(() => setVideoClipSpeedCurve(p, 'c1', [{ progress: 0.1, rate: 1 }, { progress: 1, rate: 1 }]), /start at progress 0/)
  assert.throws(() => setVideoClipSpeedCurve(setVideoTrackState(p, 'v1', { locked: true }), 'c1', curve), /locked/)
  assert.equal(undoVideoTimeline(edited).project.tracks[0].clips.find(item => item.id === 'c1').speedCurve[0].rate, 1)
})

test('speed envelope source mapping survives split and both trim edges', async () => {
  const { setVideoClipSpeedCurve, mapVideoClipProgressToSource } = await import('../lib/video-edit-project.js')
  const base = fixture()
  const curve = [{ progress: 0, rate: 0.5 }, { progress: 0.5, rate: 1.5 }, { progress: 1, rate: 0.5 }]
  const p = setVideoClipSpeedCurve(base, 'c1', curve)
  const original = p.tracks[0].clips.find(item => item.id === 'c1')
  const splitAt = clipEndSec(original) * 0.5
  const split = splitVideoClip(p, 'c1', splitAt)
  const left = split.tracks[0].clips.find(item => item.id === 'c1-a')
  const right = split.tracks[0].clips.find(item => item.id === 'c1-b')
  const sourceCut = original.sourceInSec + (original.sourceOutSec - original.sourceInSec) * mapVideoClipProgressToSource(original, 0.5)
  assert.ok(Math.abs(left.sourceOutSec - sourceCut) < 1e-9)
  assert.ok(Math.abs(right.sourceInSec - sourceCut) < 1e-9)
  assert.ok(Math.abs(mapVideoClipProgressToSource(left, 1) - 1) < 1e-9)
  assert.ok(Math.abs(mapVideoClipProgressToSource(right, 0) - 0) < 1e-9)
  const trimLeft = trimVideoClip(p, 'c1', { edge: 'left', to: original.startSec + clipEndSec(original) * 0.25 })
  const leftTrimmed = trimLeft.tracks[0].clips.find(item => item.id === 'c1')
  assert.ok(Math.abs(leftTrimmed.sourceInSec - (original.sourceInSec + (original.sourceOutSec - original.sourceInSec) * mapVideoClipProgressToSource(original, 0.25))) < 1e-9)
  const trimRight = trimVideoClip(p, 'c1', { edge: 'right', to: original.startSec + clipEndSec(original) * 0.75 })
  const rightTrimmed = trimRight.tracks[0].clips.find(item => item.id === 'c1')
  assert.ok(Math.abs(rightTrimmed.sourceOutSec - (original.sourceInSec + (original.sourceOutSec - original.sourceInSec) * mapVideoClipProgressToSource(original, 0.75))) < 1e-9)
})
