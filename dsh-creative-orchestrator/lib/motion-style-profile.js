const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
export const MOTION_STYLE_PROFILES=Object.freeze({
  restrained:{id:'restrained',label:'Restrained Premium',intensity:0.38,palette:['#171A20','#20252D','#4FA894','#E8EDF2'],motion:{ease:'smoothstep',overshoot:0.04,blur:0.12},typography:{scale:1,tracking:0.015},transitions:['soft-dissolve','masked-reveal','depth-pan'],audio:{reactivity:0.22},render:{motionBlurSamples:1,grain:0.08}},
  kinetic:{id:'kinetic',label:'Kinetic / KIRO',intensity:0.88,palette:['#090A12','#171A2C','#63E6D2','#F5F7FF'],motion:{ease:'expo-out',overshoot:0.22,blur:0.72},typography:{scale:1.12,tracking:0.045},transitions:['glitch-slice','whip-pan','chromatic-burst','pixel-trail'],audio:{reactivity:0.9},render:{motionBlurSamples:4,grain:0.28}},
  collage:{id:'collage',label:'Editorial Collage',intensity:0.62,palette:['#F0EBDD','#E2D8C8','#D96B4C','#202020'],motion:{ease:'back-out',overshoot:0.16,blur:0.08},typography:{scale:1.04,tracking:0.025},transitions:['paper-cut','sticker-pop','hard-cut'],audio:{reactivity:0.48},render:{motionBlurSamples:2,grain:0.18}},
  chrome3d:{id:'chrome3d',label:'Chrome 3D',intensity:0.74,palette:['#090B10','#252A32','#A9C5D8','#F4F7FA'],motion:{ease:'smoothstep',overshoot:0.08,blur:0.24},typography:{scale:1.08,tracking:0.03},transitions:['camera-orbit','specular-wipe','depth-dissolve'],audio:{reactivity:0.56},render:{motionBlurSamples:3,grain:0.1}},
  vj:{id:'vj',label:'VJ Loop',intensity:0.82,palette:['#05060B','#11182A','#8D70FF','#F4F1FF'],motion:{ease:'linear',overshoot:0,blur:0.32},typography:{scale:1,tracking:0.02},transitions:['beat-flash','feedback-loop','radial-wipe'],audio:{reactivity:0.96},render:{motionBlurSamples:2,grain:0.2}}
})
export function resolveMotionStyle(input={}){
  const id=typeof input==='string'?input:(input.id||'restrained'); const base=MOTION_STYLE_PROFILES[id]
  if(!base)return {ok:false,error:`unknown motion style: ${id}`,available:Object.keys(MOTION_STYLE_PROFILES)}
  const patch=typeof input==='object'?input:{}; const intensity=clamp(Number.isFinite(Number(patch.intensity))?Number(patch.intensity):base.intensity,0,1)
  const result={...base,...patch,id,label:patch.label||base.label,intensity,palette:Array.isArray(patch.palette)&&patch.palette.length?patch.palette.slice(0,8):[...base.palette],motion:{...base.motion,...(patch.motion||{})},typography:{...base.typography,...(patch.typography||{})},audio:{...base.audio,...(patch.audio||{})},render:{...base.render,...(patch.render||{})}}
  if(!Array.isArray(result.transitions)||result.transitions.some(x=>typeof x!=='string'))return {ok:false,error:'transitions must be an array of strings'}
  if(!result.palette.every(x=>typeof x==='string'&&/^#[0-9a-f]{6}$/i.test(x)))return {ok:false,error:'palette entries must be 6-digit hex colors'}
  result.motion.overshoot=clamp(Number(result.motion.overshoot)||0,0,0.5); result.audio.reactivity=clamp(Number(result.audio.reactivity)||0,0,1)
  return {ok:true,profile:result}
}
