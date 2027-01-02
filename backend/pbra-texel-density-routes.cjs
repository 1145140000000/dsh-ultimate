'use strict';
/**
 * PBR-A (20270102-ae122): texel-density routes (CJS mirror of lib/texel-density-check.js).
 * Pure-JS planning only.
 */

const TEXEL_DENSITY_STANDARDS = {
  hero: { min: 20, target: 32, max: 64, label: 'hero 近镜' },
  mid: { min: 8, target: 16, max: 32, label: 'mid 中景' },
  background: { min: 2, target: 5.12, max: 10.24, label: 'background 远景' },
};
const DEFAULT_TEXEL_THRESHOLDS = {
  tier: 'mid',
  uvCoverage: 1,
  toleranceRatio: 1.5,
  mipmapFactor: 1.33,
  bytesPerPixel: 4,
  minTexturePx: 256,
  maxTexturePx: 8192,
  powerSizes: [256, 512, 1024, 2048, 4096, 8192],
};
function isPlainObject(v){return v!==null&&typeof v==='object'&&!Array.isArray(v)}
function isFiniteNum(v){return typeof v==='number'&&Number.isFinite(v)}
function isNonEmptyString(v){return typeof v==='string'&&v.trim().length>0}
function fail(error){return {ok:false,error}}
function fmt(n){return Number(n.toFixed(4))}
function resolveTier(tier){
  const t=tier===undefined||tier===null?DEFAULT_TEXEL_THRESHOLDS.tier:tier;
  if(!isNonEmptyString(t)||!Object.prototype.hasOwnProperty.call(TEXEL_DENSITY_STANDARDS,t)) return null;
  return t;
}
function estimateVramMiB(widthPx,heightPx){
  const bytes=widthPx*heightPx*DEFAULT_TEXEL_THRESHOLDS.bytesPerPixel*DEFAULT_TEXEL_THRESHOLDS.mipmapFactor;
  return fmt(bytes/(1024*1024));
}
function verdictFor(pxPerCm,standard){
  if(pxPerCm<standard.min) return 'too-low';
  if(pxPerCm>standard.max) return 'too-high';
  return 'in-band';
}
function adviceFor(verdict,tier,pxPerCm,standard){
  if(verdict==='too-low') return '密度偏低（'+fmt(pxPerCm)+' px/cm < 下限 '+standard.min+'）：近镜易糊，建议提高贴图分辨率或拆分 UV 提高利用率，目标约 '+standard.target+' px/cm（'+tier+' 档）。';
  if(verdict==='too-high') return '密度过高（'+fmt(pxPerCm)+' px/cm > 上限 '+standard.max+'）：远景浪费显存，建议降低贴图分辨率或分级加载，目标约 '+standard.target+' px/cm（'+tier+' 档）。';
  return '密度在带内（'+fmt(pxPerCm)+' px/cm，'+tier+' 档 min '+standard.min+' / target '+standard.target+' / max '+standard.max+'），与同层级物件保持一致即可。';
}

function checkTexelDensity(input){
  try{
    if(!isPlainObject(input)) return fail('input must be an object');
    const tier=resolveTier(input.tier);
    if(!tier) return fail("tier must be one of hero|mid|background");
    const uvCoverage=input.uvCoverage===undefined?DEFAULT_TEXEL_THRESHOLDS.uvCoverage:input.uvCoverage;
    if(!isFiniteNum(uvCoverage)||uvCoverage<=0||uvCoverage>1) return fail('uvCoverage must be a finite number in (0, 1]');
    const w=input.textureWidthPx;
    if(!isFiniteNum(w)||w<=0) return fail('textureWidthPx must be a positive finite number');
    const len=input.modelLengthCm;
    if(!isFiniteNum(len)||len<=0) return fail('modelLengthCm must be a positive finite number');
    const standard=TEXEL_DENSITY_STANDARDS[tier];
    const pxPerCm=w*uvCoverage/len;
    let pxPerCmY=null, anisotropyRatio=null;
    if(input.textureHeightPx!==undefined&&input.textureHeightPx!==null){
      if(!isFiniteNum(input.textureHeightPx)||input.textureHeightPx<=0) return fail('textureHeightPx must be a positive finite number');
      const wid=input.modelWidthCm;
      if(!isFiniteNum(wid)||wid<=0) return fail('modelWidthCm must be a positive finite number when textureHeightPx is provided');
      pxPerCmY=input.textureHeightPx*uvCoverage/wid;
      const hi=Math.max(pxPerCm,pxPerCmY), lo=Math.min(pxPerCm,pxPerCmY);
      anisotropyRatio=lo>0?fmt(hi/lo):null;
    } else if(input.modelWidthCm!==undefined&&input.modelWidthCm!==null){
      if(!isFiniteNum(input.modelWidthCm)||input.modelWidthCm<=0) return fail('modelWidthCm must be a positive finite number');
    }
    const verdict=verdictFor(pxPerCm,standard);
    const heightPx=isFiniteNum(input.textureHeightPx)&&input.textureHeightPx>0?input.textureHeightPx:w;
    const out={ok:true,engine:'pure-js',tier,pxPerCm:fmt(pxPerCm),standard:{...standard},verdict,ratioToTarget:fmt(pxPerCm/standard.target),advice:adviceFor(verdict,tier,pxPerCm,standard),estimatedVramMiB:estimateVramMiB(w,heightPx),vramEstimateNote:'估算：RGBA8 每像素 4 字节 × mipmap 1.33 系数'};
    if(pxPerCmY!==null){out.pxPerCmY=fmt(pxPerCmY); out.anisotropyRatio=anisotropyRatio;}
    return out;
  }catch(err){return fail(err instanceof Error?err.message:String(err))}
}

function nextPowerSize(requiredPx){
  for(const s of DEFAULT_TEXEL_THRESHOLDS.powerSizes){ if(requiredPx<=s) return s; }
  return null;
}
function recommendTextureSize(input){
  try{
    if(!isPlainObject(input)) return fail('input must be an object');
    const tier=resolveTier(input.tier);
    if(!tier) return fail("tier must be one of hero|mid|background");
    const len=input.modelLengthCm;
    if(!isFiniteNum(len)||len<=0) return fail('modelLengthCm must be a positive finite number');
    const standard=TEXEL_DENSITY_STANDARDS[tier];
    let target=input.targetPxPerCm===undefined?standard.target:input.targetPxPerCm;
    if(!isFiniteNum(target)||target<=0) return fail('targetPxPerCm must be a positive finite number');
    const uvCoverage=input.uvCoverage===undefined?1:input.uvCoverage;
    if(!isFiniteNum(uvCoverage)||uvCoverage<=0||uvCoverage>1) return fail('uvCoverage must be a finite number in (0, 1]');
    const requiredPx=len*target/uvCoverage;
    const recommended=nextPowerSize(requiredPx);
    const exceedsMax=recommended===null;
    const recPx=exceedsMax?DEFAULT_TEXEL_THRESHOLDS.maxTexturePx:recommended;
    const actual=recPx*uvCoverage/len;
    return {ok:true,engine:'pure-js',tier,modelLengthCm:fmt(len),targetPxPerCm:fmt(target),requiredPx:fmt(requiredPx),recommendedPx:recPx,actualPxPerCm:fmt(actual),estimatedVramMiB:estimateVramMiB(recPx,recPx),vramEstimateNote:'估算：RGBA8 每像素 4 字节 × mipmap 1.33 系数（按方形贴图估算）',exceedsMax,advice:exceedsMax?'所需像素超过 8192 上限，建议拆 UV 或按部件分材质，避免单张超大贴图。':'推荐取最近的 2 的幂尺寸 '+recPx+'，实际密度约 '+fmt(actual)+' px/cm。'};
  }catch(err){return fail(err instanceof Error?err.message:String(err))}
}

function median(sorted){
  const n=sorted.length; if(n===0) return null;
  return n%2===1?sorted[(n-1)/2]:(sorted[n/2-1]+sorted[n/2])/2;
}
function sceneTexelConsistency(input){
  try{
    if(!isPlainObject(input)) return fail('input must be an object');
    if(!Array.isArray(input.items)||input.items.length===0) return fail('items must be a non-empty array');
    const toleranceRatio=input.toleranceRatio===undefined?DEFAULT_TEXEL_THRESHOLDS.toleranceRatio:input.toleranceRatio;
    if(!isFiniteNum(toleranceRatio)||toleranceRatio<1) return fail('toleranceRatio must be a finite number >= 1');
    const items=[]; const byTier=new Map();
    for(let i=0;i<input.items.length;i++){
      const it=input.items[i];
      if(!isPlainObject(it)){items.push({index:i,id:null,ok:false,error:'items['+i+'] must be an object'}); continue;}
      const id=isNonEmptyString(it.id)?it.id:('item-'+i);
      const tier=resolveTier(it.tier);
      if(!tier){items.push({index:i,id,ok:false,error:"items["+i+"].tier must be one of hero|mid|background"}); continue;}
      const chk=checkTexelDensity({textureWidthPx:it.textureWidthPx,textureHeightPx:it.textureHeightPx,modelLengthCm:it.modelLengthCm,modelWidthCm:it.modelWidthCm,tier,uvCoverage:it.uvCoverage});
      if(!chk.ok){items.push({index:i,id,tier,ok:false,error:chk.error}); continue;}
      const row={index:i,id,tier,ok:true,pxPerCm:chk.pxPerCm,verdict:chk.verdict,ratioToTarget:chk.ratioToTarget,textureWidthPx:it.textureWidthPx,modelLengthCm:it.modelLengthCm};
      items.push(row);
      if(!byTier.has(tier)) byTier.set(tier,[]);
      byTier.get(tier).push(row);
    }
    const valid=items.filter(x=>x.ok);
    if(valid.length===0) return fail('items contain no valid entry');
    const tiers={}; let sceneConsistent=true;
    for(const [tier,rows] of byTier.entries()){
      const vals=rows.map(r=>r.pxPerCm).sort((a,b)=>a-b);
      const min=vals[0], max=vals[vals.length-1];
      const spreadRatio=min>0?fmt(max/min):null;
      const med=median(vals);
      const outliers=[];
      for(const r of rows){
        const dev=med>0?Math.max(r.pxPerCm/med,med/r.pxPerCm):1;
        if(dev>toleranceRatio) outliers.push(r.id);
      }
      const consistent=spreadRatio===null?true:spreadRatio<=toleranceRatio;
      if(!consistent) sceneConsistent=false;
      tiers[tier]={count:rows.length,minPxPerCm:fmt(min),maxPxPerCm:fmt(max),spreadRatio,consistent,outliers,medianPxPerCm:med===null?null:fmt(med)};
    }
    const summary=sceneConsistent?'场景一致：同 tier 内贴图密度 spreadRatio 均在 toleranceRatio='+toleranceRatio+' 内，清晰度统一。':'场景不一致：存在同 tier 密度 spreadRatio 超过 '+toleranceRatio+'，请统一同层级物件的贴图密度（偏离中位数的物件见各 tier outliers）。';
    return {ok:true,engine:'pure-js',items,tiers,consistent:sceneConsistent,toleranceRatio:fmt(toleranceRatio),summary};
  }catch(err){return fail(err instanceof Error?err.message:String(err))}
}

function texelDensityAction(input){
  if(!isPlainObject(input)) return fail('input must be an object');
  switch(input.action){
    case 'check': return checkTexelDensity(input);
    case 'recommend': return recommendTextureSize(input);
    case 'scene': return sceneTexelConsistency(input);
    default: return fail("unknown action: "+String(input.action)+' (expected check|recommend|scene)');
  }
}

function sendJson(res,status,payload){const b=JSON.stringify(payload);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(b)}
function readJsonBody(req,maxBytes=1024*1024){return new Promise((resolve,reject)=>{const chunks=[];let total=0;req.on('data',(c)=>{total+=c.length;if(total>maxBytes){reject(Object.assign(new Error('Request body too large'),{status:413}));req.destroy();return}chunks.push(c)});req.on('end',()=>{const raw=Buffer.concat(chunks).toString('utf8').trim();if(!raw)return resolve({});try{resolve(JSON.parse(raw))}catch(_e){reject(Object.assign(new Error('Invalid JSON body'),{status:400}))}});req.on('error',(err)=>reject(err))})}
function createPbraTexelDensityRoutes(options={}){
  const crypto=require('node:crypto');
  const csrfToken=options.csrfToken||'';
  const verifyCsrf=typeof options.verifyCsrf==='function'?options.verifyCsrf:null;
  function checkCsrf(req){if(verifyCsrf)return Boolean(verifyCsrf(req));const provided=String(req.headers['x-dsh-csrf-token']||'');if(!csrfToken||!provided)return false;const a=Buffer.from(provided);const b=Buffer.from(csrfToken);if(a.length!==b.length)return false;return crypto.timingSafeEqual(a,b)}
  const mutatingPaths=['/api/studio/texel-density'];
  async function handleRequest(req,res,pathname){
    const method=(req.method||'GET').toUpperCase();
    if(pathname!=='/api/studio/texel-density') return false;
    if(method==='GET'){return sendJson(res,200,{ok:true,engine:'pure-js',actions:['check','recommend','scene'],standards:TEXEL_DENSITY_STANDARDS}),true}
    if(method==='POST'){
      if(!checkCsrf(req)) return sendJson(res,403,{ok:false,error:'csrf-invalid'}),true;
      let body;
      try{body=await readJsonBody(req)}catch(e){return sendJson(res,e.status||400,{ok:false,error:e.message}),true}
      const result=texelDensityAction(body);
      return sendJson(res,result.ok?200:400,result),true;
    }
    return false;
  }
  return {name:'pbra-texel-density',MUTATING_PATHS:mutatingPaths,mutatingPaths,handleRequest};
}
module.exports={checkTexelDensity,recommendTextureSize,sceneTexelConsistency,TEXEL_DENSITY_STANDARDS,DEFAULT_TEXEL_THRESHOLDS,texelDensityAction,createPbraTexelDensityRoutes};
