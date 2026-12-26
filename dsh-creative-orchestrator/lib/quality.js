const finite=(v)=>Number.isFinite(Number(v))

/** Analyze cut pacing from FFmpeg scene-candidate intervals; this is editorial evidence, not semantic scene understanding. */
export function analyzeShotRhythm(shots, { shortShotSec = 0.7, longShotSec = 12, minimumShots = 3 } = {}) {
  if (!Array.isArray(shots)) return { available: false, reason: 'scene-shots-missing' }
  const durations = shots.map(shot => Number(shot?.durationSec)).filter(value => Number.isFinite(value) && value > 0).sort((a, b) => a - b)
  if (durations.length < minimumShots) return { available: false, reason: 'insufficient-shot-duration-evidence', shotCount: durations.length }
  const percentile = p => durations[Math.min(durations.length - 1, Math.ceil(durations.length * p) - 1)]
  const mean = durations.reduce((sum, value) => sum + value, 0) / durations.length
  const variance = durations.reduce((sum, value) => sum + (value - mean) ** 2, 0) / durations.length
  const shortCount = durations.filter(value => value < shortShotSec).length
  const longCount = durations.filter(value => value > longShotSec).length
  return { available: true, shotCount: durations.length, meanSec: mean, medianSec: percentile(0.5), p90Sec: percentile(0.9), minSec: durations[0], maxSec: durations.at(-1), shortShotRatio: shortCount / durations.length, longShotRatio: longCount / durations.length, coefficientOfVariation: mean > 0 ? Math.sqrt(variance) / mean : 0, thresholds: { shortShotSec, longShotSec } }
}
export function evaluateVisualEvidence(input={}) {
  const errors=[],warnings=[],metrics={}
  const required=['frameCount','width','height','fps','durationSec','blackFrameRatio','freezeFrameRatio','meanLuma','subtitleCollisionCount','sceneCount']
  for(const k of required) if(!finite(input[k])) errors.push(`missing-or-invalid:${k}`)
  if(errors.length) return {verdict:'incomplete',errors,warnings,metrics}
  Object.assign(metrics,Object.fromEntries(required.map(k=>[k,Number(input[k])])))
  if(metrics.frameCount<1||metrics.width<64||metrics.height<64||metrics.fps<=0||metrics.durationSec<=0)errors.push('invalid-render-metadata')
  if(metrics.blackFrameRatio>0.02)errors.push('black-frame-ratio-over-2-percent')
  if(metrics.freezeFrameRatio>0.01)errors.push('freeze-frame-ratio-over-1-percent')
  if(metrics.meanLuma<18||metrics.meanLuma>235)warnings.push('mean-luma-outside-broad-range-review-required')
  if(metrics.subtitleCollisionCount!==0)errors.push('subtitle-collision-detected')
  if(metrics.sceneCount<1)errors.push('no-scenes-detected')
  if(input.frameHashes&&Array.isArray(input.frameHashes)&&input.frameHashes.length>1){const unique=new Set(input.frameHashes);metrics.uniqueFrameHashRatio=unique.size/input.frameHashes.length;if(metrics.uniqueFrameHashRatio<0.05)errors.push('near-identical-frame-hash-ratio')}
  return {verdict:errors.length?'fail':warnings.length?'review':'pass',errors,warnings,metrics,disclaimer:'基于输入的渲染/检测证据进行规则评估；不等于人工审美判断或视觉模型已检查。'}
}


/** Detect overlapping subtitle boxes only when normalized geometry is explicitly supplied. */
export function analyzeSubtitleLayoutCollisions(cues, { overlapThreshold = 0.02 } = {}) {
  if (!Array.isArray(cues)) return { available: false, reason: 'subtitle-cues-missing', checkedCueCount: 0, collisions: [] }
  const boxes = []
  for (const [index, cue] of cues.entries()) {
    const box = cue?.settings?.box || cue?.box
    if (!box || !['x', 'y', 'width', 'height'].every(key => Number.isFinite(Number(box[key])))) continue
    const normalized = { x: Number(box.x), y: Number(box.y), width: Number(box.width), height: Number(box.height) }
    if (normalized.x < 0 || normalized.y < 0 || normalized.width <= 0 || normalized.height <= 0 || normalized.x + normalized.width > 1 || normalized.y + normalized.height > 1) continue
    const startSec = Number(cue.startSec), endSec = Number(cue.endSec)
    if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || endSec <= startSec) continue
    boxes.push({ id: String(cue.id || `cue-${index + 1}`), startSec, endSec, ...normalized })
  }
  const collisions = []
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j]
    const overlapStart = Math.max(a.startSec, b.startSec), overlapEnd = Math.min(a.endSec, b.endSec)
    if (overlapEnd <= overlapStart) continue
    const intersection = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y))
    const smallerArea = Math.min(a.width * a.height, b.width * b.height)
    const ratio = smallerArea > 0 ? intersection / smallerArea : 0
    if (ratio > overlapThreshold) collisions.push({ cueIds: [a.id, b.id], overlapStartSec: overlapStart, overlapEndSec: overlapEnd, overlapRatio: ratio })
  }
  return { available: boxes.length > 0, reason: boxes.length ? null : 'explicit-subtitle-box-geometry-missing', checkedCueCount: boxes.length, collisions }
}


/** Compare measured edit points with an explicitly supplied audio beat grid. */
export function analyzeAudioVisualSync(cutTimesSec, beatGrid, { toleranceSec = 0.08, minimumCuts = 2 } = {}) {
  if (!Array.isArray(cutTimesSec)) return { available: false, reason: 'cut-times-missing', checkedCutCount: 0, alignments: [] }
  if (!beatGrid?.ok || !Number.isFinite(Number(beatGrid.beatSec)) || Number(beatGrid.beatSec) <= 0) return { available: false, reason: 'measured-beat-grid-missing', checkedCutCount: 0, alignments: [] }
  if (!Number.isFinite(toleranceSec) || toleranceSec < 0.005 || toleranceSec > 0.5) throw new RangeError('toleranceSec must be within [0.005, 0.5]')
  const offset = Number(beatGrid.offsetSec || 0), beatSec = Number(beatGrid.beatSec)
  const alignments = cutTimesSec.map((raw, index) => {
    const timeSec = Number(raw)
    if (!Number.isFinite(timeSec) || timeSec < 0) return null
    const beatPosition = (timeSec - offset) / beatSec
    const nearestBeatIndex = Math.round(beatPosition)
    const beatTimeSec = offset + nearestBeatIndex * beatSec
    const errorSec = timeSec - beatTimeSec
    return { cutIndex: index, timeSec, nearestBeatIndex, beatTimeSec: Number(beatTimeSec.toFixed(6)), errorSec: Number(errorSec.toFixed(6)), absoluteErrorSec: Number(Math.abs(errorSec).toFixed(6)), aligned: Math.abs(errorSec) <= toleranceSec }
  }).filter(Boolean)
  if (alignments.length < minimumCuts) return { available: false, reason: 'insufficient-valid-cut-evidence', checkedCutCount: alignments.length, alignments }
  const alignedCount = alignments.filter(item => item.aligned).length
  const offBeat = alignments.filter(item => !item.aligned)
  const meanAbsoluteErrorSec = alignments.reduce((sum, item) => sum + item.absoluteErrorSec, 0) / alignments.length
  return { available: true, checkedCutCount: alignments.length, alignedCount, offBeatCount: offBeat.length, alignmentRatio: alignedCount / alignments.length, meanAbsoluteErrorSec: Number(meanAbsoluteErrorSec.toFixed(6)), toleranceSec, alignments, evidence: 'explicit-cut-times-compared-to-supplied-beat-grid' }
}


/** Analyze storyboard/director shot diversity to catch long-form template repetition. */
export function analyzeVisualNarrativeVariety(shots) {
  if (!Array.isArray(shots) || !shots.length) return { available: false, reason: 'director-shots-missing', issues: [] }
  const modes = shots.map(s => String(s?.visualGrammar?.mode || '').trim()).filter(Boolean)
  const zones = shots.map(s => String(s?.infoHierarchy?.layoutZone || s?.visualGrammar?.layoutZone || '').trim()).filter(Boolean)
  const textParticleCount = shots.filter(s => {
    const mode = String(s?.visualGrammar?.mode || '').toLowerCase()
    const bg = String(s?.visualGrammar?.backgroundFamily || '').toLowerCase()
    const subj = String(s?.visualGrammar?.subjectTreatment || '').toLowerCase()
    return mode === 'hero-typography' || bg.includes('particle') || (subj === 'type-as-subject' && bg === 'graphic-field')
  }).length
  const totalDurationSec = shots.reduce((sum, s) => sum + Math.max(0, Number(s?.endSec || 0) - Number(s?.startSec || 0)), 0)
  const avgShotSec = shots.length && totalDurationSec > 0 ? Number((totalDurationSec / shots.length).toFixed(2)) : 0
  const textParticleRatio = shots.length ? Number((textParticleCount / shots.length).toFixed(4)) : 0
  const issues = []
  if (shots.length >= 4 && textParticleRatio > 0.4) issues.push('text-card-particle-overuse')
  if (shots.length >= 4 && new Set(modes).size < Math.min(4, shots.length)) issues.push('low-visual-mode-variety')
  if (totalDurationSec >= 90 && avgShotSec > 20) issues.push('low-shot-density-for-long-form')
  if (zones.length >= 4 && new Set(zones).size < 3) issues.push('monotonous-layout-zones')
  return {
    available: true,
    shotCount: shots.length,
    distinctModeCount: new Set(modes).size,
    distinctLayoutZoneCount: new Set(zones).size,
    textParticleRatio,
    averageShotDurationSec: avgShotSec,
    monotonous: issues.length > 0,
    issues,
  }
}

/** Build a technical evidence report without upgrading missing checks into passes. */
export function buildMediaQualityReport({ media, integrity, signal, scenes, audioLoudness, audioSafety, subtitles, beatGrid, audioAnalysis, syncOptions, directorPlan } = {}) {
  const issues = [], coverageGaps = [], evidence = []
  if (!media?.video) coverageGaps.push('video-stream-metadata-missing')
  if (!integrity?.metrics) coverageGaps.push('black-freeze-analysis-missing')
  if (!signal?.metrics) coverageGaps.push('visual-signal-analysis-missing')
  if (!scenes || !Array.isArray(scenes.shots)) coverageGaps.push('scene-analysis-missing')
  if (media?.video && integrity?.metrics) {
    const black = Number(integrity.metrics.blackFrameRatio)
    const freeze = Number(integrity.metrics.freezeFrameRatio)
    if (Number.isFinite(black) && black > 0.02) issues.push({ code: 'BLACK_FRAMES', severity: 'high', value: black, threshold: 0.02, repair: 'review-and-replace-or-trim-affected-shot' })
    if (Number.isFinite(freeze) && freeze > 0.01) issues.push({ code: 'FREEZE_FRAMES', severity: 'high', value: freeze, threshold: 0.01, repair: 'inspect-source-and-render-segment' })
    evidence.push({ type: 'video-integrity', source: integrity.evidence || 'ffmpeg-blackdetect-freezedetect', metrics: integrity.metrics })
  }
  if (signal?.metrics) {
    const mean = Number(signal.metrics.meanLuma ?? signal.metrics.averageLuma)
    if (Number.isFinite(mean) && (mean < 18 || mean > 235)) issues.push({ code: 'LUMA_REVIEW', severity: 'review', value: mean, threshold: [18, 235], repair: 'manual-exposure-and-tone-curve-review' })
    evidence.push({ type: 'visual-signal', source: signal.evidence || 'ffmpeg-signalstats', metrics: signal.metrics })
  }
  if (scenes?.shots) {
    const rhythm = analyzeShotRhythm(scenes.shots)
    evidence.push({ type: 'scene-detection', source: scenes.evidence || 'ffmpeg-scene-filter', candidateShotCount: scenes.shots.length, cutCandidatesSec: scenes.cutCandidatesSec || [], rhythm })
    if (rhythm.available && rhythm.shortShotRatio >= 0.35) issues.push({ code: 'SHOT_PACING_TOO_FAST', severity: 'review', value: rhythm.shortShotRatio, threshold: 0.35, unit: 'ratio', repair: 'review-short-shot-run-and-editorial-intent' })
    if (rhythm.available && rhythm.longShotRatio >= 0.35) issues.push({ code: 'SHOT_PACING_TOO_SLOW', severity: 'review', value: rhythm.longShotRatio, threshold: 0.35, unit: 'ratio', repair: 'review-long-shot-retention-and-narrative-purpose' })
  }
  if (media?.video) evidence.push({ type: 'media-probe', source: 'ffprobe', video: media.video, durationSec: media.durationSec })
  if (media?.audio && !audioLoudness) coverageGaps.push('audio-loudness-measurement-missing')
  if (media?.audio && !audioSafety) coverageGaps.push('audio-safety-measurement-missing')
  if (audioLoudness?.measurement) {
    const lufs = Number(audioLoudness.measurement.integratedLufs), peak = Number(audioLoudness.measurement.truePeakDbtp)
    if (Number.isFinite(lufs) && Math.abs(lufs + 14) > 1) issues.push({ code: 'AUDIO_LOUDNESS', severity: 'review', value: lufs, target: -14, unit: 'LUFS', repair: 'approved-two-pass-loudness-normalization' })
    if (Number.isFinite(peak) && peak > -0.95) issues.push({ code: 'AUDIO_TRUE_PEAK', severity: peak > -0.1 ? 'high' : 'review', value: peak, target: -1.0, unit: 'dBTP', repair: 'review-limiter-and-master-bus-headroom' })
    evidence.push({ type: 'audio-loudness', source: audioLoudness.evidenceSource || 'ffmpeg-loudnorm-measure-only', measurement: audioLoudness.measurement })
  }
  if (audioSafety?.metrics) {
    if (audioSafety.warnings?.some(item => item.code === 'SILENCE_DETECTED')) issues.push({ code: 'AUDIO_SILENCE', severity: 'info', intervals: audioSafety.silence?.length || 0, repair: 'review-intentional-silence-and-audio-cue-coverage' })
    evidence.push({ type: 'audio-safety', source: audioSafety.evidenceSource || 'ffmpeg-astats-silencedetect', metrics: audioSafety.metrics, warnings: audioSafety.warnings || [] })
  }
  const subtitleLayout = analyzeSubtitleLayoutCollisions(subtitles?.cues || subtitles)
  if (subtitleLayout.available) {
    evidence.push({ type: 'subtitle-layout-geometry', source: 'explicit-normalized-cue-boxes', ...subtitleLayout })
    if (subtitleLayout.collisions.length) issues.push({ code: 'SUBTITLE_BOX_COLLISION', severity: 'review', value: subtitleLayout.collisions.length, repair: 'review-overlapping-subtitle-boxes-and-adjust-cue-layout' })
  } else coverageGaps.push('subtitle-layout-geometry-not-provided')
  const measuredBeatGrid = beatGrid || audioAnalysis?.beatGrid
  const sync = analyzeAudioVisualSync(scenes?.cutCandidatesSec || [], measuredBeatGrid, syncOptions)
  if (sync.available) {
    evidence.push({ type: 'audio-video-cut-sync', source: sync.evidence, ...sync })
    if (sync.offBeatCount > 0 && sync.alignmentRatio < 0.7) issues.push({ code: 'AUDIO_VIDEO_CUT_SYNC', severity: 'review', value: sync.offBeatCount, alignmentRatio: sync.alignmentRatio, toleranceSec: sync.toleranceSec, repair: 'review-cut-points-against-measured-beat-grid' })
  } else coverageGaps.push('audio-video-sync-check-not-performed')
  // Geometry evidence is not OCR and does not establish that subtitles avoid faces or important objects.
  const narrative = analyzeVisualNarrativeVariety(directorPlan?.shots)
  if (narrative.available) {
    evidence.push({ type: 'visual-narrative-variety', source: 'director-plan-metadata', ...narrative })
    if (narrative.monotonous) issues.push({ code: 'VISUAL_NARRATIVE_MONOTONY', severity: 'review', value: narrative.issues.length, details: narrative.issues, repair: 'diversify-visual-grammar-layout-zones-and-shot-density' })
  }
  coverageGaps.push('subtitle-ocr-collision-check-not-performed', 'semantic-visual-review-not-performed')
  const high = issues.some(item => item.severity === 'high')
  const review = issues.some(item => item.severity === 'review') || coverageGaps.length > 0
  return {
    schemaVersion: 1, generatedAt: new Date().toISOString(),
    verdict: high ? 'fail' : review ? 'review-required' : 'pass',
    issues, coverageGaps: [...new Set(coverageGaps)], evidence,
    measurements: { durationSec: media?.durationSec ?? null, width: media?.video?.width ?? null, height: media?.video?.height ?? null, fps: media?.video?.fps ?? null, frameCount: media?.video?.frameCount ?? null, sceneCandidateCount: scenes?.shots?.length ?? null },
    claims: { mediaWasRendered: false, humanReviewed: false, semanticVisionPerformed: false, sourceModified: false },
    disclaimer: '仅汇总真实探测器输出；未执行的 OCR、语义视觉审查和音画同步检查明确列为覆盖缺口。',
  }
}

/** Turn measured issues into approval-gated repair tasks; never executes repairs. */
export function buildQualityRepairPlan(report = {}) {
  const mapping = {
    BLACK_FRAMES: ['creative_video_integrity_analyze', '检查黑帧区间并人工决定替换/裁切镜头'],
    FREEZE_FRAMES: ['creative_video_integrity_analyze', '检查冻结区间、源素材和渲染段'],
    LUMA_REVIEW: ['creative_video_signal_analyze', '人工确认曝光意图后再调整曲线或调色'],
    AUDIO_LOUDNESS: ['creative_audio_loudness_normalize', '审批目标响度后执行两遍标准化'],
    AUDIO_TRUE_PEAK: ['creative_audio_quality_measure', '检查限制器、总线增益和真峰余量'],
    AUDIO_SILENCE: ['creative_audio_silence_detect', '核对静音是否为有意留白及声音 cue 是否缺失'],
    SHOT_PACING_TOO_FAST: ['creative_video_scene_detect', '复核连续短镜头是否符合音乐节奏与叙事意图'],
    SHOT_PACING_TOO_SLOW: ['creative_video_scene_detect', '复核长镜头是否有足够的信息变化与视觉支撑'],
    SUBTITLE_BOX_COLLISION: ['creative_subtitle_validate', '调整发生时间重叠且画面区域相交的字幕框'],
    AUDIO_VIDEO_CUT_SYNC: ['creative_video_scene_detect', '结合已测节拍网格复核切点；保留有叙事意图的非节拍切点'],
    VISUAL_NARRATIVE_MONOTONY: ['creative_director_plan', '拆分长镜头并轮换视觉语法模式与信息层级分区，降低文字卡片+粒子占比'],
  }
  const tasks = (Array.isArray(report.issues) ? report.issues : []).flatMap((issue, index) => {
    const target = mapping[issue?.code]
    return target ? [{ id: `repair-${String(index + 1).padStart(2, '0')}`, issueCode: issue.code, severity: issue.severity || 'review', tool: target[0], action: target[1], status: 'proposed', requiresApproval: true, evidenceValue: issue.value ?? null }] : []
  })
  const gaps = (Array.isArray(report.coverageGaps) ? report.coverageGaps : []).map((gap, index) => ({ id: `coverage-${String(index + 1).padStart(2, '0')}`, gap, status: 'not-checked', requiresReview: true }))
  return { schemaVersion: 1, sourceVerdict: report.verdict || 'unknown', tasks, coverageTasks: gaps, execution: { automatic: false, approvalRequired: true, sourceMediaImmutable: true }, note: '修复计划只创建建议，不调用工具、不修改媒体、不代表问题已解决。' }
}
