const METHODS=['capabilities','validate','renderFrame','renderSegment']

const finite = (value, fallback) => Number.isFinite(Number(value)) ? Number(value) : fallback
const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

/** Resolve storyboard metadata into exact global-frame directives for a renderer. */
export function resolveDirectorRenderContext(plan, { frame = null, segment = null, fps = null } = {}) {
  if (!plan || !Array.isArray(plan.shots)) return null
  const rate = Math.max(1, Math.min(120, finite(fps, finite(plan.rendererContract?.fps, 30))))
  const frameFor = (shot, event) => {
    const start = Number.isSafeInteger(shot.startFrame) ? shot.startFrame : Math.round(finite(shot.startSec, 0) * rate)
    const end = Number.isSafeInteger(shot.endFrameExclusive) ? shot.endFrameExclusive : Math.round(finite(shot.endSec, 0) * rate)
    const ratio = clamp(finite(event.atRatio, 0), 0, 1)
    return clamp(start + Math.round((end - start) * ratio), start, Math.max(start, end - 1))
  }
  const mapShot = shot => {
    const startFrame = Number.isSafeInteger(shot.startFrame) ? shot.startFrame : Math.max(0, Math.round(finite(shot.startSec, 0) * rate))
    const endFrameExclusive = Number.isSafeInteger(shot.endFrameExclusive) ? shot.endFrameExclusive : Math.max(startFrame, Math.round(finite(shot.endSec, 0) * rate))
    return {
      id: String(shot.id || ''), title: String(shot.title || ''), startFrame, endFrameExclusive,
      visualTask: String(shot.visualTask || shot.purpose || ''),
      visualGrammar: shot.visualGrammar && typeof shot.visualGrammar === 'object' ? { ...shot.visualGrammar } : {},
      visualChanges: (Array.isArray(shot.visualChangePlan) ? shot.visualChangePlan : []).slice(0, 12).map(event => ({
        frame: frameFor({ ...shot, startFrame, endFrameExclusive }, event),
        atRatio: clamp(finite(event.atRatio, 0), 0, 1), action: String(event.action || ''), reason: String(event.reason || ''),
      })),
    }
  }
  if (segment) {
    const startFrame = Math.max(0, Math.floor(finite(segment.startFrame, 0)))
    const endFrameExclusive = Math.max(startFrame, Math.floor(finite(segment.endFrameExclusive, finite(segment.endFrame, startFrame))))
    const shots = plan.shots.map(mapShot).filter(shot => shot.endFrameExclusive > startFrame && shot.startFrame < endFrameExclusive)
      .map(shot => ({ ...shot, visualChanges: shot.visualChanges.filter(event => event.frame >= startFrame && event.frame < endFrameExclusive) }))
    return { schemaVersion: 1, source: 'director-plan', fps: rate, scope: 'segment', startFrame, endFrameExclusive, shots }
  }
  if (!Number.isSafeInteger(frame) || frame < 0) return null
  const active = plan.shots.map(mapShot).find(shot => frame >= shot.startFrame && frame < shot.endFrameExclusive)
  return active ? { schemaVersion: 1, source: 'director-plan', fps: rate, scope: 'frame', frame, activeShot: active, activeChanges: active.visualChanges.filter(event => event.frame <= frame) } : null
}
export function validateRendererAdapter(adapter){
  const errors=[]; if(!adapter||typeof adapter!=='object')return {ok:false,errors:['adapter must be an object']}
  for(const name of METHODS)if(typeof adapter[name]!=='function')errors.push(`missing adapter method: ${name}`)
  if(adapter.dispose!==undefined&&typeof adapter.dispose!=='function')errors.push('dispose must be a function')
  return {ok:errors.length===0,errors}
}
export async function negotiateRenderer(adapters,project={}){
  const candidates=[]; const rejected=[]
  for(const adapter of Array.isArray(adapters)?adapters:[]){const shape=validateRendererAdapter(adapter);if(!shape.ok){rejected.push({id:adapter?.id||'unknown',errors:shape.errors});continue}
    try{const caps=await adapter.capabilities();const check=await adapter.validate(project);if(check?.ok===false){rejected.push({id:adapter.id,errors:check.errors||['project validation failed']});continue}candidates.push({id:adapter.id,capabilities:caps||{},adapter})}catch(error){rejected.push({id:adapter.id||'unknown',errors:[String(error?.message||error)]})}}
  return {ok:candidates.length>0,candidates,rejected}
}
export async function renderWithAdapter(adapter,request={}){
  const shape=validateRendererAdapter(adapter);if(!shape.ok)throw new TypeError(shape.errors.join('; '))
  const valid=await adapter.validate(request.project||{});if(valid?.ok===false)throw new Error(`renderer validation failed: ${(valid.errors||[]).join('; ')}`)
  const directorPlan = request.directorPlan || request.project?.directorPlan || null
  if(request.segment) {
    const directorContext = request.directorContext || resolveDirectorRenderContext(directorPlan, { segment: request.segment, fps: request.fps })
    return adapter.renderSegment(request.segment,{...request,directorContext,signal:request.signal})
  }
  if(!Number.isFinite(request.timeSec)||request.timeSec<0)throw new RangeError('timeSec must be a finite non-negative number')
  const fps = Math.max(1, finite(request.fps, finite(directorPlan?.rendererContract?.fps, 30)))
  const frame = Math.floor(request.timeSec * fps)
  const directorContext = request.directorContext || resolveDirectorRenderContext(directorPlan, { frame, fps })
  return adapter.renderFrame(request.timeSec,{...request,directorContext,signal:request.signal})
}
