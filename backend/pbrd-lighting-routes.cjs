'use strict';
/**
 * PBR-D (20270102-ae125): lighting-acceptance routes (CJS mirror of lib/lighting-acceptance.js).
 * Pure-JS plan/check only — never renders. Clay merge here is the CJS-equivalent
 * judgement: compositionScore>=0.6 and floatGapCm<=2 (plus height advisory band).
 */

const LIGHTING_CHECKLIST = [
  { id: 'key-direction', label: '主光方向明确', category: 'key', hint: '主光须有明确方向（建议侧前约45度），形体明暗面可分，不要正面平光把体积抹平。' },
  { id: 'key-intensity', label: '主光强度足够', category: 'key', hint: '主光强度须能撑起画面主体与阴影面；不足时画面发灰，先调主光再谈材质。' },
  { id: 'fill-ratio', label: '补光比合理（key:fill 2:1~8:1）', category: 'fill', hint: '主补光比2:1~8:1，过低显平、过高暗部死黑；带外须调整补光强度。' },
  { id: 'rim-separation', label: '轮廓光分离背景', category: 'rim', hint: '轮廓光从主体后方打亮边缘，与背景分离；强度不应压过主光抢戏。' },
  { id: 'ambient-not-black', label: '环境光不死黑', category: 'ambient', hint: '环境光兜底暗部，阴影区保留可读细节，不要纯黑一片。' },
  { id: 'shadow-softness', label: '阴影柔和', category: 'shadow', hint: '阴影边缘柔和自然，避免生硬锯齿或过硬黑块。' },
  { id: 'contact-shadow', label: '接触阴影到位', category: 'shadow', hint: '物体与承载面的接触阴影须贴合不悬浮，悬浮感主要靠接触阴影缺失造成。' },
  { id: 'exposure-balanced', label: '曝光不过曝不欠曝（EV -1~+1）', category: 'exposure', hint: '曝光在-1~+1 EV内：过曝丢高光、欠曝糊成一团；以目标引擎截图为准复核。' },
  { id: 'white-balance', label: '白平衡（色温3200~6500K）', category: 'exposure', hint: '色温3200~6500K与场景光源一致；白膜阶段色偏会误判albedo，上材质前先校准。' },
  { id: 'background-separation', label: '主体与背景分离', category: 'exposure', hint: '靠明度与轮廓光把主体从背景分开，剪影可读。' },
  { id: 'clay-form-readable', label: '未上材质时形体可读', category: 'key', hint: '白膜阶段只看光影：去掉albedo后形体与转折仍可读，才可进材质阶段。' },
  { id: 'reference-compare', label: '参考图对照', category: 'ambient', hint: '与参考图逐镜同机位对照光向与阴影落点；跨引擎以目标引擎效果为准。' },
];

const ROLES = ['key', 'fill', 'rim', 'ambient'];
function isPlainObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function isNum(v) { return typeof v === 'number' && Number.isFinite(v); }
function fail(error) { return { ok: false, error }; }
function fmt(n) { return Number(Number(n).toFixed(4)); }

// CJS-equivalent of clay-model-gate validateClayGate: composition>=0.6 && floatGap<=2 pass, else warn.
function validateClayGateCjs(input) {
  const src = isPlainObject(input) ? input : {};
  const params = {};
  if (isNum(src.compositionScore)) params.compositionScore = Math.min(1, Math.max(0, src.compositionScore));
  if (isNum(src.floatGapCm)) params.floatGapCm = Math.min(100, Math.max(0, src.floatGapCm));
  if (isNum(src.figureHeightM)) params.figureHeightM = Math.min(5, Math.max(0.1, src.figureHeightM));
  if (isNum(src.materialStarted)) params.materialStarted = Math.min(1, Math.max(0, src.materialStarted));
  if (isNum(src.longTaskStarted)) params.longTaskStarted = Math.min(1, Math.max(0, src.longTaskStarted));
  if (typeof src.declaredIntent === 'string') params.declaredIntent = src.declaredIntent;
  const warnings = []; const exemptions = [];
  if (Object.keys(params).filter((k) => k !== 'declaredIntent').length === 0) {
    return { status: 'not_evaluated', advisoryOnly: true, hardBlock: false, sourceTier: 'prior', warnings, exemptions, params };
  }
  if (isNum(params.compositionScore) && params.compositionScore < 0.6) warnings.push({ code: 'OUT_OF_BAND', field: 'compositionScore', message: '构图分 out of advisory band [0.6, 1]: ' + params.compositionScore });
  if (isNum(params.floatGapCm) && params.floatGapCm > 2) warnings.push({ code: 'OUT_OF_BAND', field: 'floatGapCm', message: '悬空间隙 out of advisory band [0, 2]: ' + params.floatGapCm });
  if (isNum(params.figureHeightM) && (params.figureHeightM < 1.6 || params.figureHeightM > 1.9)) warnings.push({ code: 'OUT_OF_BAND', field: 'figureHeightM', message: '假人身高 out of advisory band [1.6, 1.9]: ' + params.figureHeightM });
  if (isNum(params.materialStarted) && params.materialStarted > 0) warnings.push({ code: 'OUT_OF_BAND', field: 'materialStarted', message: '已上材质 out of advisory band [0, 0]: ' + params.materialStarted });
  if (isNum(params.longTaskStarted) && params.longTaskStarted > 0) warnings.push({ code: 'OUT_OF_BAND', field: 'longTaskStarted', message: '已开长任务 out of advisory band [0, 0]: ' + params.longTaskStarted });
  let status = warnings.length ? 'warn' : 'pass';
  if (warnings.length && params.declaredIntent) { exemptions.push({ code: 'DECLARED_INTENT', message: params.declaredIntent }); status = 'pass'; }
  return { status, advisoryOnly: true, hardBlock: false, sourceTier: 'prior', warnings, exemptions, params };
}

function checkLightingSetup(input) {
  try {
    const inp = input === undefined ? {} : input;
    if (!isPlainObject(inp)) return fail('input must be an object（打光校验入参须为对象）');
    const lights = inp.lights;
    if (!Array.isArray(lights) || lights.length === 0) return fail('lights must be a non-empty array（灯光列表不能为空）');
    for (let i = 0; i < lights.length; i++) {
      const l = lights[i];
      if (!isPlainObject(l)) return fail('lights[' + i + '] must be an object');
      if (!ROLES.includes(l.role)) return fail('lights[' + i + '].role must be one of key|fill|rim|ambient');
      if (!isNum(l.intensity) || l.intensity <= 0) return fail('lights[' + i + '].intensity must be a positive finite number');
      if (l.angleDeg !== undefined && !isNum(l.angleDeg)) return fail('lights[' + i + '].angleDeg must be a finite number');
    }
    if (inp.exposureEv !== undefined && !isNum(inp.exposureEv)) return fail('exposureEv must be a finite number');
    if (inp.whiteBalanceK !== undefined && (!isNum(inp.whiteBalanceK) || inp.whiteBalanceK <= 0)) return fail('whiteBalanceK must be a positive finite number');
    if (inp.clay !== undefined && !isPlainObject(inp.clay)) return fail('clay must be an object');
    const strongest = (r) => { const a = lights.filter((l) => l.role === r); return a.length ? Math.max(...a.map((l) => l.intensity)) : null; };
    const keyI = strongest('key'); const fillI = strongest('fill'); const rimI = strongest('rim');
    const keyFillRatio = (keyI !== null && fillI !== null && fillI > 0) ? fmt(keyI / fillI) : null;
    const checks = [];
    const push = (id, status, message) => checks.push({ id, status, message });
    if (keyI === null) push('three-point-key', 'fail', '缺主光（key）：三点布光不完整，主光决定形体与明暗面，必须补主光。');
    else push('three-point-key', 'pass', '主光齐全：key强度' + fmt(keyI) + '。');
    if (fillI === null) push('three-point-fill', 'warn', '缺补光（fill）：暗部将死黑，建议补一盏低强度补光。');
    else push('three-point-fill', 'pass', '补光齐全：fill强度' + fmt(fillI) + '。');
    if (rimI === null) push('three-point-rim', 'warn', '缺轮廓光（rim）：主体边缘难与背景分离，建议从后方补轮廓光。');
    else push('three-point-rim', 'pass', '轮廓光齐全：rim强度' + fmt(rimI) + '。');
    if (keyI !== null && fillI !== null) {
      if (keyFillRatio >= 2 && keyFillRatio <= 8) push('key-fill-ratio', 'pass', '主补光比 key:fill=' + keyFillRatio + ':1，在合理带2:1~8:1内。');
      else push('key-fill-ratio', 'warn', '主补光比 key:fill=' + keyFillRatio + ':1，超出合理带2:1~8:1（过低显平、过高暗部死黑），请调整补光强度。');
    } else push('key-fill-ratio', 'warn', '主补光比无法计算：缺主光或缺补光（keyFillRatio=null）。');
    if (rimI !== null && keyI !== null) {
      if (rimI > keyI) push('rim-not-overpower', 'warn', '轮廓光强度' + fmt(rimI) + '压过主光' + fmt(keyI) + '，轮廓光不应抢主光，请调低rim。');
      else push('rim-not-overpower', 'pass', '轮廓光未压过主光（rim ' + fmt(rimI) + ' ≤ key ' + fmt(keyI) + '）。');
    } else push('rim-not-overpower', 'warn', '轮廓光或主光缺失，无法确认轮廓光未压过主光。');
    if (inp.exposureEv === undefined) push('exposure', 'warn', '未提供曝光EV：建议控制在-1~+1 EV并提供数值复核。');
    else if (inp.exposureEv >= -1 && inp.exposureEv <= 1) push('exposure', 'pass', '曝光EV=' + fmt(inp.exposureEv) + '，在-1~+1内，不过曝不欠曝。');
    else push('exposure', 'warn', '曝光EV=' + fmt(inp.exposureEv) + '超出-1~+1：' + (inp.exposureEv > 1 ? '过曝会丢高光细节。' : '欠曝暗部糊成一团。'));
    if (inp.whiteBalanceK === undefined) push('white-balance', 'warn', '未提供色温：建议3200~6500K并提供数值复核（色偏会误判albedo）。');
    else if (inp.whiteBalanceK >= 3200 && inp.whiteBalanceK <= 6500) push('white-balance', 'pass', '色温' + fmt(inp.whiteBalanceK) + 'K，在3200~6500K内。');
    else push('white-balance', 'warn', '色温' + fmt(inp.whiteBalanceK) + 'K超出3200~6500K，请校准白平衡。');
    let clayGate;
    if (inp.clay !== undefined) {
      clayGate = validateClayGateCjs(inp.clay);
      if (clayGate.status === 'pass') push('clay-gate', 'pass', 'Clay门禁通过（status=pass）：白膜形体指标达标。');
      else if (clayGate.status === 'warn') push('clay-gate', 'warn', 'Clay门禁warn：白膜形体指标有告警（见clayGate.warnings），总判定至少warn。');
      else push('clay-gate', 'warn', 'Clay门禁未评估（status=not_evaluated）：总判定至少warn。');
    }
    let verdict = 'pass';
    if (checks.some((c) => c.status === 'fail')) verdict = 'fail';
    else if (checks.some((c) => c.status === 'warn')) verdict = 'warn';
    if (clayGate && clayGate.status === 'warn' && verdict === 'pass') verdict = 'warn';
    const out = { ok: true, engine: 'pure-js', verdict, keyFillRatio, checks, checklist: LIGHTING_CHECKLIST };
    if (clayGate) out.clayGate = clayGate;
    return out;
  } catch (err) { return fail(err instanceof Error ? err.message : String(err)); }
}

function planEngineCompare(input) {
  try {
    const inp = input === undefined ? {} : input;
    if (!isPlainObject(inp)) return fail('input must be an object（引擎对照入参须为对象）');
    const engines = inp.engines; const shots = inp.shots;
    if (!Array.isArray(engines) || engines.length === 0) return fail('engines must be a non-empty array（引擎列表不能为空）');
    if (!Array.isArray(shots) || shots.length === 0) return fail('shots must be a non-empty array（镜头列表不能为空）');
    for (let i = 0; i < engines.length; i++) {
      if (!isPlainObject(engines[i]) || typeof engines[i].id !== 'string' || !engines[i].id) return fail('engines[' + i + '].id must be a non-empty string');
    }
    for (let i = 0; i < shots.length; i++) {
      if (!isPlainObject(shots[i]) || typeof shots[i].id !== 'string' || !shots[i].id) return fail('shots[' + i + '].id must be a non-empty string');
    }
    if (new Set(engines.map((e) => e.id)).size !== engines.length) return fail('engines ids must be unique');
    if (new Set(shots.map((s) => s.id)).size !== shots.length) return fail('shots ids must be unique');
    const referenceEngine = inp.referenceEngine !== undefined ? inp.referenceEngine : engines[0].id;
    if (typeof referenceEngine !== 'string' || !referenceEngine) return fail('referenceEngine must be a non-empty string');
    if (!engines.some((e) => e.id === referenceEngine)) return fail('referenceEngine must match one of engines: ' + referenceEngine);
    const slots = [];
    for (const shot of shots) {
      for (const eng of engines) {
        slots.push({
          shotId: shot.id,
          engineId: eng.id,
          slotId: shot.id + '@' + eng.id,
          purpose: '镜头' + shot.id + '在引擎' + eng.id + '的对照截图位：与目标引擎（' + referenceEngine + '）逐镜同机位同曝光比对，重点看albedo色差与roughness反光率差异。',
          camera: shot.camera !== undefined ? shot.camera : null,
          isReference: eng.id === referenceEngine,
        });
      }
    }
    const rules = [
      '以目标引擎' + referenceEngine + '为准验收：跨引擎同模型同贴图效果不同，最终判定只认referenceEngine截图。',
      '逐镜同机位同曝光：同一shot在各引擎须同机位、同焦距、同曝光EV，变量只留引擎。',
      '色差超阈值回查albedo明度与roughness：超阈先回查albedo明度（过暗/过亮/色偏）与roughness反光率，再回灯光，不要直接改灯掩盖贴图问题。',
      'roughness反光对照：高光形状与强度差异优先看roughness数值与色彩空间是否被引擎误读。',
      '登记截图位：每张对照图按slotId（shotId@engineId）登记归档，验收记录引用slotId。',
    ];
    return { ok: true, engine: 'pure-js', slots, rules, referenceEngine };
  } catch (err) { return fail(err instanceof Error ? err.message : String(err)); }
}

function planLightingAcceptance(input) {
  try {
    const inp = input === undefined ? {} : input;
    if (!isPlainObject(inp)) return fail('input must be an object（打光验收入参须为对象）');
    const lighting = checkLightingSetup(inp);
    if (!lighting.ok) return { ok: false, error: 'lighting子项非法：' + lighting.error, lighting, stage: 'lighting' };
    const compare = planEngineCompare(inp);
    if (!compare.ok) return { ok: false, error: 'engine-compare子项非法：' + compare.error, lighting, compare, stage: 'engine-compare' };
    const gateOrder = ['clay-gate', 'lighting-checklist', 'engine-compare'];
    const counts = { pass: 0, warn: 0, fail: 0 };
    for (const c of lighting.checks) counts[c.status] = (counts[c.status] || 0) + 1;
    const summary = '打光验收（白膜阶段）：门禁顺序clay-gate→lighting-checklist→engine-compare；打光判定verdict=' + lighting.verdict
      + '，主补光比key:fill=' + (lighting.keyFillRatio === null ? 'null（缺主光/补光）' : lighting.keyFillRatio + ':1')
      + '，checks pass/warn/fail=' + counts.pass + '/' + counts.warn + '/' + counts.fail
      + (lighting.clayGate ? '，Clay门禁status=' + lighting.clayGate.status : '（未传clay，未跑Clay门禁）')
      + '；目标引擎对照以' + compare.referenceEngine + '为准，共' + compare.slots.length + '个截图位（镜头×引擎），逐镜同机位同曝光比对albedo色差与roughness反光率。先过Clay+打光清单，再进入材质阶段。';
    return { ok: true, engine: 'pure-js', lighting, compare, gateOrder, summary };
  } catch (err) { return fail(err instanceof Error ? err.message : String(err)); }
}

function sendJson(res,status,payload){const b=JSON.stringify(payload);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(b)}
function readJsonBody(req,maxBytes=1024*1024){return new Promise((resolve,reject)=>{const chunks=[];let total=0;req.on('data',(c)=>{total+=c.length;if(total>maxBytes){reject(Object.assign(new Error('Request body too large'),{status:413}));req.destroy();return}chunks.push(c)});req.on('end',()=>{const raw=Buffer.concat(chunks).toString('utf8').trim();if(!raw)return resolve({});try{resolve(JSON.parse(raw))}catch(_e){reject(Object.assign(new Error('Invalid JSON body'),{status:400}))}});req.on('error',(err)=>reject(err))})}

function createPbrdLightingRoutes(options={}){
  const crypto=require('node:crypto');
  const csrfToken=options.csrfToken||'';
  const verifyCsrf=typeof options.verifyCsrf==='function'?options.verifyCsrf:null;
  function checkCsrf(req){if(verifyCsrf)return Boolean(verifyCsrf(req));const provided=String(req.headers['x-dsh-csrf-token']||'');if(!csrfToken||!provided)return false;const a=Buffer.from(provided);const b=Buffer.from(csrfToken);if(a.length!==b.length)return false;return crypto.timingSafeEqual(a,b)}
  const mutatingPaths=['/api/studio/lighting-acceptance'];
  async function handleRequest(req,res,pathname){
    const method=(req.method||'GET').toUpperCase();
    if(pathname!=='/api/studio/lighting-acceptance') return false;
    if(method==='GET'){return sendJson(res,200,{ok:true,engine:'pure-js',actions:['check','compare','plan'],checklist:LIGHTING_CHECKLIST.length}),true}
    if(method==='POST'){
      if(!checkCsrf(req)) return sendJson(res,403,{ok:false,error:'csrf-invalid'}),true;
      let body;
      try{body=await readJsonBody(req)}catch(e){return sendJson(res,e.status||400,{ok:false,error:e.message}),true}
      let result;
      const action=body && body.action;
      if(action==='check') result=checkLightingSetup(body);
      else if(action==='compare') result=planEngineCompare(body);
      else if(action==='plan') result=planLightingAcceptance(body);
      else result={ok:false,error:'unknown action: '+String(action)+' (expected check|compare|plan)'};
      return sendJson(res,result.ok?200:400,result),true;
    }
    return false;
  }
  return {name:'pbrd-lighting',MUTATING_PATHS:mutatingPaths,mutatingPaths,handleRequest};
}
module.exports={LIGHTING_CHECKLIST,checkLightingSetup,planEngineCompare,planLightingAcceptance,validateClayGateCjs,createPbrdLightingRoutes};