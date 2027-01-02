'use strict';
/**
 * HW48-D (20270102-ae121): mix-compare routes (CJS mirror of lib/mix-compare.js).
 * Pure-JS planning only; honest degradation: without real audio/video this
 * emits parameter plans only, never claims render.
 */

const DEFAULT_MIX_THRESHOLDS = {
  fps: 24,
  blendFrames: 4,
  curve: 'cosine',
  musicLevelDb: -14,
  duckDb: 6,
  attackSec: 0.05,
  releaseSec: 0.3,
  thresholdDb: -24,
  targetI: -14,
  targetTp: -1,
  targetLra: 11,
  layout: 'vstack',
};
function isPlainObject(v){return v!==null&&typeof v==='object'&&!Array.isArray(v)}
function isFiniteNum(v){return typeof v==='number'&&Number.isFinite(v)}
function isNonEmptyString(v){return typeof v==='string'&&v.trim().length>0}
function fail(error){return {ok:false,error}}
function fmt(n){return Number(n.toFixed(4))}
function dbToGain(db){return Math.pow(10,db/20)}

function planSeamBlend(input){
  try{
    if(!isPlainObject(input)) return fail('input must be an object');
    const fps=input.fps===undefined?DEFAULT_MIX_THRESHOLDS.fps:input.fps;
    if(!isFiniteNum(fps)||fps<=0) return fail('fps must be a positive finite number');
    const blendFrames=input.blendFrames===undefined?DEFAULT_MIX_THRESHOLDS.blendFrames:input.blendFrames;
    if(!Number.isInteger(blendFrames)||blendFrames<1) return fail('blendFrames must be an integer >= 1');
    const curve=input.curve===undefined?DEFAULT_MIX_THRESHOLDS.curve:input.curve;
    if(curve!=='cosine'&&curve!=='linear') return fail("curve must be 'cosine' or 'linear'");
    if(!Array.isArray(input.seams)||input.seams.length===0) return fail('seams must be a non-empty array');
    const dur=blendFrames/fps;
    const seams=[];
    for(let i=0;i<input.seams.length;i++){
      const s=input.seams[i];
      if(!isPlainObject(s)) return fail('seams['+i+'] must be an object');
      let frame=null,timeSec=null;
      if(s.frame!==undefined&&s.frame!==null){
        if(!Number.isInteger(s.frame)||s.frame<0) return fail('seams['+i+'].frame must be an integer >= 0');
        frame=s.frame; timeSec=frame/fps;
      } else if(s.timeSec!==undefined&&s.timeSec!==null){
        if(!isFiniteNum(s.timeSec)||s.timeSec<0) return fail('seams['+i+'].timeSec must be a finite number >= 0');
        timeSec=s.timeSec; frame=Math.round(timeSec*fps);
      } else return fail('seams['+i+'] must provide frame or timeSec');
      const id=isNonEmptyString(s.id)?s.id:('seam-'+i);
      const weights=[];
      for(let k=0;k<blendFrames;k++){
        const w=curve==='cosine' ? (1-Math.cos(Math.PI*(k+0.5)/blendFrames))/2 : (k+0.5)/blendFrames;
        weights.push({index:k,inWeight:fmt(w),outWeight:fmt(1-w)});
      }
      const offset=Math.max(0,timeSec-dur/2);
      const ffmpeg='[0:v][1:v]xfade=transition=fade:duration='+fmt(dur)+':offset='+fmt(offset)+'[vout];[0:a][1:a]acrossfade=d='+fmt(dur)+'[aout]';
      seams.push({id,frame,timeSec:fmt(timeSec),weights,ffmpeg,transition:'fade',durationSec:fmt(dur),offsetSec:fmt(offset)});
    }
    return {ok:true,engine:'pure-js-planning',degraded:'spec-only-no-audio-render',seams,blendFrames,fps,curve,durationSec:fmt(dur)};
  }catch(err){return fail(err instanceof Error?err.message:String(err))}
}

function planFoleyDucking(input){
  try{
    if(!isPlainObject(input)) return fail('input must be an object');
    if(!Array.isArray(input.events)||input.events.length===0) return fail('events must be a non-empty array');
    const musicLevelDb=input.musicLevelDb===undefined?DEFAULT_MIX_THRESHOLDS.musicLevelDb:input.musicLevelDb;
    const duckDb=input.duckDb===undefined?DEFAULT_MIX_THRESHOLDS.duckDb:input.duckDb;
    const attackSec=input.attackSec===undefined?DEFAULT_MIX_THRESHOLDS.attackSec:input.attackSec;
    const releaseSec=input.releaseSec===undefined?DEFAULT_MIX_THRESHOLDS.releaseSec:input.releaseSec;
    const thresholdDb=input.thresholdDb===undefined?DEFAULT_MIX_THRESHOLDS.thresholdDb:input.thresholdDb;
    if(!isFiniteNum(musicLevelDb)) return fail('musicLevelDb must be a finite number');
    if(!isFiniteNum(duckDb)||duckDb<0) return fail('duckDb must be a finite number >= 0');
    if(!isFiniteNum(attackSec)||attackSec<0) return fail('attackSec must be a finite number >= 0');
    if(!isFiniteNum(releaseSec)||releaseSec<0) return fail('releaseSec must be a finite number >= 0');
    if(!isFiniteNum(thresholdDb)) return fail('thresholdDb must be a finite number');
    const ratio=duckDb>0?Math.max(2,Math.round(duckDb)):1;
    const thresholdAmp=dbToGain(thresholdDb);
    const duckGain=dbToGain(-duckDb);
    const envelopes=[]; const filters=[];
    for(let i=0;i<input.events.length;i++){
      const e=input.events[i];
      if(!isPlainObject(e)) return fail('events['+i+'] must be an object');
      if(!isFiniteNum(e.timeSec)||e.timeSec<0) return fail('events['+i+'].timeSec must be a finite number >= 0');
      const durationSec=e.durationSec===undefined?0.5:e.durationSec;
      if(!isFiniteNum(durationSec)||durationSec<=0) return fail('events['+i+'].durationSec must be a positive finite number');
      if(e.peakDb!==undefined&&e.peakDb!==null&&!isFiniteNum(e.peakDb)) return fail('events['+i+'].peakDb must be a finite number');
      const t=e.timeSec; const end=t+durationSec;
      const points=[
        {timeSec:fmt(Math.max(0,t-attackSec)),gainDb:0,phase:'pre-attack'},
        {timeSec:fmt(t),gainDb:fmt(-duckDb),phase:'attack-peak'},
        {timeSec:fmt(end),gainDb:fmt(-duckDb),phase:'hold-end'},
        {timeSec:fmt(end+releaseSec),gainDb:0,phase:'release-end'},
      ];
      envelopes.push({index:i,timeSec:fmt(t),durationSec:fmt(durationSec),label:e.label===undefined?null:e.label,peakDb:e.peakDb===undefined?null:e.peakDb,musicLevelDb,points});
      filters.push("[0:a][1:a]sidechaincompress=threshold="+fmt(thresholdAmp)+":ratio="+ratio+":attack="+fmt(attackSec*1000)+":release="+fmt(releaseSec*1000)+"[ducked"+i+"]");
    }
    const ffmpeg=filters.join(';');
    return {ok:true,engine:'pure-js-planning',degraded:'spec-only-no-audio-render',envelopes,ffmpeg,params:{musicLevelDb,duckDb,attackSec,releaseSec,thresholdDb,ratio,thresholdAmp:fmt(thresholdAmp),duckGainLinear:fmt(duckGain),attackMs:fmt(attackSec*1000),releaseMs:fmt(releaseSec*1000)}};
  }catch(err){return fail(err instanceof Error?err.message:String(err))}
}

function planLoudnorm(input){
  try{
    if(input===undefined||input===null) input={};
    if(!isPlainObject(input)) return fail('input must be an object');
    const targetI=input.targetI===undefined?DEFAULT_MIX_THRESHOLDS.targetI:input.targetI;
    const targetTp=input.targetTp===undefined?DEFAULT_MIX_THRESHOLDS.targetTp:input.targetTp;
    const targetLra=input.targetLra===undefined?DEFAULT_MIX_THRESHOLDS.targetLra:input.targetLra;
    if(!isFiniteNum(targetI)) return fail('targetI must be a finite number');
    if(!isFiniteNum(targetTp)) return fail('targetTp must be a finite number');
    if(!isFiniteNum(targetLra)) return fail('targetLra must be a finite number');
    const base='loudnorm=I='+targetI+':TP='+targetTp+':LRA='+targetLra;
    const pass1={pass:1,phase:'measure',filter:base+':print_format=json',ffmpeg:'ffmpeg -i input -vn -af '+base+':print_format=json -f null -'};
    let measured=input.measured===undefined?null:input.measured;
    if(measured===null||measured===undefined){
      const pass2={pass:2,phase:'apply',filter:base,ffmpeg:'ffmpeg -i input -af '+base+' output',requiresMeasurement:true,linear:null};
      return {ok:true,engine:'pure-js-planning',degraded:'spec-only-no-audio-measurement',pass1,pass2,linear:null,requiresMeasurement:true,targets:{targetI,targetTp,targetLra}};
    }
    if(!isPlainObject(measured)) return fail('measured must be an object');
    const fields=['input_i','input_tp','input_lra','input_thresh','target_offset'];
    for(const f of fields){ if(measured[f]!==undefined&&!isFiniteNum(measured[f])) return fail('measured.'+f+' must be a finite number'); }
    if(!isFiniteNum(measured.input_i)) return fail('measured.input_i must be a finite number');
    if(!isFiniteNum(measured.input_tp)) return fail('measured.input_tp must be a finite number');
    const targetOffset=isFiniteNum(measured.target_offset)?measured.target_offset:0;
    const linear=Math.abs(targetOffset)<=1&&(measured.input_tp+targetOffset<=targetTp);
    const filter2=base+':measured_I='+measured.input_i+':measured_TP='+measured.input_tp+':measured_LRA='+(isFiniteNum(measured.input_lra)?measured.input_lra:0)+':measured_thresh='+(isFiniteNum(measured.input_thresh)?measured.input_thresh:0)+':offset='+targetOffset+':linear='+linear;
    const pass2={pass:2,phase:'apply',filter:filter2,ffmpeg:'ffmpeg -i input -af '+filter2+' output',requiresMeasurement:false,linear,measured_I:measured.input_i,measured_TP:measured.input_tp,measured_LRA:isFiniteNum(measured.input_lra)?measured.input_lra:null,measured_thresh:isFiniteNum(measured.input_thresh)?measured.input_thresh:null,target_offset:targetOffset};
    return {ok:true,engine:'pure-js-planning',pass1,pass2,linear,targets:{targetI,targetTp,targetLra},measured:{input_i:measured.input_i,input_tp:measured.input_tp,input_lra:isFiniteNum(measured.input_lra)?measured.input_lra:null,input_thresh:isFiniteNum(measured.input_thresh)?measured.input_thresh:null,target_offset:targetOffset}};
  }catch(err){return fail(err instanceof Error?err.message:String(err))}
}

function planLandmarkCompare(input){
  try{
    if(!isPlainObject(input)) return fail('input must be an object');
    const ref=input.referenceDurationSec; const rep=input.replicaDurationSec;
    if(!isFiniteNum(ref)||ref<=0) return fail('referenceDurationSec must be a positive finite number');
    if(!isFiniteNum(rep)||rep<=0) return fail('replicaDurationSec must be a positive finite number');
    const layout=input.layout===undefined?DEFAULT_MIX_THRESHOLDS.layout:input.layout;
    if(layout!=='vstack'&&layout!=='hstack') return fail("layout must be 'vstack' or 'hstack'");
    if(!Array.isArray(input.landmarks)||input.landmarks.length===0) return fail('landmarks must be a non-empty array');
    const ratio=rep/ref;
    const mappings=[];
    for(let i=0;i<input.landmarks.length;i++){
      const lm=input.landmarks[i];
      if(!isPlainObject(lm)) return fail('landmarks['+i+'] must be an object');
      if(!isNonEmptyString(lm.id)) return fail('landmarks['+i+'].id must be a non-empty string');
      if(!isFiniteNum(lm.timeSec)||lm.timeSec<0) return fail('landmarks['+i+'].timeSec must be a finite number >= 0');
      const replicaTimeSec=lm.timeSec*ratio;
      mappings.push({id:lm.id,label:lm.label===undefined?null:lm.label,referenceTimeSec:fmt(lm.timeSec),replicaTimeSec:fmt(replicaTimeSec),deltaSec:fmt(replicaTimeSec-lm.timeSec)});
    }
    const ffmpeg='[0:v]scale=1280:-2,trim=end='+fmt(ref)+',setpts=PTS-STARTPTS[ref];[1:v]scale=1280:-2,trim=end='+fmt(rep)+',setpts=PTS-STARTPTS[rep];[ref][rep]'+layout+'=inputs=2[out]';
    return {ok:true,engine:'pure-js-planning',degraded:'spec-only-no-video-render',layout,mappings,ffmpeg,ratio:fmt(ratio),referenceDurationSec:ref,replicaDurationSec:rep};
  }catch(err){return fail(err instanceof Error?err.message:String(err))}
}

function mixCompareAction(input){
  if(!isPlainObject(input)) return fail('input must be an object');
  switch(input.action){
    case 'seam': return planSeamBlend(input);
    case 'ducking': return planFoleyDucking(input);
    case 'loudnorm': return planLoudnorm(input);
    case 'compare': return planLandmarkCompare(input);
    default: return fail("unknown action: "+String(input.action)+' (expected seam|ducking|loudnorm|compare)');
  }
}

function sendJson(res,status,payload){const b=JSON.stringify(payload);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(b)}
function readJsonBody(req,maxBytes=1024*1024){return new Promise((resolve,reject)=>{const chunks=[];let total=0;req.on('data',(c)=>{total+=c.length;if(total>maxBytes){reject(Object.assign(new Error('Request body too large'),{status:413}));req.destroy();return}chunks.push(c)});req.on('end',()=>{const raw=Buffer.concat(chunks).toString('utf8').trim();if(!raw)return resolve({});try{resolve(JSON.parse(raw))}catch(_e){reject(Object.assign(new Error('Invalid JSON body'),{status:400}))}});req.on('error',(err)=>reject(err))})}
function createHw48dMixCompareRoutes(options={}){
  const crypto=require('node:crypto');
  const csrfToken=options.csrfToken||'';
  const verifyCsrf=typeof options.verifyCsrf==='function'?options.verifyCsrf:null;
  function checkCsrf(req){if(verifyCsrf)return Boolean(verifyCsrf(req));const provided=String(req.headers['x-dsh-csrf-token']||'');if(!csrfToken||!provided)return false;const a=Buffer.from(provided);const b=Buffer.from(csrfToken);if(a.length!==b.length)return false;return crypto.timingSafeEqual(a,b)}
  const mutatingPaths=['/api/studio/mix-compare'];
  async function handleRequest(req,res,pathname){
    const method=(req.method||'GET').toUpperCase();
    if(pathname!=='/api/studio/mix-compare') return false;
    if(method==='GET'){return sendJson(res,200,{ok:true,engine:'pure-js-planning',actions:['seam','ducking','loudnorm','compare']}),true}
    if(method==='POST'){
      if(!checkCsrf(req)) return sendJson(res,403,{ok:false,error:'csrf-invalid'}),true;
      let body;
      try{body=await readJsonBody(req)}catch(e){return sendJson(res,e.status||400,{ok:false,error:e.message}),true}
      const result=mixCompareAction(body);
      return sendJson(res,result.ok?200:400,result),true;
    }
    return false;
  }
  return {name:'hw48d-mix-compare',MUTATING_PATHS:mutatingPaths,mutatingPaths,handleRequest};
}
module.exports={DEFAULT_MIX_THRESHOLDS,planSeamBlend,planFoleyDucking,planLoudnorm,planLandmarkCompare,mixCompareAction,createHw48dMixCompareRoutes};
