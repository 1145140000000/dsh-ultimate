'use strict';
/**
 * PBR-B (20270102-ae123): PBR map check routes (CJS mirror of lib/pbr-map-check.js).
 * Pure-JS reporting only — never modifies images.
 */

const DEFAULT_PBR_THRESHOLDS = {
  darkLuminance: 0.05,
  brightLuminance: 0.95,
  maxDarkRatio: 0.05,
  maxBrightRatio: 0.05,
  metallicLow: 0.1,
  metallicHigh: 0.9,
  maxMetallicMidRatio: 0.05,
};
function isPlainObject(v){return v!==null&&typeof v==='object'&&!Array.isArray(v)}
function isFiniteNum(v){return typeof v==='number'&&Number.isFinite(v)}
function fail(error){return {ok:false,error}}
function fmt(n){return Number(n.toFixed(6))}
function mergeThresholds(options){
  const t={...DEFAULT_PBR_THRESHOLDS};
  if(isPlainObject(options)) for(const k of Object.keys(t)){ if(isFiniteNum(options[k])) t[k]=options[k]; }
  return t;
}
function extractLuminances(map, thresholds){
  if(!isPlainObject(map)) return fail('map must be an object');
  const w=map.width, h=map.height;
  if(!Number.isInteger(w)||w<=0) return fail('map.width must be a positive integer');
  if(!Number.isInteger(h)||h<=0) return fail('map.height must be a positive integer');
  const n=w*h;
  const hasRgb=Array.isArray(map.rgbData);
  const hasGray=Array.isArray(map.data);
  if(hasRgb){
    if(map.rgbData.length!==n*3) return fail('rgbData length must equal width*height*3 ('+(n*3)+'), got '+map.rgbData.length);
    const out=new Array(n);
    for(let i=0;i<n;i++){
      const r=map.rgbData[i*3], g=map.rgbData[i*3+1], b=map.rgbData[i*3+2];
      if(!isFiniteNum(r)||!isFiniteNum(g)||!isFiniteNum(b)) return fail('rgbData values must be finite numbers');
      out[i]=(0.2126*r+0.7152*g+0.0722*b)/255;
    }
    return {ok:true,values:out,width:w,height:h};
  }
  if(hasGray){
    if(map.data.length!==n) return fail('data length must equal width*height ('+n+'), got '+map.data.length);
    const out=new Array(n);
    for(let i=0;i<n;i++){ const v=map.data[i]; if(!isFiniteNum(v)) return fail('data values must be finite numbers'); out[i]=v/255; }
    return {ok:true,values:out,width:w,height:h};
  }
  return fail('map must provide data or rgbData array');
}
function basicStats(values){
  const n=values.length;
  let sum=0,min=Infinity,max=-Infinity;
  for(const v of values){sum+=v; if(v<min)min=v; if(v>max)max=v;}
  const mean=n?sum/n:0;
  let ss=0; for(const v of values){const d=v-mean; ss+=d*d;}
  const stdDev=n?Math.sqrt(ss/n):0;
  return {mean:fmt(mean),min:fmt(min===Infinity?0:min),max:fmt(max===-Infinity?0:max),stdDev:fmt(stdDev)};
}

function albedoLuminanceStats(data, options){
  try{
    const t=mergeThresholds(options);
    const ex=extractLuminances(data,t);
    if(!ex.ok) return ex;
    const values=ex.values; const n=values.length;
    const histogram=new Array(10).fill(0);
    let dark=0, bright=0, sum=0, min=Infinity, max=-Infinity;
    for(const v of values){
      sum+=v; if(v<min)min=v; if(v>max)max=v;
      if(v<t.darkLuminance) dark++;
      if(v>t.brightLuminance) bright++;
      let bucket=Math.min(9,Math.max(0,Math.floor(v*10)));
      histogram[bucket]++;
    }
    const darkRatio=n?dark/n:0, brightRatio=n?bright/n:0;
    const tooDark=darkRatio>t.maxDarkRatio, tooBright=brightRatio>t.maxBrightRatio;
    const verdict=tooDark&&tooBright?'both':tooDark?'too-dark':tooBright?'too-bright':'ok';
    return {ok:true,pixelCount:n,mean:fmt(sum/n),min:fmt(min),max:fmt(max),histogram:histogram.map(c=>fmt(n?c/n:0)),darkRatio:fmt(darkRatio),brightRatio:fmt(brightRatio),verdict};
  }catch(err){return fail(err instanceof Error?err.message:String(err))}
}

function metallicBinarizationStats(data, options){
  try{
    const t=mergeThresholds(options);
    const ex=extractLuminances(data,t);
    if(!ex.ok) return ex;
    const values=ex.values; const n=values.length;
    let low=0, high=0, mid=0, sum=0;
    for(const v of values){
      sum+=v;
      if(v<=t.metallicLow) low++;
      else if(v>=t.metallicHigh) high++;
      else mid++;
    }
    const midRatio=n?mid/n:0;
    return {ok:true,pixelCount:n,mean:fmt(sum/n),lowRatio:fmt(n?low/n:0),highRatio:fmt(n?high/n:0),midRatio:fmt(midRatio),verdict:midRatio>t.maxMetallicMidRatio?'not-binary':'ok'};
  }catch(err){return fail(err instanceof Error?err.message:String(err))}
}

function roughnessStats(map){
  const ex=extractLuminances(map,DEFAULT_PBR_THRESHOLDS);
  if(!ex.ok) return ex;
  return {ok:true,...basicStats(ex.values)};
}

function checkPbrMaps(input){
  try{
    if(!isPlainObject(input)) return fail('input must be an object');
    const names=['albedo','metallic','roughness'];
    const present=names.filter(n=>input[n]!==undefined&&input[n]!==null);
    if(present.length===0) return fail('at least one of albedo|metallic|roughness must be provided');
    const thresholds=mergeThresholds(input.thresholds);
    const missing=names.filter(n=>!present.includes(n));
    const complete=missing.length===0;
    const issues=[];
    if(!complete) issues.push('缺少贴图：'+missing.join('、')+'（albedo+metallic+roughness 三图须齐全）。');
    const sizes={};
    for(const n of present){
      const m=input[n];
      if(isPlainObject(m)&&Number.isInteger(m.width)&&Number.isInteger(m.height)) sizes[n]={width:m.width,height:m.height};
      else sizes[n]={width:isPlainObject(m)?m.width:null,height:isPlainObject(m)?m.height:null};
    }
    const presentSizes=Object.values(sizes);
    const sizeConsistent=presentSizes.length>0&&presentSizes.every(s=>s.width===presentSizes[0].width&&s.height===presentSizes[0].height);
    if(!sizeConsistent) issues.push('尺寸不一致：'+present.map(n=>n+'='+sizes[n].width+'x'+sizes[n].height).join('，')+'，三图须同尺寸。');
    let hasFail=!complete||!sizeConsistent;
    let hasWarn=false;
    const albedo=present.includes('albedo')?albedoLuminanceStats(input.albedo,thresholds):null;
    if(albedo){
      if(!albedo.ok){issues.push('albedo 数据非法：'+albedo.error); hasFail=true;}
      else if(albedo.verdict!=='ok'){hasWarn=true; issues.push('albedo 明度异常（'+albedo.verdict+'）：darkRatio='+albedo.darkRatio+'（上限 '+thresholds.maxDarkRatio+'），brightRatio='+albedo.brightRatio+'（上限 '+thresholds.maxBrightRatio+'），过暗/过亮都不行。');}
    }
    const metallic=present.includes('metallic')?metallicBinarizationStats(input.metallic,thresholds):null;
    if(metallic){
      if(!metallic.ok){issues.push('metallic 数据非法：'+metallic.error); hasFail=true;}
      else if(metallic.verdict!=='ok'){hasWarn=true; issues.push('metallic 非二值：midRatio='+metallic.midRatio+'（上限 '+thresholds.maxMetallicMidRatio+'），金属应近 0/1，中间值多为错误。');}
    }
    const roughness=present.includes('roughness')?roughnessStats(input.roughness):null;
    if(roughness&&!roughness.ok){issues.push('roughness 数据非法：'+roughness.error); hasFail=true;}
    const verdict=hasFail?'fail':hasWarn?'warn':'pass';
    const summary=verdict==='pass'?'PBR 三图齐全且尺寸一致，albedo 明度与 metallic 二值化均达标。':verdict==='warn'?'PBR 三图齐全且尺寸一致，但存在明度/二值化警告（见 issues），仅报告不自动改图。':'PBR 校验失败：'+issues.join(' ');
    return {ok:true,engine:'pure-js',complete,missing,sizeConsistent,sizes,albedo,metallic,roughness,issues,verdict,summary,thresholds};
  }catch(err){return fail(err instanceof Error?err.message:String(err))}
}

function sendJson(res,status,payload){const b=JSON.stringify(payload);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(b)}
function readJsonBody(req,maxBytes=1024*1024){return new Promise((resolve,reject)=>{const chunks=[];let total=0;req.on('data',(c)=>{total+=c.length;if(total>maxBytes){reject(Object.assign(new Error('Request body too large'),{status:413}));req.destroy();return}chunks.push(c)});req.on('end',()=>{const raw=Buffer.concat(chunks).toString('utf8').trim();if(!raw)return resolve({});try{resolve(JSON.parse(raw))}catch(_e){reject(Object.assign(new Error('Invalid JSON body'),{status:400}))}});req.on('error',(err)=>reject(err))})}
function createPbrbPbrMapRoutes(options={}){
  const crypto=require('node:crypto');
  const csrfToken=options.csrfToken||'';
  const verifyCsrf=typeof options.verifyCsrf==='function'?options.verifyCsrf:null;
  function checkCsrf(req){if(verifyCsrf)return Boolean(verifyCsrf(req));const provided=String(req.headers['x-dsh-csrf-token']||'');if(!csrfToken||!provided)return false;const a=Buffer.from(provided);const b=Buffer.from(csrfToken);if(a.length!==b.length)return false;return crypto.timingSafeEqual(a,b)}
  const mutatingPaths=['/api/studio/pbr-map-check'];
  async function handleRequest(req,res,pathname){
    const method=(req.method||'GET').toUpperCase();
    if(pathname!=='/api/studio/pbr-map-check') return false;
    if(method==='GET'){return sendJson(res,200,{ok:true,engine:'pure-js',thresholds:DEFAULT_PBR_THRESHOLDS}),true}
    if(method==='POST'){
      if(!checkCsrf(req)) return sendJson(res,403,{ok:false,error:'csrf-invalid'}),true;
      let body;
      try{body=await readJsonBody(req)}catch(e){return sendJson(res,e.status||400,{ok:false,error:e.message}),true}
      const result=checkPbrMaps(body);
      return sendJson(res,result.ok?200:400,result),true;
    }
    return false;
  }
  return {name:'pbrb-pbr-map-check',MUTATING_PATHS:mutatingPaths,mutatingPaths,handleRequest};
}
module.exports={checkPbrMaps,albedoLuminanceStats,metallicBinarizationStats,DEFAULT_PBR_THRESHOLDS,createPbrbPbrMapRoutes};
