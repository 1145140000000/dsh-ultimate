import { createHash } from 'node:crypto'
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
export const MOTION_RECIPES=Object.freeze({
  softDissolve:{type:'transition',durationSec:0.8,parameters:{overlap:0.35,blur:0.08}},
  maskedReveal:{type:'transition',durationSec:0.65,parameters:{feather:0.12,angleDeg:18}},
  glitchSlice:{type:'transition',durationSec:0.42,parameters:{slices:8,displacement:0.035,chromatic:0.012}},
  particleField:{type:'particles',durationSec:4,parameters:{count:180,speed:0.18,spread:0.8}},
  cameraOrbit:{type:'camera',durationSec:3,parameters:{turnDeg:24,radius:4,elevationDeg:8}},
  typographyReveal:{type:'typography',durationSec:1.1,parameters:{charStaggerSec:0.035,risePx:32,blurPx:12}},
  parallaxDrift:{type:'camera',durationSec:5.5,parameters:{travelX:0.035,travelY:0.018,depth:0.6}},
  impactBurst:{type:'transition',durationSec:0.28,parameters:{scale:1.18,shakePx:12,flash:0.45}},
  logoReveal:{type:'typography',durationSec:1.4,parameters:{maskFeather:0.08,trackingStart:0.12,trackingEnd:0.02}},
  filmBurn:{type:'transition',durationSec:0.9,parameters:{intensity:0.45,edge:0.3}},
  speedLines:{type:'overlay',durationSec:0.55,parameters:{count:36,angleDeg:-12,length:0.32}},
  radialBurst:{type:'particles',durationSec:0.8,parameters:{count:120,spread:1,speed:0.6}},
  cameraPush:{type:'camera',durationSec:2.8,parameters:{zoom:1.08,ease:'smoothstep'}},
  lightSweep:{type:'overlay',durationSec:1.2,parameters:{width:0.18,angleDeg:18,intensity:0.7}},
  typewriter:{type:'typography',durationSec:1.8,parameters:{charactersPerSec:24,cursor:true}}
})
export function seededUnit(seed,index=0){const hex=createHash('sha256').update(`${String(seed)}:${index}`).digest('hex').slice(0,13);return parseInt(hex,16)/0x1fffffffffffff}
export function resolveMotionRecipe(name,overrides={},seed='dsh'){
  const base=MOTION_RECIPES[name];if(!base)return {ok:false,error:`unknown recipe: ${name}`,available:Object.keys(MOTION_RECIPES)}
  const parameters={...base.parameters,...overrides};for(const [key,value] of Object.entries(parameters)){if(typeof value==='number'&&!Number.isFinite(value))return {ok:false,error:`invalid numeric parameter: ${key}`}}
  if('count'in parameters)parameters.count=Math.round(clamp(parameters.count,1,10000));if('slices'in parameters)parameters.slices=Math.round(clamp(parameters.slices,1,128));if('durationSec'in overrides&&(!Number.isFinite(overrides.durationSec)||overrides.durationSec<=0||overrides.durationSec>120))return {ok:false,error:'durationSec override must be within (0, 120]'}
  const ranges={charStaggerSec:[0,0.25],risePx:[0,500],blurPx:[0,80],travelX:[-1,1],travelY:[-1,1],depth:[0,1],scale:[0.5,2.5],shakePx:[0,80],flash:[0,1],maskFeather:[0,1],trackingStart:[-0.2,0.5],trackingEnd:[-0.2,0.5],intensity:[0,1],edge:[0,1],angleDeg:[-180,180],length:[0,2],spread:[0,2],speed:[0,5],zoom:[0.5,3],width:[0.01,1],charactersPerSec:[1,120],turnDeg:[-360,360],radius:[0.1,50],elevationDeg:[-89,89],overlap:[0,1],feather:[0,1],displacement:[0,0.2],chromatic:[0,0.1]};for(const [key,[min,max]] of Object.entries(ranges))if(key in parameters&&typeof parameters[key]==='number')parameters[key]=clamp(parameters[key],min,max)
  return {ok:true,recipe:{name,type:base.type,durationSec:overrides.durationSec||base.durationSec,parameters,seed:String(seed),deterministic:true}}
}
export function generateParticleSeeds(seed,count=100){const n=Math.max(0,Math.min(10000,Math.floor(Number(count)||0)));return Array.from({length:n},(_,i)=>({id:i,x:seededUnit(seed,`${i}:x`),y:seededUnit(seed,`${i}:y`),phase:seededUnit(seed,`${i}:phase`)}))}
