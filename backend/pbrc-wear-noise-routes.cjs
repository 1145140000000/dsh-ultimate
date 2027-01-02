'use strict';
/**
 * PBR-C (20270102-ae124): wear-noise routes (CJS mirror of lib/wear-noise-presets.js).
 * Pure-JS plan only — never renders, never modifies images.
 */
/**
 * PBR-C (20270102-ae124): 脏旧 noise 叠加预设（纯 JS 计划引擎）。
 * 贴图太干净是假的主因；roughness 叠黑白 noise 打乱反光一致性；
 * albedo 脏污/刮痕/褪色/沾黏须体现在每张 PBR 图且合理。
 * 本库仅输出合成计划（operations + Blender 节点计划 + AI 简报），不真渲染、不改图。
 */

const DEFAULT_WEAR_PARAMS = {
  grime: 0.35,
  scratch: 0.25,
  fade: 0.15,
  stain: 0.2,
  roughnessNoise: 0.4,
};

const WEAR_PRESETS = [
  {
    id: 'light-dust',
    name: '轻灰',
    description: '薄薄一层浮灰与轻微使用痕迹，干净但不假，适合刚用不久的物件。',
    usage: '轻度使用、定期擦拭，表面仅有薄灰',
    scene: '室内日常场景，柔和环境光',
    era: '现代，当代日常',
    params: { grime: 0.12, scratch: 0.05, fade: 0.05, stain: 0.05, roughnessNoise: 0.2 },
    seed: 12401,
  },
  {
    id: 'daily-wear',
    name: '日常磨损',
    description: '日常使用留下的均匀磨损、边缘刮痕与少量污渍，真实耐用感。',
    usage: '每日使用数月至一年，有正常磨损与轻微刮痕',
    scene: '室内外日常工作与生活场景',
    era: '现代，当代',
    params: { grime: 0.35, scratch: 0.3, fade: 0.2, stain: 0.25, roughnessNoise: 0.45 },
    seed: 12402,
  },
  {
    id: 'heavy-grime',
    name: '重脏污',
    description: '长期未清洁的厚重污垢、油渍与沾黏，脏污须合理对应使用史。',
    usage: '长期高强度使用且少清洁，污垢累积明显',
    scene: '工坊、厨房或户外尘土环境',
    era: '现代至近现代，久置未维护',
    params: { grime: 0.85, scratch: 0.4, fade: 0.35, stain: 0.7, roughnessNoise: 0.7 },
    seed: 12403,
  },
  {
    id: 'scratched-metal',
    name: '刮痕金属',
    description: '金属表面密集刮痕、露金属高光与磨亮边缘，粗糙度被刮痕打乱。',
    usage: '金属工具或外壳频繁摩擦碰撞，刮痕密集',
    scene: '工坊、维修或工业场景',
    era: '现代工业背景',
    params: { grime: 0.25, scratch: 0.85, fade: 0.1, stain: 0.15, roughnessNoise: 0.55 },
    seed: 12404,
  },
  {
    id: 'sun-faded',
    name: '日晒褪色',
    description: '长时间日晒导致颜色褪淡、局部发白，褪色程度与朝向相关。',
    usage: '长期暴露于阳光下，朝光面褪色明显',
    scene: '户外棚、阳台或窗边日照环境',
    era: '近现代，经历数年日晒',
    params: { grime: 0.3, scratch: 0.2, fade: 0.85, stain: 0.2, roughnessNoise: 0.35 },
    seed: 12405,
  },
  {
    id: 'damp-stain',
    name: '潮湿沾黏',
    description: '潮湿环境的水渍、霉斑与沾黏污物，边缘有晕开的水痕。',
    usage: '潮湿环境中放置，表面有水渍与霉斑沾黏',
    scene: '地下室、浴室或雨季户外潮湿场景',
    era: '现代，雨季或长期潮湿存放',
    params: { grime: 0.5, scratch: 0.15, fade: 0.25, stain: 0.85, roughnessNoise: 0.6 },
    seed: 12406,
  },
];

const PARAM_KEYS = ['grime', 'scratch', 'fade', 'stain', 'roughnessNoise'];

function isPlainObject(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
function isFiniteNum(v) { return typeof v === 'number' && Number.isFinite(v); }
function clamp01(v) { return Math.min(1, Math.max(0, v)); }
function fmt(n) { return Number(Number(n).toFixed(6)); }
function fail(error) { return { ok: false, error }; }

// Deterministic tiny hash -> 0..1, derived only from seed + tag.
function detUnit(seed, tag) {
  let h = (seed >>> 0) || 0;
  for (let i = 0; i < tag.length; i++) {
    h = ((h * 31) + tag.charCodeAt(i)) >>> 0;
    h = (h ^ (h >>> 13)) >>> 0;
  }
  h = (h ^ (h >>> 16)) >>> 0;
  return ((h % 10000) / 10000);
}

function wearPresetCatalog() {
  return WEAR_PRESETS.map((p) => ({
    id: p.id,
    name: p.name,
    description: p.description,
    usage: p.usage,
    scene: p.scene,
    era: p.era,
    params: { ...p.params },
    seed: p.seed,
  }));
}

function planWearNoise(input) {
  try {
    const inp = input === undefined ? {} : input;
    if (!isPlainObject(inp)) return fail('input must be an object');
    const presetId = inp.presetId === undefined ? 'daily-wear' : inp.presetId;
    if (typeof presetId !== 'string' || !presetId) return fail('presetId must be a non-empty string');
    const base = WEAR_PRESETS.find((p) => p.id === presetId);
    if (!base) return fail('unknown presetId: ' + presetId + '（可选：' + WEAR_PRESETS.map((p) => p.id).join(', ') + '）');

    let seed = base.seed;
    if (inp.seed !== undefined) {
      if (!isFiniteNum(inp.seed)) return fail('seed must be a finite number');
      seed = Math.trunc(inp.seed);
    }
    let textureSizePx;
    if (inp.textureSizePx !== undefined) {
      if (!isFiniteNum(inp.textureSizePx) || inp.textureSizePx <= 0) return fail('textureSizePx must be a positive number');
      textureSizePx = Math.trunc(inp.textureSizePx);
    }
    const params = { ...DEFAULT_WEAR_PARAMS, ...base.params };
    if (inp.params !== undefined) {
      if (!isPlainObject(inp.params)) return fail('params must be an object');
      for (const k of Object.keys(inp.params)) {
        if (!PARAM_KEYS.includes(k)) return fail('unknown param: ' + k + '（可选：' + PARAM_KEYS.join(', ') + '）');
        const v = inp.params[k];
        if (!isFiniteNum(v)) return fail('params.' + k + ' must be a finite number');
        params[k] = fmt(clamp01(v));
      }
    } else {
      for (const k of PARAM_KEYS) params[k] = fmt(clamp01(params[k]));
    }
    const usage = inp.usage !== undefined ? String(inp.usage) : base.usage;
    const scene = inp.scene !== undefined ? String(inp.scene) : base.scene;
    const era = inp.era !== undefined ? String(inp.era) : base.era;
    const preset = {
      id: base.id,
      name: base.name,
      description: base.description,
      usage,
      scene,
      era,
      params,
      seed,
    };
    if (textureSizePx !== undefined) preset.textureSizePx = textureSizePx;

    const scaleFor = (tag, lo, hi) => fmt(lo + detUnit(seed, tag) * (hi - lo));
    const covFor = (strength, tag) => fmt(clamp01(strength * (0.55 + 0.45 * detUnit(seed, tag))));

    const albedoOps = [
      { type: 'grime', strength: fmt(params.grime), blend: 'multiply', scale: scaleFor('grime-scale', 2, 8), coverage: covFor(params.grime, 'grime-cov') },
      { type: 'scratch', strength: fmt(params.scratch), blend: 'overlay', scale: scaleFor('scratch-scale', 12, 40), coverage: covFor(params.scratch, 'scratch-cov') },
      { type: 'fade', strength: fmt(params.fade), blend: 'screen', scale: scaleFor('fade-scale', 1, 3), coverage: covFor(params.fade, 'fade-cov') },
      { type: 'stain', strength: fmt(params.stain), blend: 'multiply', scale: scaleFor('stain-scale', 3, 10), coverage: covFor(params.stain, 'stain-cov') },
    ];

    const rn = params.roughnessNoise;
    const baseCenter = 0.55;
    const halfRange = 0.08 + rn * 0.32;
    const baseRange = [fmt(clamp01(baseCenter - halfRange)), fmt(clamp01(baseCenter + halfRange))];
    const roughnessOps = [
      { type: 'noise-breakup', strength: fmt(rn), scale: scaleFor('rough-scale', 4, 16), contrast: fmt(0.3 + rn * 0.7) },
    ];
    if (params.grime > 0) {
      roughnessOps.push({ type: 'noise-breakup', strength: fmt(clamp01(params.grime * 0.6)), scale: scaleFor('rough-grime-scale', 2, 6), contrast: fmt(0.2 + params.grime * 0.5) });
    }

    const metallicOps = [
      { type: 'scratch-expose-metal', strength: fmt(clamp01(params.scratch * 0.9)), blend: 'overlay', scale: scaleFor('metal-scratch-scale', 12, 40), coverage: covFor(params.scratch, 'metal-scratch-cov') },
      { type: 'grime-mask-metal', strength: fmt(clamp01(params.grime * 0.55)), blend: 'multiply', scale: scaleFor('metal-grime-scale', 2, 8), coverage: covFor(params.grime, 'metal-grime-cov') },
    ];

    const warnings = [];
    if (params.grime > 0.8) warnings.push('脏污强度过高（grime=' + fmt(params.grime) + '，>0.8）：请确认使用状况/场景能支撑如此重污，避免脏得不合理。');
    if (params.scratch > 0.8) warnings.push('刮痕强度过高（scratch=' + fmt(params.scratch) + '，>0.8）：刮痕须与材质和使用史相符，避免满面划痕不合常理。');
    if (params.fade > 0.8) warnings.push('褪色强度过高（fade=' + fmt(params.fade) + '，>0.8）：日晒/老化背景须能支撑如此褪色。');
    if (params.stain > 0.8) warnings.push('沾黏强度过高（stain=' + fmt(params.stain) + '，>0.8）：潮湿/沾黏来源须交代清楚，避免无来源的斑渍。');
    if (params.roughnessNoise > 0.85) warnings.push('粗糙度噪声过强（roughnessNoise=' + fmt(params.roughnessNoise) + '，>0.85）：反光可能被打得过碎，请酌情收敛。');
    if (textureSizePx !== undefined && textureSizePx < 256) warnings.push('textureSizePx 过小（' + textureSizePx + '）：noise 细节可能不足，建议 512 以上。');

    const strengthText = '脏污 grime=' + fmt(params.grime) + '、刮痕 scratch=' + fmt(params.scratch) + '、褪色 fade=' + fmt(params.fade) + '、沾黏 stain=' + fmt(params.stain) + '、粗糙度噪声 roughnessNoise=' + fmt(params.roughnessNoise);
    const aiBrief = '生图提示要点：材质使用状况为「' + usage + '」；场景为「' + scene + '」；时代背景为「' + era + '」。'
      + '预设为「' + base.name + '」（' + base.description + '）。叠加强度：' + strengthText + '（seed=' + seed + (textureSizePx !== undefined ? '，textureSizePx=' + textureSizePx : '') + '）。'
      + '要求 albedo 体现脏污（multiply 去暗）、刮痕（overlay）、褪色（screen 提亮褪淡）与沾黏渍痕，且三图一致；roughness 叠加黑白 noise 打乱反光一致性（baseRange=' + baseRange[0] + '..' + baseRange[1] + '），刮痕处露金属并降低粗糙度、脏污处压低金属感。'
      + '脏污/刮痕/褪色/沾黏须与上述使用状况、场景与时代背景合理对应，不要无来源地满面乱脏，也不要干净得发假。';

    const nodes = [
      { id: 'tex-noise-grime', type: 'ShaderNodeTexNoise', params: { scale: albedoOps[0].scale, detail: 6, roughness: 0.7, seed } },
      { id: 'tex-musgrave-scratch', type: 'ShaderNodeTexMusgrave', params: { scale: albedoOps[1].scale, detail: 8, dimension: 1.2, seed: seed + 7 } },
      { id: 'ramp-grime', type: 'ShaderNodeValToRGB', params: { strength: fmt(params.grime) } },
      { id: 'ramp-fade', type: 'ShaderNodeValToRGB', params: { strength: fmt(params.fade) } },
      { id: 'mix-albedo', type: 'ShaderNodeMixRGB', params: { blendType: 'MULTIPLY', fac: fmt(params.grime) } },
      { id: 'bump-wear', type: 'ShaderNodeBump', params: { strength: fmt(clamp01(params.scratch * 0.5 + params.grime * 0.3)), distance: 0.02 } },
      { id: 'tex-noise-rough', type: 'ShaderNodeTexNoise', params: { scale: roughnessOps[0].scale, detail: 5, roughness: 0.6, seed: seed + 13 } },
      { id: 'ramp-rough', type: 'ShaderNodeValToRGB', params: { rangeMin: baseRange[0], rangeMax: baseRange[1], strength: fmt(rn) } },
      { id: 'mix-metallic', type: 'ShaderNodeMixRGB', params: { blendType: 'OVERLAY', fac: fmt(clamp01(params.scratch * 0.9)) } },
    ];
    const links = [
      ['tex-noise-grime', 'Fac', 'ramp-grime', 'Fac'],
      ['ramp-grime', 'Color', 'mix-albedo', 'Color1'],
      ['tex-musgrave-scratch', 'Fac', 'mix-albedo', 'Color2'],
      ['mix-albedo', 'Color', 'bump-wear', 'Height'],
      ['tex-noise-rough', 'Fac', 'ramp-rough', 'Fac'],
      ['ramp-rough', 'Color', 'mix-metallic', 'Color1'],
      ['tex-musgrave-scratch', 'Fac', 'mix-metallic', 'Color2'],
    ];

    return {
      ok: true,
      engine: 'pure-js',
      preset,
      seed,
      maps: {
        albedo: {
          operations: albedoOps,
          note: 'albedo 脏污/刮痕/褪色/沾黏：grime multiply 去暗、scratch overlay 提亮刮痕、fade screen 褪色、stain multiply 渍痕；每项强度与覆盖见 operations。',
        },
        roughness: {
          operations: roughnessOps,
          baseRange,
          note: 'roughness 叠加黑白 noise（noise-breakup）打乱反光一致性，baseRange 为噪声调制后的粗糙度区间。',
        },
        metallic: {
          operations: metallicOps,
          note: '刮痕露金属（scratch-expose-metal，强度随 scratch）、脏污遮蔽金属（grime-mask-metal），须与 albedo/roughness 同源一致。',
        },
      },
      blenderNodes: {
        nodes,
        links,
        note: '节点生成计划（ShaderNodeTexNoise/Musgrave/ValToRGB/MixRGB/Bump），仅为在 Blender 中搭建噪声叠加节点的蓝图，本库未真渲染、未生成任何贴图文件。',
        blenderRender: false,
      },
      aiBrief,
      warnings,
    };
  } catch (err) {
    return fail(err instanceof Error ? err.message : String(err));
  }
}


function sendJson(res,status,payload){const b=JSON.stringify(payload);res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'});res.end(b)}
function readJsonBody(req,maxBytes=1024*1024){return new Promise((resolve,reject)=>{const chunks=[];let total=0;req.on('data',(c)=>{total+=c.length;if(total>maxBytes){reject(Object.assign(new Error('Request body too large'),{status:413}));req.destroy();return}chunks.push(c)});req.on('end',()=>{const raw=Buffer.concat(chunks).toString('utf8').trim();if(!raw)return resolve({});try{resolve(JSON.parse(raw))}catch(_e){reject(Object.assign(new Error('Invalid JSON body'),{status:400}))}});req.on('error',(err)=>reject(err))})}
function createPbrcWearNoiseRoutes(options={}){
  const crypto=require('node:crypto');
  const csrfToken=options.csrfToken||'';
  const verifyCsrf=typeof options.verifyCsrf==='function'?options.verifyCsrf:null;
  function checkCsrf(req){if(verifyCsrf)return Boolean(verifyCsrf(req));const provided=String(req.headers['x-dsh-csrf-token']||'');if(!csrfToken||!provided)return false;const a=Buffer.from(provided);const b=Buffer.from(csrfToken);if(a.length!==b.length)return false;return crypto.timingSafeEqual(a,b)}
  const mutatingPaths=['/api/studio/wear-noise'];
  async function handleRequest(req,res,pathname){
    const method=(req.method||'GET').toUpperCase();
    if(pathname!=='/api/studio/wear-noise') return false;
    if(method==='GET'){return sendJson(res,200,{ok:true,engine:'pure-js',presets:wearPresetCatalog()}),true}
    if(method==='POST'){
      if(!checkCsrf(req)) return sendJson(res,403,{ok:false,error:'csrf-invalid'}),true;
      let body;
      try{body=await readJsonBody(req)}catch(e){return sendJson(res,e.status||400,{ok:false,error:e.message}),true}
      const result=planWearNoise(body);
      return sendJson(res,result.ok?200:400,result),true;
    }
    return false;
  }
  return {name:'pbrc-wear-noise',MUTATING_PATHS:mutatingPaths,mutatingPaths,handleRequest};
}
module.exports={planWearNoise,WEAR_PRESETS,wearPresetCatalog,DEFAULT_WEAR_PARAMS,createPbrcWearNoiseRoutes};
