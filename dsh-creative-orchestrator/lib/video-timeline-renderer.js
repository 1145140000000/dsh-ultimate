import { createHash, randomUUID } from 'node:crypto'
import { access, mkdir, realpath, rename, rm, stat, lstat, link, readFile } from 'node:fs/promises'
import { basename, dirname, relative, resolve, sep, isAbsolute } from 'node:path'
import { runProcess } from './process-supervisor.js'
import { compileColorGradeFilter, normalizeColorGrade } from './color-grade.js'
import { renderAudioProject } from './audio-project-renderer.js'
import { validateAudioProject, getAudioProjectDuration } from './audio-edit-project.js'
import { parseSubtitles, validateSubtitles, compileSubtitleForceStyle } from './subtitle-workbench.js'
import { compileVideoTimeline, mapVideoClipProgressToSource, clipDurationSec } from './video-edit-project.js'
import { buildVideoRenderGraph } from './render-graph.js'

const inside = (root, file) => { const rel = relative(root, file); return rel === '' || (rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel)) }
const esc = value => String(value).replace(/\\/g, '\\\\').replace(/:/g, '\\:').replace(/'/g, "\\'").replace(/,/g, '\\\\,').replace(/\[/g, '\\[').replace(/\]/g, '\\]')
const hashFile = async file => { const h = createHash('sha256'); const { createReadStream } = await import('node:fs'); for await (const chunk of createReadStream(file)) h.update(chunk); return h.digest('hex') }

// FFmpeg expressions use t in seconds relative to the clip's normalized PTS.
// Escape expression commas for the filtergraph parser, not the shell (spawn is argv-only).
function keyframeExpression(points, property, fallback, timeVariable = 't') {
  const rows = points.filter(point => point.property === property)
  if (!rows.length) return String(fallback)
  const n = value => Number(value).toFixed(9).replace(/\.?0+$/, '')
  let expression = n(rows.at(-1).value)
  for (let i = rows.length - 2; i >= 0; i--) {
    const a = rows[i], b = rows[i + 1]
    const span = b.timeSec - a.timeSec
    const x = `(${timeVariable}-${n(a.timeSec)})/${n(span)}`
    const ratio = a.interpolation === 'hold' ? '0' : a.interpolation === 'ease' ? `(${x})*(${x})*(3-2*(${x}))` : x
    const value = `(${n(a.value)}+(${n(b.value)}-${n(a.value)})*(${ratio}))`
    expression = `if(lt(${timeVariable}\\\,${n(b.timeSec)})\\\,${value}\\\,${expression})`
  }
  return `if(lt(${timeVariable}\\\,${n(rows[0].timeSec)})\\\,${n(rows[0].value)}\\\,${expression})`
}

function compileClipTransform(clip, label, filters, { width = 1920, height = 1080 } = {}) {
  const points = clip.keyframes || []
  const byProperty = property => points.some(point => point.property === property)
  const scale = keyframeExpression(points, 'scale', 1)
  const opacity = keyframeExpression(points, 'opacity', 1, 'T')
  const rotation = keyframeExpression(points, 'rotation', 0)
  for (const point of points) {
    if (point.property === 'scale' && (point.value < 0.05 || point.value > 8)) throw new RangeError(`clip ${clip.id} scale keyframes must be within [0.05, 8]`)
    if (point.property === 'opacity' && (point.value < 0 || point.value > 1)) throw new RangeError(`clip ${clip.id} opacity keyframes must be within [0, 1]`)
    if (point.property === 'rotation' && Math.abs(point.value) > 36000) throw new RangeError(`clip ${clip.id} rotation keyframe is outside supported bounds`)
    if (point.property === 'volume' && (point.value < 0 || point.value > 4)) throw new RangeError(`clip ${clip.id} volume keyframes must be within [0, 4] linear gain`)
    if (['positionX', 'positionY'].includes(point.property) && Math.abs(point.value) > 16384) throw new RangeError(`clip ${clip.id} position keyframe is outside supported bounds`)
  }
  let current = label
  const append = (name, filter) => { const next = `${current}_${name}`; filters.push(`[${current}]${filter}[${next}]`); current = next }
  if (byProperty('rotation')) {
    const rotCanvas = Math.ceil(Math.hypot(width, height) / 2) * 2
    append('rgba', 'format=rgba')
    append('rotate', `rotate=angle='(${rotation})*PI/180':ow=${rotCanvas}:oh=${rotCanvas}:c=none`)
  }
  if (byProperty('opacity')) append('opacity', `format=rgba,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='alpha(X,Y)*(${opacity})'`)
  // Dynamic scale must be the final per-clip filter: overlay eval=frame accepts
  // changing overlay dimensions, other filters in FFmpeg 9 reject resized frames.
  return { label: current, animated: points.length > 0, scaleExpression: byProperty('scale') ? scale : null }
}

/** Build a deterministic FFmpeg graph from a validated editable timeline. */
function directorShotOverrides(directorPlan, edl) {
  if (directorPlan == null) return { grades: new Map(), motions: new Map(), transitions: new Map() }
  if (!Array.isArray(directorPlan.shots) || !directorPlan.shots.length) throw new TypeError('directorPlan.shots must be a non-empty array')
  const fps = Number(directorPlan.rendererContract?.fps)
  const frames = Number(directorPlan.rendererContract?.frames)
  if (fps !== edl.fps || frames !== edl.durationFrames) throw new Error('director plan fps/frame range must exactly match the timeline')
  const seen = new Set(), grades = new Map(), motions = new Map(), transitions = new Map()
  const ordered = [...directorPlan.shots].sort((a, b) => a.startFrame - b.startFrame)
  let cursor = 0
  for (const shot of ordered) {
    if (!shot || typeof shot.id !== 'string' || !shot.id || seen.has(shot.id)) throw new Error('director plan shot ids must be unique non-empty strings')
    seen.add(shot.id)
    if (!Number.isSafeInteger(shot.startFrame) || !Number.isSafeInteger(shot.endFrameExclusive) || shot.startFrame !== cursor || shot.endFrameExclusive <= shot.startFrame || shot.endFrameExclusive > frames) throw new Error(`director shot frame range must be contiguous and bounded: ${shot.id}`)
    cursor = shot.endFrameExclusive
    const grade = shot.render?.colorGrade
    if (grade != null) {
      const normalized = normalizeColorGrade(grade)
      if (normalized.lut) throw new Error(`director shot ${shot.id} LUT grades require an explicit clip LUT binding; use a clip color grade instead`)
      grades.set(`shot-${shot.id}`, grade)
    }
    const motion = shot.render?.cameraMove
    if (motion != null) {
      const validPoint = point => point && typeof point === 'object' &&
        Number.isFinite(point.scale) && point.scale >= 1 && point.scale <= 2.5 &&
        Number.isFinite(point.x) && Math.abs(point.x) <= 16384 &&
        Number.isFinite(point.y) && Math.abs(point.y) <= 16384
      if (!validPoint(motion.from) || !validPoint(motion.to) || !['linear', 'ease'].includes(motion.easing || 'ease')) throw new TypeError(`director shot ${shot.id} cameraMove requires bounded from/to {scale,x,y} points and linear/ease easing`)
      motions.set(`shot-${shot.id}`, motion)
    }
    const transition = shot.render?.transition || {}
    const transitionIn = shot.render?.transitionIn ?? transition.in
    const transitionOut = shot.render?.transitionOut ?? transition.out
    const normalizeTransition = (value, edge) => {
      if (value == null) return null
      const supported = ['cut', 'fade', 'dissolve', 'wipe-left', 'wipe-right']
      if (!value || typeof value !== 'object' || !supported.includes(value.type)) throw new TypeError(`director shot ${shot.id} transition ${edge} type must be cut, fade, dissolve, wipe-left or wipe-right`)
      const durationSec = value.type === 'cut' ? 0 : Number(value.durationSec)
      if (!Number.isFinite(durationSec) || durationSec < 0 || durationSec > 5 || (value.type !== 'cut' && durationSec <= 0)) throw new RangeError(`director shot ${shot.id} transition ${edge} durationSec must be within (0, 5] (cut uses 0)`)
      return { type: value.type, durationSec }
    }
    const normalizedIn = normalizeTransition(transitionIn, 'in')
    const normalizedOut = normalizeTransition(transitionOut, 'out')
    if (normalizedIn || normalizedOut) transitions.set(`shot-${shot.id}`, { ...(normalizedIn ? { transitionIn: normalizedIn } : {}), ...(normalizedOut ? { transitionOut: normalizedOut } : {}) })
  }
  if (cursor !== frames) throw new Error('director shots must cover the complete timeline frame range')
  return { grades, motions, transitions }
}

export function compileVideoTimelineRender(project, { assetPaths, lutPaths = {}, directorPlan = null, width = 1920, height = 1080, fps = project?.fps, crf = 18, preset = 'medium' } = {}) {
  const edl = compileVideoTimeline(project)
  if (!edl.ok) throw new Error(`invalid timeline: ${edl.errors.join('; ')}`)
  if (!Number.isInteger(width) || width < 64 || width > 7680 || !Number.isInteger(height) || height < 64 || height > 4320) throw new RangeError('render dimensions are outside supported bounds')
  if (!Number.isFinite(fps) || fps < 1 || fps > 120) throw new RangeError('fps must be within [1, 120]')
  const shotOverrides = directorShotOverrides(directorPlan, edl)
  const videoTracks = edl.tracks.filter(t => ['video', 'overlay'].includes(t.kind) && !t.muted)
  const solo = videoTracks.filter(t => t.solo)
  const activeTracks = solo.length ? solo : videoTracks
  const clips = activeTracks.flatMap(track => track.clips.filter(clip => !clip.disabled).map(clip => ({ ...clip, trackId: track.id, trackIndex: track.index })))
  if (!clips.length) throw new Error('timeline has no active video clips')
  const inputs = [], filters = [], layers = []
  for (const clip of clips) {
    const path = assetPaths?.[clip.assetId]
    if (typeof path !== 'string' || !path.trim()) throw new Error(`missing explicit asset path binding: ${clip.assetId}`)
    const inputIndex = inputs.length; inputs.push(path)
    const duration = clip.durationFrames / edl.fps
    const points = clip.speedCurve || [{ progress: 0, rate: 1 }, { progress: 1, rate: 1 }]
    const cuts = [...new Set([0, ...points.slice(1, -1).map(p => p.progress), 1])].sort((a,b)=>a-b)
    const segmentLabels = []
    for (let s = 0; s < cuts.length - 1; s++) {
      const p0 = cuts[s], p1 = cuts[s + 1]
      const source0 = clip.sourceInSec + (clip.sourceOutSec - clip.sourceInSec) * mapVideoClipProgressToSource({ ...clip, speedCurve: points }, p0)
      const source1 = clip.sourceInSec + (clip.sourceOutSec - clip.sourceInSec) * mapVideoClipProgressToSource({ ...clip, speedCurve: points }, p1)
      const outputDuration = duration * (p1 - p0)
      const sourceDuration = source1 - source0
      if (sourceDuration <= 0 || outputDuration <= 0) throw new Error(`invalid speed segment in clip ${clip.id}`)
      const label = `c${layers.length}s${s}`; segmentLabels.push(`[${label}]`)
      const ptsFactor = outputDuration / sourceDuration
      filters.push(`[${inputIndex}:v]trim=start=${source0.toFixed(9)}:end=${source1.toFixed(9)},setpts=(PTS-STARTPTS)*${ptsFactor.toFixed(12)},scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2:color=black,setsar=1,fps=${edl.fps},format=yuv420p[${label}]`)
    }
    let clipLabel = `clip${layers.length}`
    if (segmentLabels.length === 1) filters.push(`${segmentLabels[0]}null[${clipLabel}]`)
    else filters.push(`${segmentLabels.join('')}concat=n=${segmentLabels.length}:v=1:a=0[${clipLabel}]`)
    const directorMotion = shotOverrides.motions.get(clip.id)
    const motionKeyframes = directorMotion ? [
      { property: 'scale', timeSec: 0, value: directorMotion.from.scale, interpolation: directorMotion.easing || 'ease' },
      { property: 'scale', timeSec: duration, value: directorMotion.to.scale, interpolation: 'linear' },
      { property: 'positionX', timeSec: 0, value: directorMotion.from.x, interpolation: directorMotion.easing || 'ease' },
      { property: 'positionX', timeSec: duration, value: directorMotion.to.x, interpolation: 'linear' },
      { property: 'positionY', timeSec: 0, value: directorMotion.from.y, interpolation: directorMotion.easing || 'ease' },
      { property: 'positionY', timeSec: duration, value: directorMotion.to.y, interpolation: 'linear' },
    ] : []
    const effectiveClip = motionKeyframes.length ? { ...clip, keyframes: [...(clip.keyframes || []), ...motionKeyframes] } : clip
    const transform = compileClipTransform(effectiveClip, clipLabel, filters, { width, height })
    clipLabel = transform.label
    const directorGrade = shotOverrides.grades.get(clip.id)
    const effectiveColorGrade = directorGrade ? normalizeColorGrade({ ...(clip.colorGrade || {}), ...directorGrade }) : clip.colorGrade
    if (effectiveColorGrade) {
      const lutPath = effectiveColorGrade.lut ? lutPaths?.[clip.assetId] : null
      const grade = compileColorGradeFilter(effectiveColorGrade, { lutPath })
      if (!grade.complete) throw new Error(`clip ${clip.id} requires a verified LUT path binding for asset ${clip.assetId}`)
      if (grade.filters.length) { const graded = `${clipLabel}g`; filters.push(`[${clipLabel}]${grade.filters.join(',')}[${graded}]`); clipLabel = graded }
    }
    const start = clip.startFrame / edl.fps, end = clip.endFrameExclusive / edl.fps
    const directorTransitions = shotOverrides.transitions.get(clip.id) || {}
    const effectiveTransitionIn = directorTransitions.transitionIn || clip.transitionIn
    const effectiveTransitionOut = directorTransitions.transitionOut || clip.transitionOut
    const transitionIn = effectiveTransitionIn?.type === 'cut' ? 0 : effectiveTransitionIn ? Math.min(effectiveTransitionIn.durationSec, duration / 2) : 0
    const transitionOut = effectiveTransitionOut?.type === 'cut' ? 0 : effectiveTransitionOut ? Math.min(effectiveTransitionOut.durationSec, duration / 2) : 0
    const supportedTransitions = ['cut','fade','dissolve','wipe-left','wipe-right','dip-to-black','dip-to-white']
    if (effectiveTransitionIn && !supportedTransitions.includes(effectiveTransitionIn.type)) throw new Error(`unsupported transition type for rendering: ${effectiveTransitionIn.type}`)
    if (effectiveTransitionOut && !supportedTransitions.includes(effectiveTransitionOut.type)) throw new Error(`unsupported transition type for rendering: ${effectiveTransitionOut.type}`)
    const wipeIn = transitionIn && effectiveTransitionIn?.type.startsWith('wipe-') ? effectiveTransitionIn.type : null
    const wipeOut = transitionOut && effectiveTransitionOut?.type.startsWith('wipe-') ? effectiveTransitionOut.type : null
    const fadeIn = transitionIn && ['fade','dissolve'].includes(effectiveTransitionIn?.type) ? transitionIn : 0
    const fadeOut = transitionOut && ['fade','dissolve'].includes(effectiveTransitionOut?.type) ? transitionOut : 0
    const dipIn = transitionIn && ['dip-to-black','dip-to-white'].includes(effectiveTransitionIn?.type) ? { dur: transitionIn, color: effectiveTransitionIn.type === 'dip-to-white' ? 'white' : 'black' } : null
    const dipOut = transitionOut && ['dip-to-black','dip-to-white'].includes(effectiveTransitionOut?.type) ? { dur: transitionOut, color: effectiveTransitionOut.type === 'dip-to-white' ? 'white' : 'black' } : null
    if (transitionIn || transitionOut) {
      const alpha = `alpha${layers.length}`
      let fade = 'format=rgba'
      if (dipIn) fade += `,fade=t=in:st=0:d=${dipIn.dur.toFixed(6)}:color=${dipIn.color}`
      if (dipOut) fade += `,fade=t=out:st=${Math.max(0,duration-dipOut.dur).toFixed(6)}:d=${dipOut.dur.toFixed(6)}:color=${dipOut.color}`
      if (fadeIn) fade += `,fade=t=in:st=0:d=${fadeIn.toFixed(6)}:alpha=1`
      if (fadeOut) fade += `,fade=t=out:st=${Math.max(0,duration-fadeOut).toFixed(6)}:d=${fadeOut.toFixed(6)}:alpha=1`
      if (wipeIn || wipeOut) {
        const conditions = []
        const wipeCondition = (type, progress, entering) => {
          const left = type === 'wipe-left'
          if (entering) return left ? `lt(X,W*(${progress}))` : `gte(X,W*(1-(${progress})))`
          return left ? `gte(X,W*(${progress}))` : `lt(X,W*(1-(${progress})))`
        }
        if (wipeIn) conditions.push(wipeCondition(wipeIn, `(T/${transitionIn.toFixed(9)})`, true))
        if (wipeOut) conditions.push(wipeCondition(wipeOut, `((T-${(duration-transitionOut).toFixed(9)})/${transitionOut.toFixed(9)})`, false))
        const mask = conditions.join('*')
        fade += `,geq=r='r(X,Y)':g='g(X,Y)':b='b(X,Y)':a='alpha(X,Y)*(${mask})'`
      }
      filters.push(`[${clipLabel}]${fade}[${alpha}]`); clipLabel = alpha
    }
    if (transform.scaleExpression != null) {
      const scaled = `${clipLabel}_scale`
      filters.push(`[${clipLabel}]scale=w='iw*${transform.scaleExpression}':h='ih*${transform.scaleExpression}':eval=frame[${scaled}]`)
      clipLabel = scaled
    }
    layers.push({ label: clipLabel, start, end, trackIndex: clip.trackIndex, clipId: clip.id, keyframes: effectiveClip.keyframes })
  }
  const duration = edl.durationFrames / edl.fps
  filters.push(`color=c=black:s=${width}x${height}:r=${edl.fps}:d=${(duration + 1 / edl.fps).toFixed(9)},format=yuv420p[base0]`)
  let base = 'base0'
  // Timeline track order is compositing order; clips on a track are deterministic by start frame then id.
  layers.sort((a,b)=>a.trackIndex-b.trackIndex||a.start-b.start||a.clipId.localeCompare(b.clipId))
  for (let i=0;i<layers.length;i++) {
    const layer=layers[i], next=`base${i+1}`
    const localTime = `t-${layer.start.toFixed(9)}`
    const x = keyframeExpression(layer.keyframes, 'positionX', 0, localTime)
    const y = keyframeExpression(layer.keyframes, 'positionY', 0, localTime)
    filters.push(`[${base}][${layer.label}]overlay=x='(W-w)/2+${x}':y='(H-h)/2+${y}':eval=frame:eof_action=pass:shortest=0:enable='between(t,${layer.start.toFixed(9)},${layer.end.toFixed(9)})'[${next}]`)
    base=next
  }
  filters.push(`[${base}]trim=duration=${(duration + 0.5 / edl.fps).toFixed(9)},setpts=PTS-STARTPTS,fps=${edl.fps},format=yuv420p[outv]`)
  const args=[]
  for (const input of inputs) args.push('-i',input)
  args.push('-filter_complex',filters.join(';'),'-map','[outv]','-an','-r',String(edl.fps),'-frames:v',String(edl.durationFrames),'-c:v','libx264','-preset',preset,'-crf',String(crf),'-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-color_range','tv','-movflags','+faststart')
  const renderGraph = buildVideoRenderGraph(edl, { assetPaths, lutPaths, width, height, crf, preset })
  return { ok:true, edl, renderGraph, inputs, args, filterGraph:filters.join(';'), output:{width,height,fps:edl.fps,frameCount:edl.durationFrames,durationSec:duration}, capabilities:{multiTrackVideo:true,constantAndPiecewiseLinearSpeed:true,colorGrade:true,directorShotColorGrade:true,directorShotCameraMove:true,directorShotTransitions:true,fadeDissolve:true,wipeTransitions:true,audio:true,keyframes:true,keyframeProperties:['opacity','scale','rotation','positionX','positionY','volume'],videoClipAudioAutomation:true,nonFadeTransitions:true,lut:true,subtitleBurnIn:true} }
}

/** Execute only after explicit asset bindings and media-root authorization. */
export async function renderVideoTimeline(project, { assetPaths, lutPaths = {}, directorPlan = null, audioProject = null, subtitlePath = null, subtitleStyle = {}, outputPath, allowedRoots, width=1920, height=1080, crf=18, preset='medium', ffmpegPath='ffmpeg', ffprobePath='ffprobe', timeoutMs=3600000, overwrite=false, processRunner=runProcess } = {}) {
  if (!Array.isArray(allowedRoots) || !allowedRoots.length) throw new TypeError('allowedRoots must contain at least one configured media root')
  const roots=await Promise.all(allowedRoots.map(p=>realpath(resolve(p))))
  const resolveAllowed=async(path,label,exists=true)=>{if(typeof path!=='string'||!path.trim())throw new TypeError(`${label} must be a path`);const abs=resolve(path);const canonical=exists?await realpath(abs):resolve(await realpath(dirname(abs)),basename(abs));if(!roots.some(root=>inside(root,canonical)))throw new Error(`${label} is outside allowed media roots`);if(exists){const info=await stat(canonical);if(!info.isFile())throw new Error(`${label} must be a regular file`)}return canonical}
  const bindings={}
  for(const [assetId,path] of Object.entries(assetPaths||{})) bindings[assetId]=await resolveAllowed(path,`assetPaths.${assetId}`)
  const verifiedLuts={}
  for(const [assetId,path] of Object.entries(lutPaths||{})) verifiedLuts[assetId]=await resolveAllowed(path,`lutPaths.${assetId}`)
  // A LUT binding is accepted only when its bytes match the immutable metadata stored on the clip.
  for(const track of project?.tracks||[]) for(const clip of track.clips||[]) if(clip.colorGrade?.lut){
    const lutPath=verifiedLuts[clip.assetId]
    if(!lutPath) throw new Error(`clip ${clip.id} requires a verified LUT path binding for asset ${clip.assetId}`)
    if(await hashFile(lutPath)!==clip.colorGrade.lut.sha256) throw new Error(`clip ${clip.id} LUT SHA-256 does not match timeline metadata`)
  }
  const destination=await resolveAllowed(outputPath,'outputPath',false)
  if(Object.values(bindings).some(path=>resolve(path)===destination)||Object.values(verifiedLuts).some(path=>resolve(path)===destination))throw new Error('outputPath must not overwrite an input asset or LUT')
  if(!overwrite){try{await access(destination);throw new Error('output already exists; set overwrite=true to replace it')}catch(e){if(e.code!=='ENOENT')throw e}}
  const activeVideoTracks = (project?.tracks || []).filter(track => ['video','overlay'].includes(track.kind) && !track.muted)
  const soloVideoTracks = activeVideoTracks.filter(track => track.solo)
  const renderVideoTracks = soloVideoTracks.length ? soloVideoTracks : activeVideoTracks
  const volumeKeyframeClips = renderVideoTracks.flatMap(track => track.clips.map(clip => ({ ...clip, assetId: clip.assetId }))).filter(clip => (clip.keyframes || []).some(point => point.property === 'volume'))
  const hasClipAudio = volumeKeyframeClips.length > 0
  const hasPost = Boolean(audioProject || subtitlePath || hasClipAudio)
  const tempVideo = hasPost ? resolve(dirname(destination),`.${basename(destination)}.${process.pid}.${randomUUID()}.video.mp4`) : destination
  const tempAudio = audioProject ? resolve(dirname(destination),`.${basename(destination)}.${process.pid}.${randomUUID()}.audio.wav`) : null
  const tempFinal = hasPost ? resolve(dirname(destination),`.${basename(destination)}.${process.pid}.${randomUUID()}.final.mp4`) : null
  let subtitle = null
  try {
    if(subtitlePath) {
      subtitle=await resolveAllowed(subtitlePath,'subtitlePath')
      const subtitleInfo=await stat(subtitle)
      if(subtitleInfo.size>2*1024*1024) throw new RangeError('subtitle file exceeds 2 MiB')
    }
    const plan=compileVideoTimelineRender(project,{assetPaths:bindings,lutPaths:verifiedLuts,directorPlan,width,height,crf,preset})
    let normalizedSubtitleStyle=null
    if(subtitle){
      const parsed=parseSubtitles(await readFile(subtitle,'utf8'))
      if(!parsed.cueCount) throw new Error('subtitle file contains no readable SRT/VTT cues')
      const validation=validateSubtitles(parsed.cues,{durationSec:plan.output.durationSec})
      if(!validation.ok) throw new Error(`subtitle validation failed: ${validation.errors.join('; ')}`)
      normalizedSubtitleStyle=compileSubtitleForceStyle(subtitleStyle)
    }
    const videoResult=await renderVideoTimelineVideoOnly(project,{assetPaths:bindings,lutPaths:verifiedLuts,directorPlan,outputPath:tempVideo,allowedRoots,width,height,crf,preset,ffmpegPath,ffprobePath,timeoutMs,overwrite:true,processRunner})
    let audioResult=null
    if(audioProject){
      const validation=validateAudioProject(audioProject)
      if(!validation.ok)throw new Error(`invalid audio project: ${validation.errors.join('; ')}`)
      if(getAudioProjectDuration(audioProject)>plan.output.durationSec+0.05)throw new Error('audio project duration exceeds video timeline; trim it or extend the video timeline explicitly')
      audioResult=await renderAudioProject(audioProject,tempAudio,{allowedRoots,ffmpegPath,timeoutMs,overwrite:false,processRunner})
    }
    if(hasPost){
      const args=['-hide_banner','-loglevel','error','-y','-i',tempVideo]
      let nextInput = 1
      const audioProjectInput = tempAudio ? nextInput++ : null
      if(tempAudio)args.push('-i',tempAudio)
      const clipAudioInputs = []
      for (const clip of volumeKeyframeClips) {
        const path = bindings[clip.assetId]
        const probeAudio = await processRunner(ffprobePath,['-v','error','-select_streams','a:0','-show_entries','stream=codec_type','-of','json',path],{timeoutMs:30000,maxOutputBytes:64*1024})
        const audioStreams = JSON.parse(probeAudio.stdout).streams || []
        if (!audioStreams.length) throw new Error(`clip ${clip.id} has volume keyframes but its bound asset has no audio stream`)
        args.push('-i',path)
        clipAudioInputs.push({ clip, inputIndex: nextInput++ })
      }
      const filters=[]
      if(subtitle){const safe=subtitle.replace(/\\/g,'\\\\').replace(/:/g,'\\:').replace(/'/g,"\\'").replace(/,/g,'\\\\,');filters.push(`[0:v]subtitles=filename='${safe}':force_style='${normalizedSubtitleStyle.replace(/:/g,'\\:').replace(/'/g,"\\'")}'[outv]`)}
      const clipAudioLabels=[]
      for (let clipIndex=0; clipIndex<clipAudioInputs.length; clipIndex++) {
        const {clip,inputIndex}=clipAudioInputs[clipIndex]
        const duration=clipDurationSec(clip)
        const points=clip.speedCurve || [{progress:0,rate:1},{progress:1,rate:1}]
        const cuts=[...new Set([0,...points.slice(1,-1).map(point=>point.progress),1])].sort((a,b)=>a-b)
        const segments=[]
        let outputOffset=0
        for(let segmentIndex=0;segmentIndex<cuts.length-1;segmentIndex++){
          const p0=cuts[segmentIndex],p1=cuts[segmentIndex+1]
          const source0=clip.sourceInSec+(clip.sourceOutSec-clip.sourceInSec)*mapVideoClipProgressToSource({...clip,speedCurve:points},p0)
          const source1=clip.sourceInSec+(clip.sourceOutSec-clip.sourceInSec)*mapVideoClipProgressToSource({...clip,speedCurve:points},p1)
          const outputDuration=duration*(p1-p0),sourceDuration=source1-source0
          if(outputDuration<=0||sourceDuration<=0)throw new Error(`invalid audio speed segment in clip ${clip.id}`)
          let tempo=sourceDuration/outputDuration
          if(!Number.isFinite(tempo)||tempo<=0)throw new Error(`invalid audio tempo ratio in clip ${clip.id}`)
          const tempoFilters=[]
          while(tempo>2.000001&&tempoFilters.length<64){tempoFilters.push('atempo=2');tempo/=2}
          while(tempo<0.499999&&tempoFilters.length<64){tempoFilters.push('atempo=0.5');tempo/=0.5}
          tempoFilters.push(`atempo=${Number(tempo.toFixed(8))}`)
          const volume=keyframeExpression(clip.keyframes||[],'volume',1,`(t+${outputOffset.toFixed(9)})`)
          const label=`vclipaudio${clipIndex}s${segmentIndex}`
          const chain=[`atrim=start=${source0.toFixed(9)}:end=${source1.toFixed(9)}`,'asetpts=PTS-STARTPTS',...tempoFilters,`volume='${volume}':eval=frame`,'aformat=sample_fmts=fltp:channel_layouts=stereo']
          filters.push(`[${inputIndex}:a:0]${chain.join(',')}[${label}]`)
          segments.push(`[${label}]`)
          outputOffset+=outputDuration
        }
        const joined=`vclipaudio${clipIndex}`
        if(segments.length===1)filters.push(`${segments[0]}anull[${joined}]`)
        else filters.push(`${segments.join('')}concat=n=${segments.length}:v=0:a=1[${joined}]`)
        const delayed=`vclipaudiodelay${clipIndex}`
        filters.push(`[${joined}]adelay=${Math.max(0,Math.round(clip.startSec*1000))}|${Math.max(0,Math.round(clip.startSec*1000))},apad,atrim=duration=${plan.output.durationSec.toFixed(9)}[${delayed}]`)
        clipAudioLabels.push(`[${delayed}]`)
      }
      if(audioProjectInput!==null){filters.push(`[${audioProjectInput}:a:0]apad,atrim=duration=${plan.output.durationSec.toFixed(9)}[projectaudio]`);clipAudioLabels.push('[projectaudio]')}
      if(clipAudioLabels.length){
        const mixInputs=[...clipAudioLabels]
        if(mixInputs.length===1)filters.push(`${mixInputs[0]}anull[outa]`)
        else filters.push(`${mixInputs.join('')}amix=inputs=${mixInputs.length}:duration=longest:dropout_transition=0:normalize=0,alimiter=limit=0.98:level=disabled[outa]`)
      }
      if(filters.length)args.push('-filter_complex',filters.join(';'))
      args.push('-map',subtitle?'[outv]':'0:v:0')
      if(clipAudioLabels.length)args.push('-map','[outa]','-c:a','aac','-b:a','256k')
      else args.push('-an')
      args.push('-c:v','libx264','-preset',preset,'-crf',String(crf),'-pix_fmt','yuv420p','-t',String(plan.output.durationSec),'-movflags','+faststart',tempFinal)
      await processRunner(ffmpegPath,args,{timeoutMs,maxOutputBytes:512*1024})
      const probe=await processRunner(ffprobePath,['-v','error','-count_frames','-show_entries','stream=codec_type,codec_name,width,height,nb_read_frames:format=duration','-of','json',tempFinal],{timeoutMs:30000,maxOutputBytes:256*1024})
      const metadata=JSON.parse(probe.stdout),streams=metadata.streams||[],finalVideo=streams.find(s=>s.codec_type==='video')
      if(!finalVideo||Number(finalVideo.width)!==width||Number(finalVideo.height)!==height||Number(finalVideo.nb_read_frames)!==plan.output.frameCount||((audioProject||hasClipAudio)&&!streams.some(s=>s.codec_type==='audio')))throw new Error(`final mux verification failed: expected ${width}x${height}/${plan.output.frameCount} frames and requested streams`)
      const info=await stat(tempFinal);if(info.size<1024)throw new Error('final mux output is suspiciously small')
      if(overwrite) await rename(tempFinal,destination)
      else { await link(tempFinal,destination); await rm(tempFinal,{force:true}) }
    }
    const final=await stat(destination)
    return {...videoResult,outputPath:destination,outputHash:await hashFile(destination),sizeBytes:final.size,audio:audioResult?{included:true,durationSec:audioResult.durationSec,trackCount:audioResult.trackCount,clipAudioCount:volumeKeyframeClips.length}:hasClipAudio?{included:true,source:'video-clip-audio-keyframes',clipCount:volumeKeyframeClips.length}:null,subtitles:{burnedIn:Boolean(subtitle),style:subtitle?subtitleStyle:null},lutCount:Object.keys(verifiedLuts).length,capabilities:plan.capabilities,modifiedSources:false}
  } finally { await Promise.all([tempVideo!==destination?rm(tempVideo,{force:true}):Promise.resolve(),tempAudio?rm(tempAudio,{force:true}):Promise.resolve(),tempFinal?rm(tempFinal,{force:true}):Promise.resolve()]) }
}

// The low-level video-only renderer is kept private to preserve the public transactional wrapper.
async function renderVideoTimelineVideoOnly(project, options) {
  const { assetPaths, lutPaths={}, directorPlan=null, outputPath, allowedRoots, width=1920, height=1080, crf=18, preset='medium', ffmpegPath='ffmpeg', ffprobePath='ffprobe', timeoutMs=3600000, overwrite=false, processRunner=runProcess }=options
  const roots=await Promise.all(allowedRoots.map(p=>realpath(resolve(p))))
  const resolveAllowed=async(path,label,exists=true)=>{if(typeof path!=='string'||!path.trim())throw new TypeError(`${label} must be a path`);const abs=resolve(path);const canonical=exists?await realpath(abs):resolve(await realpath(dirname(abs)),basename(abs));if(!roots.some(root=>inside(root,canonical)))throw new Error(`${label} is outside allowed media roots`);return canonical}
  const bindings={};for(const [id,path] of Object.entries(assetPaths||{}))bindings[id]=await resolveAllowed(path,`assetPaths.${id}`)
  const verifiedLuts={};for(const [id,path] of Object.entries(lutPaths||{}))verifiedLuts[id]=await resolveAllowed(path,`lutPaths.${id}`)
  const plan=compileVideoTimelineRender(project,{assetPaths:bindings,lutPaths:verifiedLuts,directorPlan,width,height,crf,preset})
  const destination=await resolveAllowed(outputPath,'outputPath',false)
  if(plan.inputs.some(path=>resolve(path)===destination))throw new Error('outputPath must not overwrite an input asset')
  if(!overwrite){try{await access(destination);throw new Error('output already exists; set overwrite=true to replace it')}catch(e){if(e.code!=='ENOENT')throw e}}
  const temp=resolve(dirname(destination),`.${basename(destination)}.${process.pid}.${randomUUID()}.tmp.mp4`)
  try{await processRunner(ffmpegPath,['-hide_banner','-loglevel','error','-y',...plan.args,temp],{timeoutMs,maxOutputBytes:512*1024});const info=await stat(temp);if(!info.isFile()||info.size<1024)throw new Error('FFmpeg timeline output is missing or suspiciously small');const probe=await processRunner(ffprobePath,['-v','error','-count_frames','-show_entries','format=duration:stream=codec_type,codec_name,width,height,avg_frame_rate,nb_read_frames','-of','json',temp],{timeoutMs:30000,maxOutputBytes:256*1024});const metadata=JSON.parse(probe.stdout),video=metadata.streams?.find(s=>s.codec_type==='video'),frameCount=Number(video?.nb_read_frames);if(!video||frameCount!==plan.output.frameCount||Number(video.width)!==width||Number(video.height)!==height)throw new Error(`timeline render verification failed: expected ${width}x${height}/${plan.output.frameCount} frames`);await rename(temp,destination);const final=await stat(destination);return{ok:true,outputPath:destination,outputHash:await hashFile(destination),sizeBytes:final.size,frameCount,width,height,fps:video.avg_frame_rate,durationSec:Number(metadata.format?.duration),timelineRevision:plan.edl.timelineRevision,projectId:plan.edl.projectId,clipCount:plan.edl.tracks.reduce((n,t)=>n+t.clips.length,0),trackCount:plan.edl.tracks.length,capabilities:plan.capabilities,modifiedSources:false}}finally{await rm(temp,{force:true}).catch(()=>{})}
}

/**
 * Render an exact timeline range through the same final-render path, then trim
 * the verified full composition to a frame-aligned preview file. This favors
 * preview/final parity over speed: filters, transitions, LUTs, subtitles and
 * audio automation are not reimplemented in a second preview graph.
 */
export async function renderVideoTimelinePreview(project, options = {}) {
  const {
    startSec, endSec, outputPath, allowedRoots, width = 960, height = 540,
    ffmpegPath = 'ffmpeg', ffprobePath = 'ffprobe', timeoutMs = 3600000,
    processRunner = runProcess, overwrite = false, ...renderOptions
  } = options
  if (!Array.isArray(allowedRoots) || !allowedRoots.length) throw new TypeError('allowedRoots must contain at least one configured media root')
  const fps = Number(project?.fps)
  if (!Number.isFinite(fps) || fps < 1 || fps > 120) throw new RangeError('project fps must be within [1, 120]')
  if (!Number.isFinite(startSec) || !Number.isFinite(endSec) || startSec < 0 || endSec <= startSec || endSec - startSec > 300) throw new RangeError('preview range must be within 0..300 seconds and end after start')
  const startFrame = Math.round(startSec * fps), endFrame = Math.round(endSec * fps)
  if (endFrame <= startFrame) throw new RangeError('preview range collapses below one output frame')
  if (endFrame > Math.round(Number(project?.durationSec) * fps)) throw new RangeError('preview range exceeds the project timeline duration')
  const frameStartSec = startFrame / fps, frameEndSec = endFrame / fps
  const roots = await Promise.all(allowedRoots.map(path => realpath(resolve(path))))
  const destinationPath = resolve(outputPath)
  const parent = await realpath(dirname(destinationPath))
  const destination = resolve(parent, basename(destinationPath))
  if (!roots.some(root => inside(root, destination))) throw new Error('outputPath is outside allowed media roots')
  const protectedPaths = [
    ...Object.values(options.assetPaths || {}), ...Object.values(options.lutPaths || {}), options.subtitlePath,
    ...(options.audioProject?.tracks || []).flatMap(track => (track.clips || []).map(clip => clip.source)),
  ].filter(value => typeof value === 'string' && value.trim())
  for (const inputPath of protectedPaths) if (resolve(await realpath(resolve(inputPath))) === destination) throw new Error('outputPath must not overwrite an input asset, LUT, subtitle or audio source')
  try {
    const existing = await lstat(destination)
    if (existing.isSymbolicLink() || !existing.isFile()) throw new Error('outputPath must be a regular file, not a symlink or special file')
  } catch (error) { if (error.code !== 'ENOENT') throw error }
  if (!overwrite) {
    try { await access(destination); throw new Error('output already exists; set overwrite=true to replace it') }
    catch (error) { if (error.code !== 'ENOENT') throw error }
  }
  const fullPath = resolve(parent, `.${basename(destination)}.${process.pid}.${randomUUID()}.full.mp4`)
  const previewPath = resolve(parent, `.${basename(destination)}.${process.pid}.${randomUUID()}.preview.mp4`)
  try {
    const full = await renderVideoTimeline(project, {
      ...renderOptions, outputPath: fullPath, allowedRoots, width, height,
      ffmpegPath, ffprobePath, timeoutMs, overwrite: false, processRunner,
    })
    const fullProbe = await processRunner(ffprobePath, ['-v','error','-show_entries','stream=codec_type','-of','json',fullPath], { timeoutMs: 30000, maxOutputBytes: 64 * 1024 })
    const hasAudio = (JSON.parse(fullProbe.stdout).streams || []).some(stream => stream.codec_type === 'audio')
    const args = ['-hide_banner','-loglevel','error','-y','-i',fullPath,
      '-vf',`trim=start_frame=${startFrame}:end_frame=${endFrame},setpts=PTS-STARTPTS`]
    if (hasAudio) args.push('-af',`atrim=start=${frameStartSec.toFixed(9)}:end=${frameEndSec.toFixed(9)},asetpts=PTS-STARTPTS`)
    else args.push('-an')
    args.push('-frames:v',String(endFrame-startFrame),'-r',String(fps),'-c:v','libx264','-preset',renderOptions.preset || 'ultrafast','-crf',String(renderOptions.crf ?? 23),'-pix_fmt','yuv420p')
    if (hasAudio) args.push('-c:a','aac','-b:a','192k')
    args.push('-movflags','+faststart',previewPath)
    await processRunner(ffmpegPath,args,{timeoutMs,maxOutputBytes:512*1024})
    const probe = await processRunner(ffprobePath,['-v','error','-count_frames','-show_entries','stream=codec_type,width,height,nb_read_frames:format=duration','-of','json',previewPath],{timeoutMs:30000,maxOutputBytes:128*1024})
    const metadata = JSON.parse(probe.stdout), streams = metadata.streams || [], video = streams.find(stream => stream.codec_type === 'video')
    if (!video || Number(video.width) !== width || Number(video.height) !== height || Number(video.nb_read_frames) !== endFrame-startFrame || (hasAudio && !streams.some(stream => stream.codec_type === 'audio'))) throw new Error(`preview verification failed: expected ${width}x${height}/${endFrame-startFrame} frames and source audio parity`)
    const info = await stat(previewPath)
    if (!info.isFile() || info.size < 1024) throw new Error('preview output is missing or suspiciously small')
    if (overwrite) await rename(previewPath,destination)
    else { await link(previewPath,destination); await rm(previewPath,{force:true}) }
    const final = await stat(destination)
    return { ok:true, preview:true, outputPath:destination, outputHash:await hashFile(destination), sizeBytes:final.size, width, height, fps, startFrame, endFrameExclusive:endFrame, frameCount:endFrame-startFrame, startSec:frameStartSec, durationSec:(endFrame-startFrame)/fps, audioIncluded:hasAudio, sourceRenderHash:full.outputHash, parity:'same-final-render-path-then-frame-trim', modifiedSources:false }
  } finally {
    await Promise.all([rm(fullPath,{force:true}),rm(previewPath,{force:true})])
  }
}
