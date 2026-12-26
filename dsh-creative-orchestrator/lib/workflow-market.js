const CATEGORIES=new Set(['video','learning','prompting','quality','automation'])
export function validateWorkflowManifest(m={}) {
  const errors=[]; const id=String(m.id||'')
  if(!/^[a-z0-9][a-z0-9.-]{1,79}$/.test(id))errors.push('invalid id')
  if(!String(m.name||'').trim())errors.push('name required')
  if(!CATEGORIES.has(m.category))errors.push('unsupported category')
  if(!Array.isArray(m.steps)||m.steps.length<1||m.steps.length>30)errors.push('steps must contain 1..30 entries')
  const seen=new Set()
  for(const [i,s] of (m.steps||[]).entries()){
    if(!/^[a-z][a-z0-9_-]{0,39}$/.test(String(s.id||'')))errors.push(`step ${i}: invalid id`)
    else if(seen.has(s.id))errors.push(`step ${i}: duplicate id ${s.id}`)
    else seen.add(s.id)
    if(!['tool','prompt','manual','quality-gate','skill'].includes(s.type))errors.push(`step ${i}: unsupported type`)
    if(s.type==='tool'&&!/^([a-z][a-z0-9_]{1,79})$/.test(String(s.tool||'')))errors.push(`step ${i}: invalid tool name`)
    if(s.integration!==undefined&&!['dsh-drawai','llc-pv-skill','native'].includes(s.integration))errors.push(`step ${i}: unsupported integration`)
    if(s.type==='skill'&&!/^[a-z0-9][a-z0-9-]{1,79}$/.test(String(s.skill||'')))errors.push(`step ${i}: invalid skill id`)
    if(s.inputBindings!==undefined&&(!s.inputBindings||typeof s.inputBindings!=='object'||Array.isArray(s.inputBindings)))errors.push(`step ${i}: inputBindings must be an object`)
    if(s.dependsOn!==undefined&&(!Array.isArray(s.dependsOn)||s.dependsOn.length>30||s.dependsOn.some(dep=>typeof dep!=='string'||! /^[a-z][a-z0-9_-]{0,39}$/.test(dep))))errors.push(`step ${i}: dependsOn must be an array of step ids`)
    if(Array.isArray(s.dependsOn))for(const dep of s.dependsOn){if(dep===s.id)errors.push(`step ${i}: cannot depend on itself`);else if(!seen.has(dep))errors.push(`step ${i}: dependency ${dep} must reference an earlier step`)}
  }
  return {ok:errors.length===0,errors,manifest:errors.length?null:{schemaVersion:1,id,name:String(m.name).slice(0,120),description:String(m.description||'').slice(0,1000),category:m.category,version:String(m.version||'1.0.0'),style:typeof m.style==='string'?m.style:null,animation:typeof m.animation==='string'?m.animation:null,steps:m.steps.map(s=>({id:s.id,type:s.type,tool:s.tool||null,skill:s.skill||null,integration:s.integration||null,prompt:s.prompt||null,inputBindings:s.inputBindings&&typeof s.inputBindings==='object'&&!Array.isArray(s.inputBindings)?s.inputBindings:{},dependsOn:Array.isArray(s.dependsOn)?[...new Set(s.dependsOn)]:[],description:String(s.description||'').slice(0,500),requiresApproval:s.requiresApproval===true})),trust:'untrusted-local-manifest'}}
}
export function listBuiltinWorkflows(){return [
 {id:'video-director-basic',name:'视频导演基础链',category:'video',version:'2.0.0',steps:['brief','visual-directions','storyboard-and-audio-cues','asset-provenance-check','first-shot-prototype','prototype-user-approval','shot-by-shot-production','audio-mix-and-measure','three-round-evidence-review','final-user-acceptance']},
 {id:'reference-to-stylecard',name:'参考片学习到风格卡',category:'learning',version:'2.0.0',steps:['reference-scope-and-rights','full-reference-observation','music-section-map','shot-and-motion-evidence','stylecard-with-provenance','human-difference-review','save-knowledge']},
 {id:'prompt-ab-eval',name:'提示词 A/B 评测',category:'prompting',version:'1.0.0',steps:['freeze-testset','run-a','run-b','blind-score','compare']},
 {id:'render-release-gate',name:'渲染发布质量门',category:'quality',version:'2.0.0',steps:['render-manifest-and-hash','decode-and-timing-check','black-freeze-and-audio-metrics','native-resolution-pixel-review','three-round-review-record','version-bound-user-acceptance','release-approval']},
]}
